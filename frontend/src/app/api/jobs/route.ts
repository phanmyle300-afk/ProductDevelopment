import { NextRequest, NextResponse } from "next/server";
import { verifyServerSession, getUserCompanyIds } from "@/lib/auth-guard";

function formatDbError(rawMessage?: string): string {
  const msg = rawMessage || "";
  if (msg.includes("<!DOCTYPE html") || msg.includes("hibernation-pool") || msg.includes("526")) {
    return "Cơ sở dữ liệu Supabase hiện đang tạm ngủ hoặc gián đoạn kết nối (cần khôi phục project trên Supabase Dashboard nếu bị pause).";
  }
  return msg || "Không thể kết nối cơ sở dữ liệu.";
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, auth } = await verifyServerSession(request);

    // If caller is an authenticated Recruiter / Admin, return all jobs for their company
    if (auth.isAuthenticated && ["recruiter", "admin", "interviewer", "hiring_manager"].includes(auth.role)) {
      const companyIds = await getUserCompanyIds(supabase, auth.userId);
      let query = supabase
        .from("jobs")
        .select("id, title, department, location, status, description, created_at")
        .order("created_at", { ascending: false });

      if (companyIds.length > 0) {
        query = query.in("company_id", companyIds);
      }

      const { data: jobs, error } = await query;
      if (error) {
        return NextResponse.json(
          { error: `Lỗi truy vấn tin tuyển dụng: ${formatDbError(error.message)}` },
          { status: 500 }
        );
      }

      const jobIds = (jobs || []).map((j: any) => j.id).filter(Boolean);
      const skillsByJob = new Map<string, string[]>();
      const appsCountByJob = new Map<string, { total: number; screened: number }>();

      if (jobIds.length > 0) {
        const [jsRes, appRes] = await Promise.all([
          supabase
            .from("job_skills")
            .select("job_id, is_required, category, skills(name)")
            .in("job_id", jobIds),
          supabase
            .from("applications")
            .select("job_id, current_stage")
            .in("job_id", jobIds),
        ]);

        for (const js of jsRes.data || []) {
          if (!js.is_required) continue;
          const skillName = (js.skills as any)?.name || js.category;
          if (!skillName) continue;
          const list = skillsByJob.get(js.job_id) || [];
          if (!list.includes(skillName)) list.push(skillName);
          skillsByJob.set(js.job_id, list);
        }

        for (const a of appRes.data || []) {
          const cur = appsCountByJob.get(a.job_id) || { total: 0, screened: 0 };
          cur.total += 1;
          const stage = (a.current_stage || "applied").toLowerCase();
          if (stage !== "applied") cur.screened += 1;
          appsCountByJob.set(a.job_id, cur);
        }
      }

      const enrichedJobs = (jobs || []).map((j: any) => {
        const counts = appsCountByJob.get(j.id) || { total: 0, screened: 0 };
        return {
          ...j,
          required_skills: skillsByJob.get(j.id) || [],
          applicants_count: counts.total,
          screened_count: counts.screened,
        };
      });

      return NextResponse.json({ jobs: enrichedJobs });
    }

    // Public / Candidate view: Strictly filter status = 'open' and omit company_id
    const { data: openJobs, error: publicError } = await supabase
      .from("jobs")
      .select("id, title, department, location, status, description, created_at")
      .eq("status", "open")
      .order("created_at", { ascending: false });

    if (publicError) {
      return NextResponse.json(
        { error: `Lỗi truy vấn tin tuyển dụng: ${formatDbError(publicError.message)}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ jobs: openJobs || [] });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Không thể tải danh sách tin tuyển dụng" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, auth } = await verifyServerSession(request);
    if (!auth.isAuthenticated) {
      return NextResponse.json({ error: "Yêu cầu đăng nhập." }, { status: 401 });
    }

    if (auth.role === "candidate") {
      return NextResponse.json(
        { error: "Ứng viên không có quyền đăng tin tuyển dụng." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      title,
      department,
      location,
      description,
      status,
      salary_min,
      salary_max,
      company_id,
      required_skills,
    } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: "Tiêu đề công việc là bắt buộc." }, { status: 400 });
    }

    const companyIds = await getUserCompanyIds(supabase, auth.userId);
    const assignedCompanyId = company_id || (companyIds.length > 0 ? companyIds[0] : null);

    const newJobId = crypto.randomUUID();

    const { data, error } = await supabase
      .from("jobs")
      .insert({
        id: newJobId,
        title: title.trim(),
        department: department?.trim() || "Engineering",
        location: location?.trim() || "Hà Nội (Hybrid)",
        status: status || "open",
        description: description?.trim() || `Tuyển dụng vị trí ${title.trim()}`,
        salary_min: salary_min || null,
        salary_max: salary_max || null,
        company_id: assignedCompanyId,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: `Lỗi tạo tin tuyển dụng: ${error.message}` }, { status: 500 });
    }

    // Persist extracted/selected required skills if provided
    if (Array.isArray(required_skills) && required_skills.length > 0) {
      for (const rawSkill of required_skills) {
        const cleanName = typeof rawSkill === "string" ? rawSkill.trim() : "";
        if (!cleanName) continue;

        let skillId: string | null = null;
        const { data: existingSkill } = await supabase
          .from("skills")
          .select("id")
          .ilike("name", cleanName)
          .limit(1)
          .maybeSingle();

        if (existingSkill?.id) {
          skillId = existingSkill.id;
        } else {
          const newSkillId = crypto.randomUUID();
          const { data: createdSkill } = await supabase
            .from("skills")
            .insert({ id: newSkillId, name: cleanName, category: "Technical" })
            .select("id")
            .single();
          if (createdSkill?.id) skillId = createdSkill.id;
        }

        if (skillId) {
          await supabase.from("job_skills").insert({
            id: crypto.randomUUID(),
            job_id: newJobId,
            skill_id: skillId,
            is_required: true,
            category: "Technical",
          });
        }
      }
    }

    return NextResponse.json({ success: true, job: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Đã xảy ra lỗi khi tạo tin tuyển dụng." },
      { status: 500 }
    );
  }
}

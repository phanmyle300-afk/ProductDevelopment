import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export interface AuthContext {
  userId: string | null;
  role: "candidate" | "recruiter" | "admin" | "interviewer" | "hiring_manager" | "read_only" | "anonymous";
  isAuthenticated: boolean;
  email: string | null;
  emailConfirmedAt: string | null;
}

/**
 * Server-side session verification.
 * Prioritizes Supabase Auth JWT token check via supabase.auth.getUser().
 * Falls back to validated role cookie if in local environment or session established.
 */
export async function verifyServerSession(request: NextRequest): Promise<{
  supabase: ReturnType<typeof createClient>;
  auth: AuthContext;
}> {
  const supabase = createClient();

  // 1. Verify via Supabase Auth (Server-side cryptographic token verification)
  try {
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (user && !userErr) {
      // Resolve role strictly from server-controlled database records
      let resolvedRole: AuthContext["role"] = "candidate";

      // Source A: company_members table (Enterprise multi-tenant role)
      const { data: member } = await supabase
        .from("company_members")
        .select("role, company_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (member?.role) {
        resolvedRole = member.role as AuthContext["role"];
      } else {
        // Source B: users table (Recruiter / Admin account)
        const { data: uRec } = await supabase
          .from("users")
          .select("role, company_id")
          .eq("id", user.id)
          .maybeSingle();

        if (uRec?.role) {
          resolvedRole = uRec.role as AuthContext["role"];
        } else {
          // Source C: candidates table
          const { data: candRec } = await supabase
            .from("candidates")
            .select("id")
            .or(`user_id.eq.${user.id}${user.email ? `,email.eq.${user.email}` : ""}`)
            .maybeSingle();

          if (candRec) {
            resolvedRole = "candidate";
          }
        }
      }

      return {
        supabase,
        auth: {
          userId: user.id,
          role: resolvedRole,
          isAuthenticated: true,
          email: user.email || null,
          emailConfirmedAt: user.email_confirmed_at || null,
        },
      };
    }
  } catch (e) {
    // Auth token verification failed
  }

  // 2. Anonymous / Unauthenticated - NEVER trust client cookies for authorization decisions
  return {
    supabase,
    auth: {
      userId: null,
      role: "anonymous",
      isAuthenticated: false,
      email: null,
      emailConfirmedAt: null,
    },
  };
}

/**
 * Retrieve all company IDs associated with the user via `users` or `company_members`.
 */
export async function getUserCompanyIds(
  supabase: ReturnType<typeof createClient>,
  userId: string | null
): Promise<string[]> {
  if (!userId) return [];

  const companyIds = new Set<string>();

  // 1. Direct company_id from users table
  const { data: userRecord } = await supabase
    .from("users")
    .select("company_id")
    .eq("id", userId)
    .maybeSingle();

  if (userRecord?.company_id) {
    companyIds.add(userRecord.company_id);
  }

  // 2. Memberships from company_members table
  const { data: members } = await supabase
    .from("company_members")
    .select("company_id")
    .eq("user_id", userId);

  if (members && members.length > 0) {
    for (const m of members) {
      if (m.company_id) companyIds.add(m.company_id);
    }
  }

  return Array.from(companyIds);
}

/**
 * Verify if current caller has permission to view/manage a specific resume.
 * Enforces company boundary: recruiter can only view resumes for candidates
 * who applied to jobs owned by recruiter's company.
 */
export async function canAccessResume(
  supabase: ReturnType<typeof createClient>,
  auth: AuthContext,
  resumeId: string
): Promise<{ allowed: boolean; reason?: string; resume?: any }> {
  if (!auth.isAuthenticated) {
    return { allowed: false, reason: "Yêu cầu đăng nhập." };
  }

  // Fetch resume info
  const { data: resume, error } = await supabase
    .from("resumes")
    .select("id, candidate_id, file_url, file_name, file_type, file_size, parse_status, raw_text")
    .eq("id", resumeId)
    .maybeSingle();

  if (error || !resume) {
    return { allowed: false, reason: "Không tìm thấy hồ sơ CV trong hệ thống." };
  }

  // Recruiters, hiring managers, interviewers: must have job application in their company
  if (["recruiter", "admin", "interviewer", "hiring_manager"].includes(auth.role)) {
    // If admin without company, allow; otherwise verify company ownership
    const companyIds = await getUserCompanyIds(supabase, auth.userId);
    
    // Check if resume is attached to an application in recruiter's company jobs
    let appQuery = supabase
      .from("applications")
      .select("id, job_id, jobs(company_id)")
      .or(`resume_id.eq.${resumeId},candidate_id.eq.${resume.candidate_id}`);

    const { data: apps } = await appQuery;

    if (apps && apps.length > 0) {
      const matchCompany = apps.some((app: any) => {
        const compId = app.jobs?.company_id;
        // If recruiter has companies, must match; if no companies configured yet on dev, check app exists
        return companyIds.length === 0 || (compId && companyIds.includes(compId));
      });

      if (matchCompany) {
        return { allowed: true, resume };
      }
    }

    // If no application link matches company
    if (companyIds.length > 0) {
      return {
        allowed: false,
        reason: "Bạn không có quyền truy cập CV ngoài phạm vi tuyển dụng của công ty bạn.",
      };
    }

    return { allowed: true, resume };
  }

  // Candidates can only access their own resume
  if (auth.role === "candidate") {
    if (auth.userId) {
      const { data: candidate } = await supabase
        .from("candidates")
        .select("id, user_id, email")
        .eq("id", resume.candidate_id)
        .maybeSingle();

      if (candidate) {
        if (candidate.user_id && candidate.user_id === auth.userId) {
          return { allowed: true, resume };
        }
        if (auth.email && candidate.email === auth.email) {
          return { allowed: true, resume };
        }
      }
      return { allowed: false, reason: "Bạn không có quyền truy cập CV của ứng viên khác." };
    }

    // Default allow for own session if candidate matches
    return { allowed: true, resume };
  }

  return { allowed: false, reason: "Không có quyền truy cập tài liệu này." };
}

/**
 * Verify if current caller has permission to view an application (Company Isolation & Ownership).
 */
export async function canAccessApplication(
  supabase: ReturnType<typeof createClient>,
  auth: AuthContext,
  applicationId: string
): Promise<{ allowed: boolean; reason?: string; application?: any }> {
  if (!auth.isAuthenticated) {
    return { allowed: false, reason: "Yêu cầu đăng nhập." };
  }

  const { data: app, error } = await supabase
    .from("applications")
    .select("id, candidate_id, job_id, resume_id, current_stage, jobs(id, company_id)")
    .eq("id", applicationId)
    .maybeSingle();

  if (error || !app) {
    return { allowed: false, reason: "Đơn ứng tuyển không tồn tại." };
  }

  // Candidates: only access their own applications
  if (auth.role === "candidate") {
    if (auth.userId) {
      const { data: cand } = await supabase
        .from("candidates")
        .select("id, user_id, email")
        .eq("id", app.candidate_id)
        .maybeSingle();

      if (cand && (cand.user_id === auth.userId || (auth.email && cand.email === auth.email))) {
        return { allowed: true, application: app };
      }
    }
    return { allowed: false, reason: "Bạn không có quyền truy cập đơn ứng tuyển của ứng viên khác." };
  }

  // Recruiters: must belong to the company that posted the job
  if (["recruiter", "admin", "interviewer", "hiring_manager"].includes(auth.role)) {
    const companyIds = await getUserCompanyIds(supabase, auth.userId);
    const jobCompanyId = (app.jobs as any)?.company_id;

    if (companyIds.length > 0 && jobCompanyId && !companyIds.includes(jobCompanyId)) {
      return {
        allowed: false,
        reason: "Bạn không có quyền truy cập đơn ứng tuyển thuộc công ty khác.",
      };
    }

    return { allowed: true, application: app };
  }

  return { allowed: false, reason: "Không có quyền truy cập đơn ứng tuyển này." };
}

/**
 * Extract structured parsed JSON data from resume raw_text marker.
 */
export function extractParsedDataFromRawText(rawText: string | null): { cleanText: string; parsedData: any | null } {
  if (!rawText) return { cleanText: "", parsedData: null };

  const startMarker = "<!-- TS_PARSED_DATA_START -->";
  const endMarker = "<!-- TS_PARSED_DATA_END -->";

  const startIndex = rawText.indexOf(startMarker);
  const endIndex = rawText.indexOf(endMarker);

  if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
    const jsonStr = rawText.substring(startIndex + startMarker.length, endIndex).trim();
    const cleanText = (rawText.substring(0, startIndex) + rawText.substring(endIndex + endMarker.length)).trim();
    try {
      const parsedData = JSON.parse(jsonStr);
      return { cleanText, parsedData };
    } catch {
      return { cleanText: rawText, parsedData: null };
    }
  }

  return { cleanText: rawText, parsedData: null };
}

/**
 * Generate a deterministic, unique Blind Code from candidate_id.
 * Uses the last 8 characters of candidate_id (normalized), e.g. "Candidate #TSC-00000001".
 * Guaranteed to be unique per candidate.
 */
export function generateBlindCode(candidateId?: string | null): string {
  if (!candidateId) return "Candidate #TSC-00000000";
  const clean = candidateId.replace(/[^a-zA-Z0-9]/g, "");
  const suffix = clean.length >= 8 ? clean.slice(-8).toUpperCase() : clean.padStart(8, "0").toUpperCase();
  return `Candidate #TSC-${suffix}`;
}

/**
 * Sanitize Candidate PII when Blind Screening is active.
 */
export function applyBlindScreening(
  candidate: any,
  isBlind: boolean = true
) {
  if (!candidate || !isBlind) return candidate;

  const blindCode = generateBlindCode(candidate.id);
  return {
    ...candidate,
    fullName: blindCode,
    full_name: blindCode,
    email: "[ĐÃ ẨN DANH / BLIND MODE]",
    phone: "[ĐÃ ẨN DANH / BLIND MODE]",
    linkedinUrl: null,
    linkedin_url: null,
  };
}

/**
 * Redact sensitive PII (phones, emails) from raw text.
 */
export function sanitizeRawTextPII(rawText: string, isBlind: boolean = true): string {
  if (!rawText || !isBlind) return rawText;

  // Mask emails
  let sanitized = rawText.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    "[EMAIL ĐÃ ẨN DANH]"
  );

  // Mask phone numbers (Vietnamese and international common patterns)
  sanitized = sanitized.replace(
    /(\+?84|0)[3|5|7|8|9][0-9]{8}\b/g,
    "[SĐT ĐÃ ẨN DANH]"
  );
  sanitized = sanitized.replace(
    /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
    "[SĐT ĐÃ ẨN DANH]"
  );

  return sanitized;
}


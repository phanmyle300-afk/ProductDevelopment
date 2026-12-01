import { NextRequest, NextResponse } from "next/server";
import { verifyServerSession } from "@/lib/auth-guard";

export async function GET(req: NextRequest) {
  try {
    const { supabase, auth } = await verifyServerSession(req);
    if (!auth.isAuthenticated || !auth.userId) {
      return NextResponse.json({ error: "Yêu cầu đăng nhập.", notifications: [] }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { error: `Lỗi nạp thông báo: ${error.message}`, notifications: [] },
        { status: 500 }
      );
    }

    return NextResponse.json({ notifications: data || [] });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Lỗi hệ thống khi nạp thông báo", notifications: [] },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { supabase, auth } = await verifyServerSession(req);
    if (!auth.isAuthenticated || !auth.userId) {
      return NextResponse.json({ error: "Yêu cầu đăng nhập." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { notificationId, markAll } = body;

    let query = supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", auth.userId);

    if (!markAll && notificationId) {
      query = query.eq("id", notificationId);
    }

    const { error } = await query;

    if (error) {
      return NextResponse.json(
        { error: `Không thể cập nhật trạng thái thông báo: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Lỗi cập nhật thông báo" },
      { status: 500 }
    );
  }
}

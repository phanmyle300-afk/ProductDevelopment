export type UserRole =
  | "candidate"
  | "recruiter"
  | "admin"
  | "hiring_manager"
  | "interviewer"
  | "read_only";

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  companyName?: string;
  jobTitle?: string;
  token?: string;
}

const AUTH_STORAGE_KEY = "talentscout_user_session";
const AUTH_COOKIE_NAME = "ts_role";

export function getRoleRedirectPath(role: UserRole): string {
  switch (role) {
    case "candidate":
      return "/candidate/jobs";
    case "recruiter":
    case "admin":
    case "hiring_manager":
    case "read_only":
      return "/dashboard";
    case "interviewer":
      return "/kanban";
    default:
      return "/login";
  }
}

export function saveUserSession(session: UserSession): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    // Set cookie for middleware access (7 days expiry)
    const maxAge = 60 * 60 * 24 * 7;
    document.cookie = `${AUTH_COOKIE_NAME}=${session.role}; path=/; max-age=${maxAge}; SameSite=Lax`;
    document.cookie = `ts_auth=true; path=/; max-age=${maxAge}; SameSite=Lax`;
  } catch (e) {
    console.error("Lỗi lưu phiên đăng nhập:", e);
  }
}

export function getUserSession(): UserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function clearUserSession(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    document.cookie = `${AUTH_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    document.cookie = `ts_auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  } catch (e) {
    console.error("Lỗi xóa phiên đăng nhập:", e);
  }
}


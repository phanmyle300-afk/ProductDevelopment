import {
  ActionQueueItem,
  Application,
  ApplicationNoteItem,
  Candidate,
  CandidateMatchItem,
  InterviewFeedbackItem,
  InterviewFeedbackPayload,
  Job,
  JobAIAnalysis,
  JobApplicant,
  KanbanCardItem,
  MatchResultDetail,
  NotificationItem,
  ParsedProfile,
  RecruiterDecisionPayload,
  ResumeUploadResult,
  ScreenJobSummary,
  StageHistoryItem,
  StageTransitionPayload,
  User,
  AnalyticsFilters,
  AnalyticsOverview,
  FunnelAnalytics,
  StageDurationsData,
  ScoreDistributionData,
  SourceAnalyticsData,
  MissingSkillsData,
  ParsingStatsData,
  RecruiterOverrideData,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

class ApiClient {
  private token: string | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("talentscout_token");
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== "undefined") {
      localStorage.setItem("talentscout_token", token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("talentscout_token");
    }
  }

  getToken(): string | null {
    if (!this.token && typeof window !== "undefined") {
      this.token = localStorage.getItem("talentscout_token");
    }
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || `HTTP Error ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; role: string; user_id: string }> {
    const data = await this.request<{ access_token: string; role: string; user_id: string }>("/auth/json-login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    this.setToken(data.access_token);
    return data;
  }

  async getMe(): Promise<User> {
    return this.request<User>("/auth/me");
  }

  // Health
  async getHealth(): Promise<{ status: string; environment: string; database: string }> {
    return this.request("/health");
  }

  // Jobs
  async getJobs(params?: {
    q?: string;
    status?: string;
    department?: string;
    employment_type?: string;
    sort_by?: string;
    sort_order?: string;
    page?: number;
    page_size?: number;
  }): Promise<{ total_count: number; page: number; page_size: number; total_pages: number; items: Job[] }> {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.status) query.set("status", params.status);
    if (params?.department) query.set("department", params.department);
    if (params?.employment_type) query.set("employment_type", params.employment_type);
    if (params?.sort_by) query.set("sort_by", params.sort_by);
    if (params?.sort_order) query.set("sort_order", params.sort_order);
    if (params?.page) query.set("page", params.page.toString());
    if (params?.page_size) query.set("page_size", params.page_size.toString());

    const qs = query.toString() ? `?${query.toString()}` : "";
    return this.request<{ total_count: number; page: number; page_size: number; total_pages: number; items: Job[] }>(
      `/jobs${qs}`
    );
  }

  async getJob(id: string): Promise<Job> {
    return this.request<Job>(`/jobs/${id}`);
  }

  async createJob(payload: Partial<Job>): Promise<Job> {
    return this.request<Job>("/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async updateJob(id: string, payload: Partial<Job>): Promise<Job> {
    return this.request<Job>(`/jobs/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async updateJobStatus(id: string, status: string): Promise<Job> {
    return this.request<Job>(`/jobs/${id}/status?status=${status}`, {
      method: "PATCH",
    });
  }

  async deleteJob(id: string): Promise<void> {
    return this.request<void>(`/jobs/${id}`, {
      method: "DELETE",
    });
  }

  async getJobApplicants(
    jobId: string,
    params?: { stage?: string; blind_mode?: boolean; sort_by?: string }
  ): Promise<JobApplicant[]> {
    const query = new URLSearchParams();
    if (params?.stage) query.set("stage", params.stage);
    if (params?.blind_mode !== undefined) query.set("blind_mode", params.blind_mode.toString());
    if (params?.sort_by) query.set("sort_by", params.sort_by);

    const qs = query.toString() ? `?${query.toString()}` : "";
    return this.request<JobApplicant[]>(`/jobs/${jobId}/applicants${qs}`);
  }

  async analyzeJD(jd_text: string): Promise<JobAIAnalysis> {
    return this.request<JobAIAnalysis>("/jobs/analyze-jd", {
      method: "POST",
      body: JSON.stringify({ jd_text }),
    });
  }

  // Resumes Upload & Ingestion
  async uploadResume(file: File, jobId?: string): Promise<ResumeUploadResult> {
    const formData = new FormData();
    formData.append("file", file);
    if (jobId) {
      formData.append("job_id", jobId);
    }

    const headers: Record<string, string> = {};
    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}/resumes/upload`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Upload failed: ${res.statusText}`);
    }

    return res.json();
  }

  async uploadResumesBatch(files: File[], jobId?: string): Promise<{ total_uploaded: number; items: ResumeUploadResult[] }> {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    if (jobId) {
      formData.append("job_id", jobId);
    }

    const headers: Record<string, string> = {};
    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}/resumes/upload-batch`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Batch upload failed: ${res.statusText}`);
    }

    return res.json();
  }

  // Candidates
  async getCandidates(params?: { q?: string; parse_status?: string; blind_mode?: boolean }): Promise<Candidate[]> {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.parse_status) query.set("parse_status", params.parse_status);
    query.set("blind_mode", params?.blind_mode !== undefined ? params.blind_mode.toString() : "true");

    return this.request<Candidate[]>(`/candidates?${query.toString()}`);
  }

  async getCandidate(id: string): Promise<Candidate> {
    return this.request<Candidate>(`/candidates/${id}?blind_mode=false`);
  }

  async updateCandidate(id: string, payload: Partial<Candidate>): Promise<Candidate> {
    return this.request<Candidate>(`/candidates/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async exportCandidateProfile(id: string): Promise<any> {
    return this.request<any>(`/candidates/${id}/export`);
  }

  // Applications & Parsed Profile
  async getApplications(): Promise<Application[]> {
    return this.request<Application[]>("/applications/all");
  }

  async getApplicationParsedProfile(applicationId: string): Promise<ParsedProfile> {
    return this.request<ParsedProfile>(`/applications/${applicationId}/parsed-profile`);
  }

  async updateStage(appId: string, stage: string, notes?: string): Promise<Application> {
    return this.request<Application>(`/applications/${appId}/stage`, {
      method: "PUT",
      body: JSON.stringify({ stage, notes }),
    });
  }

  // AI Screening Engine & Recruiter Decision
  async screenJobCandidates(
    jobId: string,
    payload?: { candidate_ids?: string[]; force_rescreen?: boolean }
  ): Promise<ScreenJobSummary> {
    return this.request<ScreenJobSummary>(`/jobs/${jobId}/screen`, {
      method: "POST",
      body: JSON.stringify(payload || {}),
    });
  }

  async getJobMatches(
    jobId: string,
    params?: {
      min_score?: number;
      max_score?: number;
      recommendation?: string;
      stage?: string;
      skill?: string;
      hard_filter_passed?: boolean;
      limit?: number;
      offset?: number;
    }
  ): Promise<CandidateMatchItem[]> {
    const query = new URLSearchParams();
    if (params?.min_score !== undefined) query.set("min_score", params.min_score.toString());
    if (params?.max_score !== undefined) query.set("max_score", params.max_score.toString());
    if (params?.recommendation) query.set("recommendation", params.recommendation);
    if (params?.stage) query.set("stage", params.stage);
    if (params?.skill) query.set("skill", params.skill);
    if (params?.hard_filter_passed !== undefined) query.set("hard_filter_passed", params.hard_filter_passed.toString());
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.offset) query.set("offset", params.offset.toString());

    return this.request<CandidateMatchItem[]>(`/jobs/${jobId}/matches?${query.toString()}`);
  }

  async getApplicationMatchResult(applicationId: string): Promise<MatchResultDetail> {
    return this.request<MatchResultDetail>(`/applications/${applicationId}/match-result`);
  }

  async submitRecruiterDecision(
    applicationId: string,
    payload: RecruiterDecisionPayload
  ): Promise<{ application_id: string; stage: string; recruiter_decision: string; override_reason: string; decided_at: string; message: string }> {
    return this.request(`/applications/${applicationId}/recruiter-decision`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  // =========================================================================
  // Recruiter Pipeline & ATS Workflows
  // =========================================================================

  async getKanbanCards(params?: { job_id?: string; stage?: string; tag?: string }): Promise<KanbanCardItem[]> {
    const query = new URLSearchParams();
    if (params?.job_id) query.set("job_id", params.job_id);
    if (params?.stage) query.set("stage", params.stage);
    if (params?.tag) query.set("tag", params.tag);
    return this.request<KanbanCardItem[]>(`/pipeline/kanban?${query.toString()}`);
  }

  async transitionStage(
    applicationId: string,
    payload: StageTransitionPayload
  ): Promise<{ application_id: string; from_stage?: string; to_stage: string; actor_name: string; actor_role: string; reason: string; timestamp: string; message: string }> {
    return this.request(`/pipeline/applications/${applicationId}/transition`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async getApplicationHistory(applicationId: string): Promise<StageHistoryItem[]> {
    return this.request<StageHistoryItem[]>(`/pipeline/applications/${applicationId}/history`);
  }

  async assignInterviewer(
    applicationId: string,
    payload: { interviewer_id: string; interviewer_name: string }
  ): Promise<any> {
    return this.request(`/pipeline/applications/${applicationId}/assign-interviewer`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  async submitInterviewFeedback(
    applicationId: string,
    payload: InterviewFeedbackPayload
  ): Promise<InterviewFeedbackItem> {
    return this.request<InterviewFeedbackItem>(`/pipeline/applications/${applicationId}/feedbacks`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async getInterviewFeedbacks(applicationId: string): Promise<InterviewFeedbackItem[]> {
    return this.request<InterviewFeedbackItem[]>(`/pipeline/applications/${applicationId}/feedbacks`);
  }

  async approveOffer(
    applicationId: string,
    payload?: { salary?: number; currency?: string; start_date?: string; notes?: string }
  ): Promise<any> {
    return this.request(`/pipeline/applications/${applicationId}/offer-approval`, {
      method: "POST",
      body: JSON.stringify(payload || {}),
    });
  }

  async addApplicationNote(applicationId: string, content: string): Promise<ApplicationNoteItem> {
    return this.request<ApplicationNoteItem>(`/pipeline/applications/${applicationId}/notes`, {
      method: "POST",
      body: JSON.stringify({ content }),
    });
  }

  async getApplicationNotes(applicationId: string): Promise<ApplicationNoteItem[]> {
    return this.request<ApplicationNoteItem[]>(`/pipeline/applications/${applicationId}/notes`);
  }

  async updateApplicationTags(applicationId: string, tags: string[]): Promise<any> {
    return this.request(`/pipeline/applications/${applicationId}/tags`, {
      method: "PUT",
      body: JSON.stringify({ tags }),
    });
  }

  async getActionQueue(): Promise<ActionQueueItem[]> {
    return this.request<ActionQueueItem[]>("/pipeline/queue");
  }

  async getNotifications(): Promise<NotificationItem[]> {
    return this.request<NotificationItem[]>("/pipeline/notifications");
  }

  async markNotificationRead(id: string): Promise<any> {
    return this.request(`/pipeline/notifications/${id}/read`, {
      method: "PATCH",
    });
  }

  // ==========================================
  // Recruitment Analytics Endpoints
  // ==========================================

  private buildAnalyticsQuery(filters?: AnalyticsFilters): string {
    if (!filters) return "";
    const params = new URLSearchParams();
    if (filters.job_id) params.set("job_id", filters.job_id);
    if (filters.department) params.set("department", filters.department);
    if (filters.date_from) params.set("date_from", filters.date_from);
    if (filters.date_to) params.set("date_to", filters.date_to);
    if (filters.source) params.set("source", filters.source);
    const q = params.toString();
    return q ? `?${q}` : "";
  }

  async getAnalyticsOverview(filters?: AnalyticsFilters): Promise<AnalyticsOverview> {
    return this.request<AnalyticsOverview>(`/analytics/overview${this.buildAnalyticsQuery(filters)}`);
  }

  async getAnalyticsFunnel(filters?: AnalyticsFilters): Promise<FunnelAnalytics> {
    return this.request<FunnelAnalytics>(`/analytics/funnel${this.buildAnalyticsQuery(filters)}`);
  }

  async getAnalyticsStageDurations(filters?: AnalyticsFilters): Promise<StageDurationsData> {
    return this.request<StageDurationsData>(`/analytics/stage-durations${this.buildAnalyticsQuery(filters)}`);
  }

  async getAnalyticsScoreDistribution(filters?: AnalyticsFilters): Promise<ScoreDistributionData> {
    return this.request<ScoreDistributionData>(`/analytics/score-distribution${this.buildAnalyticsQuery(filters)}`);
  }

  async getAnalyticsSources(filters?: AnalyticsFilters): Promise<SourceAnalyticsData> {
    return this.request<SourceAnalyticsData>(`/analytics/sources${this.buildAnalyticsQuery(filters)}`);
  }

  async getAnalyticsTopMissingSkills(filters?: AnalyticsFilters, limit: number = 10): Promise<MissingSkillsData> {
    const baseQ = this.buildAnalyticsQuery(filters);
    const prefix = baseQ ? `${baseQ}&limit=${limit}` : `?limit=${limit}`;
    return this.request<MissingSkillsData>(`/analytics/top-missing-skills${prefix}`);
  }

  async getAnalyticsParsingStats(): Promise<ParsingStatsData> {
    return this.request<ParsingStatsData>("/analytics/parsing-stats");
  }

  async getAnalyticsRecruiterOverrides(filters?: AnalyticsFilters): Promise<RecruiterOverrideData> {
    return this.request<RecruiterOverrideData>(`/analytics/recruiter-overrides${this.buildAnalyticsQuery(filters)}`);
  }

  async downloadAnalyticsCsv(filters?: AnalyticsFilters): Promise<void> {
    const headers: Record<string, string> = {};
    const token = this.getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/analytics/export/csv${this.buildAnalyticsQuery(filters)}`, {
      method: "GET",
      headers,
    });
    if (!res.ok) throw new Error("Xuất dữ liệu CSV thất bại.");

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `talentscout_analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  async downloadAnalyticsExcel(filters?: AnalyticsFilters): Promise<void> {
    const headers: Record<string, string> = {};
    const token = this.getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/analytics/export/excel${this.buildAnalyticsQuery(filters)}`, {
      method: "GET",
      headers,
    });
    if (!res.ok) throw new Error("Xuất dữ liệu Excel thất bại.");

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `talentscout_recruitment_analytics_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
}

export const api = new ApiClient();




export type UserRole = "admin" | "recruiter" | "hiring_manager";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export type JobStatus = "draft" | "open" | "active" | "paused" | "closed";

export interface JobSkill {
  id?: string;
  skill_name: string;
  is_required: boolean;
  category?: string;
  min_years?: number;
}

export interface JobRequirement {
  id?: string;
  requirement_type: string;
  content: string;
  is_mandatory: boolean;
  min_value?: number;
  max_value?: number;
}

export interface JobAIAnalysis {
  model: string;
  prompt_version: string;
  analyzed_at: string;
  suggested_title?: string;
  suggested_department?: string;
  employment_type?: string;
  location_requirements?: string;
  min_experience_years?: number;
  education_requirements?: string[];
  certifications?: string[];
  required_skills?: string[];
  preferred_skills?: string[];
  summary?: string;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location?: string;
  employment_type?: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  status: JobStatus;
  description: string;
  mandatory_skills: string[];
  preferred_skills: string[];
  min_experience_years: number;
  min_education_level: string;
  skills?: JobSkill[];
  requirements?: JobRequirement[];
  ai_analysis?: JobAIAnalysis;
  applicants_count?: number;
  created_at: string;
  updated_at?: string;
}

export interface JobApplicant {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  email?: string;
  blind_identifier: string;
  stage: ApplicationStage | string;
  overall_score?: number;
  penalty_applied: boolean;
  component_scores?: ComponentScores;
  applied_at: string;
  recruiter_notes?: string;
}

export type ApplicationStage = "applied" | "screened" | "interview" | "offer" | "hired" | "rejected";

export interface ComponentScores {
  skills: number;
  experience: number;
  education: number;
  semantic: number;
}

export interface XAIReport {
  candidate_id: string;
  blind_identifier: string;
  executive_summary: string;
  strengths: Array<{
    claim: string;
    evidence: string;
    relevance_to_jd: string;
  }>;
  skill_gaps: Array<{
    missing_skill: string;
    impact_severity: string;
    mitigation_notes: string;
  }>;
  suggested_interview_questions: Array<{
    topic: string;
    question: string;
    expected_indicators: string;
  }>;
  recommendation: "interview" | "consider" | "hold";
  confidence_score: number;
}

export interface EvidenceSkill {
  name: string;
  category?: string;
  confidence: number;
  evidence: string;
}

export interface WorkExperienceItem {
  company: string;
  title: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
  description?: string;
  skills?: string[];
}

export interface EducationItem {
  institution: string;
  degree?: string;
  field_of_study?: string;
  start_year?: number;
  end_year?: number;
  gpa?: string;
}

export interface CertificationItem {
  name: string;
  issuer?: string;
  year?: number;
}

export interface LanguageItem {
  language: string;
  proficiency?: string;
}

export interface ProjectItem {
  name: string;
  role?: string;
  description?: string;
  technologies?: string[];
  url?: string;
}

export interface ParsedProfile {
  contact_info: {
    full_name: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin_url?: string;
    portfolio_url?: string;
    github_url?: string;
  };
  summary?: string;
  total_experience_years?: number;
  work_experience: WorkExperienceItem[];
  education: EducationItem[];
  skills: EvidenceSkill[];
  certifications: CertificationItem[];
  languages: LanguageItem[];
  projects: ProjectItem[];
  metadata: {
    parsed_at: string;
    parser_version: string;
    file_type: string;
    language_detected?: string;
    raw_character_count?: number;
  };
}

export interface Candidate {
  id: string;
  full_name?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  github_url?: string;
  summary?: string;
  blind_identifier: string;
  total_experience_years: number;
  skills: (string | EvidenceSkill)[];
  education: EducationItem[];
  work_history: WorkExperienceItem[];
  certifications?: CertificationItem[];
  languages?: LanguageItem[];
  projects?: ProjectItem[];
  parsed_profile?: ParsedProfile;
  parse_status: "uploaded" | "parsing" | "parsed" | "failed";
  parse_error?: string;
  file_name?: string;
  file_type?: string;
  file_size?: number;
  raw_resume_url?: string;
  created_at: string;
  updated_at?: string;
}

export interface ResumeUploadResult {
  candidate_id: string;
  application_id?: string;
  file_name: string;
  file_url: string;
  file_size: number;
  parse_status: string;
  task_id?: string;
  message: string;
}

export interface Application {
  id: string;
  candidate_id: string;
  job_id: string;
  stage: ApplicationStage;
  overall_score?: number;
  penalty_applied: boolean;
  component_scores?: ComponentScores;
  xai_report?: XAIReport;
  parsed_profile?: ParsedProfile;
  recruiter_notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface CandidateMatchItem {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  email?: string;
  phone?: string;
  stage: string;
  overall_score: number;
  recommendation: "strong_match" | "shortlist" | "review" | "low_match" | string;
  matched_required_skills: string[];
  missing_required_skills: string[];
  matched_preferred_skills: string[];
  semantic_similarity: number;
  experience_assessment?: string;
  explanation?: string;
  risks: string[];
  hard_filter_passed: boolean;
  recruiter_decision?: string;
  override_reason?: string;
  screened_at?: string;
}

export interface MatchResultDetail {
  application_id: string;
  candidate_id: string;
  job_id: string;
  overall_score: number;
  recommendation: "strong_match" | "shortlist" | "review" | "low_match" | string;
  matched_required_skills: string[];
  missing_required_skills: string[];
  matched_preferred_skills: string[];
  experience_assessment?: string;
  semantic_similarity: number;
  evidence: Array<{
    skill?: string;
    type?: string;
    quote: string;
    confidence?: number;
  }>;
  explanation?: string;
  risks: string[];
  hard_filter_passed: boolean;
  hard_filter_details?: Array<{
    filter_name: string;
    passed: boolean;
    required_value: any;
    actual_value: any;
    details: string;
  }>;
  component_scores?: {
    required_skills: number;
    relevant_experience: number;
    semantic_similarity: number;
    education_certifications: number;
    preferred_skills: number;
    penalty_applied: boolean;
    weights: {
      required_skills: number;
      relevant_experience: number;
      semantic_similarity: number;
      education_certifications: number;
      preferred_skills: number;
    };
  };
  model_version?: string;
  prompt_version?: string;
  timestamp?: string;
  recruiter_decision?: string;
  override_reason?: string;
  stage: string;
  decided_at?: string;
}

export interface ScreenJobSummary {
  job_id: string;
  total_screened: number;
  strong_matches: number;
  shortlists: number;
  reviews: number;
  low_matches: number;
  matches: CandidateMatchItem[];
}

export interface RecruiterDecisionPayload {
  decision: "shortlist" | "interview" | "reject" | "offer" | "hold" | string;
  reason: string;
}

export interface StageTransitionPayload {
  to_stage: string;
  reason: string;
  notes?: string;
}

export interface StageHistoryItem {
  id: string;
  application_id: string;
  from_stage?: string;
  to_stage: string;
  actor_name: string;
  actor_role: string;
  reason: string;
  notes?: string;
  created_at: string;
}

export interface InterviewFeedbackItem {
  id: string;
  application_id: string;
  interviewer_id?: string;
  interviewer_name: string;
  rating: number;
  recommendation: "strong_hire" | "hire" | "no_hire" | "strong_no_hire" | string;
  notes: string;
  technical_score?: number;
  cultural_score?: number;
  strengths?: string;
  weaknesses?: string;
  created_at: string;
}

export interface InterviewFeedbackPayload {
  rating: number;
  recommendation: "strong_hire" | "hire" | "no_hire" | "strong_no_hire" | string;
  notes: string;
  technical_score?: number;
  cultural_score?: number;
  strengths?: string;
  weaknesses?: string;
}

export interface ApplicationNoteItem {
  id: string;
  application_id: string;
  author_id?: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface KanbanCardItem {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  job_id: string;
  job_title: string;
  stage: string;
  overall_score?: number;
  recommendation?: string;
  matched_skills_count: number;
  missing_skills_count: number;
  tags: string[];
  assigned_interviewer_id?: string;
  assigned_interviewer_name?: string;
  offer_approved: boolean;
  updated_at: string;
}

export interface ActionQueueItem {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  job_id: string;
  job_title: string;
  stage: string;
  required_action: string;
  assigned_interviewer_name?: string;
  overall_score?: number;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

// ==========================================
// Recruitment Analytics & Reporting Types
// ==========================================

export interface AnalyticsFilters {
  job_id?: string;
  department?: string;
  date_from?: string;
  date_to?: string;
  source?: string;
  time_range?: "7d" | "30d" | "90d" | "1y" | "all";
}

export interface AnalyticsOverview {
  total_candidates: number;
  total_applications: number;
  active_jobs: number;
  cv_parse_success_rate: number;
  avg_screening_score: number;
  total_hired: number;
  overall_hire_rate: number;
  avg_time_to_hire_days: number;
  recruiter_override_rate: number;
  generated_at: string;
}

export interface FunnelStageItem {
  stage: string;
  display_name: string;
  candidate_count: number;
  conversion_from_prev_pct: number;
  conversion_from_total_pct: number;
  dropoff_count: number;
}

export interface FunnelAnalytics {
  funnel: FunnelStageItem[];
  terminal_stages: {
    rejected: number;
    withdrawn: number;
  };
  overall_conversion_rate: number;
}

export interface StageDurationItem {
  stage: string;
  display_name: string;
  avg_duration_days: number;
  avg_duration_hours: number;
  median_duration_days: number;
  sample_count: number;
}

export interface TimeToHireMetrics {
  avg_days: number;
  median_days: number;
  min_days: number;
  max_days: number;
  total_hired_sample: number;
}

export interface StageDurationsData {
  stages: StageDurationItem[];
  time_to_hire: TimeToHireMetrics;
}

export interface ScoreBucketItem {
  bucket: string;
  label: string;
  count: number;
  percentage: number;
}

export interface ScoreDistributionData {
  buckets: ScoreBucketItem[];
  total_evaluated: number;
  avg_score: number;
  median_score: number;
  min_score: number;
  max_score: number;
  recommendation_breakdown: Record<string, number>;
}

export interface SourceMetricItem {
  source: string;
  applications_count: number;
  hired_count: number;
  conversion_rate: number;
  avg_screening_score: number;
}

export interface SourceAnalyticsData {
  sources: SourceMetricItem[];
  total_sources: number;
}

export interface MissingSkillItem {
  skill: string;
  missing_count: number;
  percentage_missing: number;
  category?: string;
  impact: "high" | "medium" | "low";
}

export interface MissingSkillsData {
  job_title?: string;
  top_skills: MissingSkillItem[];
  total_applications_evaluated: number;
}

export interface ParsingStatsData {
  total_resumes: number;
  parsed_count: number;
  failed_count: number;
  parsing_count: number;
  uploaded_count: number;
  success_rate: number;
  common_error_types: Record<string, number>;
}

export interface RecruiterOverrideData {
  total_screened: number;
  total_overrides: number;
  override_rate: number;
  positive_overrides: number;
  negative_overrides: number;
  override_reasons_breakdown: Record<string, number>;
}




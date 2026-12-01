/**
 * TalentScout Deterministic Real Skill Matcher
 * Zero-Hallucination, Evidence-Backed, Strict Boundary Rules
 */

export interface SkillCriterion {
  name: string;
  is_required: boolean;
  category?: string;
  min_years?: number;
}

export interface MatchedSkillItem {
  skill_name: string;
  is_required: boolean;
  category?: string;
  found: boolean;
  matched_as: string | null;
  rule_used: "exact_match" | "alias_match" | "none";
  evidence: string | null;
  confidence: number;
}

export interface SkillMatchResultSnapshot {
  application_id: string;
  resume_id: string;
  job_id: string;
  matching_version: string;
  matched_at: string;
  skills_score: number; // Percentage of required skills met (0-100)
  total_required: number;
  matched_required_count: number;
  total_preferred: number;
  matched_preferred_count: number;
  required_matches: MatchedSkillItem[];
  preferred_matches: MatchedSkillItem[];
  all_matches: MatchedSkillItem[];
  criteria_snapshot: {
    required_skills: string[];
    preferred_skills: string[];
  };
  disclaimer: string;
}

// Canonical Technical Skill Aliases Dictionary
const CANONICAL_ALIASES: Record<string, string[]> = {
  // Languages
  python: ["python3", "python 3", "py3", "cpython"],
  javascript: ["js", "ecmascript", "es6", "es6+", "es2015", "es2020"],
  typescript: ["ts"],
  golang: ["go", "golang"],
  "c#": ["csharp", "c sharp", ".net c#"],
  "c++": ["cpp", "c plus plus"],
  java: ["core java", "java 8", "java 11", "java 17", "java 21"],
  php: ["php7", "php8"],
  ruby: ["ruby on rails", "rails"],
  rust: ["rust-lang"],

  // Frameworks & Libraries
  fastapi: ["fast-api", "fast api"],
  django: ["django rest framework", "drf"],
  flask: ["flask framework"],
  react: ["reactjs", "react.js", "react js"],
  nextjs: ["next.js", "next js", "next"],
  vue: ["vuejs", "vue.js", "vue 3", "vue 2"],
  angular: ["angularjs", "angular 2+"],
  express: ["express.js", "expressjs"],
  nest: ["nestjs", "nest.js"],
  spring: ["spring boot", "springboot", "spring framework"],
  laravel: ["laravel framework"],
  dotnet: [".net", ".net core", "asp.net", "asp.net core", "dotnet core"],

  // Databases & Vector Search
  postgresql: ["postgres", "psql", "postgre", "postgresql db"],
  mysql: ["my-sql"],
  mongodb: ["mongo", "documentdb"],
  redis: ["redis cache", "redis in-memory"],
  pgvector: ["pg-vector", "postgres vector", "vector extension"],
  qdrant: ["qdrant vector db"],
  elasticsearch: ["elastic search", "elk", "elastic"],

  // DevOps & Cloud
  docker: ["docker container", "dockerfile", "containerization", "docker compose", "docker-compose"],
  kubernetes: ["k8s", "kube", "k8s cluster"],
  aws: ["amazon web services", "amazon aws"],
  gcp: ["google cloud platform", "google cloud"],
  azure: ["microsoft azure", "ms azure"],
  terraform: ["iac", "terraform iac"],
  cicd: ["ci/cd", "continuous integration", "github actions", "gitlab ci", "jenkins"],
  git: ["github", "gitlab", "bitbucket", "version control"],
  linux: ["ubuntu", "debian", "centos", "redhat", "unix", "bash"],

  // Architecture & APIs
  "rest api": ["restful api", "rest", "restful", "restful web services"],
  graphql: ["gql"],
  grpc: ["protobuf", "protocol buffers"],
  microservices: ["microservice architecture", "micro-services"],
  celery: ["celery worker", "distributed task queue"],
  rabbitmq: ["rabbit-mq", "rabbit mq", "message broker"],
  kafka: ["apache kafka"],
};

/**
 * Normalizes a skill string: lowercase, NFKD normalization, collapse spaces, remove surrounding punctuation.
 */
export function normalizeSkill(skill: string): string {
  if (!skill) return "";
  return skill
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s+#.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Resolves a skill to its canonical name if an alias exists.
 */
export function resolveCanonicalSkill(skill: string, dbAliasesMap?: Record<string, string>): string {
  const norm = normalizeSkill(skill);

  // 1. Check custom DB aliases map first
  if (dbAliasesMap && dbAliasesMap[norm]) {
    return normalizeSkill(dbAliasesMap[norm]);
  }

  // 2. Direct key in CANONICAL_ALIASES
  if (CANONICAL_ALIASES[norm]) {
    return norm;
  }

  // 3. Reverse lookup in CANONICAL_ALIASES
  for (const [canonical, aliases] of Object.entries(CANONICAL_ALIASES)) {
    if (aliases.some((alias) => normalizeSkill(alias) === norm)) {
      return canonical;
    }
  }

  return norm;
}

/**
 * Extracts a contextual evidence snippet from raw text around a target term.
 */
export function extractEvidenceFromRawText(rawText: string, targetTerm: string): string | null {
  if (!rawText || !targetTerm) return null;

  // Escape special regex characters in targetTerm
  const escaped = targetTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(?:^|[^a-zA-Z0-9])(${escaped})(?:$|[^a-zA-Z0-9])`, "i");
  const match = regex.exec(rawText);

  if (!match) return null;

  const matchIdx = match.index;
  const snippetStart = Math.max(0, matchIdx - 70);
  const snippetEnd = Math.min(rawText.length, matchIdx + targetTerm.length + 90);

  let snippet = rawText.substring(snippetStart, snippetEnd).trim();

  // Clean snippet newlines
  snippet = snippet.replace(/\r?\n|\r/g, " ").replace(/\s+/g, " ");

  const prefix = snippetStart > 0 ? "..." : "";
  const suffix = snippetEnd < rawText.length ? "..." : "";

  return `${prefix}${snippet}${suffix}`;
}

/**
 * Executes zero-hallucination deterministic skill matching between CV and Job criteria.
 */
export function performSkillMatch(params: {
  applicationId: string;
  resumeId: string;
  jobId: string;
  jobCriteria: SkillCriterion[];
  candidateSkills: Array<{ name: string; evidence?: string | null; confidence?: number }>;
  rawCvText?: string;
  dbAliases?: Record<string, string>;
}): SkillMatchResultSnapshot {
  const {
    applicationId,
    resumeId,
    jobId,
    jobCriteria,
    candidateSkills = [],
    rawCvText = "",
    dbAliases = {},
  } = params;

  // Build lookup index of parsed candidate skills
  const parsedSkillMap = new Map<string, { originalName: string; evidence: string | null; confidence: number }>();

  for (const cs of candidateSkills) {
    if (!cs || !cs.name) continue;
    const norm = normalizeSkill(cs.name);
    const canonical = resolveCanonicalSkill(norm, dbAliases);

    parsedSkillMap.set(norm, {
      originalName: cs.name,
      evidence: cs.evidence || null,
      confidence: cs.confidence || 0.9,
    });

    if (canonical !== norm) {
      if (!parsedSkillMap.has(canonical)) {
        parsedSkillMap.set(canonical, {
          originalName: cs.name,
          evidence: cs.evidence || null,
          confidence: cs.confidence || 0.85,
        });
      }
    }
  }

  const allMatches: MatchedSkillItem[] = [];

  for (const criterion of jobCriteria) {
    const rawTargetName = criterion.name.trim();
    const normTarget = normalizeSkill(rawTargetName);
    const canonicalTarget = resolveCanonicalSkill(normTarget, dbAliases);

    let found = false;
    let matchedAs: string | null = null;
    let ruleUsed: "exact_match" | "alias_match" | "none" = "none";
    let evidence: string | null = null;
    let confidence = 0;

    // 1. Direct Exact Match with parsed candidate skills
    if (parsedSkillMap.has(normTarget)) {
      const match = parsedSkillMap.get(normTarget)!;
      found = true;
      matchedAs = match.originalName;
      ruleUsed = normalizeSkill(match.originalName) === normTarget ? "exact_match" : "alias_match";
      evidence = match.evidence || extractEvidenceFromRawText(rawCvText, match.originalName);
      confidence = match.confidence || 0.95;
    }
    // 2. Canonical / Alias Match with parsed candidate skills
    else if (parsedSkillMap.has(canonicalTarget)) {
      const match = parsedSkillMap.get(canonicalTarget)!;
      found = true;
      matchedAs = match.originalName;
      ruleUsed = "alias_match";
      evidence = match.evidence || extractEvidenceFromRawText(rawCvText, match.originalName);
      confidence = match.confidence || 0.88;
    }
    // 3. Fallback: Search in raw CV text with word boundaries
    else if (rawCvText) {
      // Check direct target
      const directSnippet = extractEvidenceFromRawText(rawCvText, rawTargetName);
      if (directSnippet) {
        found = true;
        matchedAs = rawTargetName;
        ruleUsed = "exact_match";
        evidence = directSnippet;
        confidence = 0.85;
      } else {
        // Check aliases
        const aliases = CANONICAL_ALIASES[canonicalTarget] || [];
        for (const alias of aliases) {
          const aliasSnippet = extractEvidenceFromRawText(rawCvText, alias);
          if (aliasSnippet) {
            found = true;
            matchedAs = alias;
            ruleUsed = "alias_match";
            evidence = aliasSnippet;
            confidence = 0.8;
            break;
          }
        }
      }
    }

    allMatches.push({
      skill_name: rawTargetName,
      is_required: criterion.is_required,
      category: criterion.category,
      found,
      matched_as: matchedAs,
      rule_used: ruleUsed,
      evidence: evidence,
      confidence: found ? confidence : 0,
    });
  }

  const requiredMatches = allMatches.filter((m) => m.is_required);
  const preferredMatches = allMatches.filter((m) => !m.is_required);

  const matchedRequiredCount = requiredMatches.filter((m) => m.found).length;
  const totalRequired = requiredMatches.length;

  const matchedPreferredCount = preferredMatches.filter((m) => m.found).length;
  const totalPreferred = preferredMatches.length;

  // Calculate skills score (0 to 100). If no required skills set, 100%.
  const skillsScore = totalRequired > 0 ? Math.round((matchedRequiredCount / totalRequired) * 100) : 100;

  return {
    application_id: applicationId,
    resume_id: resumeId,
    job_id: jobId,
    matching_version: "v1.0-deterministic",
    matched_at: new Date().toISOString(),
    skills_score: skillsScore,
    total_required: totalRequired,
    matched_required_count: matchedRequiredCount,
    total_preferred: totalPreferred,
    matched_preferred_count: matchedPreferredCount,
    required_matches: requiredMatches,
    preferred_matches: preferredMatches,
    all_matches: allMatches,
    criteria_snapshot: {
      required_skills: requiredMatches.map((m) => m.skill_name),
      preferred_skills: preferredMatches.map((m) => m.skill_name),
    },
    disclaimer:
      "Đây là kết quả so khớp kỹ năng thực tế giữa CV và tiêu chí tuyển dụng. Chưa phải đánh giá tổng thể và không tự động thay đổi trạng thái tuyển dụng của ứng viên.",
  };
}

const CANONICAL_DISPLAY_NAMES: Record<string, string> = {
  python: "Python",
  javascript: "JavaScript",
  typescript: "TypeScript",
  golang: "Golang",
  "c#": "C#",
  "c++": "C++",
  java: "Java",
  php: "PHP",
  ruby: "Ruby",
  rust: "Rust",
  fastapi: "FastAPI",
  django: "Django",
  flask: "Flask",
  react: "React",
  nextjs: "Next.js",
  vue: "Vue.js",
  angular: "Angular",
  express: "Express.js",
  nest: "NestJS",
  spring: "Spring Boot",
  laravel: "Laravel",
  dotnet: ".NET",
  postgresql: "PostgreSQL",
  mysql: "MySQL",
  mongodb: "MongoDB",
  redis: "Redis",
  pgvector: "pgvector",
  qdrant: "Qdrant",
  elasticsearch: "Elasticsearch",
  docker: "Docker",
  kubernetes: "Kubernetes",
  aws: "AWS",
  gcp: "GCP",
  azure: "Azure",
  terraform: "Terraform",
  cicd: "CI/CD",
  git: "Git",
  linux: "Linux",
  "rest api": "REST API",
  graphql: "GraphQL",
  grpc: "gRPC",
  microservices: "Microservices",
  celery: "Celery",
  rabbitmq: "RabbitMQ",
  kafka: "Kafka",
};

/**
 * Deterministically extracts canonical skills mentioned in a JD or text block.
 * Zero-hallucination: only returns skills explicitly found in the input text.
 */
export function extractSkillsFromText(rawText: string): string[] {
  if (!rawText || !rawText.trim()) return [];

  const found: string[] = [];
  for (const [canonical, aliases] of Object.entries(CANONICAL_ALIASES)) {
    const candidatesToMatch = [canonical, ...aliases];
    const matched = candidatesToMatch.some(
      (term) => extractEvidenceFromRawText(rawText, term) !== null
    );
    if (matched) {
      found.push(CANONICAL_DISPLAY_NAMES[canonical] || canonical);
    }
  }
  return found;
}

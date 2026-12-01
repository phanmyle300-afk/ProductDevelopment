import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeSkill,
  resolveCanonicalSkill,
  extractEvidenceFromRawText,
  extractSkillsFromText,
  performSkillMatch,
} from "../src/lib/skill-matcher.ts";

test("normalizeSkill & resolveCanonicalSkill resolve aliases deterministically", () => {
  assert.equal(normalizeSkill("React.JS "), "react.js");
  assert.equal(resolveCanonicalSkill("reactjs"), "react");
  assert.equal(resolveCanonicalSkill("k8s"), "kubernetes");
  assert.equal(resolveCanonicalSkill("Postgres"), "postgresql");
  assert.equal(resolveCanonicalSkill("custom-alias", { "custom-alias": "FastAPI" }), "fastapi");
});

test("extractEvidenceFromRawText returns direct CV quote without hallucination", () => {
  const cvText = "Built REST APIs using FastAPI and Docker Compose for production microservices.";
  const evidence = extractEvidenceFromRawText(cvText, "FastAPI");
  assert.ok(evidence && evidence.includes("FastAPI"));
  assert.equal(extractEvidenceFromRawText(cvText, "Rust"), null);
});

test("extractSkillsFromText extracts only skills explicitly present in JD text", () => {
  const jd = "Tuyển Senior Engineer thành thạo Python, FastAPI, ReactJS và PostgreSQL.";
  const skills = extractSkillsFromText(jd);
  assert.ok(skills.includes("Python"));
  assert.ok(skills.includes("FastAPI"));
  assert.ok(skills.includes("React"));
  assert.ok(skills.includes("PostgreSQL"));
  assert.ok(!skills.includes("Ruby"));
});

test("performSkillMatch computes exact score, synonym match, and missing skill warnings", () => {
  const result = performSkillMatch({
    applicationId: "app-1",
    resumeId: "res-1",
    jobId: "job-1",
    rawCvText: "Kinh nghiệm 3 năm phát triển giao diện ReactJS và quản trị cơ sở dữ liệu Postgres.",
    candidateSkills: [{ name: "ReactJS" }],
    jobCriteria: [
      { name: "React", is_required: true },
      { name: "PostgreSQL", is_required: true },
      { name: "Docker", is_required: true },
      { name: "Redis", is_required: false },
    ],
  });

  assert.equal(result.total_required, 3);
  assert.equal(result.matched_required_count, 2);
  assert.equal(result.skills_score, 67);
  assert.equal(result.total_preferred, 1);
  assert.equal(result.matched_preferred_count, 0);

  const postgresMatch = result.required_matches.find((m) => m.skill_name === "PostgreSQL");
  assert.ok(postgresMatch?.found);
  assert.equal(postgresMatch?.rule_used, "alias_match");
  assert.ok(postgresMatch?.evidence?.includes("Postgres"));

  const dockerMatch = result.required_matches.find((m) => m.skill_name === "Docker");
  assert.equal(dockerMatch?.found, false);
  assert.equal(dockerMatch?.evidence, null);
});

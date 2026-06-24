import { z } from "zod";

// ── Sub-schemas ─────────────────────────────────────────────────────────────

const ExperienceEntry = z.object({
  company: z.string(),
  role: z.string(),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
});

const EducationEntry = z.object({
  institution: z.string(),
  degree: z.string().nullable().optional(),
  field: z.string().nullable().optional(),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  gpa: z.string().nullable().optional(),
});

const ProjectEntry = z.object({
  name: z.string(),
  description: z.string().nullable().optional(),
  technologies: z.array(z.string()).optional().default([]),
});

// ── Root schema ──────────────────────────────────────────────────────────────

export const resumeSchema = z.object({
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  linkedin: z.string().nullable().optional(),
  github: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  skills: z.array(z.string()).default([]),
  experience: z.array(ExperienceEntry).default([]),
  education: z.array(EducationEntry).default([]),
  certifications: z.array(z.string()).optional().default([]),
  languages: z.array(z.string()).optional().default([]),
  projects: z.array(ProjectEntry).optional().default([]),
});

/**
 * Validate extracted resume JSON.
 * @param {object} data - Raw object from LLM
 * @returns {{ success: boolean, data?: object, errors?: string[] }}
 */
export function validate(data) {
  const result = resumeSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.errors.map(
    (e) => `[${e.path.join(".")}] ${e.message}`
  );
  return { success: false, errors };
}

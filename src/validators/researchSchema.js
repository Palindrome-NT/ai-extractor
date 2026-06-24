import { z } from "zod";

const AuthorSchema = z.object({
  name: z.string(),
  affiliation: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
});

const SectionSchema = z.object({
  heading: z.string(),
  summary: z.string(),
});

export const researchSchema = z.object({
  title: z.string().nullable(),
  authors: z.array(AuthorSchema).default([]),
  abstract: z.string().nullable().optional(),
  keywords: z.array(z.string()).default([]),
  publication_date: z.string().nullable().optional(),
  journal_or_conference: z.string().nullable().optional(),
  doi: z.string().nullable().optional(),
  volume: z.string().nullable().optional(),
  issue: z.string().nullable().optional(),
  pages: z.string().nullable().optional(),
  sections: z.array(SectionSchema).default([]),
  methodology: z.string().nullable().optional(),
  results_summary: z.string().nullable().optional(),
  conclusion: z.string().nullable().optional(),
  references_count: z.number().nullable().optional(),
  funding: z.string().nullable().optional(),
});

/**
 * Validate extracted research paper JSON.
 * @param {object} data
 * @returns {{ success: boolean, data?: object, errors?: string[] }}
 */
export function validate(data) {
  const result = researchSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.errors.map(
    (e) => `[${e.path.join(".")}] ${e.message}`
  );
  return { success: false, errors };
}

import { z } from 'zod'

export const createAnalysisSchema = z.object({
  projectRequest: z
    .string({ required_error: 'Project request is required' })
    .min(20, 'Project request must be at least 20 characters')
    .max(5000, 'Project request must not exceed 5000 characters')
    .trim(),
})

export const updateAnalysisSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string().optional(),
        question: z.string().optional(),
        priority: z.string().optional(),
        relatedRequirement: z.string().optional(),
        sourceItemId: z.string().optional(),
        sourceType: z.string().optional(),
        evidence: z.string().optional(),
        why: z.string().optional(),
      })
    )
    .optional(),
  briefEditor: z
    .object({
      title: z.string().optional(),
      overview: z.string().optional(),
      confirmedScope: z.array(z.any()).optional(),
      deliverables: z.array(z.any()).optional(),
      constraints: z.string().optional(),
      missingInfo: z.array(z.any()).optional(),
      questions: z.array(z.any()).optional(),
    })
    .optional(),
}).strict()

export const objectIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid analysis ID'),
})

export const paginationQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  search: z
    .string()
    .trim()
    .max(200, 'Search term must not exceed 200 characters')
    .optional(),
})

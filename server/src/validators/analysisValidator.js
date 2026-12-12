import { z } from 'zod'

export const createAnalysisSchema = z.object({
  projectRequest: z
    .string({ required_error: 'Project request is required' })
    .min(20, 'Project request must be at least 20 characters')
    .max(5000, 'Project request must not exceed 5000 characters')
    .trim(),
})

export const updateAnalysisSchema = z.object({
  functionalRequirements: z
    .array(
      z.object({
        id: z.string().optional(),
        requirement: z.string().optional(),
        priority: z.string().optional(),
        evidence: z.string().optional(),
        status: z.string().optional(),
      })
    )
    .optional(),
  nonFunctionalRequirements: z
    .array(
      z.object({
        id: z.string().optional(),
        category: z.string().optional(),
        description: z.string().optional(),
        evidence: z.string().optional(),
        status: z.string().optional(),
        priority: z.string().optional(),
      })
    )
    .optional(),
  userStories: z
    .array(
      z.object({
        id: z.string().optional(),
        story: z.string().optional(),
        priority: z.string().optional(),
        evidence: z.string().optional(),
        relatedRequirementIds: z.array(z.string()).optional(),
      })
    )
    .optional(),
  acceptanceCriteria: z
    .array(
      z.object({
        id: z.string().optional(),
        relatedRequirementId: z.string().optional(),
        given: z.string().optional(),
        when: z.string().optional(),
        then: z.string().optional(),
        verificationStatus: z.string().optional(),
        evidence: z.string().optional(),
      })
    )
    .optional(),
  moscow: z
    .object({
      must: z.array(z.object({
        id: z.string().optional(),
        requirementId: z.string().optional(),
        requirement: z.string().optional(),
        category: z.string().optional(),
        reason: z.string().optional(),
      })).optional(),
      should: z.array(z.object({
        id: z.string().optional(),
        requirementId: z.string().optional(),
        requirement: z.string().optional(),
        category: z.string().optional(),
        reason: z.string().optional(),
      })).optional(),
      could: z.array(z.object({
        id: z.string().optional(),
        requirementId: z.string().optional(),
        requirement: z.string().optional(),
        category: z.string().optional(),
        reason: z.string().optional(),
      })).optional(),
      wont: z.array(z.object({
        id: z.string().optional(),
        requirementId: z.string().optional(),
        requirement: z.string().optional(),
        category: z.string().optional(),
        reason: z.string().optional(),
      })).optional(),
    })
    .optional(),
  risksAndClarifications: z
    .array(
      z.object({
        id: z.string().optional(),
        type: z.string().optional(),
        description: z.string().optional(),
        impact: z.string().optional(),
        likelihood: z.string().optional(),
        evidence: z.string().optional(),
        question: z.string().optional(),
        status: z.string().optional(),
      })
    )
    .optional(),
  briefSections: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().optional(),
        content: z.string().optional(),
      })
    )
    .optional(),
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

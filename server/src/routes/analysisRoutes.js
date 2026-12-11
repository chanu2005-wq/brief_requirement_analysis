import { Router } from 'express'

import {
  getAllAnalyses,
  getAnalysisById,
  updateAnalysis,
  deleteAnalysis,
} from '../controllers/analysisController.js'
import { validate } from '../middleware/validate.js'
import {
  updateAnalysisSchema,
  objectIdParamSchema,
  paginationQuerySchema,
} from '../validators/analysisValidator.js'

export const analysisRoutes = Router()

analysisRoutes.get(
  '/',
  validate(paginationQuerySchema, 'query'),
  getAllAnalyses
)

analysisRoutes.get(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  getAnalysisById
)

analysisRoutes.patch(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  validate(updateAnalysisSchema, 'body'),
  updateAnalysis
)

analysisRoutes.delete(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  deleteAnalysis
)

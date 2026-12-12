/**
 * Analysis controller.
 * HTTP concerns only: parse input, call service, send response.
 */

import {
  createAnalysis as svcCreateAnalysis,
  getAllAnalyses as svcGetAllAnalyses,
  getAnalysisById as svcGetAnalysisById,
  updateAnalysis as svcUpdateAnalysis,
  deleteAnalysis as svcDeleteAnalysis,
} from '../services/analysisService.js'

export const createAnalysis = async (req, res, next) => {
  try {
    const { projectRequest } = req.body
    const config = req.app.locals.config
    const analysis = await svcCreateAnalysis(projectRequest, {
      geminiApiKey: config.geminiApiKey,
      geminiModel: config.geminiModel,
    })
    res.status(201).json({
      success: true,
      message: 'Analysis created successfully',
      data: analysis,
    })
  } catch (err) {
    next(err)
  }
}

export const getAllAnalyses = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20))
    const search =
      typeof req.query.search === 'string' ? req.query.search : ''
    const result = await svcGetAllAnalyses(page, limit, search)
    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    next(err)
  }
}

export const getAnalysisById = async (req, res, next) => {
  try {
    const { id } = req.params
    const analysis = await svcGetAnalysisById(id)
    if (!analysis) {
      const err = new Error('Analysis not found')
      err.statusCode = 404
      err.code = 'NOT_FOUND'
      return next(err)
    }
    res.status(200).json({
      success: true,
      data: analysis,
    })
  } catch (err) {
    next(err)
  }
}

export const updateAnalysis = async (req, res, next) => {
  try {
    const { id } = req.params
    const analysis = await svcUpdateAnalysis(id, req.body)
    if (!analysis) {
      const err = new Error('Analysis not found')
      err.statusCode = 404
      err.code = 'NOT_FOUND'
      return next(err)
    }
    res.status(200).json({
      success: true,
      message: 'Analysis updated successfully',
      data: analysis,
    })
  } catch (err) {
    next(err)
  }
}

export const deleteAnalysis = async (req, res, next) => {
  try {
    const { id } = req.params
    const deleted = await svcDeleteAnalysis(id)
    if (!deleted) {
      const err = new Error('Analysis not found')
      err.statusCode = 404
      err.code = 'NOT_FOUND'
      return next(err)
    }
    res.status(200).json({
      success: true,
      message: 'Analysis deleted successfully',
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Analysis service.
 *
 * Orchestrates analysis creation: delegates AI analysis to GeminiService,
 * then persists the result to MongoDB. All database operations for analyses
 * live here. The deterministic demo logic has been replaced by a real Gemini
 * integration; the previous keyword-based `analyzeRequest` is retained below
 * only as a reference implementation and is no longer invoked.
 */

import Analysis from '../models/Analysis.js'
import { GeminiService } from './geminiService.js'

// Gemini service is lazily initialised on first use so the server can start
// even if GEMINI_API_KEY is not yet configured (it will fail at request time
// with a clear error instead of crashing startup).
let geminiService = null

const getGeminiService = ({ geminiApiKey, geminiModel }) => {
  if (!geminiService) {
    geminiService = new GeminiService({ apiKey: geminiApiKey, model: geminiModel })
  }
  return geminiService
}

/**
 * For testing only: replace the internal Gemini service with a mock.
 */
export const _setGeminiServiceForTesting = (mockService) => {
  geminiService = mockService
}

/**
 * Legacy deterministic analysis (reference only — not used).
 * Kept on disk so the previous implementation can be reviewed or restored.
 */
export const analyzeRequestDemo = (requestText) => {
  const text = requestText || ''
  const lower = text.toLowerCase()
  const splitSentences = (t) =>
    t.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean)
  const sentences = splitSentences(text)

  const summary =
    text.length > 200 ? `${text.slice(0, 200)}…` : text || 'No request text provided.'

  const FUNCTIONAL_KEYWORDS = [
    'form', 'login', 'sign up', 'register', 'contact', 'search', 'filter',
    'payment', 'checkout', 'upload', 'download', 'profile', 'dashboard',
    'notify', 'email', 'message', 'chat', 'book', 'schedule', 'calendar',
    'report', 'export', 'import', 'sync', 'share', 'print', 'save', 'delete',
    'create', 'edit', 'update', 'view', 'display', 'show', 'list',
  ]
  const NF_KEYWORDS = [
    'fast', 'quick', 'asap', 'soon', 'secure', 'private', 'responsive',
    'mobile', 'modern', 'professional', 'scalable', 'reliable', 'accessible',
    'performance', 'usability', 'compatible',
  ]

  const evidenceQuote = (t, l, snippet) => {
    const idx = l.indexOf(snippet.toLowerCase())
    if (idx === -1) return snippet
    const start = Math.max(0, idx - 20)
    const end = Math.min(t.length, idx + snippet.length + 20)
    return t.slice(start, end).trim()
  }

  const functionalRequirements = sentences
    .filter((s) => FUNCTIONAL_KEYWORDS.some((k) => s.toLowerCase().includes(k)))
    .slice(0, 6)
    .map((s, i) => ({
      id: `fr-${i + 1}`,
      requirement: s.charAt(0).toUpperCase() + s.slice(1),
      evidence: evidenceQuote(text, lower, s),
      status: 'confirmed',
    }))

  const nonFunctionalRequirements = sentences
    .filter((s) => NF_KEYWORDS.some((k) => s.toLowerCase().includes(k)))
    .slice(0, 5)
    .map((s, i) => ({
      id: `nfr-${i + 1}`,
      requirement: s.charAt(0).toUpperCase() + s.slice(1),
      evidence: evidenceQuote(text, lower, s),
      status: 'unclear',
    }))

  const userStories = [
    {
      id: 'us-1',
      story: 'As a user, I want to submit my requirements so that I can get a structured analysis.',
      evidence: evidenceQuote(text, lower, 'request') || 'the user request',
      priority: 'High',
    },
    {
      id: 'us-2',
      story: 'As a stakeholder, I want to review confirmed requirements so that I can approve the scope.',
      evidence: 'confirmed requirements in source text',
      priority: 'Medium',
    },
  ]

  const acceptanceCriteria = functionalRequirements.map((fr, i) => ({
    id: `ac-${i + 1}`,
    criterion: `The system shall: ${fr.requirement}`,
    evidence: fr.evidence,
    linkedUserStory: 'us-1',
    status: fr.status,
  }))

  const moscow = {
    must: functionalRequirements
      .filter((fr) => fr.status === 'confirmed')
      .slice(0, 3)
      .map((fr) => fr.requirement),
    should: nonFunctionalRequirements
      .filter((nfr) => nfr.status === 'unclear')
      .slice(0, 3)
      .map((nfr) => nfr.requirement),
    could: userStories.map((us) => us.story),
    wont: [],
  }

  const risksAndClarifications = [
    {
      id: 'rc-1',
      type: 'clarification',
      question: 'What is the expected delivery timeline?',
      relatedRequirement: 'Delivery urgency',
      priority: 'High',
      status: 'to-be-confirmed',
    },
    {
      id: 'rc-2',
      type: 'risk',
      risk: 'Vague terms (e.g., "modern", "ASAP") may lead to scope creep.',
      severity: 'Medium',
      status: 'to-be-confirmed',
    },
  ]

  const briefSections = [
    { id: 's1', title: 'Project Overview', content: summary },
    {
      id: 's2',
      title: 'Confirmed Scope',
      content:
        functionalRequirements.length > 0
          ? functionalRequirements.map((fr) => `• ${fr.requirement}`).join('\n')
          : 'No confirmed requirements identified. To be confirmed.',
    },
    {
      id: 's3',
      title: 'Deliverables',
      content:
        functionalRequirements.length > 0
          ? functionalRequirements.map((fr) => `• ${fr.requirement}`).join('\n')
          : 'To be confirmed.',
    },
    {
      id: 's4',
      title: 'Constraints & Responsibilities',
      content:
        nonFunctionalRequirements.length > 0
          ? nonFunctionalRequirements.map((nfr) => `• ${nfr.requirement}`).join('\n')
          : 'To be confirmed.',
    },
    {
      id: 's5',
      title: 'Missing Information (To be confirmed)',
      content:
        risksAndClarifications
          .filter((rc) => rc.status === 'to-be-confirmed')
          .map((rc) => `• ${rc.question || rc.risk}`)
          .join('\n') ||
        'No specific missing information identified.',
    },
    {
      id: 's6',
      title: 'Clarification Questions',
      content:
        risksAndClarifications
          .filter((rc) => rc.type === 'clarification')
          .map((rc) => `• ${rc.question}`)
          .join('\n') ||
        'No clarification questions generated.',
    },
  ]

  return {
    request: text,
    summary,
    functionalRequirements,
    nonFunctionalRequirements,
    userStories,
    acceptanceCriteria,
    moscow,
    risksAndClarifications,
    briefSections,
    _demo: true,
  }
}

/**
 * Create a new analysis: analyse via Gemini + persist to MongoDB.
 *
 * @param {string} projectRequest - Raw client requirement text.
 * @param {{ geminiApiKey: string, geminiModel: string }} geminiConfig - Gemini configuration.
 * @returns {Promise<Object>} The saved analysis document (plain JS object).
 */
export const createAnalysis = async (projectRequest, geminiConfig) => {
  const service = getGeminiService(geminiConfig)

  const analysisData = await service.analyzeRequest(projectRequest)

  const analysis = new Analysis({
    ...analysisData,
    id: `analysis-${Date.now()}`,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const saved = await analysis.save()
  return saved.toObject()
}

/**
 * Escape user input so it is matched as a literal string, not interpreted
 * as a regular expression. Prevents regex injection / unexpected matches.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Build a MongoDB filter for a case-insensitive literal search across the
 * request, summary and editable brief title. Returns an empty filter when the
 * term is blank so existing behaviour is unchanged.
 */
const buildSearchFilter = (search) => {
  const term = typeof search === 'string' ? search.trim() : ''
  if (!term) return {}

  const regex = new RegExp(escapeRegex(term), 'i')

  return {
    $or: [
      { request: regex },
      { summary: regex },
      { 'briefEditor.title': regex },
    ],
  }
}

/**
 * Get all analyses, newest first, with optional MongoDB-backed search and
 * pagination. Search runs before skip/limit so results are not limited to a
 * single page.
 */
export const getAllAnalyses = async (page = 1, limit = 20, search = '') => {
  const skip = (page - 1) * limit
  const filter = buildSearchFilter(search)

  const [items, total] = await Promise.all([
    Analysis.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Analysis.countDocuments(filter),
  ])
  return {
    items: items.map((item) => item.toObject ? item.toObject() : item),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}

/**
 * Get a single analysis by MongoDB ObjectId.
 */
export const getAnalysisById = async (id) => {
  const analysis = await Analysis.findById(id).lean()
  if (!analysis) return null
  return analysis.toObject ? analysis.toObject() : analysis
}

/**
 * Update an analysis. Only editable fields may be changed.
 *
 * Editable sections: functionalRequirements, nonFunctionalRequirements,
 * userStories, acceptanceCriteria, moscow, risksAndClarifications,
 * briefSections, questions, briefEditor.
 *
 * Saving one section never overwrites the other five.
 * questionsInitialized is set to true when questions are updated.
 */
export const updateAnalysis = async (id, updates) => {
  const allowedUpdates = {}
  const editableFields = [
    'functionalRequirements',
    'nonFunctionalRequirements',
    'userStories',
    'acceptanceCriteria',
    'moscow',
    'risksAndClarifications',
    'briefSections',
    'questions',
    'briefEditor',
  ]

  for (const field of editableFields) {
    if (updates[field] !== undefined) {
      allowedUpdates[field] = updates[field]
    }
  }

  if (updates.questions !== undefined) {
    allowedUpdates.questionsInitialized = true
  }

  const analysis = await Analysis.findByIdAndUpdate(
    id,
    { $set: { ...allowedUpdates, updatedAt: new Date() } },
    { new: true, runValidators: true }
  ).lean()

  if (!analysis) return null
  return analysis.toObject ? analysis.toObject() : analysis
}

/**
 * Delete an analysis by ID. Returns true if deleted.
 */
export const deleteAnalysis = async (id) => {
  const result = await Analysis.findByIdAndDelete(id)
  return result !== null
}

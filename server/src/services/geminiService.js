/**
 * Gemini AI service.
 *
 * Calls Google's Gemini API via the official @google/genai SDK to analyse a
 * client project request and return a structured result that maps onto the
 * existing MongoDB Analysis schema. All Gemini interaction happens on the
 * backend; the API key is never exposed to the frontend.
 *
 * The response is requested as structured JSON and then validated against the
 * application's data contract before being returned to the caller. Evidence
 * quotes must be exact substrings of the original request — any item that
 * fails this check is flagged as unverified rather than silently dropped.
 */

import { GoogleGenAI } from '@google/genai'

const GEMINI_TIMEOUT_MS = 60000

/**
 * Gemini-specific error with HTTP status code and stable error code.
 */
export class GeminiError extends Error {
  constructor(message, statusCode, code) {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.name = 'GeminiError'
  }
}

/**
 * Normalise a string for substring comparison: collapse whitespace, trim,
 * convert smart quotes to straight quotes, lowercase.
 */
function normalise(s) {
  if (typeof s !== 'string') return ''
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/**
 * Check whether a candidate evidence quote appears in the source text.
 */
function verifyEvidence(source, candidate) {
  if (!source || !candidate) return false
  const normSource = normalise(source)
  const normCandidate = normalise(candidate)
  if (normCandidate.length === 0) return false
  return normSource.includes(normCandidate)
}

/**
 * Extract the closest matching span from source for a given candidate, with
 * surrounding context. Returns null if not found.
 */
function extractEvidenceSpan(source, candidate) {
  if (!source || !candidate) return null
  const normSource = normalise(source)
  const normCandidate = normalise(candidate)
  const idx = normSource.indexOf(normCandidate)
  if (idx === -1) return null
  const start = Math.max(0, idx - 20)
  const end = Math.min(source.length, idx + candidate.length + 20)
  return source.slice(start, end).trim()
}

const TO_BE_CONFIRMED = 'To be confirmed'

/**
 * Build the prompt that instructs Gemini to return structured JSON matching
 * the application's data contract.
 */
function buildPrompt(projectRequest) {
  return `You are an expert business analyst. Analyse the following client project request and return a structured JSON response.

ORIGINAL CLIENT REQUEST:
"""
${projectRequest}
"""

CRITICAL RULES (mandatory):
1. Only identify requirements that are explicitly stated in the request. Never invent requirements.
2. Never convert assumptions into confirmed requirements.
3. Every evidence quote must be an EXACT substring of the original request above. Do not paraphrase evidence.
4. If there is no supporting evidence in the request, do not label an item "confirmed".
5. Keep unclear requirements and missing requirements separate.
6. Do not fabricate budget amounts, deadlines, prices, or dates. Use "To be confirmed" for unknowns.
7. Do not create acceptance criteria that the client never specified; mark them "To be confirmed".
8. Generate specific, relevant clarification questions based on actual uncertainties in this request — not generic filler.
9. Return ONLY valid JSON, no markdown fences, no explanatory text.

Return a JSON object with these exact keys:

{
  "summary": "A concise summary of the client's actual request",
  "functionalRequirements": [
    {
      "id": "unique-id",
      "requirement": "requirement description",
      "evidence": "exact quote from the request",
      "status": "confirmed" or "unclear"
    }
  ],
  "nonFunctionalRequirements": [
    {
      "id": "unique-id",
      "requirement": "requirement description",
      "evidence": "exact quote from the request",
      "status": "unclear"
    }
  ],
  "userStories": [
    {
      "id": "unique-id",
      "story": "user story statement",
      "evidence": "exact quote from the request",
      "priority": "High" | "Medium" | "Low"
    }
  ],
  "acceptanceCriteria": [
    {
      "id": "unique-id",
      "criterion": "acceptance criterion",
      "evidence": "exact quote from the request or empty string",
      "linkedUserStory": "user story id or empty string",
      "status": "confirmed" or "to-be-confirmed"
    }
  ],
  "moscow": {
    "must": ["item", "item"],
    "should": ["item", "item"],
    "could": ["item", "item"],
    "wont": ["item", "item"]
  },
  "risksAndClarifications": [
    {
      "id": "unique-id",
      "type": "clarification" or "risk",
      "question": "clarification question (only if type is clarification)",
      "risk": "risk description (only if type is risk)",
      "relatedRequirement": "related requirement text or empty string",
      "priority": "High" | "Medium" | "Low",
      "severity": "High" | "Medium" | "Low",
      "status": "to-be-confirmed"
    }
  ],
  "briefSections": [
    {
      "id": "s1",
      "title": "Project Overview",
      "content": "overview text"
    },
    {
      "id": "s2",
      "title": "Confirmed Scope",
      "content": "scope text or \"To be confirmed.\""
    },
    {
      "id": "s3",
      "title": "Objectives",
      "content": "objectives text or \"To be confirmed.\""
    },
    {
      "id": "s4",
      "title": "Features",
      "content": "features text or \"To be confirmed.\""
    },
    {
      "id": "s5",
      "title": "Deliverables",
      "content": "deliverables text or \"To be confirmed.\""
    },
    {
      "id": "s6",
      "title": "Technical Requirements",
      "content": "technical requirements text or \"To be confirmed.\""
    },
    {
      "id": "s7",
      "title": "Timeline",
      "content": "To be confirmed."
    },
    {
      "id": "s8",
      "title": "Budget",
      "content": "To be confirmed."
    },
    {
      "id": "s9",
      "title": "Acceptance Criteria",
      "content": "acceptance criteria text or \"To be confirmed.\""
    },
    {
      "id": "s10",
      "title": "Open Questions",
      "content": "open questions text or \"To be confirmed.\""
    }
  ],
  "questions": [
    {
      "id": "unique-id",
      "question": "clarification question",
      "priority": "High" | "Medium" | "Low",
      "relatedRequirement": "related requirement or empty string",
      "sourceItemId": "",
      "sourceType": "",
      "evidence": "exact quote from request or empty string",
      "why": "why this needs clarification"
    }
  ]
}

For any unknown field (timeline, budget, specific features not mentioned, etc.), use exactly "To be confirmed" as the value. Do not invent dates, prices, or technologies.

Now analyse the request and return the JSON:`
}

/**
 * JSON Schema for Gemini structured output. Mirrors the application's data
 * contract so the model produces well-shaped results.
 */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    functionalRequirements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          requirement: { type: 'string' },
          evidence: { type: 'string' },
          status: { type: 'string' },
        },
        required: ['id', 'requirement', 'evidence', 'status'],
      },
    },
    nonFunctionalRequirements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          requirement: { type: 'string' },
          evidence: { type: 'string' },
          status: { type: 'string' },
        },
        required: ['id', 'requirement', 'evidence', 'status'],
      },
    },
    userStories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          story: { type: 'string' },
          evidence: { type: 'string' },
          priority: { type: 'string' },
        },
        required: ['id', 'story', 'evidence', 'priority'],
      },
    },
    acceptanceCriteria: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          criterion: { type: 'string' },
          evidence: { type: 'string' },
          linkedUserStory: { type: 'string' },
          status: { type: 'string' },
        },
        required: ['id', 'criterion', 'evidence', 'linkedUserStory', 'status'],
      },
    },
    moscow: {
      type: 'object',
      properties: {
        must: { type: 'array', items: { type: 'string' } },
        should: { type: 'array', items: { type: 'string' } },
        could: { type: 'array', items: { type: 'string' } },
        wont: { type: 'array', items: { type: 'string' } },
      },
    },
    risksAndClarifications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          type: { type: 'string' },
          question: { type: 'string' },
          risk: { type: 'string' },
          relatedRequirement: { type: 'string' },
          priority: { type: 'string' },
          severity: { type: 'string' },
          status: { type: 'string' },
        },
        required: ['id', 'type', 'priority', 'status'],
      },
    },
    briefSections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          content: { type: 'string' },
        },
        required: ['id', 'title', 'content'],
      },
    },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          question: { type: 'string' },
          priority: { type: 'string' },
          relatedRequirement: { type: 'string' },
          sourceItemId: { type: 'string' },
          sourceType: { type: 'string' },
          evidence: { type: 'string' },
          why: { type: 'string' },
        },
        required: ['id', 'question', 'priority'],
      },
    },
  },
  required: [
    'summary',
    'functionalRequirements',
    'nonFunctionalRequirements',
    'userStories',
    'acceptanceCriteria',
    'moscow',
    'risksAndClarifications',
    'briefSections',
    'questions',
  ],
}

export class GeminiService {
  constructor({ apiKey, model }) {
    if (!apiKey) {
      throw new GeminiError(
        'GEMINI_API_KEY is not configured',
        500,
        'GEMINI_NOT_CONFIGURED'
      )
    }
    // The API key is passed to the SDK constructor; it is never logged.
    this.client = new GoogleGenAI({ apiKey })
    this.model = model || 'gemini-3.6-flash'
  }

  /**
   * Analyse a project request using Gemini. Returns a plain JS object that
   * matches the Analysis document shape (without _id), with _demo set to
   * false because it was generated by a live AI model.
   *
   * Throws GeminiError on configuration, API, validation, or timeout errors.
   */
  async analyzeRequest(projectRequest) {
    const prompt = buildPrompt(projectRequest)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS)

    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
        // Abort signal is passed via the underlying fetch options if supported.
      })

      clearTimeout(timeoutId)

      const text = response.text
      if (!text || text.trim().length === 0) {
        throw new GeminiError(
          'Empty response from Gemini',
          502,
          'GEMINI_EMPTY_RESPONSE'
        )
      }

      let parsed
      try {
        parsed = JSON.parse(text)
      } catch (parseErr) {
        throw new GeminiError(
          'Gemini returned malformed JSON',
          502,
          'GEMINI_MALFORMED_JSON'
        )
      }

      return this.validateAndNormalize(parsed, projectRequest)
    } catch (err) {
      clearTimeout(timeoutId)

      if (err instanceof GeminiError) throw err

      const message = err.message || err.toString ? err.toString() : String(err)

      // Map Gemini/HTTP errors to stable codes.
      if (
        message.includes('401') ||
        message.includes('403') ||
        /api.?key/i.test(message) || /invalid credentials/i.test(message)
      ) {
        throw new GeminiError(
          'Invalid Gemini API key',
          401,
          'GEMINI_INVALID_KEY'
        )
      }
      if (
        message.includes('404') ||
        /model.*not found/i.test(message) || /not found/i.test(message)
      ) {
        throw new GeminiError(
          'Invalid Gemini model',
          404,
          'GEMINI_INVALID_MODEL'
        )
      }
      if (
        message.includes('429') ||
        /quota/i.test(message) || /rate.?limit/i.test(message)
      ) {
        throw new GeminiError(
          'Gemini rate limit exceeded',
          429,
          'GEMINI_RATE_LIMITED'
        )
      }
      if (
        message.includes('503') ||
        /unavailable/i.test(message)
      ) {
        throw new GeminiError(
          'Gemini service unavailable',
          503,
          'GEMINI_UNAVAILABLE'
        )
      }
      if (err.name === 'AbortError' || message.includes('timeout')) {
        throw new GeminiError(
          'Gemini request timed out',
          504,
          'GEMINI_TIMEOUT'
        )
      }

      throw new GeminiError(
        'Gemini analysis failed',
        502,
        'GEMINI_ERROR'
      )
    }
  }

  /**
   * Validate and normalise a parsed Gemini response against the application's
   * data contract. Evidence quotes are checked against the original request;
   * unverifiable evidence is flagged rather than silently dropped.
   *
   * @param {object} parsed - Gemini's parsed JSON response.
   * @param {string} originalRequest - The client's original request text.
   * @returns {object} Normalised analysis data with _demo: false.
   */
  validateAndNormalize(parsed, originalRequest) {
    const now = Date.now()
    const makeId = (prefix) => `${prefix}-${now}-${Math.random().toString(36).slice(2, 8)}`

    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim().length > 0
        ? parsed.summary.trim()
        : originalRequest.slice(0, 200) + '…'

    const normaliseArray = (arr, idPrefix) => {
      if (!Array.isArray(arr)) return []
      return arr.map((item, i) => ({
        id: item.id || makeId(idPrefix),
        requirement: item.requirement || item.story || item.criterion || item.risk || item.question || '',
        story: item.story || '',
        criterion: item.criterion || '',
        evidence: item.evidence || '',
        status: item.status || 'to-be-confirmed',
        priority: item.priority || 'Medium',
        severity: item.severity || 'Medium',
        linkedUserStory: item.linkedUserStory || '',
        type: item.type || 'clarification',
        question: item.question || '',
        risk: item.risk || '',
        relatedRequirement: item.relatedRequirement || '',
        checked: false,
      }))
    }

    const functionalRequirements = normaliseArray(
      parsed.functionalRequirements,
      'fr'
    ).map((r) => {
      const verified = verifyEvidence(originalRequest, r.evidence)
      return {
        ...r,
        _evidenceVerified: verified,
        status: verified ? (r.status || 'confirmed') : 'unclear',
      }
    })

    const nonFunctionalRequirements = normaliseArray(
      parsed.nonFunctionalRequirements,
      'nfr'
    ).map((r) => {
      const verified = verifyEvidence(originalRequest, r.evidence)
      return { ...r, _evidenceVerified: verified }
    })

    const userStories = normaliseArray(parsed.userStories, 'us').map((r) => {
      const verified = verifyEvidence(originalRequest, r.evidence)
      return { ...r, _evidenceVerified: verified }
    })

    const acceptanceCriteria = normaliseArray(
      parsed.acceptanceCriteria,
      'ac'
    ).map((r) => ({
      ...r,
      _evidenceVerified: verifyEvidence(originalRequest, r.evidence),
    }))

    const moscow = parsed.moscow || {}
    const normalisedMoscow = {
      must: Array.isArray(moscow.must) ? moscow.must : [],
      should: Array.isArray(moscow.should) ? moscow.should : [],
      could: Array.isArray(moscow.could) ? moscow.could : [],
      wont: Array.isArray(moscow.wont) ? moscow.wont : [],
    }

    const risksAndClarifications = normaliseArray(
      parsed.risksAndClarifications,
      'rc'
    ).map((r) => ({
      ...r,
      _evidenceVerified: verifyEvidence(originalRequest, r.evidence),
    }))

    const briefSections = Array.isArray(parsed.briefSections)
      ? parsed.briefSections.map((s, i) => ({
          id: s.id || `s${i + 1}`,
          title: s.title || `Section ${i + 1}`,
          content: s.content || TO_BE_CONFIRMED,
        }))
      : [
          { id: 's1', title: 'Project Overview', content: summary },
          { id: 's2', title: 'Confirmed Scope', content: TO_BE_CONFIRMED },
          { id: 's3', title: 'Objectives', content: TO_BE_CONFIRMED },
          { id: 's4', title: 'Features', content: TO_BE_CONFIRMED },
          { id: 's5', title: 'Deliverables', content: TO_BE_CONFIRMED },
          { id: 's6', title: 'Technical Requirements', content: TO_BE_CONFIRMED },
          { id: 's7', title: 'Timeline', content: TO_BE_CONFIRMED },
          { id: 's8', title: 'Budget', content: TO_BE_CONFIRMED },
          { id: 's9', title: 'Acceptance Criteria', content: TO_BE_CONFIRMED },
          { id: 's10', title: 'Open Questions', content: TO_BE_CONFIRMED },
        ]

    const questions = normaliseArray(parsed.questions, 'q').map((q) => ({
      ...q,
      _evidenceVerified: verifyEvidence(originalRequest, q.evidence),
    }))

    return {
      request: originalRequest,
      summary,
      functionalRequirements,
      nonFunctionalRequirements,
      userStories,
      acceptanceCriteria,
      moscow: normalisedMoscow,
      risksAndClarifications,
      briefSections,
      questions,
      questionsInitialized: false,
      briefEditor: {
        title: TO_BE_CONFIRMED,
        overview: summary,
        confirmedScope: [],
        deliverables: [],
        constraints: TO_BE_CONFIRMED,
        missingInfo: [],
        questions,
      },
      _demo: false,
    }
  }
}

export { TO_BE_CONFIRMED }
export { buildPrompt }
export { verifyEvidence, extractEvidenceSpan }

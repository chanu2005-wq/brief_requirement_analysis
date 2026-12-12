import { assert } from 'chai'
import { describe, it, beforeEach, afterEach } from 'mocha'
import { GeminiService } from '../src/services/geminiService.js'

describe('GeminiService', () => {
  // Helper to create a service with mocked generateContent
  function makeService({ apiKey = 'test-key-123', model = 'gemini-3.6-flash' } = {}) {
    const svc = new GeminiService({ apiKey, model })
    return svc
  }

  it('throws GEMINI_NOT_CONFIGURED when no API key', () => {
    let err
    try {
      new GeminiService({ apiKey: '', model: 'gemini-3.6-flash' })
    } catch (e) {
      err = e
    }
    assert.ok(err, 'should throw')
    assert.strictEqual(err.code, 'GEMINI_NOT_CONFIGURED')
    assert.strictEqual(err.statusCode, 500)
  })

  it('uses default model when not provided', () => {
    const svc = new GeminiService({ apiKey: 'key', model: undefined })
    assert.strictEqual(svc.model, 'gemini-3.6-flash')
  })

  it('validates and normalizes a complete Gemini response', async () => {
    const svc = makeService()
    // Mock generateContent
    svc.client.models.generateContent = async () => ({
      text: JSON.stringify({
        summary: 'Client needs a website.',
        functionalRequirements: [
          {
            id: 'fr-1',
            requirement: 'Contact form',
            evidence: 'contact form',
            status: 'confirmed',
          },
        ],
        nonFunctionalRequirements: [],
        userStories: [],
        acceptanceCriteria: [],
        moscow: { must: [], should: [], could: [], wont: [] },
        risksAndClarifications: [],
        briefSections: [
          { id: 's1', title: 'Project Overview', content: 'Client needs a website.' },
        ],
        questions: [
          { id: 'q-1', question: 'What is the budget?', priority: 'High', evidence: '', why: 'Budget not specified' },
        ],
      }),
    })

    const result = await svc.analyzeRequest('I need a contact form for my website.')
    assert.strictEqual(result._demo, false)
    assert.strictEqual(result.request, 'I need a contact form for my website.')
    assert.strictEqual(result.functionalRequirements.length, 1)
    assert.strictEqual(result.functionalRequirements[0].requirement, 'Contact form')
    assert.strictEqual(result.functionalRequirements[0].evidence, 'contact form')
    // 'contact form' is a substring of 'I need a contact form for my website.'
    assert.strictEqual(result.functionalRequirements[0]._evidenceVerified, true)
  })

  it('flags unverifiable evidence as unclear', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => ({
      text: JSON.stringify({
        summary: 'Test.',
        functionalRequirements: [
          {
            id: 'fr-1',
            requirement: 'Flying cars',
            evidence: 'flying cars',
            status: 'confirmed',
          },
        ],
        nonFunctionalRequirements: [],
        userStories: [],
        acceptanceCriteria: [],
        moscow: { must: [], should: [], could: [], wont: [] },
        risksAndClarifications: [],
        briefSections: [],
        questions: [],
      }),
    })

    const result = await svc.analyzeRequest('I need a website.')
    // 'flying cars' is NOT in 'I need a website.'
    assert.strictEqual(result.functionalRequirements[0]._evidenceVerified, false)
    assert.strictEqual(result.functionalRequirements[0].status, 'unclear')
  })

  it('throws GEMINI_MALFORMED_JSON for invalid JSON', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => ({ text: 'not json {{{' })
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_MALFORMED_JSON')
      assert.strictEqual(err.statusCode, 502)
    }
  })

  it('throws GEMINI_EMPTY_RESPONSE for empty text', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => ({ text: '' })
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_EMPTY_RESPONSE')
      assert.strictEqual(err.statusCode, 502)
    }
  })

  it('maps 401/403 to GEMINI_INVALID_KEY', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      const err = new Error('API key invalid: 401')
      err.status = 401
      throw err
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_INVALID_KEY')
      assert.strictEqual(err.statusCode, 401)
    }
  })

  it('maps 429 to GEMINI_RATE_LIMITED', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      const err = new Error('Quota exceeded: 429')
      err.status = 429
      throw err
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_RATE_LIMITED')
      assert.strictEqual(err.statusCode, 429)
    }
  })

  it('maps 404 to GEMINI_INVALID_MODEL', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      const err = new Error('Model not found: 404')
      err.status = 404
      throw err
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_INVALID_MODEL')
      assert.strictEqual(err.statusCode, 404)
    }
  })

  it('maps 503 to GEMINI_UNAVAILABLE', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      const err = new Error('Service unavailable: 503')
      err.status = 503
      throw err
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_UNAVAILABLE')
      assert.strictEqual(err.statusCode, 503)
    }
  })

  it('maps timeout to GEMINI_TIMEOUT', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      const err = new Error('Request timed out')
      err.name = 'AbortError'
      throw err
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_TIMEOUT')
      assert.strictEqual(err.statusCode, 504)
    }
  })

  it('maps unknown error to GEMINI_ERROR', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      throw new Error('Something weird happened')
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_ERROR')
      assert.strictEqual(err.statusCode, 502)
    }
  })

  it('maps API key phrase in message to GEMINI_INVALID_KEY', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      throw new Error('Invalid API key provided')
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_INVALID_KEY')
    }
  })

  it('maps quota phrase to GEMINI_RATE_LIMITED', async () => {
    const svc = makeService()
    svc.client.models.generateContent = async () => {
      throw new Error('Quota exceeded for project')
    }
    try {
      await svc.analyzeRequest('test request')
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_RATE_LIMITED')
    }
  })
})

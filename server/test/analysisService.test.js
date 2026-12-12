import { assert } from 'chai'
import { describe, it, beforeEach, afterEach, before, after } from 'mocha'
import mongoose from 'mongoose'
import Analysis from '../src/models/Analysis.js'
import {
  createAnalysis as svcCreateAnalysis,
  getAllAnalyses,
  getAnalysisById,
  updateAnalysis as svcUpdateAnalysis,
  deleteAnalysis as svcDeleteAnalysis,
  _setGeminiServiceForTesting,
} from '../src/services/analysisService.js'
import { GeminiError } from '../src/services/geminiService.js'

const TEST_URI = 'mongodb://127.0.0.1:27017/briefready_gemini_test'

// Mock Gemini service for testing
const mockGeminiService = {
  async analyzeRequest(projectRequest) {
    return {
      request: projectRequest,
      summary: 'Client needs a website with contact form.',
      functionalRequirements: [
        {
          id: 'fr-1',
          requirement: 'Contact form',
          evidence: 'contact form',
          status: 'confirmed',
          _evidenceVerified: true,
        },
      ],
      nonFunctionalRequirements: [],
      userStories: [],
      acceptanceCriteria: [],
      moscow: { must: [], should: [], could: [], wont: [] },
      risksAndClarifications: [],
      briefSections: [
        { id: 's1', title: 'Project Overview', content: 'Website with contact form.' },
      ],
      questions: [
        { id: 'q-1', question: 'What is the budget?', priority: 'High', evidence: '', why: 'Not specified' },
      ],
      questionsInitialized: false,
      briefEditor: {
        title: 'To be confirmed',
        overview: 'Client needs a website with contact form.',
        confirmedScope: [],
        deliverables: [],
        constraints: 'To be confirmed',
        missingInfo: [],
        questions: [],
      },
      _demo: false,
    }
  },
}

const mockGeminiServiceError = {
  async analyzeRequest() {
    throw new GeminiError('Invalid key', 401, 'GEMINI_INVALID_KEY')
  },
}

describe('AnalysisService (MongoDB persistence)', () => {
  before(async () => {
    await mongoose.connect(TEST_URI)
  })

  after(async () => {
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  })

  beforeEach(async () => {
    await Analysis.deleteMany({})
    _setGeminiServiceForTesting(mockGeminiService)
  })

  it('persists a Gemini-generated analysis to MongoDB', async () => {
    const saved = await svcCreateAnalysis(
      'I need a modern website with a contact form.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    assert.ok(saved._id, 'should have Mongo _id')
    assert.strictEqual(saved.request, 'I need a modern website with a contact form.')
    assert.strictEqual(saved._demo, false)
    assert.strictEqual(saved.summary, 'Client needs a website with contact form.')
    assert.strictEqual(saved.functionalRequirements.length, 1)
    assert.strictEqual(saved.functionalRequirements[0].requirement, 'Contact form')
    assert.strictEqual(saved.functionalRequirements[0].evidence, 'contact form')
    // _evidenceVerified is computed by the frontend on read; not persisted.
  })

  it('propagates Gemini errors without saving to DB', async () => {
    _setGeminiServiceForTesting(mockGeminiServiceError)
    try {
      await svcCreateAnalysis(
        'I need a website.',
        { geminiApiKey: 'bad-key', geminiModel: 'gemini-3.6-flash' }
      )
      assert.fail('should have thrown')
    } catch (err) {
      assert.strictEqual(err.code, 'GEMINI_INVALID_KEY')
      assert.strictEqual(err.statusCode, 401)
    }
    // Verify nothing was saved
    const count = await Analysis.countDocuments()
    assert.strictEqual(count, 0)
  })

  it('getAllAnalyses returns empty list for empty DB', async () => {
    const result = await getAllAnalyses(1, 20, '')
    assert.strictEqual(result.total, 0)
    assert.strictEqual(result.items.length, 0)
    assert.strictEqual(result.totalPages, 0)
  })

  it('getAllAnalyses with pagination', async () => {
    for (let i = 0; i < 5; i++) {
      await Analysis.create({
        request: `Test request number ${i}`,
        summary: `Summary ${i}`,
        _demo: false,
      })
    }
    const page1 = await getAllAnalyses(1, 2, '')
    assert.strictEqual(page1.total, 5)
    assert.strictEqual(page1.items.length, 2)
    assert.strictEqual(page1.totalPages, 3)

    const page2 = await getAllAnalyses(2, 2, '')
    assert.strictEqual(page2.page, 2)
    assert.strictEqual(page2.items.length, 2)

    const page3 = await getAllAnalyses(3, 2, '')
    assert.strictEqual(page3.items.length, 1)
  })

  it('getAllAnalyses with search filter', async () => {
    await Analysis.create({
      request: 'I need a modern e-commerce website.',
      summary: 'E-commerce site.',
      _demo: false,
    })
    await Analysis.create({
      request: 'I need a simple mobile app.',
      summary: 'Mobile app.',
      _demo: false,
    })

    const result = await getAllAnalyses(1, 20, 'e-commerce')
    assert.strictEqual(result.total, 1)
    assert.strictEqual(result.items[0].request, 'I need a modern e-commerce website.')
  })

  it('getAnalysisById returns the saved analysis', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for retrieval.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const fetched = await getAnalysisById(saved._id)
    assert.ok(fetched, 'should find analysis')
    assert.strictEqual(fetched.request, 'Test request for retrieval.')
    assert.strictEqual(fetched._demo, false)
  })

  it('getAnalysisById returns null for missing ID', async () => {
    const result = await getAnalysisById('000000000000000000000000')
    assert.strictEqual(result, null)
  })

  it('updateAnalysis updates questions and briefEditor', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const updated = await svcUpdateAnalysis(saved._id, {
      questions: [{ id: 'q-new', question: 'New question?', priority: 'Low' }],
      briefEditor: { title: 'Updated Title' },
    })
    assert.ok(updated, 'should return updated analysis')
    assert.strictEqual(updated.questionsInitialized, true)
    assert.strictEqual(updated.questions[0].question, 'New question?')
    assert.strictEqual(updated.briefEditor.title, 'Updated Title')
  })

  it('updateAnalysis returns null for missing ID', async () => {
    const result = await svcUpdateAnalysis('000000000000000000000000', { questions: [] })
    assert.strictEqual(result, null)
  })

  it('deleteAnalysis removes the analysis', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for deletion.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const deleted = await svcDeleteAnalysis(saved._id)
    assert.strictEqual(deleted, true)
    const fetched = await getAnalysisById(saved._id)
    assert.strictEqual(fetched, null)
  })

  it('deleteAnalysis returns false for missing ID', async () => {
    const result = await svcDeleteAnalysis('000000000000000000000000')
    assert.strictEqual(result, false)
  })

  it('updateAnalysis updates functionalRequirements without affecting other sections', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for section update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const originalBriefEditor = saved.briefEditor.title
    const originalQuestions = saved.questions.length

    const updated = await svcUpdateAnalysis(saved._id, {
      functionalRequirements: [
        {
          id: 'fr-1',
          requirement: 'Updated contact form',
          priority: 'High',
          evidence: 'contact form',
          status: 'confirmed',
        },
      ],
    })
    assert.ok(updated, 'should return updated analysis')
    assert.strictEqual(updated.functionalRequirements.length, 1)
    assert.strictEqual(updated.functionalRequirements[0].requirement, 'Updated contact form')
    // Other sections should be preserved
    assert.strictEqual(updated.briefEditor.title, originalBriefEditor)
    assert.strictEqual(updated.questions.length, originalQuestions)
  })

  it('updateAnalysis updates nonFunctionalRequirements', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for NFR update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const updated = await svcUpdateAnalysis(saved._id, {
      nonFunctionalRequirements: [
        {
          id: 'nfr-1',
          category: 'Security',
          description: 'Data encryption at rest',
          evidence: 'secure',
          status: 'to-be-confirmed',
          priority: 'High',
        },
      ],
    })
    assert.ok(updated)
    assert.strictEqual(updated.nonFunctionalRequirements.length, 1)
    assert.strictEqual(updated.nonFunctionalRequirements[0].category, 'Security')
    assert.strictEqual(updated.nonFunctionalRequirements[0].description, 'Data encryption at rest')
  })

  it('updateAnalysis updates userStories with relatedRequirementIds', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for user story update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const updated = await svcUpdateAnalysis(saved._id, {
      userStories: [
        {
          id: 'us-1',
          story: 'As a user, I want to submit a form.',
          priority: 'High',
          evidence: 'form',
          relatedRequirementIds: ['fr-1'],
        },
      ],
    })
    assert.ok(updated)
    assert.strictEqual(updated.userStories.length, 1)
    assert.strictEqual(updated.userStories[0].story, 'As a user, I want to submit a form.')
    assert.deepStrictEqual(updated.userStories[0].relatedRequirementIds, ['fr-1'])
  })

  it('updateAnalysis updates acceptanceCriteria with given/when/then', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for acceptance criteria update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const updated = await svcUpdateAnalysis(saved._id, {
      acceptanceCriteria: [
        {
          id: 'ac-1',
          relatedRequirementId: 'fr-1',
          given: 'user is on the contact page',
          when: 'user submits the form',
          then: 'form data is validated',
          verificationStatus: 'to-be-confirmed',
          evidence: 'contact form',
        },
      ],
    })
    assert.ok(updated)
    assert.strictEqual(updated.acceptanceCriteria.length, 1)
    assert.strictEqual(updated.acceptanceCriteria[0].given, 'user is on the contact page')
    assert.strictEqual(updated.acceptanceCriteria[0].when, 'user submits the form')
    assert.strictEqual(updated.acceptanceCriteria[0].then, 'form data is validated')
    assert.strictEqual(updated.acceptanceCriteria[0].verificationStatus, 'to-be-confirmed')
  })

  it('updateAnalysis updates moscow with structured items', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for MoSCoW update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const updated = await svcUpdateAnalysis(saved._id, {
      moscow: {
        must: [
          {
            id: 'M-1',
            requirementId: 'fr-1',
            requirement: 'Contact form',
            category: 'Must have',
            reason: 'Explicitly requested by client',
          },
        ],
        should: [],
        could: [],
        wont: [],
      },
    })
    assert.ok(updated)
    assert.strictEqual(updated.moscow.must.length, 1)
    assert.strictEqual(updated.moscow.must[0].category, 'Must have')
    assert.strictEqual(updated.moscow.must[0].reason, 'Explicitly requested by client')
  })

  it('updateAnalysis updates risksAndClarifications with impact/likelihood', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for risks update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const updated = await svcUpdateAnalysis(saved._id, {
      risksAndClarifications: [
        {
          id: 'rc-1',
          type: 'risk',
          description: 'Timeline uncertainty',
          impact: 'High',
          likelihood: 'Medium',
          evidence: 'ASAP',
          question: 'What is the expected delivery date?',
          status: 'to-be-confirmed',
        },
      ],
    })
    assert.ok(updated)
    assert.strictEqual(updated.risksAndClarifications.length, 1)
    assert.strictEqual(updated.risksAndClarifications[0].impact, 'High')
    assert.strictEqual(updated.risksAndClarifications[0].likelihood, 'Medium')
  })

  it('updateAnalysis updates briefSections', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for brief sections update.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    const updated = await svcUpdateAnalysis(saved._id, {
      briefSections: [
        { id: 's1', title: 'Project Overview', content: 'Updated overview.' },
        { id: 's2', title: 'Confirmed Scope', content: 'To be confirmed.' },
      ],
    })
    assert.ok(updated)
    assert.strictEqual(updated.briefSections.length, 2)
    assert.strictEqual(updated.briefSections[0].content, 'Updated overview.')
  })

  it('updateAnalysis saves one section without overwriting others', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for independent section updates.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )

    // Update functional requirements first
    await svcUpdateAnalysis(saved._id, {
      functionalRequirements: [
        { id: 'fr-1', requirement: 'Updated FR', priority: 'High', evidence: 'form', status: 'confirmed' },
      ],
    })

    // Then update risks independently
    const updated = await svcUpdateAnalysis(saved._id, {
      risksAndClarifications: [
        { id: 'rc-1', type: 'risk', description: 'Test risk', impact: 'Low', likelihood: 'Low', evidence: 'test', status: 'to-be-confirmed' },
      ],
    })

    assert.ok(updated)
    // Functional requirements should still be there
    assert.strictEqual(updated.functionalRequirements.length, 1)
    assert.strictEqual(updated.functionalRequirements[0].requirement, 'Updated FR')
    // Risks should be updated
    assert.strictEqual(updated.risksAndClarifications.length, 1)
    assert.strictEqual(updated.risksAndClarifications[0].description, 'Test risk')
  })

  it('updateAnalysis preserves questionsInitialized when updating other sections', async () => {
    const saved = await svcCreateAnalysis(
      'Test request for questionsInitialized preservation.',
      { geminiApiKey: 'test-key', geminiModel: 'gemini-3.6-flash' }
    )
    assert.strictEqual(saved.questionsInitialized, false)

    // Update only functionalRequirements - questionsInitialized should stay false
    await svcUpdateAnalysis(saved._id, {
      functionalRequirements: [
        { id: 'fr-1', requirement: 'Test', priority: 'Medium', evidence: 'test', status: 'to-be-confirmed' },
      ],
    })
    const updated = await getAnalysisById(saved._id)
    assert.strictEqual(updated.questionsInitialized, false)

    // Now update questions - questionsInitialized should become true
    await svcUpdateAnalysis(saved._id, {
      questions: [{ id: 'q-1', question: 'New?', priority: 'High' }],
    })
    const updated2 = await getAnalysisById(saved._id)
    assert.strictEqual(updated2.questionsInitialized, true)
  })
})

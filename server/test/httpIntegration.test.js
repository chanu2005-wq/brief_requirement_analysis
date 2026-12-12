import { assert } from 'chai'
import { describe, it, beforeEach, afterEach, before, after } from 'mocha'
import http from 'http'
import mongoose from 'mongoose'
import Analysis from '../src/models/Analysis.js'
import { _setGeminiServiceForTesting } from '../src/services/analysisService.js'

let serverPort = 5096

function req(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: 'localhost',
      port: serverPort,
      path: '/api' + path,
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
    }
    const r = http.request(opts, (res) => {
      let data = ''
      res.on('data', (chunk) => { data += chunk })
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) })
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, body: data })
        }
      })
    })
    r.on('error', reject)
    if (body) r.write(JSON.stringify(body))
    r.end()
  })
}

describe('HTTP API integration', () => {
  before(async () => {
    process.env.PORT = String(serverPort)
    process.env.NODE_ENV = 'development'
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/briefready_http_inproc'
    process.env.CORS_ORIGIN = 'http://localhost:5175'
    process.env.GEMINI_API_KEY = 'test-key-123'
    process.env.GEMINI_MODEL = 'gemini-3.6-flash'

    // Inject mock Gemini service before server starts
    _setGeminiServiceForTesting({
      async analyzeRequest(projectRequest) {
        return {
          request: projectRequest,
          summary: 'HTTP test analysis summary.',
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
            { id: 's1', title: 'Project Overview', content: 'HTTP test.' },
          ],
          questions: [],
          questionsInitialized: false,
          briefEditor: {
            title: 'To be confirmed',
            overview: 'HTTP test analysis summary.',
            confirmedScope: [],
            deliverables: [],
            constraints: 'To be confirmed',
            missingInfo: [],
            questions: [],
          },
          _demo: false,
        }
      },
    })

    // Importing the server starts it (start() is called at module level)
    await import('../src/server.js')
    await mongoose.connect(process.env.MONGODB_URI)

    // Wait for server to be ready: poll /api/health until 200.
    await new Promise((resolve, reject) => {
      const tryHealth = async () => {
        try {
          const res = await req('GET', '/health')
          if (res.status === 200) return resolve()
        } catch { /* ignore */ }
        setTimeout(tryHealth, 300)
      }
      const timeout = setTimeout(() => reject(new Error('server did not become ready')), 20000)
      tryHealth()
      const origResolve = resolve
      resolve = (val) => { clearTimeout(timeout); origResolve(val) }
    })
  })

  after(async () => {
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  })

  beforeEach(async () => {
    await Analysis.deleteMany({})
  })

  async function createAnalysis(requestText = 'Test request for HTTP integration in-process.') {
    const res = await req('POST', '/analysis', { projectRequest: requestText })
    assert.strictEqual(res.status, 201, `POST failed: ${JSON.stringify(res.body)}`)
    assert.strictEqual(res.body.success, true)
    assert.ok(res.body.data._id, 'should have _id')
    return res.body.data
  }

  it('POST /api/analysis creates an analysis via Gemini', async () => {
    const analysis = await createAnalysis('I need a contact form for my website.')
    assert.strictEqual(analysis._demo, false)
    assert.strictEqual(analysis.request, 'I need a contact form for my website.')
    assert.strictEqual(analysis.summary, 'HTTP test analysis summary.')
    assert.strictEqual(analysis.functionalRequirements.length, 1)
    assert.strictEqual(analysis.functionalRequirements[0].requirement, 'Contact form')
  })

  it('POST /api/analysis rejects short request', async () => {
    const res = await req('POST', '/analysis', { projectRequest: 'too short' })
    assert.strictEqual(res.status, 400)
    assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR')
  })

  it('POST /api/analysis rejects missing projectRequest', async () => {
    const res = await req('POST', '/analysis', {})
    assert.strictEqual(res.status, 400)
    assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR')
  })

  it('GET /api/analyses lists analyses with pagination', async () => {
    await createAnalysis('Pagination test request one.')
    await createAnalysis('Pagination test request two.')

    const res = await req('GET', '/analyses?page=1&limit=10')
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.success, true)
    assert.strictEqual(res.body.data.total, 2)
    assert.strictEqual(res.body.data.items.length, 2)
    assert.strictEqual(res.body.data.page, 1)
    assert.strictEqual(res.body.data.limit, 10)
    assert.strictEqual(res.body.data.totalPages, 1)
  })

  it('GET /api/analyses with search', async () => {
    await createAnalysis('Pagination test request one.')
    await createAnalysis('Other unrelated request.')

    const res = await req('GET', '/analyses?search=pagination')
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.data.total, 1)
    assert.strictEqual(res.body.data.items[0].request, 'Pagination test request one.')
  })

  it('GET /api/analyses/:id returns a single analysis', async () => {
    const analysis = await createAnalysis('Fetch me by ID for retrieval test.')
    const res = await req('GET', `/analyses/${analysis._id}`)
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.data._id, analysis._id)
    assert.strictEqual(res.body.data.request, 'Fetch me by ID for retrieval test.')
  })

  it('GET /api/analyses/:id returns 400 for invalid ID', async () => {
    const res = await req('GET', '/analyses/not-an-id')
    assert.strictEqual(res.status, 400)
    assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR')
  })

  it('GET /api/analyses/:id returns 404 for missing ID', async () => {
    const res = await req('GET', '/analyses/000000000000000000000000')
    assert.strictEqual(res.status, 404)
    assert.strictEqual(res.body.error.code, 'NOT_FOUND')
  })

  it('PATCH /api/analyses/:id updates questions', async () => {
    const analysis = await createAnalysis('Update me with new questions please.')
    const res = await req('PATCH', `/analyses/${analysis._id}`, {
      questions: [{ id: 'q-1', question: 'New question?', priority: 'High' }],
    })
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.data.questions[0].question, 'New question?')
    assert.strictEqual(res.body.data.questionsInitialized, true)
  })

  it('PATCH /api/analyses/:id updates briefEditor', async () => {
    const analysis = await createAnalysis('Brief update test for editor.')
    const res = await req('PATCH', `/analyses/${analysis._id}`, {
      briefEditor: { title: 'My Brief' },
    })
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.data.briefEditor.title, 'My Brief')
  })

  it('PATCH /api/analyses/:id rejects unknown fields', async () => {
    const analysis = await createAnalysis('Strict update test request here.')
    const res = await req('PATCH', `/analyses/${analysis._id}`, { request: 'hack attempt' })
    assert.strictEqual(res.status, 400)
    assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR')
  })

  it('DELETE /api/analyses/:id removes the analysis', async () => {
    const analysis = await createAnalysis('Delete me please remove this record.')
    const res = await req('DELETE', `/analyses/${analysis._id}`)
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.success, true)
    const res2 = await req('GET', `/analyses/${analysis._id}`)
    assert.strictEqual(res2.status, 404)
  })

  it('GET /api/health returns 200', async () => {
    const res = await req('GET', '/health')
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.status, 'ok')
    assert.strictEqual(res.body.database, 'connected')
  })

  it('CORS allows configured origin', async () => {
    const res = await req('GET', '/health', null, { Origin: 'http://localhost:5175' })
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.headers['access-control-allow-origin'], 'http://localhost:5175')
  })

  it('CORS rejects unconfigured origin', async () => {
    const res = await req('GET', '/health', null, { Origin: 'https://evil.example.com' })
    assert.strictEqual(res.status, 403)
    assert.strictEqual(res.body.error.code, 'CORS_NOT_ALLOWED')
    assert.strictEqual(res.headers['access-control-allow-origin'], undefined)
  })

  it('security headers present', async () => {
    const res = await req('GET', '/health')
    assert.strictEqual(res.headers['x-content-type-options'], 'nosniff')
    assert.strictEqual(res.headers['x-powered-by'], undefined)
  })
})

import axios from 'axios';

/**
 * BriefReady API service layer.
 *
 * Connects the React frontend to the Express + MongoDB backend.
 * All requests are routed through the Vite dev server proxy
 * (/api -> http://localhost:5001) during development.
 *
 * API responses use the envelope:
 *   { success, message?, data?, error? }
 *
 * Service functions unwrap the envelope and return the meaningful payload.
 * Axios errors propagate naturally; callers can access
 * error.response.data.error for structured backend error details.
 */
const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Turn network/timeout failures into messages users can act on. Structured
// backend errors keep their existing response.data.error shape.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      const timedOut =
        error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
      error.message = timedOut
        ? 'The server took too long to respond. Please try again.'
        : 'Unable to reach the BriefReady server. Check your connection and try again.';
    }
    return Promise.reject(error);
  }
);

/**
 * Health check — verifies the backend and MongoDB are running.
 *
 * @returns {Promise<{status: string, service: string, database: string}>}
 *   The backend health response object.
 */
export const healthCheck = () => api.get('/health').then((res) => res.data);

/**
 * Submit a new requirement analysis.
 *
 * @param {string} projectRequest - Raw client requirement text (20-5000 chars).
 * @returns {Promise<Object>} The created analysis object (from response.data.data).
 *   Includes _id (Mongo ObjectId), id (custom string), request, summary,
 *   functionalRequirements, nonFunctionalRequirements, userStories,
 *   acceptanceCriteria, moscow, risksAndClarifications, briefSections,
 *   questions, createdAt, updatedAt, _demo.
 */
export const submitAnalysis = async (projectRequest) => {
  const response = await api.post('/analysis', { projectRequest });
  return response.data.data;
};

/**
 * Fetch all past analyses with optional pagination.
 *
 * @param {Object} [params] - Optional pagination and search parameters.
 * @param {number|string} [params.page] - Page number (1-based, default 1).
 * @param {number|string} [params.limit] - Items per page (max 100, default 20).
 * @param {string} [params.search] - Case-insensitive literal search across
 *   request, summary and briefEditor.title. Applied in MongoDB before paging.
 * @returns {Promise<{items: Object[], total: number, page: number, limit: number, totalPages: number}>}
 *   The pagination data object (from response.data.data).
 */
export const fetchAnalyses = async (params = {}) => {
  const response = await api.get('/analyses', { params });
  return response.data.data;
};

/**
 * Fetch a single analysis by ID.
 *
 * @param {string} id - MongoDB ObjectId (24-char hex) of the analysis.
 *   NOTE: The backend route validator (objectIdParamSchema) requires a
 *   valid 24-character hex ObjectId. Frontend custom IDs (e.g.,
 *   "analysis-1234567890") will be rejected with 400. Callers must pass
 *   the MongoDB _id value returned by submitAnalysis() or fetchAnalyses().
 * @returns {Promise<Object>} The analysis object (from response.data.data).
 */
export const fetchAnalysisById = async (id) => {
  const response = await api.get(`/analyses/${id}`);
  return response.data.data;
};

/**
 * Update editable fields of an analysis.
 *
 * Only `questions` and `briefEditor` are permitted by the backend's strict
 * update schema. Immutable fields (request, summary, createdAt, etc.) cannot
 * be overwritten.
 *
 * @param {string} id - MongoDB ObjectId (24-char hex) of the analysis.
 * @param {Object} payload - Editable fields: { questions?, briefEditor? }.
 * @returns {Promise<Object>} The updated analysis object (from response.data.data).
 */
export const updateAnalysis = async (id, payload) => {
  const response = await api.patch(`/analyses/${id}`, payload);
  return response.data.data;
};

/**
 * Delete an analysis by ID.
 *
 * @param {string} id - MongoDB ObjectId (24-char hex) of the analysis.
 * @returns {Promise<{success: boolean, message: string}>}
 *   The backend success/message response (from response.data).
 */
export const deleteAnalysis = async (id) => {
  const response = await api.delete(`/analyses/${id}`);
  return response.data;
};

export default api;

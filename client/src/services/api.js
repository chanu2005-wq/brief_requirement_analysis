import axios from "axios";

/**
 * BriefReady API service layer.
 *
 * Connects the React frontend to the Express + MongoDB backend.
 * - In local dev, falls back to '/api' (proxied to http://localhost:5001 by Vite).
 * - In production (Vercel), uses VITE_API_URL and ensures it ends with '/api'.
 */
const rawBase = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const API_BASE = rawBase
  ? rawBase.endsWith("/api")
    ? rawBase
    : `${rawBase}/api`
  : "/api";

const api = axios.create({
  baseURL: API_BASE,
  // Allow up to 60 seconds for Gemini processing and Render free-tier cold starts.
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Turn network/timeout failures into actionable messages while preserving
// structured backend errors (error.response.data.error).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      const timedOut =
        error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
      error.message = timedOut
        ? "The server is taking longer than expected (cold start or Gemini processing). Please try again."
        : "Unable to reach the BriefReady server. Check your connection or backend URL and try again.";
    }
    return Promise.reject(error);
  },
);

export const healthCheck = () => api.get("/health").then((res) => res.data);

export const submitAnalysis = async (projectRequest) => {
  const response = await api.post("/analysis", { projectRequest });
  return response.data.data;
};

export const fetchAnalyses = async (params = {}) => {
  const response = await api.get("/analyses", { params });
  return response.data.data;
};

export const fetchAnalysisById = async (id) => {
  const response = await api.get(`/analyses/${id}`);
  return response.data.data;
};

export const updateAnalysis = async (id, payload) => {
  const response = await api.patch(`/analyses/${id}`, payload);
  return response.data.data;
};

export const deleteAnalysis = async (id) => {
  const response = await api.delete(`/analyses/${id}`);
  return response.data;
};

export default api;

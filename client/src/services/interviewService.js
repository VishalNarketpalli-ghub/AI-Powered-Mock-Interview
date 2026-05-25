import api from './api';

/**
 * generateInterview
 * -----------------
 * Sends interview config to the backend to generate a new mock interview using Gemini.
 * 
 * @param {Object} config
 * @param {string} config.role - Job role, e.g. "Frontend Developer"
 * @param {string} config.difficulty - "easy" | "medium" | "hard"
 * @param {string[]} config.techStack - e.g. ["React", "JavaScript"]
 * @param {string} config.type - "technical" | "behavioral" | "mixed"
 * @param {number} [config.questionCount] - Optional, defaults to 8
 * @returns {Promise<Object>} The generated interview object
 */
export const generateInterview = async (config) => {
  const { data } = await api.post('/api/interviews', config);
  return data.interview;
};

/**
 * getInterviews
 * -------------
 * Fetches all interviews for the logged-in user with optional query filters.
 * 
 * @param {Object} [filters]
 * @param {string} [filters.status] - "pending" | "in-progress" | "completed"
 * @param {string} [filters.difficulty] - "easy" | "medium" | "hard"
 * @param {string} [filters.type] - "technical" | "behavioral" | "mixed"
 * @returns {Promise<Array>} List of user interviews (without full questions array for performance)
 */
export const getInterviews = async (filters = {}) => {
  const { data } = await api.get('/api/interviews', { params: filters });
  return data.interviews;
};

/**
 * getInterviewById
 * ----------------
 * Fetches a single interview by ID, including its full generated questions array.
 * 
 * @param {string} id - The MongoDB interview ID
 * @returns {Promise<Object>} The complete interview document
 */
export const getInterviewById = async (id) => {
  const { data } = await api.get(`/api/interviews/${id}`);
  return data.interview;
};

/**
 * deleteInterview
 * ---------------
 * Deletes an interview by ID.
 * 
 * @param {string} id - The MongoDB interview ID
 * @returns {Promise<Object>} Deletion response status/message
 */
export const deleteInterview = async (id) => {
  const { data } = await api.delete(`/api/interviews/${id}`);
  return data;
};

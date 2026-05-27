import api from './api';

/**
 * analyzeResume
 * -------------
 * Uploads a PDF file and optional metadata for AI analysis.
 *
 * @param {File}   file           - The PDF File object from the input
 * @param {string} [role]         - Optional target role
 * @param {string} [mode]         - 'review' | 'jd-match'
 * @param {string} [jobDescription] - Required when mode === 'jd-match'
 * @returns {Promise<Object>} The analysis result document
 */
export const analyzeResume = async (file, role = '', mode = 'review', jobDescription = '') => {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('mode', mode);
  if (role.trim()) formData.append('role', role.trim());
  if (mode === 'jd-match' && jobDescription.trim()) {
    formData.append('jobDescription', jobDescription.trim());
  }

  const { data } = await api.post('/api/resume/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.analysis;
};

/**
 * getResumeHistory
 * ----------------
 * Fetches the logged-in user's past resume analyses (newest first).
 * @returns {Promise<Array>}
 */
export const getResumeHistory = async () => {
  const { data } = await api.get('/api/resume/history');
  return data.history;
};

/**
 * deleteResumeAnalysis
 * --------------------
 * Deletes a specific resume analysis by ID.
 * @param {string} id - MongoDB document ID
 */
export const deleteResumeAnalysis = async (id) => {
  const { data } = await api.delete(`/api/resume/${id}`);
  return data;
};

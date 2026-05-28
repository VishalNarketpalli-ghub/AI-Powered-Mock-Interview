import api from './api';

/**
 * updateProfile
 * -------------
 * Updates the user's display name and/or avatar URL.
 *
 * @param {string} name - The user's new display name
 * @param {string} [avatar] - Optional user avatar image URL
 * @returns {Promise<Object>} The updated user profile object
 */
export const updateProfile = async (name, avatar = '') => {
  const { data } = await api.put('/api/user/profile', { name, avatar });
  return data.user;
};

import apiClient from './apiClient';

const unwrapData = (response) => response.data?.data || response.data;
const unwrapContent = (payload) => payload?.content || payload || [];

/**
 * Institutional Activity Audit & Personnel Service
 * Monitors system-wide actions and retrieves organizational personnel data.
 */

/**
 * Fetch the complete institutional activity audit trail
 * @param {Object} params - Query parameters like page, size, search
 * @returns {Promise<Object>} - Paged response of user action logs
 */
export const getUserLogs = async (params = { page: 0, size: 20 }) => {
  const response = await apiClient.get('/user-logs', { params });
  return unwrapData(response);
};

/**
 * Retrieve logs specific to a personnel member's activity
 * @param {number} userId - Personnel unique identifier
 * @param {Object} params - Query parameters like page, size
 * @returns {Promise<Object>} - Paged response of user action logs
 */
export const getLogsByUserId = async (userId, params = { page: 0, size: 20 }) => {
  const response = await apiClient.get(`/user-logs/user/${userId}`, { params });
  return unwrapData(response);
};

/**
 * Fetch logs filtered by specific operational actions
 * @param {string} action - The action type to filter by
 * @param {Object} params - Query parameters like page, size
 * @returns {Promise<Object>} - Paged response of user action logs
 */
export const getLogsByAction = async (action, params = { page: 0, size: 20 }) => {
  const response = await apiClient.get(`/user-logs/action/${action}`, { params });
  return unwrapData(response);
};

/**
 * Retrieve the full registry of institutional employees
 * @returns {Promise<Array>} - List of employee records
 */
export const getEmployees = async (params = { page: 0, size: 100 }) => {
  const response = await apiClient.get('/employees', { params });
  return unwrapContent(unwrapData(response));
};

const userLogService = {
  getUserLogs,
  getLogsByUserId,
  getLogsByAction,
  getEmployees,
};

export default userLogService;

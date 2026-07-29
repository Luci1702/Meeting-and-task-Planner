import apiClient from './apiClient';

const unwrapData = (response) => response.data?.data || response.data;
const unwrapContent = (payload) => payload?.content || payload || [];

/**
 * Task Management Service
 * Handles operational directives and strategic action tracking.
 */

/**
 * Assign a new directive (task) to a specific meeting context
 * @param {number} meetingId - The session this directive belongs to
 * @param {Object} taskData - Payload including description, deadline, and assignees
 * @returns {Promise<Object>} - The created task record
 */
export const createTask = async (meetingId, taskData) => {
  const response = await apiClient.post(`/tasks/meeting/${meetingId}`, taskData);
  return response.data;
};

/**
 * Retrieve all action directives associated with a meeting
 * @param {number} meetingId - Session unique identifier
 * @returns {Promise<Array>} - List of task records
 */
export const getTasksByMeeting = async (meetingId, params = { page: 0, size: 100 }) => {
  const response = await apiClient.get(`/tasks/meeting/${meetingId}`, { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Fetch a single directive's comprehensive details
 * @param {number} taskId - Task unique identifier
 * @returns {Promise<Object>} - The task detail object
 */
export const getTaskById = async (taskId) => {
  const response = await apiClient.get(`/tasks/${taskId}`);
  return response.data;
};

/**
 * Global search/filter for all institutional directives
 * @param {Object} params - Search, status, and department filters
 * @returns {Promise<Object>} - Paged response of task records
 */
export const getAllTasks = async (params = {}) => {
  const response = await apiClient.get('/tasks', { params });
  return unwrapData(response);
};

/**
 * Update the execution status of a specific directive
 * @param {number} taskId - Task unique identifier
 * @param {string} status - New status (e.g., 'IN_PROGRESS', 'COMPLETED')
 * @returns {Promise<Object>} - Updated task record
 */
export const updateTaskStatus = async (taskId, status) => {
  const response = await apiClient.patch(`/tasks/${taskId}/status`, null, {
    params: { status }
  });
  return response.data;
};

/**
 * Document operational progress and remarks for a directive
 * @param {number} taskId - Task unique identifier
 * @param {Object} progressData - Payload with progress status and textual remarks
 * @returns {Promise<Object>} - Updated task record
 */
export const updateTaskProgress = async (taskId, progressData) => {
  const response = await apiClient.patch(`/tasks/${taskId}/progress`, progressData);
  return response.data;
};

/**
 * Retrieve directives assigned to a specific personnel member
 * @param {number} userId - Personnel unique identifier
 * @param {Object} params - Pagination and search filters
 * @returns {Promise<Object>} - Paged response of assigned tasks
 */
export const getMyTasks = async (userId, params = {}) => {
  const response = await apiClient.get(`/tasks/user/${userId}`, { params });
  return unwrapData(response);
};

/**
 * Identify all unresolved directives within a departmental unit
 * @param {string} department - Unit name
 * @returns {Promise<Array>} - List of incomplete task records
 */
export const getIncompleteTasksByDepartment = async (department, params = { page: 0, size: 100 }) => {
  const response = await apiClient.get(`/tasks/incomplete/${department}`, { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Carry forward strategic directives to a new session context for continuity
 * @param {number} meetingId - The target session identifier
 * @param {Array<number>} taskIds - List of task identifiers to carry forward
 * @returns {Promise<Array>} - Resulting task records in new context
 */
export const carryForwardTasks = async (meetingId, taskIds) => {
  const response = await apiClient.post(`/tasks/meeting/${meetingId}/carry-forward`, { taskIds });
  return response.data;
};

/**
 * Handover a directive to a different personnel member within the same unit
 * @param {number} taskId - Task unique identifier
 * @param {number} newUserId - Target personnel unique identifier
 * @returns {Promise<Object>} - The updated task record
 */
export const handoverTask = async (taskId, newUserId) => {
  const response = await apiClient.post(`/tasks/${taskId}/handover`, null, {
    params: { newUserId }
  });
  return response.data;
};

/**
 * Permanently delete a directive from the institutional registry
 * @param {number} taskId - Task unique identifier
 * @returns {Promise<void>}
 */
export const deleteTask = async (taskId) => {
  await apiClient.delete(`/tasks/${taskId}`);
};

const taskService = {
  createTask,
  getTasksByMeeting,
  getTaskById,
  getAllTasks,
  updateTaskStatus,
  updateTaskProgress,
  getMyTasks,
  getIncompleteTasksByDepartment,
  carryForwardTasks,
  handoverTask,
  deleteTask
};

export default taskService;

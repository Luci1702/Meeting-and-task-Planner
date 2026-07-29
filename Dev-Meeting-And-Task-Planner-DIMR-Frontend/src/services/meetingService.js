import apiClient from './apiClient';

const unwrapData = (response) => response.data?.data || response.data;
const unwrapContent = (payload) => payload?.content || payload || [];

/**
 * Meeting Management Service
 * Handles all API calls related to official sessions and registries.
 */

/**
 * Fetch all meetings with optional filters
 * @param {Object} params - Query parameters like search, status, department, etc.
 * @returns {Promise<Array>} - List of meeting objects
 */
export const getMeetings = async (params = {}) => {
  const response = await apiClient.get('/meetings', { params });
  return unwrapData(response);
};

/**
 * Fetch the department master list used by meeting creation flows
 * @returns {Promise<Array>} - List of department objects
 */
export const getDepartments = async () => {
  const response = await apiClient.get('/departments');
  return unwrapData(response);
};

/**
 * Create a new department entry
 * @param {{name: string}} departmentData - Department payload
 * @returns {Promise<Object>} - Created department object
 */
export const createDepartment = async (departmentData) => {
  const response = await apiClient.post('/departments', departmentData);
  return unwrapData(response);
};

/**
 * Update an existing department entry
 * @param {number} id - Department unique identifier
 * @param {{name: string}} departmentData - Department payload
 * @returns {Promise<Object>} - Updated department object
 */
export const updateDepartment = async (id, departmentData) => {
  const response = await apiClient.put(`/departments/${id}`, departmentData);
  return unwrapData(response);
};

/**
 * Delete a department entry
 * @param {number} id - Department unique identifier
 * @returns {Promise<void>}
 */
export const deleteDepartment = async (id) => {
  await apiClient.delete(`/departments/${id}`);
};

/**
 * Fetch meetings for a specific attendee
 * @param {number} userId - The unique identifier of the user
 * @returns {Promise<Array>} - List of meeting objects
 */
export const getMeetingsByAttendee = async (userId, params = { page: 0, size: 100 }) => {
  const response = await apiClient.get(`/meetings/attendee/${userId}`, { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Retrieve detailed information for a single meeting
 * @param {number} id - Meeting unique identifier
 * @returns {Promise<Object>} - The meeting detail object
 */
export const getMeetingById = async (id) => {
  const response = await apiClient.get(`/meetings/${id}`);
  return response.data;
};

/**
 * Update the official protocol status of a meeting
 * @param {number} id - Meeting unique identifier
 * @param {string} status - New status (e.g., 'COMPLETED', 'CANCELLED')
 * @returns {Promise<Object>} - Updated meeting object
 */
export const updateMeetingStatus = async (id, status) => {
  const response = await apiClient.patch(`/meetings/${id}/status`, null, {
    params: { status }
  });
  return response.data;
};

/**
 * Create a new official session record
 * @param {Object} meetingData - Detailed payload for the new session
 * @returns {Promise<Object>} - The created meeting object
 */
export const createMeeting = async (meetingData) => {
  const response = await apiClient.post('/meetings', meetingData, {
    skipGlobalErrorToast: true
  });
  return response.data;
};

/**
 * Update existing session registry information
 * @param {number} id - Meeting unique identifier
 * @param {Object} meetingData - Updated payload
 * @returns {Promise<Object>} - The updated meeting object
 */
export const updateMeeting = async (id, meetingData) => {
  const response = await apiClient.put(`/meetings/${id}`, meetingData, {
    skipGlobalErrorToast: true
  });
  return response.data;
};

/**
 * Permanently delete a session record (Administrative use)
 * @param {number} id - Meeting unique identifier
 */
export const deleteMeeting = async (id) => {
  const response = await apiClient.delete(`/meetings/${id}`);
  return response.data;
};

/**
 * Retrieve the full list of institutional personnel for selection
 * @returns {Promise<Array>} - List of user summary objects
 */
export const getUserList = async (params = { page: 0, size: 100 }) => {
  const response = await apiClient.get('/users/list', { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Fetch employee records directly from the employee master table
 * @returns {Promise<Array>} - List of employee objects
 */
export const getEmployees = async (params = { page: 0, size: 100 }) => {
  const response = await apiClient.get('/employees', { params });
  return unwrapContent(unwrapData(response)).map((employee) => ({
    ...employee,
    employeeId: employee.id,
    id: employee.userId ?? employee.id,
  }));
};

/**
 * Fetch personnel assigned to a specific departmental unit
 * @param {string} department - The departmental unit name
 * @returns {Promise<Array>} - List of user objects
 */
export const getUsersByDepartment = async (department, params = { page: 0, size: 100 }) => {
  const response = await apiClient.get(`/users/department/${department}`, { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Fetch personnel who are participants of a specific meeting
 * @param {number} id - Meeting unique identifier
 * @returns {Promise<Array>} - List of user summary objects
 */
export const getMeetingEmployees = async (id) => {
  const response = await apiClient.get(`/meetings/${id}/employees`);
  return response.data;
};

/**
 * Generate and download the official PDF report (MoM)
 * @param {number} id - Meeting unique identifier
 */
export const downloadPdfReport = async (id) => {
  const response = await apiClient.get(`/meetings/${id}/report/pdf`, {
    responseType: 'blob', // Important for file downloads
  });
  
  // Creates a temporary download link for the generated document
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `MoM_${id}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

/**
 * Preview the official PDF report in a new browser tab
 * @param {number} id - Meeting unique identifier
 */
export const previewPdfReport = async (id) => {
  const response = await apiClient.get(`/meetings/${id}/report/pdf/preview`, {
    responseType: 'blob',
  });
  
  const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
  window.open(url, '_blank');
};

/**
 * Generate and download the official DOCX report
 * @param {number} id - Meeting unique identifier
 */
export const downloadDocxReport = async (id) => {
  const response = await apiClient.get(`/meetings/${id}/report/docx`, {
    responseType: 'blob',
  });
  
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `MoM_${id}.docx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const meetingService = {
  getMeetings,
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getMeetingsByAttendee,
  getMeetingById,
  updateMeetingStatus,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  getUserList,
  getEmployees,
  getUsersByDepartment,
  getMeetingEmployees,
  downloadPdfReport,
  previewPdfReport,
  downloadDocxReport
};

export default meetingService;

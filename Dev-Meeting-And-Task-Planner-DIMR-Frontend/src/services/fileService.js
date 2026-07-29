import apiClient from './apiClient';

const unwrapData = (response) => response.data?.data || response.data;
const unwrapContent = (payload) => payload?.content || payload || [];
const ATTACHMENTS_BASE_URL = `${import.meta.env.VITE_API_URL || '/api'}/attachments`;

/**
 * Institutional Documentation & Attachment Service
 * Manages official file uploads and retrievals for sessions and directives.
 */

/**
 * Upload an official attachment for a session registry
 * @param {number} meetingId - Session unique identifier
 * @param {File} file - The document file object
 * @returns {Promise<Object>} - Upload status and metadata
 */
export const uploadMeetingFile = async (meetingId, file) => {
  const formData = new FormData();
  formData.append('file', file);

  return await apiClient.post(`/attachments/meeting/${meetingId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data', // Essential for file transfers
    },
  });
};

/**
 * Upload a document related to a specific action directive
 * @param {number} taskId - Task unique identifier
 * @param {File} file - The document file object
 * @returns {Promise<Object>} - Upload status and metadata
 */
export const uploadTaskFile = async (taskId, file) => {
  const formData = new FormData();
  formData.append('file', file);

  return await apiClient.post(`/attachments/task/${taskId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

/**
 * Retrieve all official documents attached to a session
 * @param {number} meetingId - Session unique identifier
 * @returns {Promise<Array>} - List of attachment metadata
 */
export const getMeetingAttachments = async (meetingId, params = { page: 0, size: 50 }) => {
  const response = await apiClient.get(`/attachments/meeting/${meetingId}`, { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Retrieve documents attached to a specific action directive
 * @param {number} taskId - Task unique identifier
 * @returns {Promise<Array>} - List of attachment metadata
 */
export const getTaskAttachments = async (taskId, params = { page: 0, size: 50 }) => {
  const response = await apiClient.get(`/attachments/task/${taskId}`, { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Download an official document from the institutional registry
 * @param {number} fileId - Attachment unique identifier
 */
export const downloadFile = async (fileId) => {
  const response = await apiClient.get(`/attachments/${fileId}/download`, {
    responseType: 'blob',
  });

  // Extract filename from headers if possible
  const contentDisposition = response.headers['content-disposition'];
  let fileName = 'institutional_document';
  if (contentDisposition) {
    const fileNameMatch = contentDisposition.match(/filename="?(.+)"?/);
    if (fileNameMatch && fileNameMatch[1]) {
      fileName = fileNameMatch[1].replace(/"/g, '');
    }
  }

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

/**
 * Open an attachment in a new browser tab when the file type is supported
 * @param {number} fileId - Attachment unique identifier
 */
export const viewFile = (fileId) => {
  window.open(`${ATTACHMENTS_BASE_URL}/${fileId}/view`, '_blank', 'noopener,noreferrer');
};

const fileService = {
  uploadMeetingFile,
  uploadTaskFile,
  getMeetingAttachments,
  getTaskAttachments,
  downloadFile,
  viewFile
};

export default fileService;

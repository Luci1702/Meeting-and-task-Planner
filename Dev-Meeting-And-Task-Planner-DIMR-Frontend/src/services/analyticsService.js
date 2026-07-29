import apiClient from './apiClient';

/**
 * Institutional Analytics & Performance Service
 * Aggregates statistics and generates reports across organizational roles.
 */

/**
 * Retrieve high-level statistics for the Collector role
 * @returns {Promise<Object>} - Statistics for the Collector dashboard
 */
export const getCollectorStats = async () => {
  const response = await apiClient.get('/dashboard/collector');
  return response.data;
};

/**
 * Retrieve performance and session data for the Organizer role
 * @returns {Promise<Object>} - Statistics for the Organizer dashboard
 */
export const getOrganizerStats = async () => {
  const response = await apiClient.get('/dashboard/organizer');
  return response.data;
};

/**
 * Fetch task execution metrics for the Employee role
 * @returns {Promise<Object>} - Statistics for the Employee dashboard
 */
export const getEmployeeStats = async () => {
  const response = await apiClient.get('/dashboard/employee');
  return response.data;
};

/**
 * Generate and download an analytical report by ID and format
 * @param {string} reportId - The unique report identifier
 * @param {string} format - The document format (e.g., 'pdf', 'xlsx')
 */
export const downloadReport = async (reportId, format) => {
  const response = await apiClient.get(`/dashboard/reports/${reportId}/${format}`, {
    responseType: 'blob',
  });

  const isPdf = format.toLowerCase() === 'pdf';
  const contentType = isPdf
    ? 'application/pdf'
    : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

  const extension = isPdf ? '.pdf' : '.xlsx';

  const url = window.URL.createObjectURL(new Blob([response.data], { type: contentType }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${reportId}${extension}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const analyticsService = {
  getCollectorStats,
  getOrganizerStats,
  getEmployeeStats,
  downloadReport
};

export default analyticsService;

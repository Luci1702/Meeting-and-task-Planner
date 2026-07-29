import apiClient from './apiClient';

/**
 * Session Attendance & Compliance Service
 * Manages the recording and retrieval of personnel participation.
 */

/**
 * Retrieve attendance compliance records for a specific session
 * @param {number} meetingId - Session unique identifier
 * @returns {Promise<Array>} - List of attendance status records
 */
export const getAttendance = async (meetingId) => {
  const response = await apiClient.get(`/attendance/meeting/${meetingId}`);
  return response.data;
};

/**
 * Perform bulk update of attendance status for session participants
 * @param {number} meetingId - Session unique identifier
 * @param {Array<Object>} attendanceDataList - Collection of attendee status updates
 * @returns {Promise<Array>} - Updated collection of attendance records
 */
export const updateAttendance = async (meetingId, attendanceDataList) => {
  const response = await apiClient.post(`/attendance/meeting/${meetingId}`, attendanceDataList);
  return response.data;
};

const attendanceService = {
  getAttendance,
  updateAttendance
};

export default attendanceService;

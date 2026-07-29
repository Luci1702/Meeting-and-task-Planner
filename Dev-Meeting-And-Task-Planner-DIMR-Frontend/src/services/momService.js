import apiClient from './apiClient';

const unwrapApiData = (response) => response?.data?.data ?? response?.data;
const unwrapNotesList = (payload) => {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.content)) {
    return payload.content;
  }

  return [];
};

/**
 * Minutes of Meeting (MoM) Management Service
 * Captures institutional discussion points and session narratives.
 */

/**
 * Record a new discussion note or MoM point for a session
 * @param {number} meetingId - Session unique identifier
 * @param {Object} noteData - The content and metadata of the note
 * @returns {Promise<Object>} - The created note record
 */
export const createNote = async (meetingId, noteData) => {
  const response = await apiClient.post(`/meeting-notes/meeting/${meetingId}`, noteData);
  return response.data;
};

/**
 * Retrieve the full chronological discussion log for a session
 * @param {number} meetingId - Session unique identifier
 * @returns {Promise<Array>} - List of recorded discussion points
 */
export const getNotesByMeeting = async (meetingId) => {
  const response = await apiClient.get(`/meeting-notes/meeting/${meetingId}`);
  return unwrapNotesList(unwrapApiData(response));
};

/**
 * Carry forward strategic discussion points to a new session context
 * @param {number} meetingId - The target session identifier
 * @param {Array<number>} noteIds - List of note identifiers to carry forward
 * @returns {Promise<Array>} - Resulting note records in new context
 */
export const carryForwardNotes = async (meetingId, noteIds) => {
  const response = await apiClient.post(`/meeting-notes/meeting/${meetingId}/carry-forward`, { noteIds });
  return unwrapNotesList(unwrapApiData(response));
};

const momService = {
  createNote,
  getNotesByMeeting,
  carryForwardNotes
};

export default momService;

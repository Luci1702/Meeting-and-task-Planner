import apiClient from './apiClient';

const unwrapData = (response) => response.data?.data || response.data;
const unwrapContent = (payload) => payload?.content || payload || [];

/**
 * Institutional Notification & Alert Service
 * Manages personnel updates, task assignments, and system alerts.
 */

/**
 * Retrieve all notifications for the authenticated personnel
 * @returns {Promise<Array>} - Collection of notification objects
 */
export const getNotifications = async (params = { page: 0, size: 50 }) => {
  const response = await apiClient.get('/notifications', { params });
  return unwrapContent(unwrapData(response));
};

/**
 * Fetch the current tally of unread institutional alerts
 * @returns {Promise<number>} - Count of unread notifications
 */
export const getUnreadCount = async () => {
  const response = await apiClient.get('/notifications/unread-count');
  return response.data;
};

/**
 * Acknowledge a specific alert by marking it as read
 * @param {number} id - Notification unique identifier
 * @returns {Promise<void>}
 */
export const markAsRead = async (id) => {
  await apiClient.patch(`/notifications/${id}/read`);
};

/**
 * Global acknowledgment of all pending institutional alerts
 * @returns {Promise<void>}
 */
export const markAllAsRead = async () => {
  await apiClient.patch('/notifications/read-all');
};

const notificationService = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead
};

export default notificationService;

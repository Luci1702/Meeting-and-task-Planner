import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  useRef,
} from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";
import notificationService from "../services/notificationService";
import { useAuth } from "./AuthContext";
import { useLanguage } from "./LanguageContext";

const NotificationContext = createContext(null);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within a NotificationProvider",
    );
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const hasShownToasts = useRef(false);
  const announcedUnreadIds = useRef(new Set());

  // Fetch all notifications for the panel and derive unread count separately.
  const fetchNotifications = useCallback(
    async (showToasts = false) => {
      if (!user) return;
      try {
        setLoading(true);
        const data = await notificationService.getNotifications();

        const allNotifications = data || [];
        const unreadList = allNotifications.filter((n) => !n.read);
        const unreadToAnnounce = unreadList.filter(
          (notification) => !announcedUnreadIds.current.has(notification.id),
        );
        setNotifications(allNotifications);
        setUnreadCount(unreadList.length);

        const isMobile = window.innerWidth < 768;
        if (showToasts && unreadToAnnounce.length > 0) {
          if (isMobile && unreadToAnnounce.length > 1) {
            // Aggregate notifications on mobile to prevent screen clutter
            toast.info(
              <div className="app-toast">
                <div className="app-toast__content">
                  <h4 className="app-toast__title">{t('NOTIFICATIONS')}</h4>
                  <p className="app-toast__message">{t('NEW_NOTIFICATIONS_COUNT', { count: unreadToAnnounce.length })}</p>
                  <span className="app-toast__hint">{t('CLICK_TO_VIEW_ALL')}</span>
                </div>
              </div>,
              {
                position: "top-right",
                autoClose: 8000,
                pauseOnHover: true,
                closeOnClick: true,
                onClick: () => setIsPanelOpen(true),
              },
            );
          } else {
            // Show individual toasts for desktop or single notification
            unreadToAnnounce.forEach((n) => {
              toast.info(
                <div className="app-toast">
                  <div className="app-toast__content">
                    <h4 className="app-toast__title">{n.title}</h4>
                    <p className="app-toast__message">{n.message}</p>
                    <span className="app-toast__hint">{t('CLICK_TO_VIEW_DETAILS')}</span>
                  </div>
                </div>,
                {
                  position: "top-right",
                  autoClose: 8000,
                  pauseOnHover: true,
                  closeOnClick: true,
                  onClick: () => {
                    // Use a small delay to ensure toast internal state doesn't conflict with navigation
                    setTimeout(() => handleNotificationClick(n), 5);
                  },
                },
              );
            });
          }

          unreadToAnnounce.forEach((notification) => {
            announcedUnreadIds.current.add(notification.id);
          });
        }
      } catch (err) {
        console.error("Failed to fetch notifications", err);
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  const markRead = useCallback(async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Failed to mark notification as read", err);
    }
  }, []);

  const handleNotificationClick = useCallback(
    async (notification) => {
      console.log("Notification clicked:", notification);

      // 1. Force navigation immediately
      if (notification.type === "MEETING" && notification.resourceId) {
        const targetPath = `/meetings/${notification.resourceId}`;
        console.log("Navigating to:", targetPath);
        navigate(targetPath);
        setIsPanelOpen(false);
      } else if (notification.type === "TASK" && notification.resourceId) {
        const targetPath = `/tasks/${notification.resourceId}`;
        console.log("Navigating to:", targetPath);
        navigate(targetPath);
        setIsPanelOpen(false);
      }

      // 2. Mark as read and remove from UI in the background
      if (!notification.read) {
        await markRead(notification.id);
      }
    },
    [markRead, navigate],
  );

  // Fetch on login and periodically
  useEffect(() => {
      if (user) {
        if (!hasShownToasts.current) {
          fetchNotifications(true);
          hasShownToasts.current = true;
        } else {
          fetchNotifications(false);
        }

        const interval = setInterval(() => fetchNotifications(true), 30000); // Poll every 30s
        return () => clearInterval(interval);
      } else {
        setNotifications([]);
        setUnreadCount(0);
        hasShownToasts.current = false;
        announcedUnreadIds.current = new Set();
      }
    }, [user, fetchNotifications]);

  const markAllRead = useCallback(async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  }, []);

  const notify = useCallback(
    ({ type = "info", title, message, duration = 5000 }) => {
      return toast[type](
        <div className="app-toast">
          <div className="app-toast__content">
            <h4 className="app-toast__generic-title">{title}</h4>
            {message && <p className="app-toast__generic-message">{message}</p>}
          </div>
        </div>,
        { position: "top-right", autoClose: duration },
      );
    },
    [],
  );

  const value = useMemo(
    () => ({
      notify,
      notifications,
      unreadCount,
      isPanelOpen,
      togglePanel: () => {
        setIsPanelOpen((prev) => !prev);
        if (!isPanelOpen) fetchNotifications(false);
      },
      markRead,
      markAllRead,
      handleNotificationClick,
      loading,
      refreshNotifications: () => fetchNotifications(false),
    }),
    [
      notify,
      notifications,
      unreadCount,
      isPanelOpen,
      markRead,
      markAllRead,
      handleNotificationClick,
      loading,
      fetchNotifications,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <ToastContainer
        className="app-toastify"
        position="top-right"
        autoClose={5000}
        toastClassName="app-toastify__toast"
        bodyClassName="app-toastify__body"
        progressClassName="app-toastify__progress"
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </NotificationContext.Provider>
  );
};

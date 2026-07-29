import React, { useMemo, useState } from 'react';
import { AlertCircle, Bell, Calendar, CheckCheck, CheckCircle2, Clock, Inbox, X } from 'lucide-react';

import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import AppButton from '../../shared/components/ui/Button/AppButton';

const NotificationPanel = () => {
  const {
    isPanelOpen,
    togglePanel,
    notifications,
    markRead,
    markAllRead,
    loading,
    unreadCount,
    handleNotificationClick
  } = useNotifications();
  const { t } = useLanguage();
  const [filter, setFilter] = useState('unread');

  const filteredNotifications = useMemo(() => {
    if (filter === 'read') return notifications.filter((notification) => notification.read);
    if (filter === 'all') return notifications;
    return notifications.filter((notification) => !notification.read);
  }, [filter, notifications]);

  if (!isPanelOpen) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'MEETING':
        return <Calendar className="text-primary-light" size={16} />;
      case 'TASK':
        return <CheckCircle2 className="text-success" size={16} />;
      case 'URGENT':
        return <AlertCircle className="text-danger" size={16} />;
      default:
        return <Bell className="text-muted" size={16} />;
    }
  };

  return (
    <>
      <div className="app-notification-backdrop" onClick={togglePanel}></div>

      <div className="app-notification-panel animate-in">
        <div className="app-notification-panel__header">
          <div className="app-notification-panel__heading">
            <div className="app-notification-panel__brand-icon">
              <Bell className="app-notification-panel__brand-bell" size={20} strokeWidth={2.5} />
              {unreadCount > 0 ? (
                <span className="app-notification-panel__brand-indicator"></span>
              ) : null}
            </div>
            <div className="app-notification-panel__heading-copy">
              <h2 className="app-notification-panel__title">
                {t('Registry Notifications')}
              </h2>
              <p className="app-notification-panel__subtitle">
                {filter === 'all'
                  ? `${notifications.length} ${t('ALL_NOTIFICATIONS')}`
                  : filter === 'read'
                    ? `${filteredNotifications.length} ${t('READ_NOTIFICATIONS')}`
                    : `${unreadCount} ${t('Unread Communications')}`}
              </p>
            </div>
          </div>
          <div className="app-notification-panel__header-actions">
            {unreadCount > 0 ? (
              <button
                onClick={markAllRead}
                className="app-notification-panel__icon-button"
                title={t('Mark all as read')}
              >
                <CheckCheck size={18} strokeWidth={2.5} />
              </button>
            ) : null}
            <button onClick={togglePanel} className="app-notification-panel__close">
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div className="app-notification-panel__content custom-scrollbar">
          <div className="app-notification-panel__filters">
            <button
              type="button"
              className={`app-notification-panel__filter-btn ${filter === 'all' ? 'app-notification-panel__filter-btn--active' : ''}`}
              onClick={() => setFilter('all')}
            >
              {t('ALL')}
            </button>
            <button
              type="button"
              className={`app-notification-panel__filter-btn ${filter === 'unread' ? 'app-notification-panel__filter-btn--active' : ''}`}
              onClick={() => setFilter('unread')}
            >
              {t('UNREAD')}
            </button>
            <button
              type="button"
              className={`app-notification-panel__filter-btn ${filter === 'read' ? 'app-notification-panel__filter-btn--active' : ''}`}
              onClick={() => setFilter('read')}
            >
              {t('READ')}
            </button>
          </div>

          {loading ? (
            <div className="app-notification-panel__loading">
              <div className="app-notification-panel__spinner"></div>
              <p className="app-notification-panel__loading-text">{t('Accessing Records...')}</p>
            </div>
          ) : null}

          {!loading && filteredNotifications.length === 0 ? (
            <div className="app-notification-panel__empty">
              <div className="app-notification-panel__empty-icon">
                <Inbox size={40} className="app-notification-panel__empty-icon-svg" strokeWidth={1} />
              </div>
              <p className="app-notification-panel__empty-text">
                {filter === 'read'
                  ? t('NO_READ_NOTIFICATIONS')
                  : filter === 'all'
                    ? t('No Official Communications')
                    : t('NO_UNREAD_NOTIFICATIONS')}
              </p>
            </div>
          ) : null}

          {!loading && filteredNotifications.length > 0 ? (
            <div className="app-notification-panel__list">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`app-notification-item ${notification.read ? '' : 'app-notification-item--unread'}`}
                >
                  <div className="app-notification-item__layout">
                    <div className={`app-notification-item__icon ${notification.read ? '' : 'app-notification-item__icon--unread'}`}>
                      {getIcon(notification.type)}
                    </div>
                    <div className="app-notification-item__body">
                      <div className="app-notification-item__top">
                        <h4 className={`app-notification-item__title ${notification.read ? 'app-notification-item__title--read' : ''}`}>
                          {notification.title}
                        </h4>
                        <div className="app-notification-item__meta">
                          {!notification.read ? <span className="app-notification-item__dot"></span> : null}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              markRead(notification.id);
                            }}
                            className="app-notification-item__dismiss"
                            title={t('Remove Notification')}
                          >
                            <X size={12} strokeWidth={3} />
                          </button>
                        </div>
                      </div>
                      <p className={`app-notification-item__message ${notification.read ? 'app-notification-item__message--read' : ''}`}>
                        {notification.message}
                      </p>
                      <div className="app-notification-item__timestamp">
                        <Clock size={10} />
                        {new Date(notification.createdAt).toLocaleString()}
                      </div>

                      {notification.type === 'MEETING' ? (
                        <AppButton
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNotificationClick(notification);
                          }}
                          className="app-notification-item__cta"
                        >
                          <Calendar size={12} />
                          {t('View Session Protocol')}
                        </AppButton>
                      ) : null}

                      {notification.type === 'TASK' ? (
                        <AppButton
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNotificationClick(notification);
                          }}
                          className="app-notification-item__cta app-notification-item__cta--task"
                        >
                          <CheckCircle2 size={12} />
                          {t('Execute Task Directive')}
                        </AppButton>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="app-notification-panel__footer">
          <AppButton variant="secondary" className="app-notification-panel__footer-button">
            {t('View All Archives')}
          </AppButton>
        </div>
      </div>
    </>
  );
};

export default NotificationPanel;

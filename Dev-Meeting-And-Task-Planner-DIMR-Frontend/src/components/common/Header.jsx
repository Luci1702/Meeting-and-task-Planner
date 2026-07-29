import React from 'react';
import { Bell, Languages, Menu } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import AppSelect from '../../shared/components/ui/Select/AppSelect';

const Header = ({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) => {
  const { user } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const { togglePanel, unreadCount } = useNotifications();

  return (
    <header className="app-header">
      <div className="app-header__section px-3">
        {!mobileOpen && (
          <button
            onClick={() => setMobileOpen(true)}
            className="app-header__icon-button d-lg-none"
            aria-label={t('Open menu')}
          >
            <Menu size={20} />
          </button>
        )}

        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className="app-header__icon-button d-none d-lg-inline-flex"
            aria-label={t('Expand sidebar')}
          >
            <Menu size={20} />
          </button>
        )}
      </div>

      <div className="app-header__container app-relative">
        <div className="app-header__center-title">
          <h1 className="h6 mb-0 fw-bold text-dark uppercase tracking-tight d-none d-lg-block">
            {t('LOGIN_TITLE')}
          </h1>
        </div>

        <div className="app-header__section">
          {/* Left section spacer */}
        </div>

        <div className="app-header__section">
          <div className="app-header__lang">
            <Languages size={12} className="text-slate-400" />
            <AppSelect
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="app-header__lang-select"
            >
              {languages.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </AppSelect>
          </div>

          <button onClick={togglePanel} className="app-header__notification">
            <Bell size={16} />
            {unreadCount > 0 ? (
              <span className="app-header__notification-count">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>

          <div className="app-header__profile">
            <div className="text-end d-none d-sm-block">
              <p className="small fw-bold text-dark mb-0">{user?.name || t('User')}</p>
              <p className="text-muted uppercase fw-bold mb-0 text-10 tracking-tight">
                {t(user?.role || '').replace('ROLE_', '')}
              </p>
            </div>
            <div className="app-header__avatar">{user?.name?.charAt(0) || 'U'}</div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

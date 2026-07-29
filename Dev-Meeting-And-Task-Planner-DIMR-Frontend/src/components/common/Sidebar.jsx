import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CheckSquare,
  ClipboardList,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X
} from 'lucide-react';
import Swal from 'sweetalert2';

import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getAlertBaseOptions } from '../../shared/utils/alertOptions';
import GovPlannerLogo from './GovPlannerLogo';

const Sidebar = ({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const handleLogout = () => {
    Swal.fire(getAlertBaseOptions({
      title: t('LOGOUT'),
      text: t('CONFIRM_LOGOUT'),
      icon: 'warning',
      iconColor: '#dc2626',
      customClass: {
        icon: 'app-swal-icon-sm'
      },
      showCancelButton: true,
      confirmButtonText: t('YES_LOGOUT'),
      cancelButtonText: t('CANCEL')
    })).then((result) => {
      if (result.isConfirmed) {
        logout();
      }
    });
  };

  const toggleSidebar = () => {
    if (mobileOpen) {
      setMobileOpen(false);
    } else {
      setCollapsed(true);
    }
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'ROLE_COLLECTOR':
        return '/dashboard/collector';
      case 'ROLE_ORGANIZER':
        return '/dashboard/organizer';
      case 'ROLE_EMPLOYEE':
        return '/dashboard/employee';
      default:
        return '/login';
    }
  };

  const navItems = [
    { to: getDashboardPath(), icon: LayoutDashboard, label: 'DASHBOARD' },
    ...(user?.role?.includes('COLLECTOR') || user?.role?.includes('ORGANIZER')
      ? [
        { to: '/meetings', icon: Calendar, label: 'MEETINGS' },
        { to: '/tasks/monitor', icon: ClipboardList, label: 'TASKS' },
        { to: '/reports', icon: BarChart3, label: 'REPORTS' },
        { to: '/user-logs', icon: FileSearch, label: 'USER_LOGS' },
        { to: '/performance', icon: Users, label: 'PERFORMANCE' }
      ]
      : [
        { to: '/meetings', icon: Calendar, label: 'MEETINGS' },
        { to: '/tasks', icon: CheckSquare, label: 'MY_TASKS' }
      ])
  ];

  return (
    <>
      <aside
        className={`app-sidebar ${mobileOpen ? 'app-sidebar--open' : ''} ${collapsed ? 'app-sidebar--collapsed' : 'app-sidebar--expanded'}`}
      >
        <div className="app-sidebar__panel">
          <div className={`app-sidebar__brand ${collapsed && !mobileOpen ? 'app-sidebar__brand--center' : 'app-sidebar__brand--pad'} ${mobileOpen || !collapsed ? 'justify-content-between' : ''}`}>
            {!collapsed || mobileOpen ? (
              <GovPlannerLogo
                white
                textClassName="text-start"
                imageWrapperClassName="bg-white rounded-circle shadow-sm overflow-hidden d-inline-flex align-items-center justify-content-center w-12 h-12 flex-shrink-0"
                emblemClassName="w-full h-full object-contain p-1.5"
                invertImage={false}

                gapClassName="gap-2"
                titleClassName="text-sm lh-tight"
                subtitleClassName="text-10 lh-tight"
                className="flex-grow-1 overflow-hidden"

              />
            ) : (
              <GovPlannerLogo
                white
                showText={false}
                imageWrapperClassName="bg-white rounded-circle shadow-sm overflow-hidden d-inline-flex align-items-center justify-content-center w-10 h-10 mx-auto"
                emblemClassName="w-full h-full object-contain p-1"
                invertImage={false}
              />
            )}

            {(mobileOpen || !collapsed) && (
              <button
                onClick={toggleSidebar}
                className="app-sidebar__close"
                aria-label={mobileOpen ? t('CLOSE_MENU') : t('COLLAPSE_SIDEBAR')}
              >
                <X size={20} />
              </button>
            )}
          </div>

          <nav className="app-sidebar__nav">
            {navItems.map((item) => {
              const isActive = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to));
              const showLabel = !collapsed || mobileOpen;

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`app-sidebar__link ${isActive ? 'app-sidebar__link--active' : ''} ${!showLabel ? 'app-sidebar__link--icon-only' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  <item.icon size={24} className={isActive ? 'text-primary-light' : ''} />
                  {showLabel ? <span className="font-semibold tracking-wide">{t(item.label)}</span> : null}
                </Link>
              );
            })}
          </nav>

          <div className="app-sidebar__footer">
            <button
              onClick={handleLogout}
              className={`app-sidebar__logout ${collapsed && !mobileOpen ? 'app-sidebar__logout--icon-only' : ''}`}
            >
              <LogOut size={24} />
              {!collapsed || mobileOpen ? <span>{t('LOGOUT')}</span> : null}
            </button>
          </div>
        </div>
      </aside>

      {mobileOpen ? <div className="app-sidebar__backdrop d-lg-none" onClick={() => setMobileOpen(false)} /> : null}
    </>
  );
};

export default Sidebar;

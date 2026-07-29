import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, ExternalLink, ListTodo, Search, Timer, CheckCircle2, AlertCircle } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import taskService from '../services/taskService';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppInput from '../shared/components/ui/Input/AppInput';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';
import AppPageState from '../shared/components/ui/PageState/AppPageState';
import AppSelect from '../shared/components/ui/Select/AppSelect';
import { Minus, Plus } from 'lucide-react';
import AppStatCard from '../shared/components/ui/StatCard/AppStatCard';
import { formatDate } from '../utils/dateUtils';

const TASK_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

const getTaskTitle = (task, t) => {
  if (task.title) {
    return task.title;
  }

  if (task.description) {
    return task.description.length > 48 ? `${task.description.slice(0, 48)}...` : task.description;
  }

  return t('UNTITLED_TASK');
};

const MyTasksPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialStatus = searchParams.get('status') || 'ALL';

  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [expandedRows, setExpandedRows] = useState({});

  const isOrganizer = user?.role === 'ROLE_ORGANIZER' || user?.role === 'ORGANIZER';
  const isCollector = user?.role === 'ROLE_COLLECTOR' || user?.role === 'COLLECTOR';
  const isViewOnly = isOrganizer || isCollector;

  useEffect(() => {
    setCurrentPage(0);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    const fetchTasks = async () => {
      if (!user?.id) {
        setTasks([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await taskService.getMyTasks(user.id, {
          search: searchTerm || undefined,
          status: statusFilter === 'ALL' ? undefined : 
                 (statusFilter === 'COMPLETED' ? ['COMPLETED', 'CLOSED'] : 
                 (statusFilter === 'OVERDUE' ? undefined : statusFilter)),
          overdue: statusFilter === 'OVERDUE' ? true : undefined,
          page: currentPage,
          size: pageSize
        });

        setTasks(response.content || []);
        setTotalPages(response.totalPages || 0);
        setTotalElements(response.totalElements || 0);
      } catch (error) {
        console.error('Failed to fetch my tasks', error);
        setTasks([]);
        setTotalPages(0);
        setTotalElements(0);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [currentPage, pageSize, searchTerm, statusFilter, user?.id]);


  const startRecord = totalElements === 0 ? 0 : currentPage * pageSize + 1;
  const endRecord = totalElements === 0 ? 0 : Math.min((currentPage + 1) * pageSize, totalElements);
  const skeletonRows = Array.from({ length: Math.min(pageSize, 6) }, (_, index) => index);

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setCurrentPage(0);
  };

  const isMobileViewport = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  const toggleExpandedRow = (taskId) => {
    setExpandedRows((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleTaskRowClick = (taskId) => {
    if (isMobileViewport()) {
      toggleExpandedRow(taskId);
      return;
    }
    navigate(`/tasks/${taskId}`);
  };

  if (!user?.id && !loading) {
    return (
      <AppPageState
        title={t('TASK_ACCESS_UNAVAILABLE')}
        description={t('SIGN_IN_AGAIN_TASK')}
        tone="warning"
      />
    );
  }

  return (
    <div className="task-module-page animate-in">
      {/* Top Navigation */}
      <div className="meeting-detail__top-nav">
        <AppButton
          variant="ghost"
          onClick={() => {
            if (isCollector) navigate('/dashboard/collector');
            else if (isOrganizer) navigate('/dashboard/organizer');
            else navigate('/dashboard/employee');
          }}
          className="meeting-detail__back-link"
        >
          <ChevronLeft size={14} strokeWidth={3} /> {t('BACK_TO_DASHBOARD')}
        </AppButton>
      </div>

      <AppPageHeader
        title={t('MY_ASSIGNED_TASKS')}
        description={t('MY_TASKS_SUB')}
      />

      <AppCard className="app-toolbar">
        <div className="app-toolbar__row">
          <div className="app-toolbar__search">
            <Search className="app-toolbar__search-icon" size={16} />
            <AppInput
              type="text"
              placeholder={t('SEARCH_TASKS')}
              className="app-toolbar__search-input"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
          <AppSelect
            className="app-toolbar__select app-toolbar__select--small"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">{t('ALL_STATUSES')}</option>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(status)}
              </option>
            ))}
          </AppSelect>
          <AppButton variant="ghost" onClick={resetFilters} className="app-toolbar__reset">
            {t('RESET')}
          </AppButton>
          <AppSelect
            className="app-toolbar__select app-toolbar__select--small"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setCurrentPage(0);
            }}
          >
            {[5, 10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size} / {t('page')}
              </option>
            ))}
          </AppSelect>
        </div>
      </AppCard>

      <AppCard className="app-table-shell">
        {loading ? (
          <div className="app-table-scroll animate-pulse">
            <table className="app-table">
              <thead>
                <tr>
                  <th>{t('DIRECTIVE_TITLE')}</th>
                  <th className="meetings-page__desktop-only">{t('MEETING_CONTEXT')}</th>
                  <th className="meetings-page__desktop-only">{t('DEADLINE')}</th>
                  <th className="text-center meetings-page__desktop-only">{t('STATUS')}</th>
                  <th className="text-right meetings-page__desktop-only">{t('ACTIONS')}</th>
                  <th className="text-right meetings-page__mobile-only meetings-page__mobile-expand-header">
                    <span aria-hidden="true">+</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {skeletonRows.map((row) => (
                  <tr key={row}>
                    <td>
                      <div className="app-skeleton-line w-rem-12" />
                      <div className="app-skeleton-line w-rem-5 mt-2" />
                    </td>
                    <td className="meetings-page__desktop-only">
                      <div className="app-skeleton-line w-rem-10" />
                    </td>
                    <td className="meetings-page__desktop-only">
                      <div className="app-skeleton-line w-rem-7" />
                    </td>
                    <td className="text-center meetings-page__desktop-only">
                      <div className="app-skeleton-block mx-auto w-rem-6" />
                    </td>
                    <td className="text-right meetings-page__desktop-only">
                      <div className="d-flex align-items-center justify-content-end gap-2">
                        <div className="app-skeleton-block w-rem-2-25" />
                        <div className="app-skeleton-block w-rem-2-25" />
                      </div>
                    </td>
                    <td className="meetings-page__mobile-only meetings-page__mobile-expand-cell">
                      <div className="app-skeleton-block w-rem-2-25 ms-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tasks.length > 0 ? (
          <div className="app-table-scroll">
            <table className="app-table">
              <thead>
                <tr>
                  <th>{t('DIRECTIVE_TITLE')}</th>
                  <th className="meetings-page__desktop-only">{t('MEETING_CONTEXT')}</th>
                  <th className="meetings-page__desktop-only">{t('DEADLINE')}</th>
                  <th className="text-center meetings-page__desktop-only">{t('STATUS')}</th>
                  <th className="text-right meetings-page__desktop-only">{t('ACTIONS')}</th>
                  <th className="text-right meetings-page__mobile-only meetings-page__mobile-expand-header">
                    <span aria-hidden="true">+</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const isExpanded = !!expandedRows[task.id];
                  
                  return (
                    <React.Fragment key={task.id}>
                      <tr className="task-module-page__row" onClick={() => handleTaskRowClick(task.id)}>
                        <td>
                          <div className="task-module-page__title-cell">
                            <span className="task-module-page__task-title">{getTaskTitle(task, t)}</span>
                            <span className="task-module-page__task-meta">ID: T-{task.id}</span>
                          </div>
                        </td>
                        <td className="meetings-page__desktop-only">
                          <div className="task-module-page__meta-inline">
                            <ExternalLink size={14} />
                            <span>{task.meetingTitle || t('MEETING_NOT_LINKED')}</span>
                          </div>
                        </td>
                        <td className="meetings-page__desktop-only">
                          <div className="task-module-page__meta-inline">
                            <Calendar size={14} />
                            <span>{task.deadline ? formatDate(task.deadline) : t('NO_DEADLINE')}</span>
                          </div>
                        </td>
                        <td className="text-center meetings-page__desktop-only">
                          <StatusBadge status={task.status} />
                        </td>
                        <td className="text-right meetings-page__desktop-only">
                          <div className="task-module-page__actions">
                            <AppButton
                              variant="none"
                              className="app-icon-button"
                              data-tooltip={t('VIEW_TASK_DETAILS')}
                              onClick={(event) => {
                                event.stopPropagation();
                                navigate(`/tasks/${task.id}`);
                              }}
                              aria-label={t('VIEW_TASK_DETAILS')}
                              title={t('VIEW_TASK_DETAILS')}
                            >
                              <ExternalLink size={16} />
                            </AppButton>
                          </div>
                        </td>
                        <td className="meetings-page__mobile-only meetings-page__mobile-expand-cell">
                          <AppButton
                            variant="none"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleExpandedRow(task.id);
                            }}
                            className="meetings-page__mobile-expand-btn"
                            aria-label={isExpanded ? t('COLLAPSE') : t('EXPAND')}
                            title={isExpanded ? t('COLLAPSE') : t('EXPAND')}
                          >
                            {isExpanded ? <Minus size={18} /> : <Plus size={18} />}
                          </AppButton>
                        </td>
                      </tr>
                      <tr className={`meetings-page__mobile-details-row ${isExpanded ? ' is-open' : ''}`}>
                        <td colSpan={6}>
                          <div className="meetings-page__mobile-details">
                            <div className="meetings-page__mobile-details-item">
                              <span className="meetings-page__mobile-details-label">{t('MEETING_CONTEXT')}</span>
                              <span className="meetings-page__mobile-details-value">{task.meetingTitle || t('MEETING_NOT_LINKED')}</span>
                            </div>
                            <div className="meetings-page__mobile-details-item">
                              <span className="meetings-page__mobile-details-label">{t('DEADLINE')}</span>
                              <span className="meetings-page__mobile-details-value">{task.deadline ? formatDate(task.deadline) : t('NO_DEADLINE')}</span>
                            </div>
                            <div className="meetings-page__mobile-details-item">
                              <span className="meetings-page__mobile-details-label">{t('STATUS')}</span>
                              <StatusBadge status={task.status} />
                            </div>
                            <div className="meetings-page__mobile-details-item meetings-page__mobile-details-item--actions">
                              <span className="meetings-page__mobile-details-label">{t('ACTIONS')}</span>
                              <div className="meetings-page__mobile-action-group">
                                <AppButton
                                  variant="none"
                                  className="app-icon-button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    navigate(`/tasks/${task.id}`);
                                  }}
                                  aria-label={t('VIEW_TASK_DETAILS')}
                                  title={t('VIEW_TASK_DETAILS')}
                                >
                                  <ExternalLink size={16} />
                                </AppButton>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="app-table-empty">
            <AlertCircle size={40} className="app-table-empty__icon" />
            <h3 className="app-table-empty__title">{t('NO_RECORDS_FOUND')}</h3>
            <p className="app-table-empty__description">
              {t('NO_MATCHING_TASKS')}
            </p>
          </div>
        )}
      </AppCard>

      <AppCard className="app-pagination">
        <p className="app-pagination__summary">
          {t('SHOWING_TASKS', {
            start: String(startRecord),
            end: String(endRecord),
            total: String(totalElements)
          })}
        </p>
        <div className="app-pagination__controls">
          <AppButton
            variant="secondary"
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
            disabled={currentPage === 0}
          >
            <ChevronLeft size={14} />
            <span>{t('PREVIOUS')}</span>
          </AppButton>
          <span className="app-pagination__status">
            {t('PAGE_INFO', {
              current: totalPages === 0 ? 0 : currentPage + 1,
              total: Math.max(totalPages, 1)
            })}
          </span>
          <AppButton
            variant="secondary"
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, Math.max(totalPages - 1, 0)))}
            disabled={totalPages === 0 || currentPage >= totalPages - 1}
          >
            <span>{t('NEXT')}</span>
            <ChevronRight size={14} />
          </AppButton>
        </div>
      </AppCard>
    </div>
  );
};

export default MyTasksPage;

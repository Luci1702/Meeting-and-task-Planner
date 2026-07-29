import React, { useEffect, useState, useMemo } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  MessageSquare,
  Search,
  Timer,
  Users,
  UserRoundPlus,
  X,
  CheckCircle,
  Loader2,
  ShieldCheck,
  Clock,
  Minus,
  Plus
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

import StatusBadge from '../components/common/StatusBadge';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import taskService from '../services/taskService';
import meetingService from '../services/meetingService';
import { formatDate } from '../utils/dateUtils';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppInput from '../shared/components/ui/Input/AppInput';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';
import AppSelect from '../shared/components/ui/Select/AppSelect';
import AppTable from '../shared/components/ui/Table/AppTable';
import AppPagination from '../shared/components/ui/Pagination/AppPagination';
import AppModal from '../shared/components/ui/Modal/AppModal';

const STATUS_OPTIONS = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

const getPrimaryAssignee = (task) => {
  if (!task.assignedUsers || task.assignedUsers.length === 0) {
    return null;
  }

  return task.assignedUsers[0];
};

const TaskMonitorPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { notify } = useNotifications();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialStatus = searchParams.get('status') || 'ALL';

  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [departments, setDepartments] = useState([]);
  const [expandedTaskId, setExpandedTaskId] = useState(null);
  const [expandedMobileRows, setExpandedMobileRows] = useState({});
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Handover State
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [selectedTaskForHandover, setSelectedTaskForHandover] = useState(null);
  const [targetPersonnelId, setTargetPersonnelId] = useState(null);
  const [departmentPersonnel, setDepartmentPersonnel] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const [fetchingPersonnel, setFetchingPersonnel] = useState(false);

  const isOrganizer = user?.role === 'ROLE_ORGANIZER' || user?.role === 'ORGANIZER';

  useEffect(() => {
    setCurrentPage(0);
  }, [departmentFilter, searchTerm, statusFilter]);

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await meetingService.getDepartments();
        setDepartments(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Failed to load departments', error);
      }
    };
    loadDepartments();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await taskService.getAllTasks({
        search: searchTerm || undefined,
        status: statusFilter === 'ALL' ? undefined : 
               (statusFilter === 'COMPLETED' ? ['COMPLETED', 'CLOSED'] : 
               (statusFilter === 'OVERDUE' ? undefined : statusFilter)),
        overdue: statusFilter === 'OVERDUE' ? true : undefined,
        department: departmentFilter === 'ALL' ? undefined : departmentFilter,
        page: currentPage,
        size: pageSize
      });

      setTasks(response.content || []);
      setTotalPages(response.totalPages || 0);
      setTotalElements(response.totalElements || 0);
    } catch (error) {
      console.error('Failed to fetch all tasks', error);
      setTasks([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [currentPage, departmentFilter, pageSize, searchTerm, statusFilter]);

  const toggleExpand = (taskId) => {
    setExpandedTaskId((currentId) => (currentId === taskId ? null : taskId));
  };

  const isMobileViewport = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  const toggleMobileRow = (taskId) => {
    setExpandedMobileRows((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleTaskCellClick = (taskId) => {
    if (isMobileViewport()) {
      toggleMobileRow(taskId);
      return;
    }
    navigate(`/tasks/${taskId}`);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setDepartmentFilter('ALL');
    setCurrentPage(0);
  };

  const openHandoverModal = async (task) => {
    setSelectedTaskForHandover(task);
    setShowHandoverModal(true);
    setFetchingPersonnel(true);
    try {
      const personnelList = await meetingService.getUsersByDepartment(task.department);
      // Filter out current assignees
      const currentAssigneeIds = task.assignedUsers?.map(u => u.id) || [];
      setDepartmentPersonnel(personnelList.filter(p => !currentAssigneeIds.includes(p.id)));
    } catch (error) {
      console.error('Failed to fetch department personnel', error);
      setDepartmentPersonnel([]);
    } finally {
      setFetchingPersonnel(false);
    }
  };

  const handleHandover = async () => {
    if (!selectedTaskForHandover || !targetPersonnelId) return;
    setIsSaving(true);
    try {
      await taskService.handoverTask(selectedTaskForHandover.id, targetPersonnelId);
      setShowHandoverModal(false);
      setSelectedTaskForHandover(null);
      setTargetPersonnelId(null);
      fetchTasks();
      notify({ type: 'success', title: t('HANDOVER_SUCCESSFUL'), message: t('DIRECTIVE_REASSIGNED') });
    } catch (error) {
      console.error('Handover failed', error);
    } finally {
      setIsSaving(false);
    }
  };

  const renderTaskProgress = (task) => {
    return (
      <div className="task-monitor-page__expand-content">
        <div className="task-monitor-page__expand-indicator" />
        <div className="task-monitor-page__progress-info">
          <div className="task-monitor-page__progress-header">
            <Clock size={14} className="text-primary-light" />
            <h4 className="task-monitor-page__progress-title">{t('PROGRESS_DETAILS')}</h4>
          </div>
          
          <div className="task-monitor-page__progress-box">
            <div>
              <p className="task-monitor-page__progress-label">{t('LATEST_STATUS_REMARKS')}</p>
              <p className="task-monitor-page__progress-text task-monitor-page__progress-text--important">
                {task.remarks || t('NO_REMARKS_YET')}
              </p>
            </div>
            
            <div className="task-monitor-page__remarks">
              <p className="task-monitor-page__progress-label">{t('DESCRIPTION')}</p>
              <p className="task-monitor-page__progress-text">
                {task.description || t('NO_DESCRIPTION')}
              </p>
            </div>

            <div className="task-monitor-page__progress-footer">
              <div className="task-monitor-page__progress-meta">
                <Calendar size={12} />
                <span>{t('DEADLINE')}: {task.deadline ? formatDate(task.deadline) : t('NO_DEADLINE')}</span>
              </div>
              <div className="task-monitor-page__progress-meta task-monitor-page__progress-meta--primary">
                <ShieldCheck size={12} />
                <span>{t('ASSIGNED_TO')}: {task.assignedUsers?.map(u => u.name).join(', ') || t('UNASSIGNED')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const columns = useMemo(() => [
    {
      header: t('DIRECTIVE_TITLE'),
      render: (task) => (
        <div className="task-module-page__title-cell">
          <span className="task-module-page__task-title">{task.title || t('UNTITLED_TASK')}</span>
          <span className="task-module-page__task-meta">{t('ID')}: T-{task.id}</span>
        </div>
      )
    },
    {
      header: t('PERSONNEL'),
      className: 'task-module-page__desktop-only',
      render: (task) => {
        const primaryAssignee = getPrimaryAssignee(task);
        return task.assignedUsers && task.assignedUsers.length > 0 ? (
          <div className="task-module-page__personnel">
            <div className="task-module-page__avatar">{primaryAssignee.name.charAt(0)}</div>
            <div className="d-flex flex-column">
              <span className="task-module-page__personnel-name">{primaryAssignee.name}</span>
              {task.assignedUsers.length > 1 && (
                <span className="text-[10px] text-primary-light font-bold">+{task.assignedUsers.length - 1} {t('OTHERS')}</span>
              )}
            </div>
          </div>
        ) : (
          <span className="task-module-page__muted">{t('UNASSIGNED')}</span>
        );
      }
    },
    {
      header: t('DEPARTMENT'),
      className: 'task-module-page__desktop-only',
      render: (task) => (
        <span className="app-chip">{t((task.department || '').toUpperCase().replace(' ', '_')) || t('NO_DEPARTMENT')}</span>
      )
    },
    {
      header: t('DEADLINE'),
      render: (task) => (
        <div className="task-module-page__meta-inline">
          <Calendar size={14} />
          <span>{task.deadline ? formatDate(task.deadline) : t('NO_DEADLINE')}</span>
        </div>
      )
    },
    {
      header: t('STATUS'),
      className: 'text-center task-module-page__desktop-only',
      render: (task) => <StatusBadge status={task.status} />
    },
    {
      header: t('ACTIONS'),
      className: 'text-right task-module-page__desktop-only',
      render: (task) => (
        <div className="task-module-page__actions">
          {isOrganizer && (task.status === 'PENDING' || task.status === 'IN_PROGRESS') && (
            <AppButton
              variant="none"
              className="app-icon-button"
              data-tooltip={t('HANDOVER_TASK')}
              onClick={(event) => {
                event.stopPropagation();
                openHandoverModal(task);
              }}
              aria-label={t('HANDOVER_TASK')}
              title={t('HANDOVER_TASK')}
            >
              <UserRoundPlus size={16} />
            </AppButton>
          )}
          <AppButton
            variant="none"
            className="app-icon-button"
            data-tooltip={expandedTaskId === task.id ? t('HIDE_PROGRESS') : t('SHOW_PROGRESS')}
            onClick={(event) => {
              event.stopPropagation();
              toggleExpand(task.id);
            }}
            aria-label={expandedTaskId === task.id ? t('HIDE_PROGRESS') : t('SHOW_PROGRESS')}
            title={expandedTaskId === task.id ? t('HIDE_PROGRESS') : t('SHOW_PROGRESS')}
          >
            {expandedTaskId === task.id ? <ChevronUp size={16} /> : <MessageSquare size={16} />}
          </AppButton>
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
      )
    }
  ], [t, isOrganizer, expandedTaskId, navigate]);

  return (
    <div className="task-module-page animate-in">
      <AppPageHeader
        title={t('TASK_MONITOR')}
        description={t('TASK_MONITOR_SUB')}
      />

      <AppCard className="app-toolbar task-monitor-page__toolbar overflow-visible">
        <div className="app-toolbar__row task-monitor-page__toolbar-row">
          <div className="task-monitor-page__toolbar-group task-monitor-page__toolbar-group--primary">
            <div className="app-toolbar__search task-monitor-page__search">
              <Search className="app-toolbar__search-icon" size={16} />
              <AppInput
                type="text"
                placeholder={t('SEARCH_TASK_MONITOR')}
                className="app-toolbar__search-input"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <AppSelect
              className="app-toolbar__select app-toolbar__select--small task-monitor-page__select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="ALL">{t('ALL_STATUSES')}</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {t(status)}
                </option>
              ))}
            </AppSelect>
            <AppSelect
              className="app-toolbar__select app-toolbar__select--small task-monitor-page__select"
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
            >
              <option value="ALL">{t('ALL_DEPARTMENTS')}</option>
              {departments.map((dept) => (
                <option key={dept.id || dept.name} value={dept.name}>
                  {t(dept.name.toUpperCase().replace(/\s+/g, '_')) || dept.name}
                </option>
              ))}
            </AppSelect>
          </div>
          <div className="task-monitor-page__toolbar-group task-monitor-page__toolbar-group--secondary">
            <AppSelect
              className="app-toolbar__select app-toolbar__select--small task-monitor-page__select task-monitor-page__select--page-size"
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
            <AppButton variant="ghost" onClick={resetFilters} className="app-toolbar__reset task-monitor-page__reset">
              {t('RESET')}
            </AppButton>
          </div>
        </div>
      </AppCard>

      <AppCard className="app-table-shell">
        <AppTable
          columns={columns}
          data={tasks}
          loading={loading}
          onRowClick={(task) => handleTaskCellClick(task.id)}
          emptyMessage={t('NO_RECORDS_FOUND')}
          expandedRowRender={renderTaskProgress}
          expandedRowId={expandedTaskId}
        />
      </AppCard>

      <AppPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalElements={totalElements}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        itemLabel={t('tasks')}
      />

      <AppModal
        show={showHandoverModal}
        onClose={() => { setShowHandoverModal(false); setSelectedTaskForHandover(null); setTargetPersonnelId(null); }}
        title={t('HANDOVER_TASK')}
        subtitle={t('HANDOVER_SUB')}
        icon={UserRoundPlus}
        footer={
          <div className="task-modal__actions w-100 justify-content-between">
            <AppButton variant="secondary" onClick={() => { setShowHandoverModal(false); setSelectedTaskForHandover(null); setTargetPersonnelId(null); }} className="px-4 py-2 small fw-bold uppercase">{t('CANCEL')}</AppButton>
            <AppButton onClick={handleHandover} disabled={!targetPersonnelId || isSaving} className="px-4 py-2 small fw-bold uppercase">
              {isSaving ? <Loader2 className="animate-spin" size={14} /> : <><ShieldCheck size={16} strokeWidth={3} className="me-2" /> <span>{t('CONFIRM_HANDOVER')}</span></>}
            </AppButton>
          </div>
        }
      >
        <div className="mb-4">
          <p className="text-xs font-bold text-slate-500 uppercase mb-2">{t('DIRECTIVE_TITLE')}</p>
          <p className="text-sm fw-bold text-slate-700">{selectedTaskForHandover?.title}</p>
        </div>

        <p className="text-xs font-bold text-slate-500 uppercase mb-3">{t('SELECT_NEW_PERSONNEL')}</p>
        {fetchingPersonnel ? (
          <div className="py-5 text-center">
            <Loader2 size={32} className="animate-spin text-primary mx-auto mb-2" />
            <p className="text-xs text-slate-400">{t('FETCHING_STAFF')}</p>
          </div>
        ) : (
          <div className="task-manager__staff-grid custom-scrollbar" style={{ maxHeight: '200px' }}>
            {departmentPersonnel.length > 0 ? departmentPersonnel.map(u => {
              const isSelected = targetPersonnelId === u.id;
              return (
                <div
                  key={u.id}
                  onClick={() => setTargetPersonnelId(u.id)}
                  className={`task-manager__staff-card ${isSelected ? 'task-manager__staff-card--active' : ''}`}
                >
                  <div className="task-manager__staff-checkbox">{isSelected && <CheckCircle size={12} strokeWidth={3} />}</div>
                  <div className="task-manager__staff-info">
                    <span className="task-manager__staff-name">{u.name}</span>
                  </div>
                </div>
              );
            }) : <div className="py-5 text-center"><p className="text-xs text-slate-400">{t('NO_OTHER_STAFF')}</p></div>}
          </div>
        )}
      </AppModal>
    </div>
  );
};

export default TaskMonitorPage;

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Download,
  FileSearch,
  Loader2,
  Minus,
  Plus,
  Search,
  UserSquare2
} from 'lucide-react';

import PageState from '../components/common/PageState';
import { useLanguage } from '../context/LanguageContext';
import userLogService from '../services/userLogService';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppInput from '../shared/components/ui/Input/AppInput';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';
import AppSelect from '../shared/components/ui/Select/AppSelect';
import AppStatCard from '../shared/components/ui/StatCard/AppStatCard';
import AppStatusBadge from '../shared/components/ui/StatusBadge/AppStatusBadge';
import { formatDate } from '../utils/dateUtils';

const ITEMS_PER_PAGE = 10;

const deriveStatus = (log, action, details) => {
  if (log.status) {
    return log.status;
  }

  const normalizedAction = String(action || '').toLowerCase();
  const haystack = `${normalizedAction} ${details}`.toLowerCase();

  if (normalizedAction.includes('login')) {
    return 'Active';
  }

  if (normalizedAction.includes('logout')) {
    return 'Inactive';
  }

  if (haystack.includes('completed') || haystack.includes('closed')) {
    return 'Completed';
  }

  if (haystack.includes('in progress')) {
    return 'In Progress';
  }

  if (haystack.includes('overdue')) {
    return 'Overdue';
  }

  if (haystack.includes('pending')) {
    return 'Pending';
  }

  if (
    haystack.includes('assign task') ||
    haystack.includes('task assigned') ||
    haystack.includes('assigned task')
  ) {
    return 'Pending';
  }

  return 'Inactive';
};

const getLoginAction = (action) => {
  const value = String(action || '').toUpperCase();

  if (value.includes('LOGIN')) {
    return 'LOGIN';
  }

  if (value.includes('LOGOUT')) {
    return 'LOGOUT';
  }

  return 'N/A';
};

const getAuthEventTimestamp = (log) => {
  const rawTimestamp =
    log?.timestamp || log?.createdAt || log?.updatedAt || log?.dateTime || log?.logTime || null;

  if (!rawTimestamp) {
    return 0;
  }

  const parsed = new Date(rawTimestamp);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
};

const buildLatestLoginStatusByUser = (logs) => {
  const latestStatusByUser = new Map();

  logs.forEach((log) => {
    const action = String(log?.action || '').toUpperCase();
    if (!action.includes('LOGIN') && !action.includes('LOGOUT')) {
      return;
    }

    const key = String(log.userId ?? '');
    const sortableTime = getAuthEventTimestamp(log);
    const nextStatus = action.includes('LOGOUT') ? 'Inactive' : 'Active';
    const existing = latestStatusByUser.get(key);

    if (!existing || sortableTime >= existing.sortableTime) {
      latestStatusByUser.set(key, { status: nextStatus, sortableTime });
    }
  });

  return latestStatusByUser;
};

const buildLatestLoginActionByUser = (logs) => {
  const latestActionByUser = new Map();

  logs.forEach((log) => {
    const action = String(log?.action || '').toUpperCase();
    if (!action.includes('LOGIN') && !action.includes('LOGOUT')) {
      return;
    }

    const key = String(log.userId ?? '');
    const sortableTime = getAuthEventTimestamp(log);
    const nextAction = action.includes('LOGOUT') ? 'LOGOUT' : 'LOGIN';
    const existing = latestActionByUser.get(key);

    if (!existing || sortableTime >= existing.sortableTime) {
      latestActionByUser.set(key, { action: nextAction, sortableTime });
    }
  });

  return latestActionByUser;
};

const buildLatestAuthLogByUser = (logs) => {
  const latestAuthLogByUser = new Map();

  logs.forEach((log) => {
    const action = String(log?.action || '').toUpperCase();
    if (!action.includes('LOGIN') && !action.includes('LOGOUT')) {
      return;
    }

    const key = String(log.userId ?? '');
    const sortableTime = getAuthEventTimestamp(log);
    const existing = latestAuthLogByUser.get(key);

    if (!existing || sortableTime >= existing.sortableTime) {
      latestAuthLogByUser.set(key, { log, sortableTime });
    }
  });

  return latestAuthLogByUser;
};

const dedupeLogsByEmployee = (items) => {
  const latestByEmployee = new Map();

  items.forEach((item) => {
    const key = String(item.employeeId || item.employeeName || item.id);
    const existing = latestByEmployee.get(key);

    if (!existing || (item.sortableTime || 0) > (existing.sortableTime || 0)) {
      latestByEmployee.set(key, item);
    }
  });

  return Array.from(latestByEmployee.values());
};

const createEmployeeRow = (
  employee,
  latestLog,
  latestAuthLog,
  index,
  latestLoginStatusByUser,
  latestLoginActionByUser,
  t
) => {
  const row = normalizeLog(
    latestLog || {
      id: `employee-${employee.id}-${index}`,
      userId: employee.userId,
      userName: employee.name,
      department: employee.department,
      action: '',
      details: t('NO_ACTIVITY_YET'),
      timestamp: null
    },
    employee,
    index,
    t
  );

  const loginState = latestLoginStatusByUser.get(String(employee.userId));
  const loginActionState = latestLoginActionByUser.get(String(employee.userId));
  const latestAuthRow = latestAuthLog ? normalizeLog(latestAuthLog.log, employee, index, t) : null;

  return {
    ...row,
    loginAction: loginActionState?.action || 'N/A',
    date: latestAuthRow?.date || row.date,
    time: latestAuthRow?.time || row.time,
    sortableTime: latestAuthRow?.sortableTime || row.sortableTime,
    status: loginState?.status || 'Inactive'
  };
};

const normalizeLog = (log, employee, index, t) => {
  const role = employee?.role || log.role || '';
  const employeeName =
    employee?.name ||
    log.employeeName ||
    log.userName ||
    log.name ||
    log.employee?.name ||
    log.user?.name ||
    t('UNKNOWN_USER');

  const employeeId =
    employee?.id ||
    log.employeeId ||
    log.userId ||
    log.employee?.employeeId ||
    log.user?.employeeId ||
    log.employee?.id ||
    log.user?.id ||
    'N/A';

  const action = log.action || log.activity || log.event || log.description || t('UNKNOWN_ACTION');
  const details = log.details || log.description || log.message || t('N/A');
  const status = deriveStatus(log, action, details);
  const loginAction = getLoginAction(action);
  const rawTimestamp = log.timestamp || log.createdAt || log.updatedAt || log.dateTime || log.logTime || null;
  const department = employee?.department || log.department || t('N/A');

  let dateValue = log.date || '';
  let timeValue = log.time || '';
  let sortableTime = 0;

  if (rawTimestamp) {
    const parsed = new Date(rawTimestamp);
    if (!Number.isNaN(parsed.getTime())) {
      dateValue = formatDate(parsed);
      timeValue = parsed.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      sortableTime = parsed.getTime();
    }
  }

  if (!sortableTime && dateValue) {
    const parsedDate = new Date(`${dateValue}T${timeValue || '00:00:00'}`);
    if (!Number.isNaN(parsedDate.getTime())) {
      sortableTime = parsedDate.getTime();
    }
  }

  return {
    id: log.id || `${employeeId}-${index}`,
    employeeName,
    employeeId,
    loginAction,
    details: t(details),
    status: status?.toUpperCase(),
    role: t(role),
    department: t(department?.toUpperCase()),
    date: dateValue,
    time: timeValue || t('N/A'),
    sortableTime
  };
};

const downloadCsv = (rows) => {
  const headers = ['Employee Name', 'Employee ID', 'Login Action', 'Date', 'Time', 'Status'];
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      [row.employeeName, row.employeeId, row.loginAction, row.date || 'N/A', row.time || 'N/A', row.status]
        .map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `user-logs-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const UserLogs = () => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortDirection, setSortDirection] = useState('desc');
  const [expandedRows, setExpandedRows] = useState({});

  // Extract unique departments for the filter dropdown
  const departments = useMemo(() => {
    const set = new Set();
    logs.forEach(log => {
      if (log.department && log.department !== 'N/A') {
        set.add(log.department);
      }
    });
    return Array.from(set).sort();
  }, [logs]);

  const fetchLogs = async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      }
      setError('');
      const [logResponse, employeeResponse] = await Promise.all([
        userLogService.getUserLogs(),
        userLogService.getEmployees()
      ]);

      const payload = Array.isArray(logResponse)
        ? logResponse
        : logResponse?.content || logResponse?.data || logResponse?.logs || [];
      const employees = Array.isArray(employeeResponse)
        ? employeeResponse
        : employeeResponse?.content || employeeResponse?.data || employeeResponse?.employees || [];

      const visibleEmployees = employees.filter((employee) => {
        const role = String(employee.role || '').toUpperCase();
        return !role.includes('COLLECTOR') && !role.includes('ORGANIZER');
      });
      const latestLoginStatusByUser = buildLatestLoginStatusByUser(payload);
      const latestLoginActionByUser = buildLatestLoginActionByUser(payload);
      const latestAuthLogByUser = buildLatestAuthLogByUser(payload);

      const latestLogByUserId = new Map();
      payload.forEach((log, index) => {
        const employee = visibleEmployees.find((item) => String(item.userId) === String(log.userId));
        if (!employee) {
          return;
        }

        const normalized = normalizeLog(log, employee, index, t);
        const existing = latestLogByUserId.get(String(log.userId));

        if (!existing || (normalized.sortableTime || 0) > (existing.sortableTime || 0)) {
          latestLogByUserId.set(String(log.userId), normalized);
        }
      });

      const employeeRows = visibleEmployees.map((employee, index) =>
        createEmployeeRow(
          employee,
          latestLogByUserId.get(String(employee.userId)),
          latestAuthLogByUser.get(String(employee.userId)),
          index,
          latestLoginStatusByUser,
          latestLoginActionByUser,
          t
        )
      );

      setLogs(dedupeLogsByEmployee(employeeRows));
    } catch (fetchError) {
      console.error('Failed to fetch user logs', fetchError);
      setError(fetchError.response?.data?.message || t('UNABLE_LOAD_LOGS'));
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(true);
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      fetchLogs(false);
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, []);

  const filteredLogs = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return [...logs]
      .filter((log) => {
        const matchesName = !normalizedSearch || log.employeeName.toLowerCase().includes(normalizedSearch);
        const matchesDate = !dateFilter || log.date === dateFilter;
        const matchesDept = !deptFilter || log.department === deptFilter;
        return matchesName && matchesDate && matchesDept;
      })
      .sort((a, b) => {
        if (sortDirection === 'asc') {
          return (a.sortableTime || 0) - (b.sortableTime || 0);
        }
        return (b.sortableTime || 0) - (a.sortableTime || 0);
      });
  }, [dateFilter, deptFilter, logs, searchTerm, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / ITEMS_PER_PAGE));
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredLogs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [currentPage, filteredLogs]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, dateFilter, deptFilter, sortDirection]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  return (
    <div className="user-logs-page animate-in">
      <AppPageHeader
        title={t('USER_ACTIVITY_LOGS')}
        description={t('USER_LOGS_SUB')}
        actions={
          <div className="d-flex align-items-center gap-3">
            <div className="user-logs-page__log-count">
              <span className="user-logs-page__log-count-label">{t('TOTAL_LOGS')}</span>
              <span className="user-logs-page__log-count-value">{logs.length}</span>
            </div>
            <AppButton
              onClick={() => downloadCsv(filteredLogs)}
              className="py-1.5 text-xs"
              disabled={!filteredLogs.length}
            >
              <Download size={14} />
              <span>{t('EXPORT_CSV')}</span>
            </AppButton>
          </div>
        }
      />

      <AppCard className="user-logs-page__filters overflow-visible">
        <div className="user-logs-page__filter-row">
          <div className="user-logs-page__field user-logs-page__field--search">
            <Search className="user-logs-page__field-icon" size={14} />
            <AppInput
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={t('SEARCH_BY_EMPLOYEE')}
              className="user-logs-page__input"
            />
          </div>
          <div className="user-logs-page__field">
            <CalendarDays className="user-logs-page__field-icon" size={14} />
            <AppInput
              type="date"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              className="user-logs-page__input"
            />
          </div>
          <div className="user-logs-page__field">
            <UserSquare2 className="user-logs-page__field-icon" size={14} />
            <AppSelect
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="app-input user-logs-page__input"
            >
              <option value="">{t('ALL_DEPARTMENTS')}</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{t(dept.toUpperCase().replace(' ', '_'))}</option>
              ))}
            </AppSelect>
          </div>
          <AppButton
            variant="none"
            onClick={() => {
              setSearchTerm('');
              setDateFilter('');
              setDeptFilter('');
              setSortDirection('desc');
            }}
            className="user-logs-page__reset"
          >
            {t('RESET')}
          </AppButton>
        </div>
      </AppCard>

      <AppCard className="app-table-shell">
        {loading ? (
          <div className="user-logs-page__loading">
            <Loader2 className="user-logs-page__loading-icon" size={32} />
            <p className="user-logs-page__loading-text">{t('FETCHING_LOGS')}</p>
          </div>
        ) : error ? (
          <PageState
            icon={AlertTriangle}
            title={t('UNABLE_LOAD_LOGS')}
            description={t(error) || t('UNABLE_LOAD_LOGS')}
            actionLabel={t('TRY_AGAIN')}
            onAction={fetchLogs}
            tone="danger"
            compact
          />
        ) : filteredLogs.length === 0 ? (
          <PageState
            icon={FileSearch}
            title={t('NO_LOGS_FOUND')}
            description={t('NO_LOGS_MATCH')}
            actionLabel={t('CLEAR_FILTERS')}
            onAction={() => {
              setSearchTerm('');
              setDateFilter('');
              setSortDirection('desc');
            }}
            tone="warning"
            compact
          />
        ) : (
          <>
            <div className="app-table-scroll">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>{t('EMPLOYEE')}</th>
                    <th className="user-logs-page__desktop-only">{t('ID')}</th>
                    <th className="text-center user-logs-page__desktop-only">{t('ACTION')}</th>
                    <th className="user-logs-page__desktop-only">{t('DETAILS')}</th>
                    <th className="user-logs-page__desktop-only">{t('DEPT')}</th>
                    <th>{t('DATE')}</th>
                    <th className="user-logs-page__desktop-only">{t('TIME')}</th>
                    <th className="text-center user-logs-page__desktop-only">{t('STATUS')}</th>
                    <th className="text-right user-logs-page__mobile-only user-logs-page__mobile-expand-header">
                      <span aria-hidden="true">+</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLogs.map((log) => {
                    const isExpanded = !!expandedRows[log.id];

                    return (
                      <React.Fragment key={log.id}>
                        <tr>
                          <td>
                            <div className="user-logs-page__employee">
                              <div className="user-logs-page__employee-icon">
                                <UserSquare2 size={14} />
                              </div>
                              <div className="min-w-0">
                                <div className="user-logs-page__employee-name">{log.employeeName}</div>
                              </div>
                            </div>
                          </td>
                          <td className="user-logs-page__desktop-only">
                            <span className="user-logs-page__id">#{log.employeeId}</span>
                          </td>
                          <td className="text-center user-logs-page__desktop-only">
                            {log.loginAction !== 'N/A' ? <AppStatusBadge status={log.loginAction} /> : <span className="user-logs-page__time">{t('N/A')}</span>}
                          </td>
                          <td className="user-logs-page__desktop-only">
                            <span className="user-logs-page__details" title={log.details}>
                              {log.details}
                            </span>
                          </td>
                          <td className="user-logs-page__desktop-only">
                            <span className="user-logs-page__department">{log.department}</span>
                          </td>
                          <td>
                            <span className="user-logs-page__date">{log.date || t('N/A')}</span>
                          </td>
                          <td className="user-logs-page__desktop-only">
                            <span className="user-logs-page__time">{log.time || t('N/A')}</span>
                          </td>
                          <td className="text-center user-logs-page__desktop-only">
                            <AppStatusBadge status={log.status} />
                          </td>
                          <td className="user-logs-page__mobile-only user-logs-page__mobile-expand-cell">
                            <AppButton
                              variant="none"
                              onClick={() => setExpandedRows((prev) => ({ ...prev, [log.id]: !prev[log.id] }))}
                              className="user-logs-page__mobile-expand-btn"
                              aria-label={isExpanded ? t('COLLAPSE') : t('EXPAND')}
                              title={isExpanded ? t('COLLAPSE') : t('EXPAND')}
                            >
                              {isExpanded ? <Minus size={18} /> : <Plus size={18} />}
                            </AppButton>
                          </td>
                        </tr>
                        <tr className={`user-logs-page__mobile-details-row${isExpanded ? ' is-open' : ''}`}>
                          <td colSpan="9">
                            <div className="user-logs-page__mobile-details">
                              <div className="user-logs-page__mobile-item">
                                <span className="user-logs-page__mobile-label">{t('ID')}</span>
                                <span className="user-logs-page__id">#{log.employeeId}</span>
                              </div>
                              <div className="user-logs-page__mobile-item">
                                <span className="user-logs-page__mobile-label">{t('ACTION')}</span>
                                {log.loginAction !== 'N/A' ? <AppStatusBadge status={log.loginAction} /> : <span className="user-logs-page__time">{t('N/A')}</span>}
                              </div>
                              <div className="user-logs-page__mobile-item user-logs-page__mobile-item--details">
                                <span className="user-logs-page__mobile-label">{t('DETAILS')}</span>
                                <span className="user-logs-page__mobile-value">{log.details}</span>
                              </div>
                              <div className="user-logs-page__mobile-item">
                                <span className="user-logs-page__mobile-label">{t('DEPT')}</span>
                                <span className="user-logs-page__department">{log.department}</span>
                              </div>
                              <div className="user-logs-page__mobile-item">
                                <span className="user-logs-page__mobile-label">{t('TIME')}</span>
                                <span className="user-logs-page__time">{log.time || t('N/A')}</span>
                              </div>
                              <div className="user-logs-page__mobile-item">
                                <span className="user-logs-page__mobile-label">{t('STATUS')}</span>
                                <AppStatusBadge status={log.status} />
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

            <div className="user-logs-page__pagination">
              <p className="user-logs-page__page-text">
                {t('SHOWING_LOGS', {
                  start: (currentPage - 1) * ITEMS_PER_PAGE + 1,
                  end: Math.min(currentPage * ITEMS_PER_PAGE, filteredLogs.length),
                  total: filteredLogs.length
                })}
              </p>
              <div className="user-logs-page__pagination-actions">
                <AppButton
                  variant="secondary"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage === 1}
                  className="user-logs-page__pager"
                >
                  {t('PREVIOUS')}
                </AppButton>
                <span className="user-logs-page__page-indicator">
                  {t('PAGE_INFO', {
                    current: currentPage,
                    total: totalPages
                  })}
                </span>
                <AppButton
                  variant="secondary"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={currentPage === totalPages}
                  className="user-logs-page__pager"
                >
                  {t('NEXT')}
                </AppButton>
              </div>
            </div>
          </>
        )}
      </AppCard>
    </div>
  );
};

export default UserLogs;

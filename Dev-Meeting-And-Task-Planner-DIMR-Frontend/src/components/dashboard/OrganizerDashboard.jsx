import React, { useEffect, useState } from 'react';
import { Activity, Calendar, ChevronRight, Download, ListTodo, Percent, Plus, BarChart as BarChartIcon, PieChart as PieChartIcon, CheckCircle, XCircle, List, CheckSquare, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

import { useLanguage } from '../../context/LanguageContext';
import analyticsService from '../../services/analyticsService';
import AppButton from '../../shared/components/ui/Button/AppButton';
import AppCard from '../../shared/components/ui/Card/AppCard';
import AppPageHeader from '../../shared/components/ui/PageHeader/AppPageHeader';
import AppStatCard from '../../shared/components/ui/StatCard/AppStatCard';
import AppStatusBadge from '../../shared/components/ui/StatusBadge/AppStatusBadge';
import userLogService from '../../services/userLogService';
import DepartmentFinancialYearTrendCard from './DepartmentFinancialYearTrendCard';

const OrganizerDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [data, logsResponse] = await Promise.all([
          analyticsService.getOrganizerStats(),
          userLogService.getUserLogs({ page: 0, size: 20 }) // Fetch more to allow for filtering
        ]);

        const rawLogs = Array.isArray(logsResponse) ? logsResponse : (logsResponse.content || []);

        // Transform and filter logs to match activity format (exclude Login/Logout)
        const logs = rawLogs
          .filter(log => {
            const action = (log.action || '').toUpperCase();
            return !action.includes('LOGIN') && !action.includes('LOGOUT');
          })
          .map(log => ({
            userName: log.userName || log.employeeName || log.user?.name || t('SYSTEM'),
            action: (log.action || log.description || '').replace(/_/g, ' '),
            details: (log.details || log.description || '').replace(/_/g, ' '),
            timestamp: log.timestamp || log.createdAt || log.logTime,
            type: log.action?.includes('task') ? 'task' : 'general'
          }));

        setStats({
          ...data,
          recentActivities: logs.slice(0, 5)
        });
      } catch (error) {
        console.error('Failed to fetch organizer stats', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();

    // Enable real-time updates via periodic polling every 30 seconds
    const refreshInterval = setInterval(fetchStats, 30000);
    window.addEventListener('focus', fetchStats);

    return () => {
      clearInterval(refreshInterval);
      window.removeEventListener('focus', fetchStats);
    };
  }, []);

  const statSkeletons = Array.from({ length: 9 }, (_, index) => index);
  const rowSkeletons = Array.from({ length: 5 }, (_, index) => index);

  if (loading) {
    return (
      <div className="dashboard-page__skeleton animate-pulse">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-end gap-4">
          <div>
            <div className="dashboard-page__skeleton-line dashboard-page__skeleton-line--title" />
            <div className="dashboard-page__skeleton-line dashboard-page__skeleton-line--subtitle" />
          </div>
          <div className="dashboard-page__skeleton-actions">
            <div className="dashboard-page__skeleton-action" />
            <div className="dashboard-page__skeleton-action" />
          </div>
        </div>

        <div className="dashboard-page__stats">
          {statSkeletons.map((item) => (
            <AppCard key={item} className="dashboard-page__skeleton-stat">
              <div className="dashboard-page__skeleton-stat-head">
                <div className="dashboard-page__skeleton-label" />
                <div className="dashboard-page__skeleton-icon" />
              </div>
              <div className="dashboard-page__skeleton-value" />
            </AppCard>
          ))}
        </div>

        <div className="dashboard-page__grid">
          <div className="dashboard-page__main">
            <div className="dashboard-page__section">
              <div className="dashboard-page__section-head">
                <div className="dashboard-page__skeleton-label" />
                <div className="dashboard-page__skeleton-label w-rem-3" />
              </div>
              <AppCard className="dashboard-page__list-card">
                {rowSkeletons.map((item) => (
                  <div key={item} className="dashboard-page__list-item">
                    <div className="dashboard-page__list-leading">
                      <div className="dashboard-page__skeleton-icon" />
                      <div className="w-100">
                        <div className="dashboard-page__skeleton-label w-rem-10" />
                        <div className="dashboard-page__skeleton-label mt-2 w-rem-6" />
                      </div>
                    </div>
                    <div className="dashboard-page__skeleton-icon" />
                  </div>
                ))}
              </AppCard>
            </div>
          </div>

          <div className="dashboard-page__side">
            <AppCard className="dashboard-page__progress-card">
              <div className="dashboard-page__skeleton-label w-rem-7" />
              <div className="dashboard-page__skeleton-line mt-3 w-100 h-2" />
              <div className="dashboard-page__progress-grid">
                <div className="dashboard-page__progress-box">
                  <div className="dashboard-page__skeleton-label w-rem-3" />
                  <div className="dashboard-page__skeleton-value mt-2 w-rem-3 h-6 mx-auto" />
                </div>
                <div className="dashboard-page__progress-box">
                  <div className="dashboard-page__skeleton-label w-rem-3" />
                  <div className="dashboard-page__skeleton-value mt-2 w-rem-3 h-6 mx-auto" />
                </div>
              </div>
            </AppCard>
          </div>
        </div>
      </div>
    );
  }

  const pending = stats?.tasksAssignedPending || 0;
  const overdue = stats?.teamOverdueTasks || 0;
  const total = pending + overdue;
  const pendingPercent = total > 0 ? (pending / total) * 100 : 50;
  const overduePercent = total > 0 ? (overdue / total) * 100 : 0;

  // Calculate real-time meeting stats from backend aggregate counts
  const totalMeetingsCount = stats?.totalMeetingsOrganized || 0;
  const plannedMeetingsCount = stats?.myUpcomingMeetings || 0; // Upcoming meetings are effectively planned
  const ongoingMeetingsCount = stats?.ongoingMeetingsCount || 0;
  const completedMeetingsCount = (stats?.completedMeetingsCount || 0) + (stats?.closedMeetingsCount || 0);
  const cancelledMeetingsCount = stats?.cancelledMeetingsCount || 0;

  // Calculate real-time task stats
  const taskDistribution = stats?.taskStatusDistribution || [];
  const totalTasksCount = stats?.totalTasksOrganized ?? taskDistribution.reduce((acc, curr) => acc + (curr.count || 0), 0);
  const completedTasksCount = stats?.tasksAssignedCompleted || 0;
  const inProgressTasksCount = taskDistribution
    .filter(d => d.status?.toUpperCase() === 'IN_PROGRESS')
    .reduce((acc, curr) => acc + (curr.count || 0), 0);
  const pendingTasksCount = stats?.tasksAssignedPending || 0;

  const formatTime = (timestamp) => {
    if (!timestamp) {
      return '';
    }

    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleCardFilter = (filterKey) => {
    setSessionFilter((prev) => (prev === filterKey ? 'ALL' : filterKey));
  };

  const filteredSessions = (stats?.myMeetingsDirectory || []).filter((meeting) => {
    const normalizedStatus = String(meeting?.status || '').toUpperCase();

    if (sessionFilter === 'PLANNED') {
      return normalizedStatus === 'PLANNED';
    }

    return true;
  });

  return (
    <div className="dashboard-page animate-in">
      <AppPageHeader
        title={t('ORGANIZER_DASHBOARD')}
        description={t('ORGANIZER_DASHBOARD_SUB')}
        actions={
          <div className="dashboard-page__actions">
            <AppButton variant="secondary" onClick={() => navigate('/reports')} className="dashboard-page__cta">
              <Download size={14} />
              <span>{t('REPORTS')}</span>
            </AppButton>
            <AppButton onClick={() => navigate('/meetings/create')} className="dashboard-page__cta">
              <Plus size={14} />
              <span>{t('CREATE_MEETING')}</span>
            </AppButton>
          </div>
        }
      />

      <div className="dashboard-page__section">
        <h3 className="dashboard-page__section-title" style={{ marginBottom: '0.5rem' }}>{t('MEETINGS')}</h3>
        <div className="dashboard-page__stats">
          <AppStatCard
            label={t('TOTAL_MEETINGS')}
            value={totalMeetingsCount}
            icon={List}
            onClick={() => navigate('/meetings')}
          />
          <AppStatCard
            label={t('PLANNED_MEETINGS')}
            value={plannedMeetingsCount}
            icon={Calendar}
            onClick={() => navigate('/meetings?status=PLANNED')}
          />
          <AppStatCard
            label={t('ONGOING')}
            value={ongoingMeetingsCount}
            icon={Activity}
            colorClass="text-primary"
            onClick={() => navigate('/meetings?status=ONGOING')}
          />
          <AppStatCard
            label={t('COMPLETED')}
            value={completedMeetingsCount}
            icon={CheckCircle}
            colorClass="text-success"
            onClick={() => navigate('/meetings?status=COMPLETED')}
          />
          <AppStatCard
            label={t('CANCELLED')}
            value={cancelledMeetingsCount}
            icon={XCircle}
            colorClass="text-secondary"
            onClick={() => navigate('/meetings?status=CANCELLED')}
          />
        </div>
      </div>

      <div className="dashboard-page__section">
        <h3 className="dashboard-page__section-title" style={{ marginBottom: '0.5rem' }}>{t('TASKS')}</h3>
        <div className="dashboard-page__stats dashboard-page__stats--4">
          <AppStatCard
            label={t('TOTAL_TASKS')}
            value={totalTasksCount}
            icon={CheckSquare}
            onClick={() => navigate('/tasks/monitor')}
          />
          <AppStatCard
            label={t('COMPLETED_TASKS')}
            value={completedTasksCount}
            icon={CheckCircle}
            colorClass="text-success"
            onClick={() => navigate('/tasks/monitor?status=COMPLETED')}
          />
          <AppStatCard
            label={t('IN_PROGRESS')}
            value={inProgressTasksCount}
            icon={Clock}
            colorClass="text-primary"
            onClick={() => navigate('/tasks/monitor?status=IN_PROGRESS')}
          />
          <AppStatCard
            label={t('PENDING')}
            value={pendingTasksCount}
            icon={Clock}
            colorClass="text-warning"
            onClick={() => navigate('/tasks/monitor?status=PENDING')}
          />
        </div>
      </div>

      <div className="dashboard-page__grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <section className="dashboard-page__section">
          <div className="dashboard-page__section-head" style={{ marginBottom: '0.75rem' }}>
            <h3 className="dashboard-page__section-title">{t('RECENT_ACTIVITY')}</h3>
          </div>
          <AppCard className="dashboard-page__list-card">
            {stats?.recentActivities?.slice(0, 5).map((activity, index) => (
              <div key={index} className="dashboard-page__list-item">
                <div className="dashboard-page__list-leading">
                  <div className="dashboard-page__icon-box">
                    <Activity size={16} className="text-primary" />
                  </div>
                  <div className="dashboard-page__list-copy">
                    <p className="dashboard-page__list-title">
                      <span className="text-bold" style={{ color: 'var(--primary-color)' }}>{activity.userName}</span> {activity.action}:
                      <span className="dashboard-page__list-text" style={{ marginLeft: '0.5rem', display: 'inline', margin: 0 }}>
                        {activity.details || activity.taskTitle}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="dashboard-page__list-meta">
                  {formatTime(activity.timestamp)}
                </span>
              </div>
            ))}
            {(!stats?.recentActivities || stats.recentActivities.length === 0) && (
              <div className="dashboard-page__empty">
                <p>{t('NO_ACTIVITY')}</p>
              </div>
            )}
          </AppCard>
        </section>

        <section className="dashboard-page__section">
          <h3 className="dashboard-page__section-title" style={{ marginBottom: '0.75rem' }}>{t('TASK_DISTRIBUTION')}</h3>
          <AppCard style={{ height: '320px', padding: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={(stats?.taskStatusDistribution || [])
                    .reduce((acc, curr) => {
                      const status = curr.status?.toUpperCase() === 'CLOSED' ? 'COMPLETED' : curr.status?.toUpperCase();
                      const existing = acc.find(item => item.status === status);
                      if (existing) {
                        existing.count += (curr.count || 0);
                      } else {
                        acc.push({ ...curr, status });
                      }
                      return acc;
                    }, [])
                    .filter(d => d.count > 0)}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="status"
                >
                  {(stats?.taskStatusDistribution || [])
                    .reduce((acc, curr) => {
                      const status = curr.status?.toUpperCase() === 'CLOSED' ? 'COMPLETED' : curr.status?.toUpperCase();
                      const existing = acc.find(item => item.status === status);
                      if (existing) {
                        existing.count += (curr.count || 0);
                      } else {
                        acc.push({ ...curr, status });
                      }
                      return acc;
                    }, [])
                    .filter(d => d.count > 0).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                  formatter={(value, name) => [value, typeof name === 'string' ? t(name) : name]}
                />
                <Legend
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ paddingTop: '20px' }}
                  formatter={(value) => <span style={{ fontSize: '10px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>{t(value)}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </AppCard>
        </section>
      </div>

      <div className="dashboard-page__grid mt-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <section className="dashboard-page__section">
          <div className="dashboard-page__section-head" style={{ marginBottom: '0.75rem' }}>
            <h3 className="dashboard-page__section-title">{t('MEETING_FREQUENCY')}</h3>
          </div>
          <AppCard style={{ height: '320px', padding: '1.5rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.meetingFrequency?.slice(-3) || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar
                  dataKey="count"
                  name={t('Count')}
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                  barSize={40}
                  onClick={() => navigate('/meetings')}
                  style={{ cursor: 'pointer' }}
                />
              </BarChart>
            </ResponsiveContainer>
          </AppCard>
        </section>

        <section className="dashboard-page__section">
          <div className="dashboard-page__section-head" style={{ marginBottom: '0.75rem' }}>
            <h3 className="dashboard-page__section-title">{t('OVERDUE_TASKS')}</h3>
          </div>
          <AppCard className="dashboard-page__list-card" style={{ height: '320px', overflow: 'auto' }}>
            {(stats?.taskBottlenecks || []).map((bottleneck, index) => (
              <div key={index} className="dashboard-page__list-item" style={{ padding: '1rem 1.25rem' }}>
                <div className="dashboard-page__list-leading" style={{ alignItems: 'center', gap: '1rem' }}>
                  <div className="dashboard-page__avatar-badge" style={{ borderRadius: '4px', width: '2rem', height: '2rem' }}>{bottleneck.avatarInitials}</div>
                  <div className="dashboard-page__list-copy d-flex align-items-center gap-4 flex-wrap">
                    <span className="dashboard-page__list-title dashboard-page__list-title--compact" style={{ fontWeight: 700, color: '#1e293b' }}>
                      {bottleneck.employeeName}
                    </span>

                    <div className="d-flex align-items-center gap-3">
                      <span style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        color: '#b91c1c',
                        backgroundColor: '#fef2f2',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        border: '1px solid #fee2e2',
                        textTransform: 'uppercase',
                        letterSpacing: '0.02em'
                      }}>
                        {bottleneck.overdueCount} {t('OVERDUE')}
                      </span>

                      {bottleneck.oldestOverdueTaskDate && (
                        <span className="dashboard-page__overdue-meta d-flex align-items-center gap-1" style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>
                          <Clock size={12} className="text-muted" />
                          <span style={{ fontWeight: 500 }}>{t('SINCE')}</span>
                          <span style={{ fontWeight: 600, color: '#475569' }}>{bottleneck.oldestOverdueTaskDate}</span>
                          <span style={{ color: '#94a3b8' }}>•</span>
                          <span style={{ color: '#ef4444', fontWeight: 600 }}>{t('DAYS_OVERDUE', { count: bottleneck.daysOverdue })}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </AppCard>
        </section>
      </div>

      <section className="dashboard-page__section mt-4">
        <DepartmentFinancialYearTrendCard
          trendData={stats?.departmentFinancialYearTrend || []}
          t={t}
        />
      </section>
    </div>
  );
};

export default OrganizerDashboard;

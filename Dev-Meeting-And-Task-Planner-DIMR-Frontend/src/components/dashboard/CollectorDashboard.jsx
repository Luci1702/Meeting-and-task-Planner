import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  ChevronRight,
  Download,
  ExternalLink,
  FileDown,
  Gauge,
  GitBranch,
  ListTodo,
  Percent,
  Users,
  CheckCircle,
  XCircle,
  List,
  CheckSquare,
  Clock,
  PieChart as PieChartIcon
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie
} from 'recharts';
import { useNavigate } from 'react-router-dom';

import { useLanguage } from '../../context/LanguageContext';
import analyticsService from '../../services/analyticsService';
import meetingService from '../../services/meetingService';
import AppButton from '../../shared/components/ui/Button/AppButton';
import AppCard from '../../shared/components/ui/Card/AppCard';
import AppPageHeader from '../../shared/components/ui/PageHeader/AppPageHeader';
import AppStatCard from '../../shared/components/ui/StatCard/AppStatCard';
import DepartmentFinancialYearTrendCard from './DepartmentFinancialYearTrendCard';

import { formatDate } from '../../utils/dateUtils';

const CHART_COLORS = ['#1a365d', '#2563eb', '#0f766e', '#ca8a04', '#be123c', '#7c3aed', '#0891b2', '#4f46e5'];

const ChartCard = ({ title, subtitle, icon: Icon, children, heightClass = 'h-chart' }) => (
  <AppCard className="dashboard-page__chart-card">
    <div className="dashboard-page__chart-head">
      <div className="dashboard-page__chart-copy">
        <h3 className="dashboard-page__chart-title">{title}</h3>
        {subtitle ? <p className="dashboard-page__chart-subtitle">{subtitle}</p> : null}
      </div>
      <div className="dashboard-page__chart-icon">
        <Icon size={16} />
      </div>
    </div>
    <div className={`dashboard-page__chart-body ${heightClass}`}>
      {children}
    </div>
  </AppCard>
);

const EmptyChart = ({ label }) => <div className="dashboard-page__chart-empty">{label}</div>;

const CollectorDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await analyticsService.getCollectorStats();
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch collector stats', error);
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

  if (loading) {
    return (
      <div className="dashboard-page__skeleton animate-pulse">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-4">
          <div>
            <div className="dashboard-page__skeleton-line dashboard-page__skeleton-line--title" />
            <div className="dashboard-page__skeleton-line dashboard-page__skeleton-line--subtitle w-rem-24" />
          </div>
          <div className="dashboard-page__skeleton-action" />
        </div>

        <div className="dashboard-page__stats">
          {Array.from({ length: 4 }).map((_, item) => (
            <AppCard key={item} className="dashboard-page__skeleton-stat">
              <div className="dashboard-page__skeleton-stat-head">
                <div className="dashboard-page__skeleton-label" />
                <div className="dashboard-page__skeleton-icon" />
              </div>
              <div className="dashboard-page__skeleton-value" />
            </AppCard>
          ))}
        </div>
      </div>
    );
  }

  // Real-time calculations matching OrganizerDashboard pattern
  // Use backend-provided counts for efficiency and accuracy matching Organizer pattern
  const totalMeetingsCount = stats?.totalMeetings || 0;
  const plannedMeetingsCount = stats?.plannedMeetingsCount || 0;
  const ongoingMeetingsCount = stats?.ongoingMeetingsCount || 0;
  const completedMeetingsCount = (stats?.completedMeetingsCount || 0) + (stats?.closedMeetingsCount || 0);
  const cancelledMeetingsCount = stats?.cancelledMeetingsCount || 0;

  // Task stats - use backend counts for accuracy
  const totalTasksCount = stats?.totalTasks || 0;
  const completedTasksCount = stats?.completedTasks || 0;
  const inProgressTasksCount = stats?.inProgressTasks || 0;
  const pendingTasksCount = (stats?.activeTasks || 0) - inProgressTasksCount;

  const completionRate =
    totalTasksCount > 0 ? ((completedTasksCount / totalTasksCount) * 100).toFixed(0) : 0;

  const tasksPerMeetingRatio = (stats?.tasksPerMeetingRatio || []).map(item => ({
    ...item,
    department: t((item.department || '').toUpperCase().replace(' ', '_'))
  }));

  const attendanceCompletionCorrelation = (stats?.attendanceCompletionCorrelation || []).map(item => ({
    ...item,
    department: t((item.department || '').toUpperCase().replace(' ', '_'))
  }));

  const departmentProductivityMatrix = (stats?.departmentProductivityMatrix || []).map(item => ({
    ...item,
    department: t((item.department || '').toUpperCase().replace(' ', '_'))
  }));

  const meetingTypeImpact = (stats?.meetingTypeImpact || [])
    .filter(item => {
      const type = (item.meetingType || '').trim().toUpperCase();
      return type !== 'REVIEW' && type !== 'REVIEWS';
    })
    .map(item => ({
      ...item,
      meetingType: t((item.meetingType || '').toUpperCase().replace(' ', '_'))
    }));

  const handlePreview = (event, id) => {
    event.stopPropagation();
    meetingService.previewPdfReport(id);
  };

  const handleDownload = (event, id) => {
    event.stopPropagation();
    meetingService.downloadPdfReport(id);
  };

  return (
    <div className="dashboard-page animate-in">
      <AppPageHeader
        title={t('COLLECTOR_DASHBOARD')}
        actions={
          <div className="dashboard-page__actions">
            <AppButton variant="secondary" onClick={() => navigate('/reports')} className="dashboard-page__cta">
              <Download size={14} />
              <span>{t('REPORTS')}</span>
            </AppButton>
          </div>
        }
      />
      {/* MEETINGS Section */}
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

      {/* TASKS Section */}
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


      <section className="dashboard-page__section mt-4">
        <div className="dashboard-page__section-head">
          <h3 className="dashboard-page__section-title">{t('RECENT_MEETINGS')}</h3>
          <button onClick={() => navigate('/meetings')} className="dashboard-page__section-link">
            {t('VIEW_ALL')}
          </button>
        </div>

        <AppCard className="app-table-shell">
          <div className="app-table-scroll">
            <table className="app-table">
              <thead>
                <tr>
                  <th>{t('TITLE')}</th>
                  <th className="text-center">{t('DEPARTMENT')}</th>
                  <th className="text-right">{t('DATE')}</th>
                  <th className="text-right">{t('ACTIONS')}</th>
                </tr>
              </thead>
              <tbody>
                {stats?.recentMeetings?.slice(0, 6).map((meeting) => (
                  <tr key={meeting.id} onClick={() => navigate(`/meetings/${meeting.id}`)} style={{ cursor: 'pointer' }}>
                    <td>
                      <p className="dashboard-page__list-title mb-0">{meeting.title}</p>
                    </td>
                    <td className="text-center">
                      <span className="dashboard-page__unit-chip">{t((meeting.department || '').toUpperCase().replace(' ', '_'))}</span>
                    </td>
                    <td className="text-right">
                      <span className="dashboard-page__list-text">{formatDate(meeting.date)}</span>
                    </td>
                    <td className="text-right">
                      <div className="dashboard-page__action-inline">
                        {meeting.status === 'COMPLETED' ? (
                          <div className="dropdown d-inline-block position-relative" ref={(el) => {
                            if (el) {
                              const handleClickOutside = (e) => {
                                if (!el.contains(e.target)) {
                                  const menu = el.querySelector('.dropdown-menu');
                                  if (menu) menu.style.display = 'none';
                                }
                              };
                              document.addEventListener('click', handleClickOutside);
                              return () => document.removeEventListener('click', handleClickOutside);
                            }
                          }}>
                            <AppButton 
                              variant="none" 
                              className="dashboard-page__icon-action" 
                              onClick={(e) => {
                                e.stopPropagation();
                                const menu = e.currentTarget.nextElementSibling;
                                menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
                              }}
                              title={t('MOM')}
                            >
                              <FileDown size={12} />
                            </AppButton>
                            <ul className="dropdown-menu" style={{ display: 'none', position: 'absolute', top: '100%', right: 0, left: 'auto', zIndex: 1050, minWidth: '100px' }}>
                              <li>
                                <button className="dropdown-item" onClick={(event) => handlePreview(event, meeting.id)}>
                                  <ExternalLink size={12} className="me-2" /> {t('VIEW_MOM')}
                                </button>
                              </li>
                              <li>
                                <button className="dropdown-item" onClick={(event) => handleDownload(event, meeting.id)}>
                                  <FileDown size={12} className="me-2" /> {t('DOWNLOAD_MOM')}
                                </button>
                              </li>
                            </ul>
                          </div>
                        ) : null}
                        <ChevronRight size={14} className="dashboard-page__arrow" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AppCard>
      </section>

      <div className="dashboard-page__chart-grid dashboard-page__chart-grid--triple">
        <ChartCard
          title={t('MEETING_FREQUENCY')}
          subtitle={t('MEETING_FREQUENCY_SUB')}
          icon={BarChart3}
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats?.meetingFrequency || []} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={t('TASKS_PER_MEETING_RATIO')}
          subtitle={t('TASKS_PER_MEETING_SUB')}
          icon={BarChart3}
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={tasksPerMeetingRatio} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="department" angle={-20} textAnchor="end" height={70} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => [Number(value).toFixed(2), t('Avg Tasks / Meeting')]} />
              <Bar dataKey="averageTasksPerMeeting" radius={[4, 4, 0, 0]} maxBarSize={60}>
                {tasksPerMeetingRatio.map((entry, index) => (
                  <Cell key={entry.department} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={t('EFFICIENCY')}
          subtitle={t('MEETING_EFFICIENCY_SUB')}
          icon={Gauge}
        >
          {stats?.meetingEfficiencyTotalTasks ? (
            <div className="dashboard-page__gauge-wrap">
              <div className="dashboard-page__gauge-chart" style={{ height: '160px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart cx="50%" cy="50%" innerRadius="72%" outerRadius="100%" barSize={18} data={[{ name: 'Efficiency', value: Number(stats?.meetingEfficiencyScore || 0), fill: '#1a365d' }]} startAngle={210} endAngle={-30}>
                    <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                    <RadialBar background cornerRadius={12} dataKey="value" />
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
              <div className="dashboard-page__gauge-copy text-center mt-2">
                <p className="dashboard-page__gauge-value" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                  {Number(stats.meetingEfficiencyScore || 0).toFixed(0)}%
                </p>
                <p className="dashboard-page__gauge-text" style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  {stats.meetingEfficiencyCompletedTasks || 0} / {stats.meetingEfficiencyTotalTasks || 0} {t('TASKS_COMPLETED')}
                </p>
              </div>
            </div>
          ) : (
            <EmptyChart label={t('NO_DATA')} />
          )}
        </ChartCard>

      </div>

      <div className="dashboard-page__chart-grid mt-4">
        <ChartCard
          title={t('DEPARTMENT ATTENDANCE & COMPLETION')}
          // subtitle={t('DEPT ATTENDANCE & COMPLETION SUB')}
          icon={Users}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={Object.values(
                attendanceCompletionCorrelation.reduce((acc, item) => {
                  const current = acc[item.department] || { department: item.department, attendanceRateTotal: 0, completionRateTotal: 0, count: 0 };
                  current.attendanceRateTotal += item.attendanceRate;
                  current.completionRateTotal += item.taskCompletionRate;
                  current.count += 1;
                  acc[item.department] = current;
                  return acc;
                }, {})
              ).map((item) => ({
                department: item.department,
                attendanceRate: item.count ? item.attendanceRateTotal / item.count : 0,
                taskCompletionRate: item.count ? item.completionRateTotal / item.count : 0
              }))}
              margin={{ top: 10, right: 20, left: 0, bottom: 40 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="department" angle={-20} textAnchor="end" height={70} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value, name) => [typeof value === 'number' ? value.toFixed(1) : value, name]} contentStyle={{ borderRadius: '6px', border: '1px solid #e2e8f0', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)' }} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="attendanceRate" fill="#1a365d" radius={[4, 4, 0, 0]} name={t('ATTENDANCE_PERCENT')} />
              <Bar dataKey="taskCompletionRate" fill="#0f766e" radius={[4, 4, 0, 0]} name={t('COMPLETION_PERCENT')} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={t('DEPT_OUTPUT_BALANCE')}
          subtitle={t('DEPT_OUTPUT_BALANCE_SUB')}
          icon={Building2}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentProductivityMatrix} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="department" width={100} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value, name) => [typeof value === 'number' ? value.toFixed(0) : value, name]} contentStyle={{ borderRadius: '6px', border: '1px solid #e2e8f0', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)' }} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="meetingsHeld" fill="#1a365d" radius={[0, 4, 4, 0]} name={t('Meetings')} />
              <Bar dataKey="tasksGenerated" fill="#2563eb" radius={[0, 4, 4, 0]} name={t('Generated Tasks')} />
              <Bar dataKey="completedTasks" fill="#0f766e" radius={[0, 4, 4, 0]} name={t('Completed Tasks')} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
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

export default CollectorDashboard;

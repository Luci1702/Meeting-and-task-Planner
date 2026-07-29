import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis
} from 'recharts';
import {
  TrendingUp,
  Users,
  Activity,
  ShieldAlert,
  FileText,
  Sheet,
  ShieldCheck,
  Clock,
  Download,
  BarChart as BarChartIcon,
  Gauge,
  Building2,
  GitBranch,
  BarChart3
} from 'lucide-react';

import PageState from '../components/common/PageState';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import analyticsService from '../services/analyticsService';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';

const CHART_COLORS = ['#1a365d', '#2563eb', '#0f766e', '#ca8a04', '#be123c', '#7c3aed', '#0891b2', '#4f46e5'];

const ChartCard = ({ title, subtitle, icon: Icon, children, heightClass = 'h-chart' }) => (
  <AppCard className="analytics-page__panel">
    <div className="dashboard-page__chart-head">
      <div className="dashboard-page__chart-copy">
        <h3 className="analytics-page__panel-title">
          <Icon size={16} /> {title}
        </h3>
        {subtitle ? <p className="dashboard-page__chart-subtitle">{subtitle}</p> : null}
      </div>
    </div>
    <div className={`analytics-page__chart ${heightClass}`}>
      {children}
    </div>
  </AppCard>
);

const EmptyChart = ({ label }) => <div className="dashboard-page__chart-empty">{label}</div>;

const SmallReportCard = ({ id, title, icon: Icon, onExport }) => {
  const { t } = useLanguage();

  return (
    <AppCard className="reports-analytics__small-card">
      <div className="reports-analytics__small-card-content">
        <div className="reports-analytics__small-card-icon">
          <Icon size={18} />
        </div>
        <div className="reports-analytics__small-card-info">
          <h3 className="reports-analytics__small-card-title">{t(title)}</h3>
          <div className="reports-analytics__small-card-actions">
            <AppButton
              variant="ghost"
              size="sm"
              onClick={() => onExport(id, 'pdf')}
              className="reports-analytics__export-btn"
              title={t('Export PDF')}
            >
              <FileText size={14} />
              <span>PDF</span>
            </AppButton>
            <AppButton
              variant="ghost"
              size="sm"
              onClick={() => onExport(id, 'excel')}
              className="reports-analytics__export-btn"
              title={t('Export Excel')}
            >
              <Sheet size={14} />
              <span>Excel</span>
            </AppButton>
          </div>
        </div>
      </div>
    </AppCard>
  );
};

const ReportsAnalyticsPage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reports = [
    {
      id: 'team-performance',
      title: 'DEPT_PERFORMANCE',
      icon: BarChartIcon
    },
    {
      id: 'dept-accountability',
      title: 'TASK_STATUS_REPORT',
      icon: ShieldCheck
    },
    {
      id: 'meeting-attendance',
      title: 'ATTENDANCE_RECORDS',
      icon: Clock
    },
    {
      id: 'all-meeting-minutes',
      title: 'MINUTES_REGISTRY',
      icon: FileText
    },
    {
      id: 'overdue-task-audit',
      title: 'OVERDUE_TASK_AUDIT',
      icon: Download
    }
  ];

  const handleExport = async (reportId, format) => {
    try {
      await analyticsService.downloadReport(reportId, format);
    } catch (error) {
      console.error('Export failed', error);
    }
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        let data;
        // Use collector stats for both Collector and Organizer to ensure all graphs have data
        if (user?.role?.includes('COLLECTOR') || user?.role?.includes('ORGANIZER')) {
          data = await analyticsService.getCollectorStats();
        } else {
          data = await analyticsService.getEmployeeStats();
        }
        setStats(data);
      } catch (fetchError) {
        console.error('Failed to fetch analytics', fetchError);
        setError(fetchError.response?.data?.message || t('Failed to fetch analytical data.'));
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchStats();
    }
  }, [user, t]);

  if (loading) {
    return (
      <div className="analytics-page animate-in animate-pulse">
        <AppPageHeader
          title={t('Reports & Analytics')}
          description={t('Generate reports and check live updates.')}
        />
        <div className="reports-analytics__loading-grid">
          {[1, 2, 3, 4, 5].map(i => (
            <AppCard key={i} className="reports-analytics__skeleton-small" />
          ))}
        </div>
        <div className="analytics-page__loading-grid">
          {[1, 2, 3, 4].map((item) => (
            <AppCard key={item} className="analytics-page__skeleton-card">
              <div className="analytics-page__skeleton-line analytics-page__skeleton-line--section" />
              <div className="analytics-page__skeleton-chart" />
            </AppCard>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-page">
        <AppPageHeader
          title={t('Reports & Analytics')}
          description={t('Generate reports and check live updates.')}
        />
        <PageState
          icon={ShieldAlert}
          title={t('Access Restricted or Error')}
          description={error}
          tone="danger"
        />
      </div>
    );
  }

  const rawInProgress = stats?.inProgressTasks || stats?.tasksAssignedInProgress || 0;
  const inProgressCount = Array.isArray(rawInProgress) ? rawInProgress.length : rawInProgress;

  const rawPending = stats?.activeTasks || stats?.todoTasks || stats?.tasksAssignedPending || 0;
  const basePending = Array.isArray(rawPending) ? rawPending.length : rawPending;
  const pendingCount = stats?.activeTasks ? (basePending - inProgressCount) : basePending;

  const taskData = [
    {
      name: t('COMPLETED_TASKS'),
      value: (stats?.completedTasks || stats?.tasksAssignedCompleted || 0) + (stats?.closedTasks || 0),
      color: '#0f766e'
    },
    {
      name: t('IN_PROGRESS_TASKS'),
      value: inProgressCount,
      color: '#0284c7'
    },
    {
      name: t('PENDING_TASKS'),
      value: Math.max(0, pendingCount),
      color: '#ca8a04'
    }
  ];

  const performanceData = (stats?.departmentPerformance || stats?.attendanceCompletionCorrelation || [])
    .map((dept) => ({
      name: t((dept.departmentName || dept.department || '').toUpperCase().replace(' ', '_')),
      total: dept.totalTasks || dept.total || 0,
      completed: (dept.completedTasks || dept.completed || 0) + (dept.closedTasks || 0),
      rate: Number((dept.completionRate || dept.taskCompletionRate || dept.rate || 0).toFixed(1))
    }));

  const gaugeData = [
    {
      name: 'Efficiency',
      value: Number(stats?.meetingEfficiencyScore || 0),
      fill: '#1a365d'
    }
  ];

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

  return (
    <div className="reports-analytics-page animate-in">
      <AppPageHeader
        title={t('ANALYTICS')}
        description={t('Generate reports and check live updates.')}
      />

      <section className="reports-analytics__section">
        <h2 className="reports-analytics__section-title">{t('DOWNLOAD_OFFICIAL_REPORTS')}</h2>
        <div className="reports-analytics__small-grid">
          {reports.map((report) => (
            <SmallReportCard key={report.id} {...report} onExport={handleExport} />
          ))}
        </div>
      </section>

      <section className="reports-analytics__section">
        <h2 className="reports-analytics__section-title">{t('DATA_VISUALIZATION')}</h2>

        <div className="analytics-page__grid">
          <AppCard className="analytics-page__panel">
            <h3 className="analytics-page__panel-title">
              <Activity size={16} /> {t('TASK_DISTRIBUTION')}
            </h3>
            <div className="analytics-page__chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={8}
                    dataKey="value"
                    stroke="none"
                  >
                    {taskData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '0px', border: '1px solid #DEE2E6', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ paddingTop: '20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </AppCard>

          <ChartCard
            title={t('MEETING_EFFICIENCY_SCORE')}
            subtitle={t('MEETING_EFFICIENCY_SUB')}
            icon={Gauge}
          >
            {stats?.meetingEfficiencyTotalTasks ? (
              <div className="dashboard-page__gauge-wrap">
                <div className="dashboard-page__gauge-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart
                      cx="50%"
                      cy="50%"
                      innerRadius="72%"
                      outerRadius="100%"
                      barSize={18}
                      data={gaugeData}
                      startAngle={210}
                      endAngle={-30}
                    >
                      <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                      <RadialBar background cornerRadius={12} dataKey="value" />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
                <div className="dashboard-page__gauge-copy">
                  <p className="dashboard-page__gauge-value">
                    {Number(stats.meetingEfficiencyScore || 0).toFixed(0)}%
                  </p>
                  <p className="dashboard-page__gauge-text">
                    {stats.meetingEfficiencyCompletedTasks || 0} / {stats.meetingEfficiencyTotalTasks || 0}{' '}
                    {t('TASKS_COMPLETED')}
                  </p>
                </div>
              </div>
            ) : (
              <EmptyChart label={t('No completed meeting tasks available yet.')} />
            )}
          </ChartCard>
        </div>

        <div className="analytics-page__grid">
          <ChartCard
            title={t('TASKS_PER_MEETING_RATIO')}
            subtitle={t('TASKS_PER_MEETING_SUB')}
            icon={BarChart3}
          >
            {tasksPerMeetingRatio.length === 0 ? (
              <EmptyChart label={t('No meeting-task ratio data available.')} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tasksPerMeetingRatio} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="department"
                    angle={-20}
                    textAnchor="end"
                    height={70}
                    tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip formatter={(value) => [Number(value).toFixed(0), t('AVG_TASKS_PER_MEETING')]} />
                  <Bar dataKey="averageTasksPerMeeting" radius={[4, 4, 0, 0]} maxBarSize={60}>
                    {tasksPerMeetingRatio.map((entry, index) => (
                      <Cell key={entry.department} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <AppCard className="analytics-page__panel">
            <h3 className="analytics-page__panel-title">
              <TrendingUp size={16} /> {t('DEPT_PROGRESS')}
            </h3>
            <div className="analytics-page__chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F3F5" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#495057', fontWeight: 700 }} dy={10} axisLine={false} tickLine={false} />
                  <YAxis unit="%" tick={{ fill: '#495057', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F8F9FA' }}
                    contentStyle={{ borderRadius: '0px', border: '1px solid #DEE2E6', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="rate" fill="#002D62" radius={[2, 2, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </AppCard>
        </div>

        <div className="analytics-page__grid">
          <ChartCard
            title={t('DEPARTMENT ATTENDANCE & COMPLETION')}
            subtitle={t('DEPT_ATTENDANCE_VS_COMPLETION_SUB')}
            icon={Users}
          >
            {attendanceCompletionCorrelation.length === 0 ? (
              <EmptyChart label={t('No attendance comparison data available.')} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={Object.values(
                    attendanceCompletionCorrelation.reduce((acc, item) => {
                      const current = acc[item.department] || {
                        department: item.department,
                        attendanceRateTotal: 0,
                        completionRateTotal: 0,
                        count: 0
                      };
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
                  <XAxis
                    dataKey="department"
                    angle={-20}
                    textAnchor="end"
                    height={70}
                    tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    unit="%"
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [typeof value === 'number' ? value.toFixed(1) : value, name]}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="attendanceRate" fill="#1a365d" radius={[4, 4, 0, 0]} name={t('ATTENDANCE_PERCENT')} />
                  <Bar dataKey="taskCompletionRate" fill="#0f766e" radius={[4, 4, 0, 0]} name={t('COMPLETION_PERCENT')} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard
            title={t('MEETING_TYPE_IMPACT')}
            subtitle={t('MEETING_TYPE_IMPACT_SUB')}
            icon={GitBranch}
          >
            {meetingTypeImpact.length === 0 ? (
              <EmptyChart label={t('No meeting type impact data available.')} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={meetingTypeImpact} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="meetingType"
                    tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="tasksGenerated" stackId="a" fill="#1a365d" radius={[4, 4, 0, 0]} name={t('Assinged ')} />
                  <Bar dataKey="completedTasks" stackId="a" fill="#0f766e" name={t('COMPLETED')} />
                  <Bar dataKey="pendingTasks" stackId="a" fill="#ca8a04" name={t('PENDING')} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        <ChartCard
          title={t('DEPT_OUTPUT_BALANCE')}
          subtitle={t('DEPT_OUTPUT_BALANCE_SUB')}
          icon={Building2}
          heightClass="h-chart-tall"
        >
          {departmentProductivityMatrix.length === 0 ? (
            <EmptyChart label={t('No department output data available.')} />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentProductivityMatrix} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={100}
                  tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value, name) => [typeof value === 'number' ? value.toFixed(0) : value, name]}
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="meetingsHeld" fill="#1a365d" radius={[0, 4, 4, 0]} name={t('MEETINGS')} />
                <Bar dataKey="tasksGenerated" fill="#2563eb" radius={[0, 4, 4, 0]} name={t('Pending Tasks')} />
                <Bar dataKey="completedTasks" fill="#0f766e" radius={[0, 4, 4, 0]} name={t('COMPLETED_TASKS')} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <AppCard className="analytics-page__panel">
          <h3 className="analytics-page__panel-title">
            <Users size={16} /> {t('TASKS_BY_DEPT')}
          </h3>
          <div className="analytics-page__chart analytics-page__chart--tall">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceData} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F3F5" />
                <XAxis type="number" tick={{ fill: '#495057', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#495057', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F8F9FA' }}
                  contentStyle={{ borderRadius: '0px', border: '1px solid #DEE2E6', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend wrapperStyle={{ paddingTop: '30px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                <Bar dataKey="total" name={t('TOTAL_TASKS')} fill="#0056B3" radius={[0, 2, 2, 0]} barSize={12} />
                <Bar dataKey="completed" name={t('COMPLETED_TASKS')} fill="#1B5E20" radius={[0, 2, 2, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AppCard>
      </section>
    </div>
  );
};

export default ReportsAnalyticsPage;


import React, { useEffect, useState } from 'react';
import { Minus, Plus, TrendingDown, TrendingUp, Users } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import analyticsService from '../services/analyticsService';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';

const EmptyStateRow = ({ colSpan, label }) => (
  <tr>
    <td colSpan={colSpan} className="text-center py-4 text-secondary">
      {label}
    </td>
  </tr>
);

const DepartmentPerformancePage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedRows, setExpandedRows] = useState({});

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        let data;
        if (user?.role?.includes('COLLECTOR')) {
          data = await analyticsService.getCollectorStats();
        } else if (user?.role?.includes('ORGANIZER')) {
          data = await analyticsService.getOrganizerStats();
        } else {
          data = await analyticsService.getCollectorStats();
        }
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch performance data', error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchStats();
    }
  }, [user]);

  const rowSkeletons = Array.from({ length: 6 }, (_, index) => index);

  if (loading) {
    return (
      <div className="performance-page animate-in animate-pulse">
        <div className="performance-page__loading">
          <div>
            <div className="analytics-page__skeleton-line analytics-page__skeleton-line--title" />
            <div className="analytics-page__skeleton-line analytics-page__skeleton-line--subtitle" />
          </div>

          <AppCard className="performance-page__skeleton-table">
            {rowSkeletons.map((item) => (
              <div key={item} className="performance-page__skeleton-row">
                <div className="performance-page__skeleton-box performance-page__skeleton-box--rank" />
                <div className="performance-page__skeleton-box performance-page__skeleton-box--unit" />
                <div className="performance-page__skeleton-box performance-page__skeleton-box--metric" />
                <div className="performance-page__skeleton-box performance-page__skeleton-box--metric" />
                <div className="performance-page__skeleton-box performance-page__skeleton-box--bar" />
              </div>
            ))}
          </AppCard>

          <div className="performance-page__insights">
            <AppCard className="performance-page__insight performance-page__insight--primary">
              <div className="performance-page__insight-icon">
                <TrendingUp size={24} strokeWidth={2} />
              </div>
              <div className="w-100">
                <div className="analytics-page__skeleton-line analytics-page__skeleton-line--section" />
                <div className="analytics-page__skeleton-line w-rem-10 h-6 mt-3" />
                <div className="analytics-page__skeleton-line w-100 h-4 mt-3" />
              </div>
            </AppCard>
            <AppCard className="performance-page__insight performance-page__insight--secondary">
              <div className="performance-page__insight-icon">
                <TrendingDown size={24} strokeWidth={2} />
              </div>
              <div className="w-100">
                <div className="analytics-page__skeleton-line analytics-page__skeleton-line--section" />
                <div className="analytics-page__skeleton-line w-rem-10 h-6 mt-3" />
                <div className="analytics-page__skeleton-line w-100 h-4 mt-3" />
              </div>
            </AppCard>
          </div>
        </div>
      </div>
    );
  }

  const departmentPerformance = stats?.departmentPerformance || [];
  const employeePerformance = stats?.employeePerformance || [];
  const sortedPerformance = [...departmentPerformance]
    .sort((a, b) => (b.completionRate || 0) - (a.completionRate || 0));
  const sortedEmployees = [...employeePerformance]
    .sort((a, b) => (b.completionRate || 0) - (a.completionRate || 0));

  const topDepartment = sortedPerformance[0];
  const minRate = sortedPerformance.length > 0 ? sortedPerformance[sortedPerformance.length - 1].completionRate : 0;
  const lowestDepartments = departmentPerformance.filter((item) => item.completionRate === minRate);
  const lowestDepartment = lowestDepartments[0];

  const translatedSection = (firstKey, secondKey) => `${t(firstKey)} ${t(secondKey)}`;
  const toggleExpandedRow = (rowKey) => {
    setExpandedRows((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }));
  };

  return (
    <div className="performance-page animate-in">
      <AppPageHeader
        title={t('DEPT_RANKINGS')}
        description={t('DEPT_RANKINGS_SUB')}
      />

      <section className="performance-page__section">
        <AppCard className="app-table-shell">
          <div className="app-table-scroll">
            <table className="app-table performance-page__table performance-page__table--tasks">
              <thead>
                <tr>
                  <th>{t('RANK')}</th>
                  <th>{t('DEPARTMENT')}</th>
                  <th className="text-center">{t('TASKS')}</th>
                  <th className="text-center">{t('TASKS_COMPLETED')}</th>
                  <th className="text-right">{t('EFFICIENCY')}</th>
                </tr>
              </thead>
              <tbody>
                {sortedPerformance.length > 0 ? sortedPerformance.map((dept, index) => (
                  <tr key={dept.department}>
                    <td>
                      <span className={`performance-page__rank-badge ${index === 0 ? 'performance-page__rank-badge--top' : ''}`}>
                        {index + 1}
                      </span>
                    </td>
                    <td>
                      <span className="performance-page__unit">{t((dept.department || '').toUpperCase().replace(' ', '_'))}</span>
                    </td>
                    <td className="text-center">
                      <span className="performance-page__metric">{dept.total || 0}</span>
                    </td>
                    <td className="text-center">
                      <span className="performance-page__metric performance-page__metric--completed">
                        {(dept.completed || 0) + (dept.closedTasks || 0)}
                      </span>
                    </td>
                    <td>
                      <div className="performance-page__efficiency">
                        <div className="performance-page__efficiency-bar d-none d-sm-block">
                          <div
                            className={`performance-page__efficiency-fill ${dept.completionRate > 75 ? 'performance-page__efficiency-fill--high' : ''}`}
                            style={{ width: `${dept.completionRate || 0}%` }}
                          />
                        </div>
                        <span className="performance-page__efficiency-value">
                          {(dept.completionRate || 0).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                )) : <EmptyStateRow colSpan={5} label={t('NO_DATA_AVAILABLE')} />}
              </tbody>
            </table>
          </div>
        </AppCard>
      </section>

      <div className="performance-page__insights">
        <AppCard className="performance-page__insight performance-page__insight--primary">
          <div className="performance-page__insight-icon">
            <TrendingUp size={24} strokeWidth={2} />
          </div>
          <div>
            <p className="performance-page__insight-label">{t('HIGH_PERFORMING_DEPARTMENT')}</p>
            <p className="performance-page__insight-title">{t((topDepartment?.department || '').toUpperCase().replace(' ', '_')) || t('NA')}</p>
            <p className="performance-page__insight-text">
              {t('TEAM_COMPLETION_MSG', { rate: (topDepartment?.completionRate || 0).toFixed(1) })}
            </p>
          </div>
        </AppCard>

        <AppCard className="performance-page__insight performance-page__insight--secondary">
          <div className="performance-page__insight-icon">
            <Users size={24} strokeWidth={2} />
          </div>
          <div>
            <p className="performance-page__insight-label">{t('REVIEW_NEEDED')}</p>
            <p className="performance-page__insight-title">
              {lowestDepartments.length > 0
                ? lowestDepartments.map((item) => t((item.department || '').toUpperCase().replace(' ', '_'))).join(', ')
                : t('NA')}
            </p>
            <p className="performance-page__insight-text">
              {t('EFFICIENCY_ANALYSIS_MSG', { rate: (lowestDepartment?.completionRate || 0).toFixed(1) })}
            </p>
          </div>
        </AppCard>
      </div>

      <section className="performance-page__section">
        <div className="performance-page__section-head">
          <div>
            {/* <p className="performance-page__section-eyebrow">{t('PERFORMANCE')}</p> */}
            <h3 className="performance-page__section-title">{translatedSection('EMPLOYEE', 'PERFORMANCE')}</h3>
          </div>
        </div>

        <AppCard className="app-table-shell">
          <div className="app-table-scroll">
            <table className="app-table performance-page__table performance-page__table--employees">
              <thead>
                <tr>
                  <th>{t('RANK')}</th>
                  <th>{t('EMPLOYEE')}</th>
                  <th className="text-center">{t('PRESENT')}</th>
                  <th className="text-center performance-page__desktop-only">{t('TASKS')}</th>
                  <th className="text-center performance-page__desktop-only">{t('TASKS_COMPLETED')}</th>
                  <th className="text-center performance-page__desktop-only">{t('ATTENDANCE_PERCENT')}</th>
                  <th className="text-right performance-page__desktop-only">{t('EFFICIENCY')}</th>
                  <th className="text-right performance-page__mobile-only performance-page__mobile-expand-header">
                    <span aria-hidden="true">+</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedEmployees.length > 0 ? sortedEmployees.map((employee, index) => {
                  const rowKey = `${employee.employeeName}-${index}`;
                  const isExpanded = Boolean(expandedRows[rowKey]);

                  return (
                    <React.Fragment key={rowKey}>
                      <tr>
                        <td>
                          <span className={`performance-page__rank-badge ${index === 0 ? 'performance-page__rank-badge--top' : ''}`}>
                            {index + 1}
                          </span>
                        </td>
                        <td>
                          <div className="performance-page__employee">
                            <div className="performance-page__employee-avatar">
                              {(employee.employeeName || 'U').charAt(0)}
                            </div>
                            <div>
                              <p className="performance-page__employee-name">{employee.employeeName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="text-center">
                          <span className="performance-page__metric">
                            {employee.presentMeetings || 0}/{employee.attendanceMeetings || 0}
                          </span>
                        </td>
                        <td className="text-center performance-page__desktop-only">
                          <span className="performance-page__metric">{employee.totalTasks || 0}</span>
                        </td>
                        <td className="text-center performance-page__desktop-only">
                          <span className="performance-page__metric performance-page__metric--completed">{employee.completedTasks || 0}</span>
                        </td>
                        <td className="text-center performance-page__desktop-only">
                          <span className="performance-page__metric">{(employee.attendanceRate || 0).toFixed(1)}%</span>
                        </td>
                        <td className="performance-page__desktop-only">
                          <div className="performance-page__efficiency">
                            <div className="performance-page__efficiency-bar d-none d-sm-block">
                              <div
                                className={`performance-page__efficiency-fill ${employee.completionRate > 75 ? 'performance-page__efficiency-fill--high' : ''}`}
                                style={{ width: `${employee.completionRate || 0}%` }}
                              />
                            </div>
                            <span className="performance-page__efficiency-value">
                              {(employee.completionRate || 0).toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="performance-page__mobile-only performance-page__mobile-expand-cell">
                          <button
                            type="button"
                            className="performance-page__mobile-expand-btn"
                            onClick={() => toggleExpandedRow(rowKey)}
                            aria-label={isExpanded ? t('COLLAPSE') : t('EXPAND')}
                            title={isExpanded ? t('COLLAPSE') : t('EXPAND')}
                          >
                            {isExpanded ? <Minus size={18} /> : <Plus size={18} />}
                          </button>
                        </td>
                      </tr>
                      <tr className={`performance-page__mobile-details-row${isExpanded ? ' is-open' : ''}`}>
                        <td colSpan={8}>
                          <div className="performance-page__mobile-details">
                            <div className="performance-page__mobile-details-item">
                              <span className="performance-page__mobile-details-label">{t('TASKS')}</span>
                              <span className="performance-page__mobile-details-value">{employee.totalTasks || 0}</span>
                            </div>
                            <div className="performance-page__mobile-details-item">
                              <span className="performance-page__mobile-details-label">{t('TASKS_COMPLETED')}</span>
                              <span className="performance-page__mobile-details-value">{employee.completedTasks || 0}</span>
                            </div>
                            <div className="performance-page__mobile-details-item">
                              <span className="performance-page__mobile-details-label">{t('ATTENDANCE_PERCENT')}</span>
                              <span className="performance-page__mobile-details-value">{(employee.attendanceRate || 0).toFixed(1)}%</span>
                            </div>
                            <div className="performance-page__mobile-details-item">
                              <span className="performance-page__mobile-details-label">{t('EFFICIENCY')}</span>
                              <span className="performance-page__mobile-details-value">{(employee.completionRate || 0).toFixed(1)}%</span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                }) : <EmptyStateRow colSpan={8} label={t('NO_DATA_AVAILABLE')} />}
              </tbody>
            </table>
          </div>
        </AppCard>
      </section>

    </div>
  );
};

export default DepartmentPerformancePage;

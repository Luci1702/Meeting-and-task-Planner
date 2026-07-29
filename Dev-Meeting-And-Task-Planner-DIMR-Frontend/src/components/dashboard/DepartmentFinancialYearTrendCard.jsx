import React, { useEffect, useState } from 'react';
import { GitBranch } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

import AppCard from '../../shared/components/ui/Card/AppCard';
import AppSelect from '../../shared/components/ui/Select/AppSelect';

const getDepartmentTranslationKey = (department) => (department || '').toUpperCase().replace(/\s+/g, '_');
const getMeetingsTasksAxisMax = (value) => {
  if (value <= 4) {
    return 4;
  }

  return Math.ceil(value / 5) * 5;
};

const getProgressAxisMax = (value) => {
  if (value <= 0) {
    return 10;
  }

  return Math.min(100, Math.max(10, Math.ceil(value / 10) * 10));
};

const getDepartmentLabel = (department, t) => {
  if (!department || department === 'Unknown') {
    return t('NO_DEPARTMENT');
  }

  const translationKey = getDepartmentTranslationKey(department);
  const translated = t(translationKey);
  return translated === translationKey ? department : translated;
};

const DepartmentFinancialYearTrendCard = ({
  trendData = [],
  t,
  title = 'Department wise Financial Year Trend graph',
  subtitle = 'Meetings, tasks, and average progress by financial year.',
  icon: Icon = GitBranch
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState('');

  useEffect(() => {
    const departments = Array.from(
      new Set((trendData || []).map((item) => item.department).filter(Boolean))
    ).sort((left, right) => left.localeCompare(right));

    if (departments.length === 0) {
      if (selectedDepartment !== '') {
        setSelectedDepartment('');
      }
      return;
    }

    if (!departments.includes(selectedDepartment)) {
      setSelectedDepartment(departments[0]);
    }
  }, [trendData, selectedDepartment]);

  const departmentOptions = Array.from(
    new Set((trendData || []).map((item) => item.department).filter(Boolean))
  ).sort((left, right) => left.localeCompare(right));

  const selectedTrendData = (trendData || [])
    .filter((item) => item.department === selectedDepartment)
    .map((item) => ({
      ...item,
      progress: Number((item.averageProgress || 0).toFixed(1))
    }));

  const maxMeetingsTasksValue = selectedTrendData.reduce(
    (maxValue, item) => Math.max(maxValue, item.meetingsHeld || 0, item.tasksCreated || 0),
    0
  );
  const maxProgressValue = selectedTrendData.reduce(
    (maxValue, item) => Math.max(maxValue, item.progress || 0),
    0
  );
  const meetingsTasksAxisMax = getMeetingsTasksAxisMax(maxMeetingsTasksValue);
  const progressAxisMax = getProgressAxisMax(maxProgressValue);

  return (
    <AppCard className="dashboard-page__chart-card">
      <div className="dashboard-page__chart-head">
        <div className="dashboard-page__chart-copy">
          <h3 className="dashboard-page__chart-title">{title}</h3>
          <p className="dashboard-page__chart-subtitle">{subtitle}</p>
        </div>
        <div className="d-flex align-items-start gap-2 flex-wrap justify-content-end">
          <AppSelect
            className="app-toolbar__select app-toolbar__select--small"
            style={{ minWidth: '11rem' }}
            value={selectedDepartment}
            onChange={(event) => setSelectedDepartment(event.target.value)}
            disabled={departmentOptions.length === 0}
          >
            {departmentOptions.length === 0 ? (
              <option value="">{t('NO_DATA_AVAILABLE')}</option>
            ) : (
              departmentOptions.map((department) => (
                <option key={department} value={department}>
                  {getDepartmentLabel(department, t)}
                </option>
              ))
            )}
          </AppSelect>
          <div className="dashboard-page__chart-icon">
            <Icon size={16} />
          </div>
        </div>
      </div>

      <div className="dashboard-page__chart-body">
        {selectedTrendData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={selectedTrendData} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="financialYear"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
              />
              <YAxis
                yAxisId="left"
                domain={[0, meetingsTasksAxisMax]}
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, progressAxisMax]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }}
                unit="%"
              />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                formatter={(value, name, entry) => {
                  if (entry?.dataKey === 'progress') {
                    return [`${Number(value || 0).toFixed(1)}%`, name];
                  }

                  return [Number(value || 0).toFixed(0), name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="meetingsHeld"
                name={t('MEETINGS')}
                stroke="#1a365d"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="tasksCreated"
                name={t('TASKS')}
                stroke="#2563eb"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="progress"
                name={t('DEPT_PROGRESS')}
                stroke="#0f766e"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="dashboard-page__chart-empty">{t('NO_DATA_AVAILABLE')}</div>
        )}
      </div>
    </AppCard>
  );
};

export default DepartmentFinancialYearTrendCard;

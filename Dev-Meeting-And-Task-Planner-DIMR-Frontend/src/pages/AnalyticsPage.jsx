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
  Legend
} from 'recharts';
import { TrendingUp, Users, Activity, ShieldAlert } from 'lucide-react';

import PageState from '../components/common/PageState';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import analyticsService from '../services/analyticsService';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';

const AnalyticsPage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  const chartSkeletons = Array.from({ length: 2 }, (_, index) => index);

  if (loading) {
    return (
      <div className="analytics-page animate-in animate-pulse">
        <div>
          <div className="analytics-page__skeleton-line analytics-page__skeleton-line--title" />
          <div className="analytics-page__skeleton-line analytics-page__skeleton-line--subtitle" />
        </div>

        <div className="analytics-page__loading-grid">
          {chartSkeletons.map((item) => (
            <AppCard key={item} className="analytics-page__skeleton-card">
              <div className="analytics-page__skeleton-line analytics-page__skeleton-line--section" />
              <div className="analytics-page__skeleton-chart" />
            </AppCard>
          ))}
        </div>

        <AppCard className="analytics-page__skeleton-card">
          <div className="analytics-page__skeleton-line analytics-page__skeleton-line--section" />
          <div className="analytics-page__skeleton-chart analytics-page__skeleton-chart--tall" />
        </AppCard>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-page">
        <AppPageHeader
          title={t('Reports')}
          description={t('View data about meetings, tasks, and team progress.')}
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

  const taskData = user?.role?.includes('COLLECTOR')
    ? [
        { name: t('Completed Tasks'), value: stats?.completedTasks || 0, color: '#1B5E20' },
        { name: t('Pending Tasks'), value: stats?.activeTasks || 0, color: '#B71C1C' }
      ]
    : [
        { name: t('Completed Tasks'), value: stats?.tasksAssignedCompleted || 0, color: '#1B5E20' },
        { name: t('Pending Tasks'), value: stats?.tasksAssignedPending || 0, color: '#B71C1C' }
      ];

  const performanceData =
    stats?.departmentPerformance?.map((dept) => ({
      name: dept.departmentName || dept.department,
      total: dept.totalTasks || dept.total,
      completed: dept.completedTasks || dept.completed,
      rate: (dept.completionRate || dept.rate || 0).toFixed(1)
    })) || [];

  return (
    <div className="analytics-page animate-in">
      <AppPageHeader
        title={t('Reports')}
        description={t('View data about meetings, tasks, and team progress.')}
      />

      <div className="analytics-page__grid">
        <AppCard className="analytics-page__panel">
          <h3 className="analytics-page__panel-title">
            <Activity size={16} /> {t('Task Distribution')}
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

        <AppCard className="analytics-page__panel">
          <h3 className="analytics-page__panel-title">
            <TrendingUp size={16} /> {t('Department Progress (%)')}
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

      <AppCard className="analytics-page__panel">
        <h3 className="analytics-page__panel-title">
          <Users size={16} /> {t('Tasks by Department')}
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
              <Bar dataKey="total" name={t('Total Tasks')} fill="#0056B3" radius={[0, 2, 2, 0]} barSize={12} />
              <Bar dataKey="completed" name={t('Completed Tasks')} fill="#1B5E20" radius={[0, 2, 2, 0]} barSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </AppCard>
    </div>
  );
};

export default AnalyticsPage;

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle,
  CheckSquare,
  ChevronRight,
  Clock,
  ListTodo,
  Percent,
  Timer,
  TrendingUp
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import analyticsService from '../../services/analyticsService';
import meetingService from '../../services/meetingService';
import AppCard from '../../shared/components/ui/Card/AppCard';
import AppPageHeader from '../../shared/components/ui/PageHeader/AppPageHeader';
import AppStatCard from '../../shared/components/ui/StatCard/AppStatCard';

import { formatDate } from '../../utils/dateUtils';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentMeetings, setRecentMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.id) {
        return;
      }

      try {
        const [dashboardStats, myMeetings] = await Promise.all([
          analyticsService.getEmployeeStats(),
          meetingService.getMeetingsByAttendee(user.id)
        ]);

        const meetingsList = myMeetings || [];

        // Calculate real-time planned meetings from the attendee's sessions only.
        // Do not include ONGOING meetings, and preserve a real 0 instead of
        // falling back to stale backend values.
        const realTimePlannedCount = meetingsList.filter(m =>
          ['PLANNED', 'SCHEDULED'].includes(m.status?.toUpperCase())
        ).length;

        setStats({
          ...dashboardStats,
          // Prefer the real-time attendee-derived count and keep 0 when it is correct.
          upcomingMeetingsCount: realTimePlannedCount
        });

        const sortedMeetings = meetingsList
          .sort((a, b) => new Date(b.meetingDate) - new Date(a.meetingDate))
          .slice(0, 3);

        setRecentMeetings(sortedMeetings);
      } catch (error) {
        console.error('Failed to fetch employee dashboard data', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

    // Enable real-time updates via periodic polling
    const refreshInterval = setInterval(fetchDashboardData, 30000);
    window.addEventListener('focus', fetchDashboardData);

    return () => {
      clearInterval(refreshInterval);
      window.removeEventListener('focus', fetchDashboardData);
    };
  }, [user?.id]);

  const statSkeletons = Array.from({ length: 4 }, (_, index) => index);
  const cardSkeletons = Array.from({ length: 5 }, (_, index) => index);

  if (loading) {
    return (
      <div className="dashboard-page__skeleton animate-pulse">
        <div>
          <div className="dashboard-page__skeleton-line dashboard-page__skeleton-line--title" />
          <div className="dashboard-page__skeleton-line dashboard-page__skeleton-line--subtitle" />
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

        <div className="dashboard-page__action-grid">
          {Array.from({ length: 2 }, (_, index) => (
            <AppCard key={index} className="dashboard-page__action-card">
              <div className="dashboard-page__skeleton-icon w-10 h-10" />
              <div className="w-100">
                <div className="dashboard-page__skeleton-label w-rem-6" />
                <div className="dashboard-page__skeleton-label mt-2 w-rem-8" />
              </div>
            </AppCard>
          ))}
        </div>

        <div className="dashboard-page__grid">
          <div className="dashboard-page__main">
            <div className="dashboard-page__section">
              <div className="dashboard-page__skeleton-label w-rem-8" />
              <AppCard className="dashboard-page__list-card">
                {cardSkeletons.map((item) => (
                  <div key={item} className="dashboard-page__list-item">
                    <div className="dashboard-page__list-leading">
                      <div className="dashboard-page__skeleton-icon" />
                      <div className="w-100">
                        <div className="dashboard-page__skeleton-label w-rem-11" />
                        <div className="dashboard-page__skeleton-label mt-2 w-rem-7" />
                      </div>
                    </div>
                    <div className="dashboard-page__skeleton-icon d-none d-sm-block" />
                  </div>
                ))}
              </AppCard>
            </div>
          </div>

          <div className="dashboard-page__side">
            <div className="dashboard-page__section">
              <div className="dashboard-page__skeleton-label w-rem-7" />
              <AppCard className="dashboard-page__list-card">
                {cardSkeletons.map((item) => (
                  <div key={item} className="dashboard-page__list-item dashboard-page__list-item--stacked">
                    <div className="w-100">
                      <div className="dashboard-page__skeleton-label w-rem-4" />
                      <div className="dashboard-page__skeleton-label mt-2 w-rem-9" />
                    </div>
                  </div>
                ))}
              </AppCard>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const todoCount = stats?.todoTasks?.length || 0;
  const inProgressCount = stats?.inProgressTasks?.length || 0;
  const completedCount = stats?.completedTasks?.length || 0;
  const pendingCount = todoCount + inProgressCount;
  const totalTasks = pendingCount + completedCount;
  const completionRate = totalTasks > 0 ? (completedCount / totalTasks) * 100 : 0;
  const plannedMeetingsCount = stats?.upcomingMeetingsCount || 0;

  const isManagement = user?.role === 'ROLE_ORGANIZER' ||
    user?.role === 'ORGANIZER' ||
    user?.role === 'ROLE_COLLECTOR' ||
    user?.role === 'COLLECTOR';

  const taskBasePath = isManagement ? '/tasks/monitor' : '/tasks';

  return (
    <div className="dashboard-page animate-in">
      <AppPageHeader
        title={t('WELCOME_NAME', { name: user?.name || 'Executive' })}
        description={t('TASK_ASSIGNED_MSG', {
          count: pendingCount
        })}
      />

      <div className="dashboard-page__stats">
        <AppStatCard
          label={t('PLANNED_MEETINGS')}
          value={plannedMeetingsCount}
          icon={Calendar}
          onClick={() => navigate('/meetings?status=PLANNED')}
        />
        <AppStatCard
          label={t('TOTAL_TASKS')}
          value={totalTasks}
          icon={ListTodo}
          onClick={() => navigate(taskBasePath)}
        />
        <AppStatCard
          label={t('PENDING_TASKS')}
          value={todoCount}
          icon={Timer}
          onClick={() => navigate(`${taskBasePath}?status=PENDING`)}
        />
        <AppStatCard
          label={t('IN_PROGRESS_TASKS')}
          value={inProgressCount}
          icon={TrendingUp}
          onClick={() => navigate(`${taskBasePath}?status=IN_PROGRESS`)}
        />
        <AppStatCard label={t('TASK_COMPLETION_RATE')} value={`${completionRate.toFixed(0)}%`} icon={Percent} />
      </div>

      <div className="dashboard-page__action-grid">
        <AppCard onClick={() => navigate('/tasks')} className="dashboard-page__action-card">
          <div className="dashboard-page__action-icon dashboard-page__action-icon--primary">
            <CheckSquare size={20} />
          </div>
          <div className="dashboard-page__action-body">
            <h4 className="dashboard-page__action-title">{t('MY_TASKS')}</h4>
            <p className="dashboard-page__action-text">{t('UPDATE_STATUS_MSG')}</p>
          </div>
          <ChevronRight size={16} className="dashboard-page__arrow" />
        </AppCard>

        <AppCard
          onClick={() => navigate('/meetings')}
          className="dashboard-page__action-card dashboard-page__action-card--neutral"
        >
          <div className="dashboard-page__action-icon dashboard-page__action-icon--neutral">
            <Briefcase size={20} />
          </div>
          <div className="dashboard-page__action-body">
            <h4 className="dashboard-page__action-title">{t('MEETINGS')}</h4>
            <p className="dashboard-page__action-text">{t('MEETING_RECORDS_MSG')}</p>
          </div>
          <ChevronRight size={16} className="dashboard-page__arrow" />
        </AppCard>
      </div>

      <div className="dashboard-page__grid">
        <div className="dashboard-page__main">
          <section className="dashboard-page__section">
            <h3 className="dashboard-page__section-title">{t('NEW_TASKS')}</h3>

            <div className="dashboard-page__section">
              {[...(stats?.inProgressTasks || []), ...(stats?.todoTasks || [])]
                .slice(0, 3)
                .map((task) => (
                  <AppCard
                    key={task.id}
                    onClick={() => navigate(`/tasks/${task.id}`)}
                    className="dashboard-page__list-item"
                  >
                    <div className="dashboard-page__list-leading">
                      <div
                        className={`dashboard-page__list-icon ${task.status === 'IN_PROGRESS' ? 'dashboard-page__list-icon--solid' : ''
                          }`}
                      >
                        <Clock size={10} />
                      </div>
                      <div className="dashboard-page__list-copy">
                        <p className="dashboard-page__list-title">{task.title || task.description}</p>
                        <div className="dashboard-page__list-meta">
                          <span className="dashboard-page__meta-chip">
                            <Calendar size={10} className="text-primary-light" /> {formatDate(task.deadline)}
                          </span>
                          <span className="dashboard-page__meta-id">T-{task.id}</span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={16} className="dashboard-page__arrow d-none d-sm-block" />
                  </AppCard>
                ))}

              {pendingCount === 0 ? (
                <AppCard className="dashboard-page__empty">
                  <CheckCircle size={32} className="dashboard-page__empty-icon" />
                  <p className="dashboard-page__empty-text">
                    {t('NO_ACTIVE_TASKS')}
                  </p>
                </AppCard>
              ) : null}
            </div>
          </section>
        </div>

        <div className="dashboard-page__side">
          <section className="dashboard-page__section">
            <h3 className="dashboard-page__section-title">{t('RECENT_MEETINGS')}</h3>
            <AppCard className="dashboard-page__list-card">
              {recentMeetings.length > 0 ? (
                recentMeetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    onClick={() => navigate(`/meetings/${meeting.id}`)}
                    className="dashboard-page__list-item dashboard-page__list-item--stacked"
                  >
                    <div className="dashboard-page__list-copy w-100">
                      <div className="d-flex align-items-center justify-content-between gap-3 mb-2">
                        <span className="dashboard-page__meeting-chip">M-{meeting.id}</span>
                        <span className="dashboard-page__list-text dashboard-page__list-meta--uppercase">
                          {formatDate(meeting.meetingDate)}
                        </span>
                      </div>
                      <h4 className="dashboard-page__list-title dashboard-page__list-title--compact">
                        {meeting.title}
                      </h4>
                      <div className="dashboard-page__list-meta dashboard-page__list-meta--uppercase">
                        <Clock size={10} className="text-primary-light" /> {meeting.startTime}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="dashboard-page__empty">
                  <Calendar size={24} className="dashboard-page__empty-icon" />
                  <p className="dashboard-page__empty-text dashboard-page__empty-text--italic">
                    {t('NO_MEETINGS_DETECTED')}
                  </p>
                </div>
              )}
            </AppCard>
          </section>

          <AppCard className="dashboard-page__rating-card">
            <p className="dashboard-page__rating-label">{t('EFFICIENCY_RATING')}</p>
            <div className="dashboard-page__rating-head">
              <p className="dashboard-page__rating-value">{completionRate.toFixed(0)}%</p>
              <TrendingUp size={20} className="dashboard-page__rating-icon" />
            </div>
            <div className="dashboard-page__rating-track">
              <div className="dashboard-page__rating-fill" style={{ width: `${completionRate}%` }} />
            </div>
          </AppCard>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;

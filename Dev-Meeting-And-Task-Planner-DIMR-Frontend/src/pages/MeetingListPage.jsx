import React, { useEffect, useState, useMemo } from 'react';
import {
  Ban,
  Calendar,
  CalendarX,
  ExternalLink,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  Search
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import StatusBadge from '../components/common/StatusBadge';
import { useLanguage } from '../context/LanguageContext';
import { useNotifications } from '../context/NotificationContext';
import AlertService from '../services/alertService';
import meetingService from '../services/meetingService';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppInput from '../shared/components/ui/Input/AppInput';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';
import AppSelect from '../shared/components/ui/Select/AppSelect';

import AppTable from '../shared/components/ui/Table/AppTable';
import AppPagination from '../shared/components/ui/Pagination/AppPagination';

import { formatDate } from '../utils/dateUtils';

const MeetingListPage = () => {
  const navigate = useNavigate();
  const { notify } = useNotifications();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialStatus = searchParams.get('status') || '';

  const [filters, setFilters] = useState({ search: '', status: initialStatus, department: '', date: '' });
  const [departments, setDepartments] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isRecentView, setIsRecentView] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});

  const userData = user || {};
  const isOrganizer = userData.role === 'ROLE_ORGANIZER' || userData.role === 'ORGANIZER';
  const isCollector = userData.role === 'ROLE_COLLECTOR' || userData.role === 'COLLECTOR';

  useEffect(() => {
    setCurrentPage(0);
  }, [filters]);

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

  useEffect(() => {
    if (isRecentView) {
      fetchRecentMeetings();
      return;
    }
    fetchMeetings();
  }, [filters, currentPage, pageSize, isRecentView, user]);

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const params = {
        ...filters,
        page: currentPage,
        size: pageSize
      };

      if (!isOrganizer && !isCollector) {
        if (userData.id) {
          params.attendeeId = userData.id;
        }
      }

      const response = await meetingService.getMeetings(params);
      setMeetings(response.content || []);
      setTotalPages(response.totalPages || 0);
      setTotalElements(response.totalElements || 0);
    } catch (error) {
      setMeetings([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  const parseCreatedAt = (value) => {
    if (Array.isArray(value)) {
      // Handle Spring Boot LocalDateTime array format: [year, month, day, hour, minute, second]
      const [year, month, day, hour = 0, minute = 0, second = 0] = value;
      return new Date(year, month - 1, day, hour, minute, second).getTime();
    }
    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? 0 : timestamp;
  };

  const fetchRecentMeetings = async () => {
    try {
      setLoading(true);
      const baseParams = { page: 0, size: 100 };

      if (!isOrganizer && !isCollector) {
        if (userData.id) {
          baseParams.attendeeId = userData.id;
        }
      }

      const firstPage = await meetingService.getMeetings(baseParams);
      const allMeetings = [...(firstPage.content || [])];
      const totalPageCount = firstPage.totalPages || 0;

      for (let page = 1; page < totalPageCount; page += 1) {
        const params = { ...baseParams, page };
        if (!isOrganizer && !isCollector) {
          if (userData.id) params.attendeeId = userData.id;
        }
        const nextPage = await meetingService.getMeetings(params);
        allMeetings.push(...(nextPage.content || []));
      }

      const recentMeetings = allMeetings
        .sort((a, b) => parseCreatedAt(b.createdAt) - parseCreatedAt(a.createdAt))
        .slice(0, 5);

      setMeetings(recentMeetings);
      setTotalPages(recentMeetings.length > 0 ? 1 : 0);
      setTotalElements(recentMeetings.length);
      setCurrentPage(0);
    } catch (error) {
      setMeetings([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (event, id) => {
    event.stopPropagation();
    const result = await AlertService.confirm(
      t('Cancel Meeting?'),
      t('Are you sure you want to cancel this meeting? This action cannot be undone.'),
      t('Yes, Cancel'),
      t('No, Keep')
    );

    if (result.isConfirmed) {
      try {
        await meetingService.updateMeetingStatus(id, 'CANCELLED');
        fetchMeetings();
        notify({ type: 'success', title: t('Cancelled'), message: t('Meeting has been cancelled.') });
      } catch (error) {
        notify({ type: 'error', title: t('Error'), message: t('Failed to cancel meeting.') });
      }
    }
  };

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handlePageSizeChange = (event) => {
    const nextSize = Number(event.target.value);
    setIsRecentView(false);
    setPageSize(nextSize);
    setCurrentPage(0);
  };

  const handleRecentMeetings = () => {
    setIsRecentView(true);
    setCurrentPage(0);
  };

  const handleResetFilters = () => {
    setIsRecentView(false);
    setFilters({ search: '', status: '', department: '', date: '' });
  };

  const isReschedulableStatus = (status) => {
    const normalizedStatus = String(status || '').toUpperCase();
    return (
      normalizedStatus === 'COMPLETED' ||
      normalizedStatus === 'FINISHED' ||
      normalizedStatus === 'CANCELLED' ||
      normalizedStatus === 'CANCELED'
    );
  };

  const handleReschedule = (event, meeting) => {
    event.stopPropagation();
    navigate(`/meetings/create?dept=${meeting.department}&continuity=${meeting.id}&reschedule=true`);
  };

  const canCancelMeeting = (meeting) => {
    const normalizedStatus = String(meeting?.status || '').toUpperCase();
    return normalizedStatus === 'PLANNED' || normalizedStatus === 'SCHEDULED';
  };

  const isMobileViewport = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  const toggleExpandedRow = (meetingId) => {
    setExpandedRows((prev) => ({ ...prev, [meetingId]: !prev[meetingId] }));
  };

  const handleMeetingRowClick = (meetingId) => {
    if (isMobileViewport()) {
      toggleExpandedRow(meetingId);
      return;
    }
    navigate(`/meetings/${meetingId}`);
  };

  const columns = useMemo(() => [
    {
      header: t('MEETING_SUBJECT'),
      render: (meeting) => (
        <>
          <div className="meetings-page__meeting-title">{meeting.title}</div>
          <div className="meetings-page__id">ID: #{meeting.id}</div>
        </>
      )
    },
    {
      header: t('DATE'),
      render: (meeting) => (
        <div className="meetings-page__date-copy">
          <div className="meetings-page__date-line">
            <Calendar size={12} /> {formatDate(meeting.meetingDate)}
          </div>
          <div className="meetings-page__time-line meetings-page__desktop-only">
            <Clock size={12} /> {meeting.startTime}
          </div>
        </div>
      )
    },
    {
      header: t('DEPT'),
      className: 'meetings-page__desktop-only',
      render: (meeting) => (
        <span className="dashboard-page__unit-chip">{t((meeting.department || '').toUpperCase().replace(' ', '_'))}</span>
      )
    },
    {
      header: t('STATUS'),
      className: 'text-center meetings-page__desktop-only',
      render: (meeting) => <StatusBadge status={meeting.status} />
    },
    {
      header: t('ACTIONS'),
      className: 'text-right meetings-page__desktop-only',
      render: (meeting) => (
        <div className="meetings-page__action-cell">
          {isOrganizer && isReschedulableStatus(meeting.status) ? (
            <AppButton
              variant="none"
              onClick={(event) => handleReschedule(event, meeting)}
              className="app-icon-button"
              data-tooltip={t('RESCHEDULE')}
              aria-label={t('RESCHEDULE')}
              title={t('RESCHEDULE')}
            >
              <RotateCcw size={16} />
            </AppButton>
          ) : null}
          {isOrganizer && canCancelMeeting(meeting) ? (
            <AppButton
              variant="none"
              onClick={(event) => handleCancel(event, meeting.id)}
              className="app-icon-button app-icon-button--danger"
              data-tooltip={t('CANCEL_MEETING')}
              aria-label={t('CANCEL_MEETING')}
              title={t('CANCEL_MEETING')}
            >
              <Ban size={16} />
            </AppButton>
          ) : null}
          <AppButton
            variant="none"
            className="app-icon-button"
            data-tooltip={t('OPEN_MEETING')}
            onClick={(event) => {
              event.stopPropagation();
              navigate(`/meetings/${meeting.id}`);
            }}
            aria-label={t('OPEN_MEETING')}
            title={t('OPEN_MEETING')}
          >
            <ExternalLink size={16} />
          </AppButton>
        </div>
      )
    }
  ], [t, isOrganizer, navigate]);

  const effectivePageSize = isRecentView ? 5 : pageSize;
  const startRecord = totalElements === 0 ? 0 : currentPage * effectivePageSize + 1;
  const endRecord = totalElements === 0 ? 0 : Math.min((currentPage + 1) * effectivePageSize, totalElements);
  const skeletonRows = Array.from({ length: Math.min(effectivePageSize, 6) }, (_, index) => index);

  return (
    <div className="meetings-page animate-in">
      <AppPageHeader
        title={t('MEETING_LIST_TITLE')}
        description={t('MEETING_LIST_SUB')}
        actions={
          isOrganizer ? (
            <div className="d-flex align-items-center gap-2">
              <AppButton variant={isRecentView ? 'primary' : 'secondary'} onClick={handleRecentMeetings}>
                <span>{t('RECENT_MEETINGS')}</span>
              </AppButton>
              <AppButton onClick={() => navigate('/meetings/create')}>
                <Plus size={16} />
                <span>{t('CREATE_MEETING')}</span>
              </AppButton>
            </div>
          ) : null
        }
      />

      <AppCard className="meetings-page__filters overflow-visible">
        <div className="meetings-page__filter-row">
          <div className="meetings-page__search">
            <Search className="meetings-page__search-icon" size={14} />
            <AppInput
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder={t('SEARCH_BY_TITLE')}
              className="meetings-page__search-input"
            />
          </div>
          <div className="meetings-page__filter-controls">
            <AppSelect
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="meetings-page__select"
            >
              <option value="">{t('ALL_STATUSES')}</option>
              <option value="PLANNED">{t('PLANNED')}</option>
              <option value="ONGOING">{t('ONGOING')}</option>
              <option value="COMPLETED">{t('COMPLETED')}</option>
              <option value="CANCELLED">{t('CANCELLED')}</option>
            </AppSelect>
            {(isOrganizer || isCollector) && (
              <AppSelect
                name="department"
                value={filters.department}
                onChange={handleFilterChange}
                className="meetings-page__select"
              >
                <option value="">{t('ALL_DEPARTMENTS')}</option>
                {departments.map((dept) => (
                  <option key={dept.id || dept.name} value={dept.name}>
                    {t(dept.name.toUpperCase().replace(/\s+/g, '_')) || dept.name}
                  </option>
                ))}
              </AppSelect>
            )}
            <AppSelect value={pageSize} onChange={handlePageSizeChange} className="meetings-page__select">
              {[5, 10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size} / {t('page')}
                </option>
              ))}
            </AppSelect>
            <AppInput
              type="date"
              name="date"
              value={filters.date}
              onChange={handleFilterChange}
              className="meetings-page__date"
            />
            <AppButton
              variant="none"
              onClick={handleResetFilters}
              className="meetings-page__reset"
            >
              {t('RESET')}
            </AppButton>
          </div>
        </div>
      </AppCard>

      <AppCard className="app-table-shell">
        <AppTable
          columns={columns}
          data={meetings}
          loading={loading}
          onRowClick={(meeting) => handleMeetingRowClick(meeting.id)}
          emptyMessage={t('NO_RECORDS_FOUND')}
        />
      </AppCard>

      <AppPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalElements={totalElements}
        pageSize={effectivePageSize}
        onPageChange={setCurrentPage}
        itemLabel={t('meetings')}
      />
    </div>
  );
};

export default MeetingListPage;

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import meetingService from '../services/meetingService';
import { getAttendance } from '../services/attendanceService';
import momService from '../services/momService';
import taskService from '../services/taskService';
import fileService from '../services/fileService';
import StatusBadge from '../components/common/StatusBadge';
import AttendanceManager from '../components/Attendance/AttendanceManager';
import MomNotesManager from '../components/MomNotesManager';
import TaskAssignmentManager from '../components/task/TaskAssignmentManager';
import AppButton from '../shared/components/ui/Button/AppButton';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../context/LanguageContext';
import AlertService from '../services/alertService';
import Swal from 'sweetalert2';
import { formatDate } from '../utils/dateUtils';
import {
  ChevronLeft,
  CheckCircle,
  Calendar,
  Clock,
  MapPin,
  Video,
  Edit3,
  Users,
  ClipboardList,
  CheckSquare,
  History,
  ShieldCheck,
  Loader2,
  FileDown,
  Play,
  UserCheck,
  UserX,
  MessageSquare,
  BadgeAlert,
  Ban,
  ExternalLink,
  Paperclip,
  RotateCcw,
  ChevronDown
} from 'lucide-react';

const MeetingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useNotifications();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('Overview');
  const [meeting, setMeeting] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [notes, setNotes] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [isMomMenuOpen, setIsMomMenuOpen] = useState(false);
  const momMenuRef = useRef(null);

  const isOrganizer = user?.role?.includes('ORGANIZER') || user?.role === 'ORGANIZER';
  const isCollector = user?.role?.includes('COLLECTOR') || user?.role === 'COLLECTOR';
  const isMeetingOwner = meeting?.userId === user?.id || meeting?.user?.id === user?.id;
  const canManage = isOrganizer && isMeetingOwner && meeting?.status === 'ONGOING';

  const getMeetingDateTime = () => {
    if (!meeting?.meetingDate || !meeting?.startTime) return null;
    const time = meeting.startTime.length === 5 ? `${meeting.startTime}:00` : meeting.startTime;
    return new Date(`${meeting.meetingDate}T${time}`);
  };

  const meetingDateTime = getMeetingDateTime();
  const isWithinStartWindow = meetingDateTime ? now.getTime() >= (meetingDateTime.getTime() - 10 * 60 * 1000) : false;
  const hasAllAttendanceMarked = attendance.length > 0 && attendance.every((record) => record.status !== 'UNMARKED');
  const hasAssignedTasks = tasks.length > 0 && tasks.every((task) => (task.assignedUsers?.length || 0) > 0);
  const hasMeetingNotes = notes.length > 0;
  const canStartMeeting = isOrganizer && isMeetingOwner && !isCollector && meeting?.status !== 'COMPLETED' && meeting?.status !== 'CANCELLED' && (meeting?.status === 'ONGOING' || isWithinStartWindow);
  const isCompletedMeeting = meeting?.status === 'COMPLETED';
  const canFinalizeMeeting = isOrganizer && isMeetingOwner && !isCollector && meeting?.status === 'ONGOING' && hasAllAttendanceMarked && hasMeetingNotes && hasAssignedTasks;
  const canDownloadMom = meeting?.status === 'COMPLETED' && hasAllAttendanceMarked && hasMeetingNotes && hasAssignedTasks;
  const canEditOrCancelMeeting = isOrganizer && isMeetingOwner && !isCollector && ['PLANNED', 'SCHEDULED'].includes(meeting?.status);
  const canContinueMeeting = isOrganizer && isMeetingOwner && !isCollector && meeting?.status === 'ONGOING';

  const escapeHtml = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const getMomUnavailableMessage = () => {
    if (!hasAssignedTasks) {
      return t("MOM_UNAVAILABLE_NO_TASKS");
    }
    if (!hasAllAttendanceMarked) {
      return t('MOM_UNAVAILABLE_ATTENDANCE');
    }
    if (!hasMeetingNotes) {
      return t('MOM_UNAVAILABLE_NOTES');
    }
    if (meeting?.status !== 'COMPLETED') {
      return t('MOM_UNAVAILABLE_NOT_FINALIZED');
    }
    return t('MOM_UNAVAILABLE_GENERIC');
  };

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isMomMenuOpen) return;

    const handlePointerDown = (event) => {
      if (momMenuRef.current && !momMenuRef.current.contains(event.target)) {
        setIsMomMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsMomMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isMomMenuOpen]);

  const handleCancel = async () => {
    if (!canEditOrCancelMeeting) {
      return;
    }
    
    const result = await AlertService.confirm(
      t('CANCEL_MEETING_TITLE'),
      t('CANCEL_MEETING_MSG'),
      t('YES_CANCEL'),
      t('NO_KEEP')
    );

    if (result.isConfirmed) {
      try {
        await meetingService.updateMeetingStatus(id, 'CANCELLED');
        setMeeting({ ...meeting, status: 'CANCELLED' });
        notify({
          type: 'success',
          title: t('CANCELLED'),
          message: t('MEETING_CANCELLED_MSG')
        });
      } catch (error) {
        notify({
          type: 'error',
          title: t('ERROR'),
          message: t('FAILED_CANCEL_MEETING')
        });
      }
    }
  };

  const handleEditClick = () => {
    if (!canEditOrCancelMeeting) {
      return;
    }

    navigate(`/meetings/edit/${id}`);
  };

  const handleStartMeeting = async () => {
    if (!canStartMeeting) return;

    try {
      if (meeting?.status !== 'ONGOING') {
        const updated = await meetingService.updateMeetingStatus(id, 'ONGOING');
        setMeeting((current) => ({
          ...current,
          status: updated?.status || 'ONGOING'
        }));
      }
      navigate(`/meetings/${id}/attendance`);
    } catch (error) {
      notify({
        type: 'error',
        title: t('START_BLOCKED'),
        message: error?.response?.data?.message || t('START_WINDOW_ERROR')
      });
    }
  };

  const handleStartClick = async () => {
    if (!canStartMeeting) {
      notify({
        type: 'warning',
        title: t('CANNOT_START_YET'),
        message: t('START_WINDOW_ERROR')
      });
      return;
    }

    await handleStartMeeting();
  };

  const handlePreviewClick = () => {
    const isOnline = meeting?.mode === 'ONLINE' || meeting?.virtual;
    const previewLogo = `${window.location.origin}/logo.png`;
    const formattedDate = formatDate(meeting?.meetingDate) || meeting?.meetingDate || 'N/A';
    const timeRange = meeting?.startTime && meeting?.endTime
      ? `${meeting.startTime} - ${meeting.endTime}`
      : (meeting?.meetingTime || meeting?.startTime || 'N/A');
    const departmentName = meeting?.department || 'N/A';
    const statusLabel = meeting?.status ? escapeHtml(t(meeting.status) || meeting.status) : 'N/A';
    const modeLabel = meeting?.mode ? escapeHtml(t(meeting.mode) || meeting.mode) : escapeHtml(isOnline ? t('ONLINE') : t('OFFLINE'));
    const locationLabel = isOnline ? t('MEETING_LINK') : t('VENUE');
    const rawMeetingLink = typeof meeting?.meetingLink === 'string' ? meeting.meetingLink.trim() : '';
    const safeMeetingLink = rawMeetingLink ? encodeURI(rawMeetingLink) : '';
    const attendeeCount = meeting?.attendees?.length || attendance.length || 0;
    const taskCount = tasks.length;
    const noteCount = notes.length;
    const attachmentCount = attachments.length;
    const statusTone = {
      COMPLETED: { background: '#dcfce7', text: '#166534', border: '#86efac' },
      ONGOING: { background: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' },
      CANCELLED: { background: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
      PLANNED: { background: '#ede9fe', text: '#6d28d9', border: '#c4b5fd' },
      SCHEDULED: { background: '#fef3c7', text: '#b45309', border: '#fcd34d' }
    }[meeting?.status] || { background: '#e2e8f0', text: '#334155', border: '#cbd5e1' };
    const modeTone = isOnline
      ? { background: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' }
      : { background: '#e2e8f0', text: '#334155', border: '#cbd5e1' };
    const locationContent = isOnline
      ? (safeMeetingLink
          ? `<a href="${escapeHtml(safeMeetingLink)}" target="_blank" rel="noopener noreferrer" style="color: #1d4ed8; text-decoration: none; font-weight: 700; word-break: break-all;">${escapeHtml(rawMeetingLink)}</a>`
          : 'N/A')
      : escapeHtml(meeting?.venue || 'N/A');

    Swal.fire({
      html: `
        <div class="meeting-preview-modal" style="text-align: left; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b; line-height: 1.5; background: #f8fafc;">
          <div class="meeting-preview-modal__hero" style="padding: 24px; background: linear-gradient(135deg, #15366c 0%, #224f93 100%); border-radius: 18px 18px 0 0; color: #ffffff;">
            <div class="meeting-preview-modal__hero-row" style="display: flex; align-items: center; gap: 16px;">
              <img class="meeting-preview-modal__logo" src="${escapeHtml(previewLogo)}" alt="Collector Office Latur" style="width: 64px; height: 64px; object-fit: contain; border-radius: 50%; background: rgba(255,255,255,0.14); padding: 6px;" />
              <div class="meeting-preview-modal__hero-copy" style="min-width: 0;">
                <p class="meeting-preview-modal__eyebrow" style="margin: 0 0 6px 0; font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(255,255,255,0.75); font-weight: 700;">Collector Office, Latur</p>
                <h2 class="meeting-preview-modal__title" style="margin: 0; font-size: 1.35rem; font-weight: 800; color: #ffffff;">${escapeHtml(meeting?.title || t('MEETING_PREVIEW'))}</h2>
                <p class="meeting-preview-modal__time" style="margin: 8px 0 0 0; font-size: 0.92rem; color: rgba(255,255,255,0.88);">${formattedDate} &bull; ${escapeHtml(timeRange)}</p>
              </div>
            </div>

            <div class="meeting-preview-modal__chips" style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px;">
              <span style="display: inline-flex; align-items: center; padding: 7px 12px; border-radius: 999px; background: ${statusTone.background}; color: ${statusTone.text}; border: 1px solid ${statusTone.border}; font-size: 0.78rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em;">${statusLabel}</span>
              <span style="display: inline-flex; align-items: center; padding: 7px 12px; border-radius: 999px; background: ${modeTone.background}; color: ${modeTone.text}; border: 1px solid ${modeTone.border}; font-size: 0.78rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em;">${modeLabel}</span>
              <span style="display: inline-flex; align-items: center; padding: 7px 12px; border-radius: 999px; background: rgba(255,255,255,0.12); color: #ffffff; border: 1px solid rgba(255,255,255,0.16); font-size: 0.78rem; font-weight: 700;">${escapeHtml(departmentName)}</span>
            </div>
          </div>

          <div class="meeting-preview-modal__body" style="padding: 22px 24px 24px;">
            <div class="meeting-preview-modal__stats" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px;">
              <div class="meeting-preview-modal__stat" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 14px; padding: 14px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em;">${escapeHtml(t('ATTENDEES_COUNT'))}</div>
                <div style="margin-top: 6px; font-size: 1.2rem; font-weight: 800; color: #15366c;">${attendeeCount}</div>
              </div>
              <div class="meeting-preview-modal__stat" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 14px; padding: 14px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em;">${escapeHtml(t('TASKS'))}</div>
                <div style="margin-top: 6px; font-size: 1.2rem; font-weight: 800; color: #15366c;">${taskCount}</div>
              </div>
              <div class="meeting-preview-modal__stat" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 14px; padding: 14px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em;">${escapeHtml(t('NOTES'))}</div>
                <div style="margin-top: 6px; font-size: 1.2rem; font-weight: 800; color: #15366c;">${noteCount}</div>
              </div>
              <div class="meeting-preview-modal__stat" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 14px; padding: 14px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em;">${escapeHtml(t('OFFICIAL_ATTACHMENTS_TITLE'))}</div>
                <div style="margin-top: 6px; font-size: 1.2rem; font-weight: 800; color: #15366c;">${attachmentCount}</div>
              </div>
            </div>

            <div class="meeting-preview-modal__info-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px;">
              <div class="meeting-preview-modal__info-card" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 16px; padding: 16px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 6px;">${escapeHtml(t('DATE'))}</div>
                <div style="font-size: 1rem; font-weight: 700; color: #0f172a;">${escapeHtml(formattedDate)}</div>
              </div>
              <div class="meeting-preview-modal__info-card" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 16px; padding: 16px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 6px;">${escapeHtml(t('TIME'))}</div>
                <div style="font-size: 1rem; font-weight: 700; color: #0f172a;">${escapeHtml(timeRange)}</div>
              </div>
              <div class="meeting-preview-modal__info-card" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 16px; padding: 16px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 6px;">${escapeHtml(t('DEPARTMENT_LABEL').replace(':', ''))}</div>
                <div style="font-size: 1rem; font-weight: 700; color: #0f172a;">${escapeHtml(departmentName)}</div>
              </div>
              <div class="meeting-preview-modal__info-card" style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 16px; padding: 16px;">
                <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 6px;">${escapeHtml(locationLabel)}</div>
                <div style="font-size: 0.95rem; font-weight: 700; color: #0f172a;">${locationContent}</div>
              </div>
            </div>

            <div style="background: #ffffff; border: 1px solid #dbe4f0; border-radius: 16px; padding: 18px;">
              <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 10px;">${escapeHtml(t('AGENDA'))}</div>
              <div style="font-size: 0.96rem; color: #334155; line-height: 1.7; min-height: 96px; white-space: normal;">
                ${escapeHtml(meeting?.agenda || t('NO_AGENDA_RECORDED')).replace(/\n/g, '<br/>')}
              </div>
            </div>
          </div>
        </div>
      `,
      confirmButtonText: t('CLOSE'),
      confirmButtonColor: '#1a365d',
      width: 760,
      padding: '0',
      background: '#f8fafc',
      showCloseButton: true,
      customClass: {
        popup: 'swal2-preview-popup',
        container: 'swal2-preview-container',
        header: 'swal2-preview-header'

      }
    });
  };

  const handleMomClick = () => {
    if (!canDownloadMom) {
      notify({
        type: 'warning',
        title: t('MOM_UNAVAILABLE'),
        message: getMomUnavailableMessage()
      });
      return;
    }

    handleDownloadReport();
  };

  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        setLoading(true);
        const data = await meetingService.getMeetingById(id);
        setMeeting(data);
        
        const [attendanceData, notesData, tasksData, attachmentData] = await Promise.all([
          getAttendance(id).catch(() => []),
          momService.getNotesByMeeting(id).catch(() => []),
          taskService.getTasksByMeeting(id).catch(() => []),
          fileService.getMeetingAttachments(id).catch(() => [])
        ]);
        
        setAttendance(attendanceData);
        setNotes(notesData);
        setTasks(tasksData);
        setAttachments(attachmentData);
      } catch (error) {
        console.error("Failed to fetch meeting details", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMeeting();
  }, [id]);

  const [completing, setCompleting] = useState(false);

  const handleCompleteMeeting = async () => {
    if (!canFinalizeMeeting) {
      notify({
        type: 'warning',
        title: t('FINALIZE_BLOCKED'),
        message: t('FINALIZE_HINT')
      });
      return;
    }

    const result = await AlertService.confirm(
      t("FINALIZE_MEETING_TITLE"),
      t("FINALIZE_MEETING_MSG"),
      t("YES_FINALIZE_IT"),
      t("CANCEL")
    );

    if (!result.isConfirmed) return;

    setCompleting(true);
    try {
      await meetingService.updateMeetingStatus(id, 'COMPLETED');
      setMeeting({ ...meeting, status: 'COMPLETED' });
      
      Swal.fire({
        title: t('MEETING_FINALIZED_TITLE'),
        text: t('PROCEED_WITH_MOM_MSG'),
        icon: 'success',
        showCancelButton: true,
        showDenyButton: true,
        buttonsStyling: false,
        confirmButtonText: t('DOWNLOAD_MOM'),
        denyButtonText: t('VIEW_MOM'),
        cancelButtonText: t('CLOSE'),
        confirmButtonColor: '#1a365d',
        denyButtonColor: '#2b6cb0',
        cancelButtonColor: '#F1F4F8',
        customClass: {
          actions: 'swal-actions',
          confirmButton: 'swal-confirm-btn',
          denyButton: 'swal-deny-btn',
          cancelButton: 'swal-cancel-btn'
        }
      }).then((result) => {
        if (result.isConfirmed) {
          meetingService.downloadPdfReport(id);
        } else if (result.isDenied) {
          meetingService.previewPdfReport(id);
        }
      });
    } catch (error) {
      console.error("Failed to complete meeting", error);
      notify({
        type: 'error',
        title: t('FINALIZE_ERROR_TITLE'),
        message: t('FINALIZE_ERROR_MSG')
      });
    } finally {
      setCompleting(false);
    }
  };

  const handleDownloadReport = () => {
    if (!canDownloadMom) {
      notify({
        type: 'warning',
        title: t('MOM_UNAVAILABLE'),
        message: t('MOM_UNAVAILABLE_NOT_FINALIZED')
      });
      return;
    }
    meetingService.downloadPdfReport(id);
  };

  const [momPdfUrl, setMomPdfUrl] = useState(null);

  const handlePreviewReportInternal = async () => {
    if (!canDownloadMom) {
        notify({
          type: 'warning',
          title: t('MOM_UNAVAILABLE'),
          message: t('MOM_UNAVAILABLE_NOT_FINALIZED')
        });
        return;
    }
    
    try {
        const response = await import('../services/apiClient').then((apiClient) => 
            apiClient.default.get(`/meetings/${id}/report/pdf/preview`, { responseType: 'blob' })
        );
        const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
        setMomPdfUrl(url);
    } catch (error) {
        console.error("Error previewing MOM:", error);
    }
  };

  const handlePreviewReport = () => {
    if (!canDownloadMom) {
      notify({
        type: 'warning',
        title: t('MOM_UNAVAILABLE'),
        message: getMomUnavailableMessage()
      });
      return;
    }
    meetingService.previewPdfReport(id);
  };


  const tabs = [
    { id: 'Overview', icon: ClipboardList },
    { id: 'Attendance', icon: Users },
    { id: 'Notes', icon: ShieldCheck },
    { id: 'Tasks', icon: CheckSquare },
  ];

  if (loading) return (
    <div className="d-flex align-items-center justify-content-center min-vh-60">
      <Loader2 className="w-10 h-10 text-[#1a365d] animate-spin" />
    </div>
  );

  if (!meeting) return <div className="p-24 text-center text-slate-400 font-black uppercase tracking-[0.3em] text-[12px]">{t('REGISTRY_NOT_FOUND')}</div>;

  const isOnline = meeting.mode === 'ONLINE' || meeting.virtual;
  const locationText = isOnline ? meeting.meetingLink : meeting.venue;

  return (
    <div className="meeting-detail">
      {/* Top Navigation */}
      <div className="meeting-detail__top-nav">
        <AppButton
          variant="ghost"
          onClick={() => navigate('/meetings')}
          className="meeting-detail__back-link"
        >
          <ChevronLeft size={14} strokeWidth={3} /> {t('BACK_TO_MEETINGS')}
        </AppButton>
      </div>

      {/* Header Card */}
      <div className="meeting-detail__header">
        <div className="meeting-detail__header-info">
          <div className="meeting-detail__status-row">
            <StatusBadge status={meeting.status} />
            <span className="meeting-detail__unit-label">
              {t('DEPARTMENT_LABEL')} {t((meeting.department || '').toUpperCase().replace(' ', '_'))}
            </span>
          </div>

          <h1 className="meeting-detail__title">
            {t(meeting.title)}
          </h1>
          <div className="meeting-detail__meta">
            <div className="meeting-detail__meta-item">
              <Calendar size={14} className="meeting-detail__meta-icon" strokeWidth={2.5} />
              <span className="meeting-detail__meta-text">{formatDate(meeting.meetingDate)}</span>
            </div>
            <div className="meeting-detail__meta-item">
              <Clock size={14} className="meeting-detail__meta-icon" strokeWidth={2.5} />
              <span className="meeting-detail__meta-text">
                {meeting.startTime && meeting.endTime ? `${meeting.startTime} - ${meeting.endTime}` : (meeting.meetingTime || t('NA'))}
              </span>
            </div>
            <div className="meeting-detail__meta-item">
              {isOnline ? <Video size={14} className="meeting-detail__meta-icon" strokeWidth={2.5} /> : <MapPin size={14} className="meeting-detail__meta-icon" strokeWidth={2.5} />}
              <span className="meeting-detail__meta-text">
                {isOnline && meeting.meetingLink ? (
                  <a href={meeting.meetingLink} target="_blank" rel="noopener noreferrer" className="meeting-detail__link">
                    {meeting.meetingLink} <ExternalLink size={10} strokeWidth={2.5} />
                  </a>
                ) : (locationText || t('REGISTRY_PENDING'))}
              </span>
            </div>
          </div>
        </div>

      <div className="meeting-detail__actions">
        <AppButton
          variant="secondary"
          className="meeting-detail__action-btn meeting-detail__action-btn--cancel"
          onClick={handleCancel}
          disabled={!canEditOrCancelMeeting}
          title={canEditOrCancelMeeting ? t('CANCEL') : t('CANCEL_HINT')}
        >
          <Ban size={14} strokeWidth={2.5} /> <span>{t('CANCEL')}</span>
        </AppButton>

        <AppButton
          variant="secondary"
          className="meeting-detail__action-btn"
          onClick={handleEditClick}
          disabled={!canEditOrCancelMeeting}
          title={canEditOrCancelMeeting ? t('EDIT') : t('EDIT_HINT')}
        >
          <Edit3 size={14} strokeWidth={2.5} /> <span>{t('EDIT')}</span>
        </AppButton>

        <AppButton
          variant="primary"
          className="meeting-detail__action-btn"
          onClick={handleStartClick}
          disabled={isCompletedMeeting || isCollector || !isOrganizer}
          title={canStartMeeting ? t('START_MEETING') : t('START_HINT')}
          style={{
            backgroundColor: (isCompletedMeeting || isCollector || !isOrganizer) ? '#94a3b8' : undefined,
            borderColor: (isCompletedMeeting || isCollector || !isOrganizer) ? '#94a3b8' : undefined,
            opacity: (isCompletedMeeting || isCollector || !isOrganizer) ? 0.65 : 1,
            cursor: (isCompletedMeeting || isCollector || !isOrganizer) ? 'not-allowed' : 'pointer'
          }}
        >
          <Play size={14} strokeWidth={2.5} /> <span>{meeting?.status === 'ONGOING' ? t('CONTINUE') : t('START')}</span>
        </AppButton>

        <AppButton
          variant="light"
          className="meeting-detail__action-btn"
          onClick={handlePreviewClick}
          title={t('PREVIEW_MEETING_DETAILS')}
        >
          <ExternalLink size={14} strokeWidth={2.5} /> <span>{t('PREVIEW')}</span>
        </AppButton>

        {meeting?.status === 'COMPLETED' && (
          <div className="meeting-detail__mom-dropdown" ref={momMenuRef}>
            <AppButton
              variant="primary"
              className={`meeting-detail__action-btn meeting-detail__mom-trigger ${isMomMenuOpen ? 'meeting-detail__mom-trigger--open' : ''}`}
              onClick={() => setIsMomMenuOpen((prev) => !prev)}
              title={canDownloadMom ? t('MOM') : t('MOM_HINT')}
              aria-haspopup="menu"
              aria-expanded={isMomMenuOpen}
            >
              <FileDown size={14} strokeWidth={2.5} />
              <span>{t('MOM')}</span>
              <ChevronDown size={14} strokeWidth={2.5} className={`meeting-detail__mom-caret ${isMomMenuOpen ? 'meeting-detail__mom-caret--open' : ''}`} />
            </AppButton>
            <ul className={`meeting-detail__mom-menu ${isMomMenuOpen ? 'meeting-detail__mom-menu--open' : ''}`} role="menu">
              <li>
                <button
                  className="meeting-detail__mom-item"
                  onClick={() => {
                    setIsMomMenuOpen(false);
                    handlePreviewReport();
                  }}
                  role="menuitem"
                >
                  <span className="meeting-detail__mom-item-icon">
                    <ExternalLink size={14} />
                  </span>
                  <span>{t('VIEW_MOM')}</span>
                </button>
              </li>
              <li>
                <button
                  className="meeting-detail__mom-item"
                  onClick={() => {
                    setIsMomMenuOpen(false);
                    handleDownloadReport();
                  }}
                  role="menuitem"
                >
                  <span className="meeting-detail__mom-item-icon">
                    <FileDown size={14} />
                  </span>
                  <span>{t('DOWNLOAD_MOM')}</span>
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>
      </div>

      {/* Content Area */}
      <div className="meeting-detail__content-grid">
        <div className="meeting-detail__main">
          {/* Tab Navigation */}
          <div className="meeting-detail__tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`meeting-detail__tab ${activeTab === tab.id ? 'meeting-detail__tab--active' : ''}`}
                >
                  <Icon size={14} strokeWidth={activeTab === tab.id ? 3 : 2} /> {t(tab.id.toUpperCase())}
                </button>
              );
            })}
          </div>

          {activeTab === 'Overview' && (
            <div className="d-flex flex-column gap-4">
              {/* Agenda Section */}
              <div className="meeting-detail__section">
                <h3 className="meeting-detail__section-title">
                  <ClipboardList size={16} className="text-primary-light" strokeWidth={2.5} /> {t('MEETING_AGENDA_TITLE')}
                </h3>
                <div className="meeting-detail__agenda-box">
                  {meeting.agenda || t('NO_AGENDA')}
                </div>
              </div>

              {/* Attachments Section */}
              <div className="meeting-detail__section">
                <h3 className="meeting-detail__section-title">
                  <Paperclip size={16} className="text-primary-light" strokeWidth={2.5} /> {t('OFFICIAL_ATTACHMENTS_TITLE')} ({attachments.length})
                </h3>
                {attachments.length > 0 ? (
                  <div className="meeting-detail__attachments-grid">
                    {attachments.map((file) => (
                      <div key={file.id} className="meeting-detail__attachment-card">
                        <div className="meeting-detail__attachment-left">
                          <div className="meeting-detail__attachment-icon-box">
                            <FileDown size={14} />
                          </div>
                          <div className="min-w-0">
                            <p className="meeting-detail__attachment-name" title={file.fileName}>{file.fileName}</p>
                            <p className="meeting-detail__attachment-size">
                              {(file.fileSize / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <button
                            onClick={() => fileService.viewFile(file.id)}
                            className="meeting-detail__attachment-download"
                            title={t('PREVIEW')}
                            type="button"
                          >
                            <ExternalLink size={14} strokeWidth={2.5} />
                          </button>
                          <button 
                            onClick={() => fileService.downloadFile(file.id)}
                            className="meeting-detail__attachment-download"
                            title={t('DOWNLOAD_DOCUMENT')}
                            type="button"
                          >
                            <FileDown size={14} strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic py-2">
                    {t('NO_FILES_ATTACHED_TITLE')}
                  </p>
                )}
              </div>

              {/* Attendees Section */}
              <div className="meeting-detail__section">
                <h3 className="meeting-detail__section-title">
                  <Users size={16} className="text-primary-light" strokeWidth={2.5} /> {t('DEPARTMENT_MEMBERS')} ({meeting.attendees?.length || 0})
                </h3>
                <div className="meeting-detail__attendees-grid">
                  {meeting.attendees?.map((attendee, i) => (
                    <div key={i} className="meeting-detail__attendee-card">
                      <div className="meeting-detail__attendee-avatar">
                        {attendee.name?.charAt(0) || 'U'}
                      </div>
                      <div className="min-w-0">
                        <p className="meeting-detail__attendee-name">{attendee.name}</p>
                        <p className="meeting-detail__attendee-dept">{t((attendee.department || '').toUpperCase().replace(' ', '_'))}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'Attendance' && (
             <div className="meeting-detail__section p-0 overflow-hidden">
                {canManage ? (
                  <AttendanceManager 
                    meetingId={id} 
                    initialAttendance={attendance} 
                    onNext={() => setActiveTab('Notes')}
                  />
                ) : (
                  <>
                    <div className="meeting-detail__compliance-header">
                      <h3 className="meeting-detail__compliance-title">{t('EMPLOYEE_ATTENDANCE')}</h3>
                      <div className="meeting-detail__compliance-legend">
                          <div className="meeting-detail__compliance-legend-item">
                            <div className="meeting-detail__compliance-dot meeting-detail__compliance-dot--present"></div>
                            <span className="meeting-detail__compliance-legend-text">{t('PRESENT')}</span>
                          </div>
                          <div className="meeting-detail__compliance-legend-item">
                            <div className="meeting-detail__compliance-dot meeting-detail__compliance-dot--absent"></div>
                            <span className="meeting-detail__compliance-legend-text">{t('ABSENT')}</span>
                          </div>
                      </div>
                    </div>
                    {attendance.length > 0 ? (
                      <div className="meeting-detail__compliance-list">
                        {attendance.map((record, i) => (
                          <div key={i} className="meeting-detail__compliance-item">
                            <div className="meeting-detail__compliance-user">
                              <div className={`meeting-detail__compliance-avatar ${
                                record.status === 'PRESENT' ? 'meeting-detail__compliance-avatar--present' : 
                                record.status === 'ABSENT' ? 'meeting-detail__compliance-avatar--absent' : 
                                'meeting-detail__compliance-avatar--pending'
                              }`}>
                                {record.userName?.charAt(0)}
                              </div>
                              <div>
                                <p className="meeting-detail__attendee-name">{record.userName}</p>
                                <p className="meeting-detail__attendee-dept">{t((record.department || '').toUpperCase().replace(' ', '_'))}</p>
                              </div>
                            </div>
                            <div className={`meeting-detail__compliance-badge ${
                              record.status === 'PRESENT' ? 'meeting-detail__compliance-badge--present' : 
                              record.status === 'ABSENT' ? 'meeting-detail__compliance-badge--absent' : 
                              'meeting-detail__compliance-badge--pending'
                            }`}>
                              {record.status === 'PRESENT' ? t('PRESENT') : 
                               record.status === 'ABSENT' ? t('ABSENT') : 
                               t('UNMARKED')}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-5 text-center">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{t('NO_RECORDS_DETECTED')}</p>
                      </div>
                    )}
                  </>
                )}
             </div>
          )}

          {activeTab === 'Notes' && (
             <div className="meeting-detail__section p-0 overflow-hidden">
                {canManage ? (
                  <div className="p-4 bg-white">
                    <MomNotesManager 
                      meetingId={id} 
                      onCreateTask={(noteId) => {
                        setActiveTab('Tasks');
                      }}
                    />
                  </div>
                ) : (
                  <>
                    <div className="meeting-detail__compliance-header">
                       <h3 className="meeting-detail__compliance-title">{t('MEETING_NOTES_TITLE')}</h3>
                    </div>
                    {notes.length > 0 ? (
                      <div className="meeting-detail__notes-list">
                        {notes.map((note, i) => (
                          <div key={i} className="meeting-detail__note-item">
                            <div className="meeting-detail__note-icon-box">
                               <MessageSquare size={14} strokeWidth={2.5} />
                            </div>
                            <div className="meeting-detail__note-content">
                                {note.content}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-5 text-center">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{t('DISCUSSION_LOG_EMPTY')}</p>
                      </div>
                    )}
                  </>
                )}
             </div>
          )}

          {activeTab === 'Tasks' && (
             <div className="meeting-detail__section p-0 overflow-hidden">
                {canManage ? (
                  <div className="p-4 bg-white d-flex flex-column gap-4">
                    <div className="d-flex align-items-center justify-content-between border-bottom pb-3">
                       <div>
                          <h3 className="meeting-detail__compliance-title">{t('DIRECTIVES_MANAGEMENT')}</h3>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight mt-1">{t('ASSIGN_TASKS_SUB')}</p>
                       </div>
                       <AppButton 
                         variant="secondary"
                         onClick={() => navigate(`/meetings/create?dept=${meeting.department}&continuity=${id}`)}
                         className="btn-sm d-flex align-items-center gap-2 border-dashed"
                         style={{ fontSize: '10px' }}
                       >
                         <RotateCcw size={14} /> {t('IMPORT')}
                       </AppButton>
                    </div>
                    <TaskAssignmentManager meetingId={id} />
                  </div>
                ) : (
                  <>
                    <div className="meeting-detail__compliance-header">
                       <h3 className="meeting-detail__compliance-title">{t('ASSIGNED_TASKS_TITLE')}</h3>
                    </div>
                    {tasks.length > 0 ? (
                      <div className="meeting-detail__tasks-list">
                        {tasks.map((task, i) => (
                          <div key={i} className="meeting-detail__task-item">
                            <div className="meeting-detail__task-main">
                              <div className={`meeting-detail__task-icon-box ${task.status === 'COMPLETED' ? 'meeting-detail__task-icon-box--completed' : 'meeting-detail__task-icon-box--pending'}`}>
                                {task.status === 'COMPLETED' ? <CheckCircle size={20} strokeWidth={2.5}/> : <BadgeAlert size={20} strokeWidth={2.5}/>}
                              </div>
                              <div className="meeting-detail__task-info">
                                <p className="meeting-detail__task-desc">{task.description}</p>
                                <div className="meeting-detail__task-meta">
                                  <span className="meeting-detail__task-meta-item">
                                    <Users size={10} strokeWidth={2.5}/> 
                                    {task.assignedUsers && task.assignedUsers.length > 0 ? (
                                      <span>
                                        {task.assignedUsers[0].name}
                                        {task.assignedUsers.length > 1 && ` +${task.assignedUsers.length - 1}`}
                                      </span>
                                    ) : t('NOT_ASSIGNED')}
                                  </span>
                                  <span className="meeting-detail__task-meta-item meeting-detail__task-meta-item--date">
                                    <Calendar size={10} strokeWidth={2.5}/> <span>{task.deadline}</span>
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className={`meeting-detail__task-status-badge ${task.status === 'COMPLETED' ? 'meeting-detail__task-status-badge--completed' : 'meeting-detail__task-status-badge--pending'}`}>
                              {t(task.status)}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-5 text-center">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{t('NO_DIRECTIVES_ISSUED')}</p>
                      </div>
                    )}
                  </>
                )}
             </div>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="meeting-detail__sidebar">
          <div className="meeting-detail__status-card">
            <div className="meeting-detail__status-card-header">
               <h3 className="meeting-detail__status-card-title">{t('MEETING_STATUS_TITLE')}</h3>
            </div>
            <div className="meeting-detail__status-card-body">
              <div className="meeting-detail__status-card-row">
                <span className="meeting-detail__status-card-label">{t('MEETING_PHASE')}</span>
                <span className="meeting-detail__status-card-value">{t(meeting.status)}</span>
              </div>
              <div className="meeting-detail__status-card-row">
                <span className="meeting-detail__status-card-label">{t('ATTENDEES_COUNT')}</span>
                <span className="meeting-detail__status-card-number">{meeting.attendanceCount || 0}</span>
              </div>
              <div className="meeting-detail__status-card-row">
                <span className="meeting-detail__status-card-label">{t('TASKS_COUNT')}</span>
                <span className="meeting-detail__status-card-number">{meeting.tasksCount || 0}</span>
              </div>
            </div>

            {isOrganizer && !isCollector && meeting.status !== 'COMPLETED' && meeting.status !== 'CANCELLED' && (
              <>
                <AppButton
                  variant="none"
                  onClick={handleCompleteMeeting}
                  disabled={completing || !canFinalizeMeeting}
                  className="meeting-detail__finalize-btn"
                  title={canFinalizeMeeting ? t('FINALIZE_MEETING') : t('FINALIZE_HINT')}
                  style={{
                    backgroundColor: !canFinalizeMeeting ? '#94a3b8' : undefined,
                    opacity: !canFinalizeMeeting ? 0.6 : 1,
                    cursor: !canFinalizeMeeting ? 'not-allowed' : 'pointer'
                  }}
                >
                  {completing ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} strokeWidth={3} />}
                  <span>{completing ? t('AUTHORIZING') : t('FINALIZE_MEETING')}</span>
                </AppButton>
                {!canFinalizeMeeting && (
                  <p className="meeting-detail__action-hint meeting-detail__action-hint--sidebar">
                    {t('FINALIZE_HINT')}
                  </p>
                )}
              </>
            )}
          </div>

          {/* <div className="meeting-detail__archive-card">
            <History size={24} className="text-slate-200" strokeWidth={1.5} />
            <p className="meeting-detail__archive-text">
              {meeting.status === 'COMPLETED' ? t('Institutional session finalized and archived.') : t('Reports will be generated upon closure.')}
            </p>
          </div> */}
        </div>
      </div>
    </div>
  );
};

export default MeetingDetailPage;

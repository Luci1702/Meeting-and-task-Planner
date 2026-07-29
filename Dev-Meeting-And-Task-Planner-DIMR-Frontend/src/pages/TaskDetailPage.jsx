import React, { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  ChevronLeft,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Paperclip,
  Play,
  Save,
  ShieldCheck,
  TrendingUp,
  Upload,
  UserRoundPlus,
  X,
  MessageSquare,
  Clock
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotifications } from '../context/NotificationContext';
import fileService from '../services/fileService';
import taskService from '../services/taskService';
import meetingService from '../services/meetingService';
import { validateFileUpload } from '../utils/fileValidation';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';
import AppPageState from '../shared/components/ui/PageState/AppPageState';
import AppSelect from '../shared/components/ui/Select/AppSelect';
import AppTextarea from '../shared/components/ui/Textarea/AppTextarea';

const TaskDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { notify } = useNotifications();
  const [task, setTask] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Handover State
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [targetPersonnelId, setTargetPersonnelId] = useState(null);
  const [departmentPersonnel, setDepartmentPersonnel] = useState([]);
  const [fetchingPersonnel, setFetchingPersonnel] = useState(false);

  const isOrganizer = user?.role === 'ROLE_ORGANIZER' || user?.role === 'ORGANIZER';
  const isCollector = user?.role === 'ROLE_COLLECTOR' || user?.role === 'COLLECTOR';
  
  // Check if current user is an assignee
  const currentUserAssignment = useMemo(() => {
    if (!task || !user) return null;
    return task.assignedUsers?.find(au => au.id === user.id);
  }, [task, user]);

  const isAssignee = !!currentUserAssignment;
  const isViewOnly = (isOrganizer || isCollector) && !isAssignee;

  // 1. Define Zod Schema
  const progressSchema = z.object({
    status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
    progressNotes: z.string().min(5, t('PROVIDE_DETAILED_NOTES')),
  });

  // 2. Initialize Hook Form
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(progressSchema),
    defaultValues: {
      status: 'PENDING',
      progressNotes: ''
    }
  });

  const fetchTaskData = async () => {
    try {
      setLoading(true);
      const [taskData, attachmentData] = await Promise.all([
        taskService.getTaskById(id),
        fileService.getTaskAttachments(id).catch(() => [])
      ]);

      setTask(taskData);
      setAttachments(attachmentData);
      
      // Update form with current user's specific progress
      const assignment = taskData.assignedUsers?.find(au => au.id === user?.id);
      if (assignment) {
        reset({
          status: assignment.status || 'PENDING',
          progressNotes: assignment.progressNotes || ''
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaskData();
  }, [id, reset]);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateFileUpload(file);
    if (!validation.isValid) {
      notify({ type: 'error', title: t('SECURITY_VIOLATION'), message: t(validation.error) });
      event.target.value = '';
      return;
    }

    setUploading(true);
    try {
      await fileService.uploadTaskFile(id, file);
      notify({ type: 'success', title: t('SUCCESS'), message: t('FILE_ATTACHED') });
      const updated = await fileService.getTaskAttachments(id);
      setAttachments(updated);
    } catch (err) {
      // Handled by global interceptor
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleQuickStatusUpdate = async (newStatus) => {
    setIsSaving(true);
    try {
      await taskService.updateTaskStatus(id, newStatus);
      notify({ type: 'success', title: t('STATUS_UPDATED'), message: t('STATUS_NOW_MSG', { status: t(newStatus) }) });
      await fetchTaskData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const onProgressSubmit = async (data) => {
    setIsSaving(true);
    setSuccess(false);
    try {
      await taskService.updateTaskProgress(id, data);
      setSuccess(true);
      notify({ type: 'success', title: t('SAVED'), message: t('PROGRESS_RECORDED') });
      await fetchTaskData();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const openHandoverModal = async () => {
    setShowHandoverModal(true);
    setFetchingPersonnel(true);
    try {
      const personnelList = await meetingService.getUsersByDepartment(task.department);
      const currentAssigneeIds = task.assignedUsers?.map(u => u.id) || [];
      setDepartmentPersonnel(personnelList.filter(p => !currentAssigneeIds.includes(p.id)));
    } catch (error) {
      console.error('Failed to fetch department personnel', error);
      setDepartmentPersonnel([]);
    } finally {
      setFetchingPersonnel(false);
    }
  };

  const handleHandover = async () => {
    if (!targetPersonnelId) return;
    setIsSaving(true);
    try {
      await taskService.handoverTask(id, targetPersonnelId);
      setShowHandoverModal(false);
      setTargetPersonnelId(null);
      notify({ type: 'success', title: t('HANDOVER_SUCCESSFUL'), message: t('DIRECTIVE_REASSIGNED') });
      fetchTaskData();
    } catch (error) {
      console.error('Handover failed', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <AppPageState icon={ShieldCheck} title={t('LOADING_TASK')} description={t('SYNCHRONIZING_DETAILS')} tone="warning" loading />;
  if (!task) return <AppPageState title={t('TASK_NOT_FOUND')} description={t('COULD_NOT_LOAD_TASK')} actionLabel={t('RETURN_TO_TASKS')} onAction={() => navigate('/tasks')} tone="danger" />;

  return (
    <div className="task-detail-page animate-in">
      <div className="meeting-detail__top-nav">
        <AppButton 
          variant="ghost" 
          onClick={() => navigate(isViewOnly ? '/tasks/monitor' : '/tasks')} 
          className="meeting-detail__back-link"
        >
          <ChevronLeft size={14} strokeWidth={3} /> {isViewOnly ? t('BACK_TO_TASK_MONITOR') : t('BACK_TO_MY_TASKS')}
        </AppButton>
      </div>

      <AppPageHeader
        title={task.title || t('DIRECTIVE_DETAILS')}
        description={t('TASK_MONITOR_SUB')}
        actions={
          <>
            <StatusBadge status={task.status} />
            {task.meetingId && (
              <AppButton variant="secondary" onClick={() => navigate(`/meetings/${task.meetingId}`)}>
                <ExternalLink size={16} /> <span>{t('VIEW_MEETING')}</span>
              </AppButton>
            )}
          </>
        }
      />

      <div className="task-detail-page__grid">
        <div className="task-detail-page__main">
          <AppCard className="task-detail-page__panel task-detail-page__panel--hero">
            <div className="task-detail-page__hero-icon"><ShieldCheck size={120} /></div>
            
            <div className="task-detail-page__facts">
              <div className="task-detail-page__fact-card">
                <div className="task-detail-page__section-header">
                  <Calendar size={16} className="text-primary-light" />
                  <h2 className="task-detail-page__section-title">{t('DEADLINE')}</h2>
                </div>
                <p className="task-detail-page__fact-value">{task.deadline || t('NO_DEADLINE')}</p>
              </div>
              <div className="task-detail-page__fact-card">
                <div className="task-detail-page__section-header">
                  <ExternalLink size={16} className="text-primary" />
                  <h2 className="task-detail-page__section-title">{t('CONTEXT')}</h2>
                </div>
                <p className="task-detail-page__fact-value">{task.meetingTitle || t('NOT_LINKED')}</p>
              </div>
            </div>

            <section className="task-detail-page__section mt-5">
              <div className="task-detail-page__section-header">
                <FileText size={16} className="text-primary" />
                <h2 className="task-detail-page__section-title">{t('ABOUT_TASK')}</h2>
              </div>
              <p className="task-detail-page__description">{task.description || t('NO_DESCRIPTION')}</p>
            </section>

            <section className="task-detail-page__section">
               <div className="task-detail-page__section-header justify-content-between">
                <div className="d-flex align-items-center gap-2">
                  <Paperclip size={16} className="text-primary" />
                  <h2 className="task-detail-page__section-title">{t('ATTACHED_FILES')}</h2>
                </div>
                {isAssignee && (
                  <div className="task-detail-page__section-actions">
                    <label className="task-detail-page__upload-label py-1 mb-0">
                      <input type="file" onChange={handleFileUpload} disabled={uploading} />
                      {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                      <span className="text-xs">{t('ADD_FILE')}</span>
                    </label>
                  </div>
                )}
              </div>
              <div className="task-detail-page__attachments">
                {attachments.map((file) => (
                  <div key={file.id} className="task-detail-page__attachment">
                    <div className="task-detail-page__attachment-copy">
                      <div className="task-detail-page__attachment-icon">
                        <FileText size={14} />
                      </div>
                      <div className="task-detail-page__attachment-meta">
                        <p className="task-detail-page__attachment-name">{file.fileName}</p>
                      </div>
                    </div>
                    <AppButton 
                      variant="none"
                      className="app-icon-button" 
                      onClick={() => fileService.downloadFile(file.id)}
                      title={t('DOWNLOAD')}
                    >
                      <Download size={14} />
                    </AppButton>
                  </div>
                ))}
                {attachments.length === 0 && <p className="text-xs text-slate-400 mt-2">{t('NO_FILES_ATTACHED')}</p>}
              </div>
            </section>
          </AppCard>

          <AppCard className="task-detail-page__panel">
             <div className="task-detail-page__section-header">
              <ShieldCheck size={16} className="text-primary" />
              <h2 className="task-detail-page__section-title">{t('PROGRESS_SUMMARY')}</h2>
            </div>
            
            <div className="task-monitor-page__progress-box mt-3 p-3 bg-light rounded border">
              <p className="task-monitor-page__progress-label mb-2">{t('OVERALL_PROGRESS')}</p>
              <div className="d-flex align-items-center gap-3">
                 <StatusBadge status={task.status} />
                 <div className="progress flex-grow-1" style={{ height: '8px' }}>
                    <div className="progress-bar progress-bar-striped progress-bar-animated" style={{ width: `${task.progress || 0}%` }} />
                 </div>
                 <span className="text-sm font-bold text-slate-700">{task.progress || 0}%</span>
              </div>
              <p className="text-[10px] text-muted mt-2">
                {t('COMPLETION_POLICY')}
              </p>
            </div>

             <div className="task-detail-page__section-header mt-4">
              <MessageSquare size={16} className="text-primary" />
              <h2 className="task-detail-page__section-title">{t('REMARK_TIMELINE')}</h2>
            </div>
            <div className="task-detail-page__personnel-progress-list mt-3">
              {task.assignedUsers?.map(u => (
                <div key={u.id} className="task-detail-page__personnel-progress-item p-3 border rounded mb-3 bg-white">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <div className="task-detail-page__personnel-avatar small">{u.name.charAt(0)}</div>
                      <div className="d-flex flex-column">
                        <span className="fw-bold text-sm text-slate-800">{u.name}</span>
                        <span className="text-[10px] text-muted">{u.email}</span>
                      </div>
                    </div>
                    <StatusBadge status={u.status || 'PENDING'} />
                  </div>
                  
                  <div className="task-detail-page__personnel-notes p-3 bg-light border-start border-3 border-primary-subtle rounded-end text-xs text-slate-600 mt-2 italic">
                    {u.progressNotes ? `"${u.progressNotes}"` : t('NO_REMARKS_YET')}
                  </div>
                  
                  <div className="text-[10px] text-slate-400 mt-2 d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center gap-1">
                      <Clock size={10} /> {t('LAST_UPDATED')}: {u.updatedAt ? new Date(u.updatedAt).toLocaleString() : t('NEVER')}
                    </div>
                    <div className="d-flex align-items-center gap-1 font-bold text-primary-light">
                      {u.progress || 0}% {t('INDIVIDUAL_PROGRESS')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </AppCard>
        </div>

        <div className="task-detail-page__sidebar">
          {isOrganizer && (task.status === 'PENDING' || task.status === 'IN_PROGRESS') && (
            <AppCard className="task-detail-page__panel">
              <div className="task-detail-page__section-header">
                <UserRoundPlus size={16} className="text-primary" />
                <h2 className="task-detail-page__section-title">{t('ADMINISTRATION')}</h2>
              </div>
              <div className="mt-3">
                <AppButton
                  variant="secondary"
                  className="w-100"
                  onClick={openHandoverModal}
                >
                  <UserRoundPlus size={14} /> <span>{t('HANDOVER_TASK')}</span>
                </AppButton>
              </div>
            </AppCard>
          )}

          {isAssignee && (
            <>
               <AppCard className="task-detail-page__panel">
                <div className="task-detail-page__section-header"><Play size={16} className="text-primary" /><h2 className="task-detail-page__section-title">{t('QUICK_ACTIONS')}</h2></div>
                <div className="task-detail-page__quick-actions">
                  <AppButton
                    variant={currentUserAssignment?.status === 'IN_PROGRESS' ? 'primary' : 'secondary'}
                    onClick={() => handleQuickStatusUpdate('IN_PROGRESS')}
                    disabled={isSaving || currentUserAssignment?.status === 'IN_PROGRESS' || currentUserAssignment?.status === 'COMPLETED'}
                  >
                    <Play size={14} /> <span>{t('START_TASK')}</span>
                  </AppButton>
                  <AppButton
                    variant={currentUserAssignment?.status === 'COMPLETED' ? 'primary' : 'secondary'}
                    onClick={() => handleQuickStatusUpdate('COMPLETED')}
                    disabled={isSaving || currentUserAssignment?.status === 'COMPLETED'}
                  >
                    <CheckCircle size={14} /> <span>{t('COMPLETE_TASK')}</span>
                  </AppButton>
                </div>
              </AppCard>

               <AppCard className="task-detail-page__panel">
                <div className="task-detail-page__section-header"><TrendingUp size={16} className="text-primary" /><h2 className="task-detail-page__section-title">{t('UPDATE_YOUR_PROGRESS')}</h2></div>
                <form onSubmit={handleSubmit(onProgressSubmit)} className="task-detail-page__form">
                  <div className="task-detail-page__field">
                    <label className="task-detail-page__field-label">{t('YOUR_STATUS')}</label>
                    <AppSelect {...register('status')} invalid={!!errors.status}>
                      <option value="PENDING">{t('PENDING')}</option>
                      <option value="IN_PROGRESS">{t('IN_PROGRESS')}</option>
                      <option value="COMPLETED">{t('COMPLETED')}</option>
                    </AppSelect>
                  </div>
                  <div className="task-detail-page__field">
                    <label className="task-detail-page__field-label">{t('YOUR_COMMENTS')}</label>
                    <AppTextarea {...register('progressNotes')} placeholder={t('PROGRESS_NOTES_PLACEHOLDER')} invalid={!!errors.progressNotes} />
                    {errors.progressNotes && <p className="text-[10px] text-danger mt-1 font-bold">{errors.progressNotes.message}</p>}
                  </div>
                  {success && <div className="task-detail-page__alert task-detail-page__alert--success"><CheckCircle size={14} /><span>{t('PROGRESS_UPDATED')}</span></div>}
                  <AppButton type="submit" disabled={isSaving} className="task-detail-page__submit">
                    {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} <span>{t('SAVE_PROGRESS')}</span>
                  </AppButton>
                </form>
              </AppCard>
            </>
          )}

          {!isAssignee && !isOrganizer && !isCollector && (
            <AppCard className="task-detail-page__panel">
              <div className="task-detail-page__section-header"><ExternalLink size={16} className="text-primary" /><h2 className="task-detail-page__section-title">{t('VIEW_ONLY')}</h2></div>
              <div className="task-detail-page__viewer">
                <p className="task-detail-page__field-label">{t('GLOBAL_STATUS')}</p>
                <StatusBadge status={task.status} />
              </div>
            </AppCard>
          )}

          <AppCard className="task-detail-page__panel task-detail-page__panel--muted">
            <div className="task-detail-page__section-header"><ShieldCheck size={16} className="text-primary" /><h2 className="task-detail-page__section-title">{t('ASSIGNED_EMPLOYEES')}</h2></div>
            <div className="task-detail-page__personnel-list">
              {task.assignedUsers?.map(u => (
                <div key={u.id} className="task-detail-page__personnel-item">
                  <div className="task-detail-page__personnel-avatar">{u.name.charAt(0)}</div>
                  <span className="task-detail-page__personnel-name">{u.name}</span>
                </div>
              ))}
            </div>
          </AppCard>
        </div>
      </div>

      {showHandoverModal && (
        <div className="modal-overlay">
          <div className="task-modal">
            <div className="task-modal__header">
               <div className="task-modal__title-wrap">
                  <div className="task-modal__icon-box"><UserRoundPlus size={20} strokeWidth={3} /></div>
                  <div>
                    <h3 className="task-modal__title">{t('HANDOVER_TASK')}</h3>
                    <p className="task-modal__subtitle">{t('HANDOVER_SUB')}</p>
                  </div>
               </div>
               <button onClick={() => { setShowHandoverModal(false); setTargetPersonnelId(null); }} className="task-modal__close"><X size={20} strokeWidth={3} /></button>
            </div>
            <div className="task-modal__body custom-scrollbar">
               <div className="mb-4">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">{t('DIRECTIVE_TITLE')}</p>
                  <p className="text-sm fw-bold text-slate-700">{task.title}</p>
               </div>
               
               <p className="text-xs font-bold text-slate-500 uppercase mb-3">{t('SELECT_NEW_PERSONNEL')}</p>
               {fetchingPersonnel ? (
                 <div className="py-5 text-center">
                    <Loader2 size={32} className="animate-spin text-primary mx-auto mb-2" />
                    <p className="text-xs text-slate-400">{t('FETCHING_STAFF')}</p>
                 </div>
               ) : (
                <div className="task-manager__staff-grid custom-scrollbar" style={{ maxHeight: '200px' }}>
                  {departmentPersonnel.length > 0 ? departmentPersonnel.map(u => {
                      const isSelected = targetPersonnelId === u.id;
                      return (
                        <div 
                          key={u.id}
                          onClick={() => setTargetPersonnelId(u.id)}
                          className={`task-manager__staff-card ${isSelected ? 'task-manager__staff-card--active' : ''}`}
                        >
                          <div className="task-manager__staff-checkbox">{isSelected && <CheckCircle size={12} strokeWidth={3} />}</div>
                          <div className="task-manager__staff-info">
                             <span className="task-manager__staff-name">{u.name}</span>
                          </div>
                        </div>
                      );
                  }) : <div className="py-5 text-center"><p className="text-xs text-slate-400">{t('NO_OTHER_STAFF')}</p></div>}
                </div>
               )}
            </div>
            <div className="task-modal__footer">
               <div className="task-modal__actions w-100 justify-content-between">
                  <AppButton variant="secondary" onClick={() => { setShowHandoverModal(false); setTargetPersonnelId(null); }} className="px-4 py-2 small fw-bold uppercase">{t('CANCEL')}</AppButton>
                  <AppButton onClick={handleHandover} disabled={!targetPersonnelId || isSaving} className="px-4 py-2 small fw-bold uppercase">
                    {isSaving ? <Loader2 className="animate-spin" size={14} /> : <><ShieldCheck size={16} strokeWidth={3} className="me-2" /> <span>{t('CONFIRM_HANDOVER')}</span></>}
                  </AppButton>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskDetailPage;

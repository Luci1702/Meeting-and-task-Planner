import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, CheckCircle, Clock, AlertCircle, X, ShieldCheck, ClipboardCheck, Save, Loader2, ThumbsUp, ThumbsDown, ArrowDownLeft, RotateCcw, UserRoundPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import taskService from '../../services/taskService';
import meetingService from '../../services/meetingService';
import momService from '../../services/momService';
import fileService from '../../services/fileService';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import AppButton from '../../shared/components/ui/Button/AppButton';
import AppInput from '../../shared/components/ui/Input/AppInput';
import AppSelect from '../../shared/components/ui/Select/AppSelect';
import AppTextarea from '../../shared/components/ui/Textarea/AppTextarea';

/**
 * Strategic Task & Directive Management Component
 * Refactored with React Hook Form + Zod for professional-grade institutional tasking.
 */
const TaskAssignmentManager = ({ meetingId, prefilledNoteId }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { notify } = useNotifications();
  
  // Data State
  const [tasks, setTasks] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [currentMeetingDept, setCurrentMeetingDept] = useState('');
  
  // Modal & Continuity State
  const [showCarryForwardModal, setShowCarryForwardModal] = useState(false);
  const [incompleteTasks, setIncompleteTasks] = useState([]);
  const [selectedIncompleteIds, setSelectedIncompleteIds] = useState([]);
  const [fetchingIncomplete, setFetchingIncomplete] = useState(false);
  const [file, setFile] = useState(null);

  // Handover State
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [selectedTaskForHandover, setSelectedTaskForHandover] = useState(null);
  const [targetPersonnelId, setTargetPersonnelId] = useState(null);
  const [fetchingPersonnel, setFetchingPersonnel] = useState(false);
  const [departmentPersonnel, setDepartmentPersonnel] = useState([]);
  const [selectedAssignedTaskId, setSelectedAssignedTaskId] = useState(null);

  // 1. Define Zod Schema for Tasks
  const taskSchema = z.object({
    title: z.string().min(1, t('TASK_TITLE_REQUIRED')),
    description: z.string().min(1, t('TASK_INSTRUCTIONS_REQUIRED')),
    deadline: z.string().min(1, t('DEADLINE_REQUIRED')).refine(date => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return new Date(date) >= today;
    }, t('DEADLINE_PAST_ERROR')),
    assignedUserIds: z.array(z.number()).min(1, t('ASSIGN_AT_LEAST_ONE')),
    noteId: z.string().optional(),
    department: z.string().optional(),
  });

  // 2. Initialize Hook Form
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      deadline: '',
      assignedUserIds: [],
      noteId: '',
      department: '',
    },
  });

  const watchedAssignedUserIds = watch('assignedUserIds') || [];
  const isOrganizer = user?.role?.includes('ORGANIZER');
  const selectedAssignedTask = useMemo(
    () => tasks.find((task) => task.id === selectedAssignedTaskId) || null,
    [tasks, selectedAssignedTaskId]
  );
  const selectedAssignedUsers = useMemo(() => {
    if (!selectedAssignedTask?.assignedUsers?.length) return [];

    const personnelById = new Map(personnel.map((person) => [person.id, person]));
    return selectedAssignedTask.assignedUsers.map((assignedUser) => {
      const participant = personnelById.get(assignedUser.id);
      return {
        ...participant,
        ...assignedUser,
        email: assignedUser.email || participant?.email || '',
        department: assignedUser.department || participant?.department || '',
        role: assignedUser.role || participant?.role || '',
      };
    });
  }, [personnel, selectedAssignedTask]);
  
  const alreadyAssignedUserIdsInMeeting = useMemo(() => 
    new Set(tasks.flatMap(task => (task.assignedUsers || []).map(au => au.id))),
    [tasks]
  );

  const getDepartmentLabel = (department) => {
    if (!department) return t('NO_DEPARTMENT');
    const key = department.toUpperCase().replace(/\s+/g, '_');
    const translated = t(key);
    return translated && translated !== key ? translated : department;
  };

  const getRoleLabel = (role) => {
    if (!role) return '';
    const key = role.replace(/^ROLE_/, '');
    const translated = t(key);
    return translated && translated !== key ? translated : key.replace(/_/g, ' ');
  };

  /**
   * Initial Data Synchronization
   */
  useEffect(() => {
    const fetchInstitutionalData = async () => {
      try {
        setLoading(true);
        const meetingData = await meetingService.getMeetingById(meetingId);
        const department = meetingData?.department || '';
        setCurrentMeetingDept(department);
        setValue('department', department);

        const [tasksData, usersData, notesData] = await Promise.all([
          taskService.getTasksByMeeting(meetingId), 
          meetingService.getMeetingEmployees(meetingId), 
          momService.getNotesByMeeting(meetingId)
        ]);

        setTasks(tasksData); 
        setPersonnel(usersData || []); 
        setNotes(notesData || []);
      } catch (err) { 
        console.error("Institutional Registry Error", err);
      } finally { 
        setLoading(false); 
      }
    };
    fetchInstitutionalData();
  }, [meetingId, setValue]);

  /**
   * Handle linked discussion point pre-population
   */
  useEffect(() => {
    if (prefilledNoteId && notes.length > 0) {
      setIsAdding(true);
      const note = notes.find(n => n.id === parseInt(prefilledNoteId));
      if (note) {
        setValue('noteId', prefilledNoteId);
        setValue('title', note.title || `Action: Note ${note.id}`);
        setValue('description', note.content);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [prefilledNoteId, notes, setValue]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    const parts = selectedFile.name.split('.');
    if (parts.length > 2 || !['pdf', 'jpg', 'jpeg', 'docx'].includes(parts[parts.length - 1].toLowerCase())) {
        setServerError(t('INVALID_FILE_FORMAT'));
        return;
    }
    setServerError(null);
    setFile(selectedFile);
  };

  const onTaskSubmit = async (data) => {
    setServerError(null);
    setIsSaving(true);
    try {
      const savedTask = await taskService.createTask(meetingId, data);
      if (file) {
        await fileService.uploadTaskFile(savedTask.id, file);
      }
      const updatedTasks = await taskService.getTasksByMeeting(meetingId);
      setTasks(updatedTasks);
      setIsAdding(false);
      setFile(null);
      reset({
        title: '',
        description: '',
        deadline: '',
        assignedUserIds: [],
        noteId: '',
        department: currentMeetingDept
      });
    } catch (err) { 
      setServerError(err.response?.data?.message || t("DIRECTIVE_AUTH_FAILED"));
    } finally { 
      setIsSaving(false); 
    }
  };

  const handleUserToggle = (userId) => {
    const isSelected = watchedAssignedUserIds.includes(userId);
    if (!isSelected && alreadyAssignedUserIdsInMeeting.has(userId)) {
      setServerError(t('ALREADY_ASSIGNED_OTHER_TASK'));
      return;
    }
    setServerError(null);
    if (isSelected) {
      setValue('assignedUserIds', watchedAssignedUserIds.filter(id => id !== userId), { shouldValidate: true });
    } else {
      setValue('assignedUserIds', [...watchedAssignedUserIds, userId], { shouldValidate: true });
    }
  };

  const handleReviewTask = async (taskId, decision) => {
    const status = decision === 'ACCEPT' ? 'COMPLETED' : 'PENDING';
    try {
      await taskService.updateTaskStatus(taskId, status);
      const updatedTasks = await taskService.getTasksByMeeting(meetingId);
      setTasks(updatedTasks);
    } catch (err) {
      console.error("Review Error", err);
    }
  };

  const openCarryForward = async () => {
    setShowCarryForwardModal(true);
    setFetchingIncomplete(true);
    try {
      const data = await taskService.getIncompleteTasksByDepartment(currentMeetingDept);
      setIncompleteTasks(data.filter(t => t.meetingId !== parseInt(meetingId)));
    } catch (err) {
      console.error("Registry Scan Error", err);
    } finally {
      setFetchingIncomplete(false);
    }
  };

  const handleCarryForward = async () => {
    if (selectedIncompleteIds.length === 0) return;
    setIsSaving(true);
    try {
      await taskService.carryForwardTasks(meetingId, selectedIncompleteIds);
      const updatedTasks = await taskService.getTasksByMeeting(meetingId);
      setTasks(updatedTasks);
      setShowCarryForwardModal(false);
      setSelectedIncompleteIds([]);
    } catch (err) {
      setServerError(t("CONTINUITY_ERROR"));
    } finally {
      setIsSaving(false);
    }
  };

  const openHandoverModal = async (task) => {
    setSelectedTaskForHandover(task);
    setShowHandoverModal(true);
    setFetchingPersonnel(true);
    try {
      const personnelList = await meetingService.getUsersByDepartment(currentMeetingDept);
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
    if (!selectedTaskForHandover || !targetPersonnelId) return;
    setIsSaving(true);
    try {
      await taskService.handoverTask(selectedTaskForHandover.id, targetPersonnelId);
      const updatedTasks = await taskService.getTasksByMeeting(meetingId);
      setTasks(updatedTasks);
      setShowHandoverModal(false);
      setSelectedTaskForHandover(null);
      setTargetPersonnelId(null);
      notify({ type: 'success', title: t('HANDOVER_SUCCESSFUL'), message: t('DIRECTIVE_REASSIGNED') });
    } catch (err) {
      setServerError(err.response?.data?.message || t("HANDOVER_FAILED"));
    } finally {
      setIsSaving(false);
    }
  };

  const openAssignedEmployeesModal = (taskId) => {
    setSelectedAssignedTaskId(taskId);
  };

  const closeAssignedEmployeesModal = () => {
    setSelectedAssignedTaskId(null);
  };

  if (loading) return (
    <div className="py-5 text-center">
      <Loader2 className="animate-spin text-primary mx-auto mb-3" size={32} />
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{t('LOADING_TASKS')}</p>
    </div>
  );

  return (
    <div className="task-manager">
      <div className="task-manager__header">
        <div className="task-manager__title-wrap">
           <p className="task-manager__eyebrow">{t('TASK_LIST')}</p>
           <h3 className="task-manager__title">{t('ASSIGN_TASKS')}</h3>
        </div>
        <div className="task-manager__controls">
          {isOrganizer && !isAdding && (
            <>
              <AppButton variant="secondary" onClick={openCarryForward} className="task-manager__import-btn">
                <RotateCcw size={14} strokeWidth={3} className="me-2" />
                <span>{t('IMPORT_OLD_TASKS')}</span>
              </AppButton>
              <AppButton onClick={() => setIsAdding(true)} className="task-manager__add-btn">
                <Plus size={16} strokeWidth={3} className="me-2" /> <span>{t('ADD_NEW_TASK')}</span>
              </AppButton>
            </>
          )}
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit(onTaskSubmit)} className="task-manager__form">
          <div className="task-manager__form-bg-icon"><ClipboardCheck size={160} /></div>
          <div className="task-manager__form-header">
             <ShieldCheck size={18} className="text-primary" strokeWidth={2.5} />
             <h3 className="task-manager__form-title">{t('TASK_DETAILS')}</h3>
          </div>

          <div className="task-manager__form-grid">
            <div className="d-flex flex-column gap-2">
              <label className="task-manager__label">{t('TASK_TITLE')} <span className="required-indicator">*</span></label>
              <AppInput {...register('title')} placeholder={t('ENTER_TASK_NAME')} invalid={!!errors.title} />
              {errors.title && <p className="text-xs text-danger mt-1">{errors.title.message}</p>}
            </div>

            <div className="d-flex flex-column gap-2">
              <label className="task-manager__label">{t('TASK_INSTRUCTIONS')} <span className="required-indicator">*</span></label>
              <AppTextarea {...register('description')} placeholder={t('TASK_DESC_PLACEHOLDER')} className="min-h-120" invalid={!!errors.description} />
              {errors.description && <p className="text-xs text-danger mt-1">{errors.description.message}</p>}
            </div>

            <div className="d-flex flex-column gap-3">
              <label className="task-manager__label">{t('ASSIGN_STAFF')} <span className="required-indicator">*</span></label>
              <div className="task-manager__staff-grid custom-scrollbar">
                {personnel.length > 0 ? personnel.map(u => {
                  const isSelected = watchedAssignedUserIds.includes(u.id);
                  const isAlreadyAssigned = alreadyAssignedUserIdsInMeeting.has(u.id) && !isSelected;
                  return (
                    <div 
                      key={u.id}
                      onClick={() => handleUserToggle(u.id)}
                      className={`task-manager__staff-card ${isSelected ? 'task-manager__staff-card--active' : ''} ${isAlreadyAssigned ? 'task-manager__staff-card--disabled' : ''}`}
                    >
                      <div className="task-manager__staff-checkbox">{isSelected && <CheckCircle size={12} strokeWidth={3} />}</div>
                      <div className="task-manager__staff-info">
                        <span className="task-manager__staff-name">{u.name}</span>
                      </div>
                    </div>
                  );
                }) : <div className="py-5 text-center"><p className="text-xs text-slate-400">{t('NO_STAFF_FOUND')}</p></div>}
              </div>
              {errors.assignedUserIds && <p className="text-xs text-danger mt-1">{errors.assignedUserIds.message}</p>}
            </div>

            <div className="task-manager__form-row">
              <div className="d-flex flex-column gap-2">
                <label className="task-manager__label">{t('DEADLINE')} <span className="required-indicator">*</span></label>
                <AppInput type="date" {...register('deadline')} invalid={!!errors.deadline} />
                {errors.deadline && <p className="text-xs text-danger mt-1">{errors.deadline.message}</p>}
              </div>
              <div className="d-flex flex-column gap-2">
                <label className="task-manager__label">{t('LINKED_MEETING_NOTE')}</label>
                <AppSelect {...register('noteId')} className="fw-bold">
                  <option value="">{t('NO_LINK')}</option>
                  {notes.map(n => <option key={n.id} value={n.id}>{n.content?.substring(0, 40)}...</option>)}
                </AppSelect>
              </div>
            </div>

            <div className="d-flex flex-column gap-2 pt-2">
               <label className="task-manager__label">{t('ATTACH_FILE')}</label>
               <input type="file" accept=".pdf,.jpg,.jpeg,.docx" onChange={handleFileChange} className="form-control form-control-sm bg-light border-dashed rounded-0" />
            </div>

            {serverError && (
              <div className="p-3 bg-danger-subtle text-danger text-[11px] font-bold d-flex align-items-center gap-2">
                <AlertCircle size={16} strokeWidth={3} /> {serverError}
              </div>
            )}
          </div>

          <div className="task-manager__form-footer">
            <AppButton variant="ghost" onClick={() => { setIsAdding(false); setServerError(null); reset(); }} className="px-4">{t('DISCARD')}</AppButton>
            <AppButton type="submit" disabled={isSaving} className="px-5">
               {isSaving ? <Loader2 className="animate-spin" size={18} /> : <><Save size={18} strokeWidth={2.5} className="me-2" /> <span>{t('SAVE_TASK')}</span></>}
            </AppButton>
          </div>
        </form>
      )}

      <div className="task-manager__list">
        {tasks.length === 0 ? (
          <div className="task-manager__empty">
             <div className="task-manager__empty-icon-box"><AlertCircle className="text-slate-200" size={48} /></div>
             <div>
                <p className="task-manager__empty-title">{t('NO_TASKS_YET')}</p>
                <p className="task-manager__empty-subtitle">{t('TASKS_EMPTY_MSG')}</p>
             </div>
          </div>
        ) : tasks.map(task => (
           <div key={task.id} className="task-manager__task-card">
              <div className="task-manager__task-main">
                 <div className={`task-manager__task-icon-box ${task.status === 'COMPLETED' ? 'task-manager__task-icon-box--completed' : ''}`}>
                   {task.status === 'COMPLETED' ? <CheckCircle size={20} strokeWidth={3} /> : <ClipboardCheck size={20} strokeWidth={3} />}
                 </div>
                 <div className="task-manager__task-info">
                    <div className="task-manager__task-title-wrap">
                       <p className={`task-manager__task-title ${task.status === 'COMPLETED' ? 'task-manager__task-title--completed' : ''}`}>{task.title}</p>
                       <span className={`task-manager__task-status ${task.status === 'COMPLETED' ? 'task-manager__task-status--completed' : 'task-manager__task-status--pending'}`}>
                         {t(task.status)}
                       </span>
                    </div>
                    <p className="task-manager__task-desc">{task.description}</p>
                    <div className="task-manager__task-meta">
                       {task.assignedUsers?.length > 0 && (
                         <button
                           type="button"
                           onClick={() => openAssignedEmployeesModal(task.id)}
                           className="task-manager__staff-avatars task-manager__staff-avatars--interactive"
                           title={t('ASSIGNED_EMPLOYEES')}
                         >
                            {task.assignedUsers.slice(0, 3).map((u) => (
                              <div key={u.id} className="task-manager__staff-avatar" title={u.name}>{u.name.charAt(0)}</div>
                            ))}
                            {task.assignedUsers.length > 3 && <div className="task-manager__staff-avatar-more">+{task.assignedUsers.length - 3}</div>}
                         </button>
                       )}
                       <div className="task-manager__deadline-box"><Clock size={12} /> {t('DEADLINE')}: {task.deadline}</div>
                       <span className="task-manager__task-id">ID: T-{task.id}</span>
                    </div>
                 </div>
              </div>
              <div className="task-manager__task-actions">
                <div className="task-manager__review-actions">
                  {isOrganizer && (task.status === 'PENDING' || task.status === 'IN_PROGRESS') && (
                    <button 
                      onClick={() => openHandoverModal(task)} 
                      className="task-manager__review-btn task-manager__review-btn--accept"
                      title={t('HANDOVER_TASK')}
                    >
                      <UserRoundPlus size={14} strokeWidth={2.5} className="me-2" /> {t('HANDOVER')}
                    </button>
                  )}
                  {isOrganizer && task.status === 'COMPLETED' && (
                    <>
                      <button onClick={() => handleReviewTask(task.id, 'ACCEPT')} className="task-manager__review-btn task-manager__review-btn--accept">
                        <ThumbsUp size={12} strokeWidth={3} className="me-2" /> {t('ACCEPT')}
                      </button>
                      <button onClick={() => handleReviewTask(task.id, 'REJECT')} className="task-manager__review-btn task-manager__review-btn--reject">
                        <ThumbsDown size={12} strokeWidth={3} className="me-2" /> {t('REJECT')}
                      </button>
                    </>
                  )}
                </div>
              </div>
           </div>
        ))}
      </div>

      {showCarryForwardModal && (
        <div className="modal-overlay">
          <div className="task-modal">
            <div className="task-modal__header">
               <div className="task-modal__title-wrap">
                  <div className="task-modal__icon-box"><RotateCcw size={20} strokeWidth={3} /></div>
                  <div>
                    <h3 className="task-modal__title">{t('IMPORT_OLD_TASKS')}</h3>
                    <p className="task-modal__subtitle">{t('CHOOSE_UNFINISHED_TASKS')}</p>
                  </div>
               </div>
               <button onClick={() => setShowCarryForwardModal(false)} className="task-modal__close"><X size={20} strokeWidth={3} /></button>
            </div>
            <div className="task-modal__body custom-scrollbar">
              {fetchingIncomplete ? (
                <div className="py-5 text-center"><Loader2 size={32} className="animate-spin text-primary-light mx-auto mb-3" /></div>
              ) : incompleteTasks.length === 0 ? (
                <div className="py-5 text-center"><p className="text-xs text-slate-500">{t('NO_TASKS_YET')}</p></div>
              ) : (
                <div className="d-flex flex-column">
                  {incompleteTasks.map(task => (
                    <div 
                      key={task.id} 
                      onClick={() => setSelectedIncompleteIds(prev => prev.includes(task.id) ? prev.filter(i => i !== task.id) : [...prev, task.id])}
                      className={`task-modal__import-item ${selectedIncompleteIds.includes(task.id) ? 'task-modal__import-item--active' : ''}`}
                    >
                       <div className="task-modal__import-checkbox">{selectedIncompleteIds.includes(task.id) && <CheckCircle size={12} strokeWidth={3} />}</div>
                       <div className="min-w-0">
                          <p className="task-modal__item-title">{task.title}</p>
                          <p className="task-modal__item-desc">{task.description}</p>
                       </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="task-modal__footer">
               <p className="task-modal__count">{selectedIncompleteIds.length} {t('TASKS_SELECTED')}</p>
               <div className="task-modal__actions">
                  <AppButton variant="secondary" onClick={() => setShowCarryForwardModal(false)} className="px-4 py-2 small fw-bold uppercase">{t('CANCEL')}</AppButton>
                  <AppButton onClick={handleCarryForward} disabled={selectedIncompleteIds.length === 0 || isSaving} className="px-4 py-2 small fw-bold uppercase">
                    {isSaving ? <Loader2 className="animate-spin" size={14} /> : <><ArrowDownLeft size={16} strokeWidth={3} className="me-2" /> <span>{t('ADD_TO_MEETING')}</span></>}
                  </AppButton>
               </div>
            </div>
          </div>
        </div>
      )}

      {selectedAssignedTask && (
        <div className="modal-overlay">
          <div className="task-modal">
            <div className="task-modal__header">
               <div className="task-modal__title-wrap">
                  <div className="task-modal__icon-box"><ShieldCheck size={20} strokeWidth={3} /></div>
                  <div>
                    <h3 className="task-modal__title">{t('ASSIGNED_EMPLOYEES')}</h3>
                    <p className="task-modal__subtitle">{selectedAssignedTask.title}</p>
                  </div>
               </div>
               <button onClick={closeAssignedEmployeesModal} className="task-modal__close"><X size={20} strokeWidth={3} /></button>
            </div>
            <div className="task-modal__body custom-scrollbar">
              {selectedAssignedUsers.length === 0 ? (
                <div className="py-5 text-center">
                  <p className="text-xs text-slate-400">{t('UNASSIGNED')}</p>
                </div>
              ) : (
                <div className="task-detail-page__personnel-progress-list">
                  {selectedAssignedUsers.map((assignedUser) => (
                    <div key={assignedUser.id} className="task-detail-page__personnel-progress-item p-3 border rounded mb-3 bg-white">
                      <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          <div className="task-detail-page__personnel-avatar small">{assignedUser.name?.charAt(0) || '?'}</div>
                          <div className="d-flex flex-column min-w-0">
                            <span className="fw-bold text-sm text-slate-800">{assignedUser.name}</span>
                            {assignedUser.email && <span className="text-[10px] text-muted">{assignedUser.email}</span>}
                          </div>
                        </div>
                        <div className="text-end flex-shrink-0">
                          <div className="text-[10px] font-bold text-primary-light uppercase">{t('STATUS')}: {t(assignedUser.status || 'PENDING')}</div>
                          <div className="text-[10px] text-slate-500 mt-1">{t('PROGRESS')}: {assignedUser.progress || 0}%</div>
                        </div>
                      </div>

                      <div className="d-flex flex-wrap gap-2 mb-2">
                        {assignedUser.department && (
                          <span className="badge text-bg-light border text-secondary-emphasis">
                            {t('DEPARTMENT')}: {getDepartmentLabel(assignedUser.department)}
                          </span>
                        )}
                        {assignedUser.role && (
                          <span className="badge text-bg-light border text-secondary-emphasis">
                            {getRoleLabel(assignedUser.role)}
                          </span>
                        )}
                      </div>

                      <div className="task-detail-page__personnel-notes p-3 bg-light border-start border-3 border-primary-subtle rounded-end text-xs text-slate-600 mt-2 italic">
                        {assignedUser.progressNotes ? `"${assignedUser.progressNotes}"` : t('NO_REMARKS_YET')}
                      </div>

                      <div className="text-[10px] text-slate-400 mt-2 d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div className="d-flex align-items-center gap-1">
                          <Clock size={10} /> {t('LAST_UPDATED')}: {assignedUser.updatedAt ? new Date(assignedUser.updatedAt).toLocaleString() : t('NEVER')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="task-modal__footer">
              <div className="task-modal__actions">
                <AppButton variant="secondary" onClick={closeAssignedEmployeesModal} className="px-4 py-2 small fw-bold uppercase">{t('CANCEL')}</AppButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {showHandoverModal && (
        <div className="modal-overlay">
          <div className="task-modal">
            <div className="task-modal__header">
               <div className="task-modal__title-wrap">
                  <div className="task-modal__icon-box"><UserRoundPlus size={20} strokeWidth={3} /></div>
                  <div>
                    <h3 className="task-modal__title">{t('HANDOVER_TASK')}</h3>
                    <p className="task-modal__subtitle">{t('REASSIGN_DIRECTIVE')}</p>
                  </div>
               </div>
               <button onClick={() => { setShowHandoverModal(false); setSelectedTaskForHandover(null); setTargetPersonnelId(null); }} className="task-modal__close"><X size={20} strokeWidth={3} /></button>
            </div>
            <div className="task-modal__body custom-scrollbar">
               <div className="mb-4">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">{t('TASK_TITLE')}</p>
                  <p className="text-sm fw-bold text-slate-700">{selectedTaskForHandover?.title}</p>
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
                  <AppButton variant="secondary" onClick={() => { setShowHandoverModal(false); setSelectedTaskForHandover(null); setTargetPersonnelId(null); }} className="px-4 py-2 small fw-bold uppercase">{t('CANCEL')}</AppButton>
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

export default TaskAssignmentManager;

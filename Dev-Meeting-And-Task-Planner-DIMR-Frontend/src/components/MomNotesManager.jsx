import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, MessageSquare, Save, Loader2, AlertCircle, Link as LinkIcon } from 'lucide-react';
import momService from '../services/momService';
import taskService from '../services/taskService';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../context/LanguageContext';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppInput from '../shared/components/ui/Input/AppInput';
import AppSelect from '../shared/components/ui/Select/AppSelect';
import AppTextarea from '../shared/components/ui/Textarea/AppTextarea';

/**
 * Institutional Session Protocol (MOM) Manager
 * Refactored with React Hook Form + Zod for professional-grade institutional record keeping.
 */
const MomNotesManager = ({ meetingId, onCreateTask }) => {
  const { notify } = useNotifications();
  const { t } = useLanguage();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [tasks, setTasks] = useState([]);

  // 1. Define Zod Schema for Notes
  const noteSchema = z.object({
    title: z.string().min(1, t('TOPIC_TITLE_REQUIRED')),
    content: z.string().min(1, t('DISCUSSION_POINTS_REQUIRED')),
    taskId: z.string().optional(),
  });

  // 2. Initialize Hook Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: '',
      content: '',
      taskId: '',
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [notesData, tasksData] = await Promise.all([
          momService.getNotesByMeeting(meetingId),
          taskService.getTasksByMeeting(meetingId)
        ]);
        setNotes(Array.isArray(notesData) ? notesData : []);
        setTasks(Array.isArray(tasksData) ? tasksData : []);
      } catch (error) {
        console.error("Failed to fetch notes data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [meetingId]);

  const onSaveNote = async (data) => {
    setIsSaving(true);
    try {
      // Map taskId to number if present
      const payload = {
        ...data,
        taskId: data.taskId ? parseInt(data.taskId) : null
      };
      const saved = await momService.createNote(meetingId, payload);
      setNotes([...notes, saved]);
      reset();
      setIsAdding(false);
      notify({
        type: 'success',
        title: t('NOTE_SAVED'),
        message: t('NOTE_ADDED_SUCCESS')
      });
    } catch (error) {
      console.error("Failed to save note", error);
    } finally {
      setIsSaving(false);
    }
  };

  const getTaskTitle = (taskId) => {
    const task = tasks.find(t => t.id === taskId);
    return task ? task.title : null;
  };

  if (loading) return (
    <div className="py-5 text-center">
      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3 text-primary-light" />
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{t('LOADING_NOTES')}</p>
    </div>
  );

  return (
    <div className="mom-manager">
      <div className="mom-manager__header">
        <div className="mom-manager__title-wrap">
           <p className="mom-manager__eyebrow">{t('NOTES_SECTION')}</p>
           <h3 className="mom-manager__title">{t('MEETING_NOTES')}</h3>
        </div>
        {!isAdding && (
          <AppButton 
            onClick={() => setIsAdding(true)}
            className="mom-manager__add-btn"
          >
            <Plus size={18} strokeWidth={3} /> <span>{t('ADD_NEW_NOTE')}</span>
          </AppButton>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit(onSaveNote)} className="mom-manager__form">
          <div className="d-flex flex-column gap-4">
            <div className="d-flex flex-column gap-2">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">{t('TOPIC_TITLE')}</label>
              <AppInput 
                {...register('title')}
                placeholder={t('BUDGET_Q3_PLACEHOLDER')} 
                invalid={!!errors.title}
              />
              {errors.title && <p className="text-xs text-danger mt-1">{errors.title.message}</p>}
            </div>
            
            <div className="d-flex flex-column gap-2">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">{t('WHAT_WAS_DISCUSSED')}</label>
              <AppTextarea 
                {...register('content')}
                placeholder={t('NOTES_PLACEHOLDER')} 
                className="min-h-140"
                invalid={!!errors.content}
              />
              {errors.content && <p className="text-xs text-danger mt-1">{errors.content.message}</p>}
            </div>

            <div className="row g-4">
              <div className="col-12 col-md-6">
                <div className="d-flex flex-column gap-2">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">{t('LINKED TASK')}</label>
                  <AppSelect 
                    {...register('taskId')}
                    className="fw-bold"
                  >
                    <option value="">{t('NONE')}</option>
                    {tasks.map(task => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                  </AppSelect>
                </div>
              </div>
            </div>
          </div>

          <div className="mom-manager__form-footer">
            <AppButton variant="ghost" onClick={() => { setIsAdding(false); reset(); }} className="px-4">{t('DISCARD')}</AppButton>
            <AppButton type="submit" disabled={isSaving} className="px-5">
               {isSaving ? <Loader2 className="animate-spin" size={18} /> : <><Save size={18} strokeWidth={2.5} className="me-2" /> <span>{t('SAVE NOTE')}</span></>}
            </AppButton>
          </div>
        </form>
      )}

      <div className="mom-manager__list">
        {notes.length === 0 ? (
          <div className="mom-manager__empty">
             <div className="mom-manager__empty-icon-box">
                <MessageSquare className="text-slate-200" size={48} strokeWidth={1} />
             </div>
             <div>
                <p className="mom-manager__empty-title">{t('NO_NOTES_YET')}</p>
                <p className="mom-manager__empty-subtitle">{t('NOTES_EMPTY_MSG')}</p>
             </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {notes.map((note) => (
              <div key={note.id} className="mom-manager__note-card">
                <div className="mom-manager__note-header">
                  <div className="mom-manager__note-title-wrap">
                    <div className="mom-manager__note-icon-box">
                      <MessageSquare size={22} strokeWidth={2.5} />
                    </div>
                    <div>
                      <h4 className="mom-manager__note-title">{note.title}</h4>
                      <div className="d-flex align-items-center gap-2">
                        <span className="mom-manager__note-dept">{t((note.department || '').toUpperCase().replace(/\s+/g, '_')) || note.department}</span>
                        {note.taskId && (
                          <span className="mom-manager__task-link">
                            <LinkIcon size={12} className="me-1" />
                            {getTaskTitle(note.taskId) || `Task #${note.taskId}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mom-manager__note-actions">
                    {onCreateTask && !note.taskId && (
                      <button 
                        onClick={() => onCreateTask(note.id)}
                        className="mom-manager__convert-btn"
                      >
                        <Plus size={14} strokeWidth={3} /> {t('CONVERT_TO_TASK')}
                      </button>
                    )}
                  </div>
                </div>
                
                <div className="mom-manager__note-content">
                  {note.content}
                </div>

                <div className="mom-manager__note-footer">
                  <span className="mom-manager__note-id">ID: {note.id}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MomNotesManager;

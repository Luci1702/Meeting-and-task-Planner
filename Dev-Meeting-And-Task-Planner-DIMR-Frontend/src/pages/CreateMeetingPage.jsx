import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, ShieldCheck, ListTodo, CheckCircle, RotateCcw, MessageSquare, Loader2 } from 'lucide-react';
import MeetingForm from '../components/MeetingForm';
import meetingService from '../services/meetingService';
import taskService from '../services/taskService';
import momService from '../services/momService';
import fileService from '../services/fileService';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../context/LanguageContext';
import { formatDate } from '../utils/dateUtils';
import AppButton from '../shared/components/ui/Button/AppButton';

/**
 * Institutional Session Creation & Protocol Continuity Page
 * 
 * Professional-grade wizard for establishing new sessions.
 * Features:
 * 1. Strategic Continuity: Pulls attendees, unresolved directives, and 'Carry On Logs' (Notes).
 * 2. Multi-step Authorization: Ensures protocol is established correctly for the target unit.
 */
const CreateMeetingPage = () => {
    const normalizeNotesArray = (value) => {
        if (Array.isArray(value)) {
            return value;
        }

        if (Array.isArray(value?.content)) {
            return value.content;
        }

        return [];
    };

    const navigate = useNavigate();
    const location = useLocation();
    const { notify } = useNotifications();
    const { t } = useLanguage();

    const getDepartmentTranslationKey = (departmentName) =>
        departmentName?.toUpperCase().trim().replace(/\s+/g, '_') || '';

    const translateDepartmentName = (departmentName) => {
        const translationKey = getDepartmentTranslationKey(departmentName);
        const translatedValue = t(translationKey);
        return translatedValue === translationKey ? departmentName : translatedValue;
    };
    
    // Authorization State
    const [loading, setLoading] = useState(false);
    const [fetchingContinuity, setFetchingContinuity] = useState(false);
    const [loadingDepartments, setLoadingDepartments] = useState(true);
    const [step, setStep] = useState(() => sessionStorage.getItem('createMeetingStep') || 'DEPARTMENT');
    const [departments, setDepartments] = useState([]);
    
    // Registry Parameters
    const [selectedDept, setSelectedDept] = useState(() => sessionStorage.getItem('createMeetingSelectedDept') || '');
    const [previousMeetings, setPreviousMeetings] = useState(() => {
        try {
            const saved = sessionStorage.getItem('createMeetingPreviousMeetings');
            if (saved && saved !== 'undefined') {
                return JSON.parse(saved) || [];
            }
        } catch (e) {
            console.error('Failed to parse previousMeetings from sessionStorage', e);
        }
        return [];
    });
    
    // Continuity Data (History Context)
    const [selectedMeetingForContinuity, setSelectedMeetingForContinuity] = useState(() => {
        try {
            const saved = sessionStorage.getItem('createMeetingSelectedMeetingForContinuity');
            if (saved && saved !== 'undefined') {
                return JSON.parse(saved) || null;
            }
        } catch (e) {
            console.error('Failed to parse selectedMeetingForContinuity from sessionStorage', e);
        }
        return null;
    });
    const [previousNotes, setPreviousNotes] = useState(() => {
        try {
            const saved = sessionStorage.getItem('createMeetingPreviousNotes');
            if (saved && saved !== 'undefined') {
                return normalizeNotesArray(JSON.parse(saved));
            }
        } catch (e) {
            console.error('Failed to parse previousNotes from sessionStorage', e);
        }
        return [];
    });
    const [incompleteTasks, setIncompleteTasks] = useState(() => {
        try {
            const saved = sessionStorage.getItem('createMeetingIncompleteTasks');
            if (saved && saved !== 'undefined') {
                return JSON.parse(saved) || [];
            }
        } catch (e) {
            console.error('Failed to parse incompleteTasks from sessionStorage', e);
        }
        return [];
    });
    const [tasksToCarryForward, setTasksToCarryForward] = useState(() => {
        try {
            const saved = sessionStorage.getItem('createMeetingTasksToCarryForward');
            if (saved && saved !== 'undefined') {
                return JSON.parse(saved) || [];
            }
        } catch (e) {
            console.error('Failed to parse tasksToCarryForward from sessionStorage', e);
        }
        return [];
    });
    const [notesToCarryForward, setNotesToCarryForward] = useState(() => {
        try {
            const saved = sessionStorage.getItem('createMeetingNotesToCarryForward');
            if (saved && saved !== 'undefined') {
                return JSON.parse(saved) || [];
            }
        } catch (e) {
            console.error('Failed to parse notesToCarryForward from sessionStorage', e);
        }
        return [];
    });
    const searchParams = new URLSearchParams(location.search);
    const rescheduleMeetingId = searchParams.get('continuity');
    const isRescheduleFlow = searchParams.get('reschedule') === 'true' && Boolean(rescheduleMeetingId);

    // Persist state to sessionStorage
    useEffect(() => {
        sessionStorage.setItem('createMeetingStep', step);
        sessionStorage.setItem('createMeetingSelectedDept', selectedDept);
        sessionStorage.setItem('createMeetingPreviousMeetings', JSON.stringify(previousMeetings));
        sessionStorage.setItem('createMeetingSelectedMeetingForContinuity', JSON.stringify(selectedMeetingForContinuity));
        sessionStorage.setItem('createMeetingPreviousNotes', JSON.stringify(previousNotes));
        sessionStorage.setItem('createMeetingIncompleteTasks', JSON.stringify(incompleteTasks));
        sessionStorage.setItem('createMeetingTasksToCarryForward', JSON.stringify(tasksToCarryForward));
        sessionStorage.setItem('createMeetingNotesToCarryForward', JSON.stringify(notesToCarryForward));
    }, [step, selectedDept, previousMeetings, selectedMeetingForContinuity, previousNotes, incompleteTasks, tasksToCarryForward, notesToCarryForward]);

    useEffect(() => {
        if (!isRescheduleFlow || !rescheduleMeetingId) {
            return;
        }

        let isMounted = true;

        const prefillRescheduleData = async () => {
            try {
                const [meetingData, notes] = await Promise.all([
                    meetingService.getMeetingById(rescheduleMeetingId),
                    momService.getNotesByMeeting(rescheduleMeetingId).catch(() => [])
                ]);

                if (!isMounted) return;

                setSelectedMeetingForContinuity(meetingData);
                setSelectedDept(meetingData.department || '');
                setPreviousNotes(normalizeNotesArray(notes));
                setStep('FORM');
            } catch (error) {
                if (!isMounted) return;

                notify({
                    type: 'error',
                    title: t('MEETING_LOAD_ERROR'),
                    message: t('TRY_RESCHEDULING_MSG')
                });
            }
        };

        prefillRescheduleData();

        return () => {
            isMounted = false;
        };
    }, [isRescheduleFlow, notify, rescheduleMeetingId, t]);

    useEffect(() => {
        let isMounted = true;

        const loadDepartments = async () => {
            setLoadingDepartments(true);
            try {
                const departmentList = await meetingService.getDepartments();
                if (!isMounted) {
                    return;
                }

                setDepartments(Array.isArray(departmentList) ? departmentList : []);
            } catch (error) {
                if (!isMounted) {
                    return;
                }

                notify({
                    type: 'error',
                    title: 'Unable to load departments',
                    message: error.response?.data?.message || 'Please refresh the page and try again.'
                });
            } finally {
                if (isMounted) {
                    setLoadingDepartments(false);
                }
            }
        };

        loadDepartments();

        return () => {
            isMounted = false;
        };
    }, [notify]);

    const clearCreateMeetingStorage = () => {
        sessionStorage.removeItem('createMeetingStep');
        sessionStorage.removeItem('createMeetingSelectedDept');
        sessionStorage.removeItem('createMeetingPreviousMeetings');
        sessionStorage.removeItem('createMeetingSelectedMeetingForContinuity');
        sessionStorage.removeItem('createMeetingPreviousNotes');
        sessionStorage.removeItem('createMeetingIncompleteTasks');
        sessionStorage.removeItem('createMeetingTasksToCarryForward');
        sessionStorage.removeItem('createMeetingNotesToCarryForward');
        sessionStorage.removeItem('meetingFormData'); // Clear form data as well
    };

    /**
     * Phase 1: Unit Selection
     * Identifies previous session history and pending directives for the selected departmental unit.
     */
    const handleDeptSelect = async (dept) => {
        setSelectedDept(dept);
        setLoading(true);
        try {
            // Fetch both previous meetings and ALL pending tasks for this department
            const [meetingsResponse, allIncompleteTasks] = await Promise.all([
                meetingService.getMeetings({ department: dept }),
                taskService.getIncompleteTasksByDepartment(dept)
            ]);
            
            // PagedResponseDTO contains 'content' array
            const meetingsList = meetingsResponse?.content || [];
            
            setIncompleteTasks(allIncompleteTasks || []);
            setPreviousMeetings((meetingsList || []).sort((a, b) => b.id - a.id).slice(0, 5));
            
            if (meetingsList.length > 0 || allIncompleteTasks.length > 0) {
                setStep('CONTINUITY'); 
                if (allIncompleteTasks.length > 0) {
                    notify({
                        type: 'info',
                        title: t('PENDING_TASKS_FOUND'),
                        message: t('PENDING_TASKS_MSG', { count: allIncompleteTasks.length })
                    });
                }
            } else { 
                setStep('FORM'); 
            }
        } catch (error) { 
            console.error("Dept Select Error:", error);
            setStep('FORM'); 
        } finally { 
            setLoading(false); 
        }
    };

    /**
     * Phase 2: History Selection
     * Fetches pending tasks and previous notes from the chosen historical session.
     */
    const handleMeetingSelect = async (meeting) => {
        setFetchingContinuity(true);
        try {
            setSelectedMeetingForContinuity(meeting);
            
            // Strategic Fetch: Load pending tasks and discussion logs simultaneously
            const [tasks, notes] = await Promise.all([
                taskService.getIncompleteTasksByDepartment(selectedDept),
                momService.getNotesByMeeting(meeting.id)
            ]);
            
            const tasksList = tasks || [];
            const notesList = normalizeNotesArray(notes);

            // Filter tasks specifically for the selected previous meeting
            const meetingTasks = tasksList.filter(t => t.meetingId === meeting.id);
            setIncompleteTasks(meetingTasks);
            setPreviousNotes(notesList);
            
            // Auto-select all pending tasks and all notes for carry-forward by default
            setTasksToCarryForward(meetingTasks.map(t => t.id));
            setNotesToCarryForward(notesList.map(n => n.id));
            
            notify({
                type: 'info',
                title: t('HISTORY_LOADED'),
                message: t('HISTORY_LOADED_MSG')
            });
        } catch (error) {
            console.error("History Error: Failed to fetch previous meeting data.", error);
        } finally {
            setFetchingContinuity(false);
        }
    };

    /**
     * Phase 3: Meeting Details
     * Commits the new session to the system.
     */
    const handleFormSubmit = async (formData) => {
        setLoading(true);
        try {
            const { file, ...meetingData } = formData;
            
            // Include link to previous meeting for history chain
            if (selectedMeetingForContinuity) {
                meetingData.previousMeetingId = selectedMeetingForContinuity.id;
            }
            
            const response = await meetingService.createMeeting(meetingData);
            const meetingId = response.id;
            
            // Execute sub-operations without blocking each other's success
            // Use allSettled to ensure we know exactly what failed
            const subOps = [];

            if (file) {
                subOps.push(fileService.uploadMeetingFile(meetingId, file));
            }
            
            if (tasksToCarryForward.length > 0) {
                subOps.push(taskService.carryForwardTasks(meetingId, tasksToCarryForward));
            }

            if (notesToCarryForward.length > 0) {
                subOps.push(momService.carryForwardNotes(meetingId, notesToCarryForward));
            }

            if (subOps.length > 0) {
                const results = await Promise.allSettled(subOps);
                const failures = results.filter(r => r.status === 'rejected');
                
                if (failures.length > 0) {
                    console.error("Some history operations failed:", failures);
                    notify({
                        type: 'warning',
                        title: t('PARTIAL_SUCCESS'),
                        message: t('MEETING_CREATED_PARTIAL_MSG')
                    });
                }
            }
            
            notify({
                type: 'success',
                title: t('MEETING_CREATED'),
                message: t('MEETING_CREATED_MSG')
            });
            clearCreateMeetingStorage();
            navigate(`/meetings/${meetingId}`);
        } catch (error) { 
            console.error("CRITICAL ERROR: Protocol establishment failed.", error);
            // If it's a 401, the interceptor handles the redirect.
            // If it's something else, we show the message.
            if (error.response?.status !== 401) {
                notify({
                    type: 'error',
                    title: t('CREATION_FAILED'),
                    message: error.response?.data?.message || error.response?.data?.error || t('CREATION_FAILED_MSG')
                });
            }
            throw error; // Rethrow to let the form handle it as well
        } finally { 
            setLoading(false); 
        }
    };

    const toggleTaskSelection = (taskId) => {
        setTasksToCarryForward(prev => 
            prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
        );
    };

    const toggleNoteSelection = (noteId) => {
        setNotesToCarryForward(prev => 
            prev.includes(noteId) ? prev.filter(id => id !== noteId) : [...prev, noteId]
        );
    };

    const handleBack = () => {
        if (step === 'FORM') {
            if (isRescheduleFlow) {
                navigate(-1);
            } else if (previousMeetings.length > 0 || incompleteTasks.length > 0) {
                setStep('CONTINUITY');
            } else {
                setStep('DEPARTMENT');
            }
        } else if (step === 'CONTINUITY') {
            setStep('DEPARTMENT');
        } else {
            navigate(-1);
        }
    };

    return (
        <div className="create-meeting">
            <div className="create-meeting__header">
                <div className="create-meeting__header-left">
                    <AppButton variant="none" onClick={handleBack} className="create-meeting__back-btn">
                        <ArrowLeft size={18} strokeWidth={3} />
                    </AppButton>
                    <div className="create-meeting__title-wrap">
                        <h1 className="create-meeting__title">{t('NEW_MEETING')}</h1>
                        <p className="create-meeting__eyebrow">
                            {step === 'DEPARTMENT' ? t('STEP_1_SELECT_DEPT') : 
                             step === 'CONTINUITY' ? t('STEP_2_HISTORY') : 
                             t('STEP_3_DETAILS')}
                        </p>
                    </div>
                </div>
            </div>

            {step === 'DEPARTMENT' && (
                <div className="create-meeting__dept-section">
                    <div className="create-meeting__dept-toolbar">
                        <p className="create-meeting__dept-toolbar-text">
                            {loadingDepartments ? 'Loading departments...' : `${departments.length} departments available`}
                        </p>
                        <AppButton
                            variant="secondary"
                            onClick={() => navigate(`/meetings/create/departments${location.search}`)}
                            className="create-meeting__dept-create-btn"
                        >
                            Create Department
                        </AppButton>
                    </div>

                    {loadingDepartments ? (
                        <div className="create-meeting__dept-empty">
                            <Loader2 size={24} className="animate-spin" />
                            <p className="create-meeting__dept-empty-text">Loading departments...</p>
                        </div>
                    ) : departments.length === 0 ? (
                        <div className="create-meeting__dept-empty">
                            <ShieldCheck size={24} strokeWidth={2.5} />
                            <p className="create-meeting__dept-empty-text">No departments are available yet.</p>
                        </div>
                    ) : (
                        <div className="create-meeting__dept-grid">
                            {departments.map(({ id, name }) => (
                                <AppButton
                                    key={id || name}
                                    variant="none"
                                    onClick={() => handleDeptSelect(name)}
                                    disabled={loading}
                                    className="create-meeting__dept-card"
                                >
                                    <div className="create-meeting__dept-icon">
                                        <ShieldCheck size={24} strokeWidth={2.5} />
                                    </div>
                                    <span className="create-meeting__dept-name">{translateDepartmentName(name)}</span>
                                    <span className="create-meeting__dept-select-text">{t('SELECT')}</span>
                                </AppButton>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {step === 'CONTINUITY' && (
                <div className="create-meeting__continuity-card">
                    <div className="create-meeting__continuity-header">
                        <div className="create-meeting__continuity-icon">
                           <RotateCcw size={24} strokeWidth={2.5} />
                        </div>
                        <div>
                           <h3 className="create-meeting__continuity-title">{t('MEETING_HISTORY')}</h3>
                           <p className="create-meeting__continuity-subtitle">{t('SELECT_MEETING_HISTORY')}</p>
                        </div>
                    </div>

                    <div className="create-meeting__continuity-grid">
                        {/* Left: Past Meetings */}
                        <div className="create-meeting__history-col">
                            <label className="create-meeting__history-label">{t('PAST_MEETINGS')}</label>
                            <div className="create-meeting__history-list custom-scrollbar">
                                {previousMeetings.map(m => (
                                    <div 
                                        key={m.id}
                                        onClick={() => handleMeetingSelect(m)}
                                        className={`create-meeting__history-item ${selectedMeetingForContinuity?.id === m.id ? 'create-meeting__history-item--selected' : ''}`}
                                    >
                                        <div className="min-w-0">
                                            <p className="create-meeting__history-item-title">{m.title}</p>
                                            <p className="create-meeting__history-item-date">{formatDate(m.meetingDate)}</p>
                                        </div>
                                        <ChevronRight size={16} />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Middle: Pending Tasks */}
                        <div className="create-meeting__history-col">
                            <label className="create-meeting__history-label">{t('PENDING_TASKS')}</label>
                            <div className={`create-meeting__continuity-placeholder ${selectedMeetingForContinuity ? 'create-meeting__continuity-placeholder--active' : ''}`}>
                                {fetchingContinuity ? (
                                    <>
                                        <Loader2 size={24} className="text-primary-light animate-spin mb-3" />
                                        <p className="create-meeting__placeholder-text">{t('Loading...')}</p>
                                    </>
                                ) : !selectedMeetingForContinuity ? (
                                    <>
                                        <ListTodo size={24} className="text-slate-200 mb-3" />
                                        <p className="create-meeting__placeholder-text">{t('SELECT_MEETING_TO_SEE_TASKS')}</p>
                                    </>
                                ) : incompleteTasks.length === 0 ? (
                                    <>
                                        <CheckCircle size={24} className="text-success opacity-30 mb-3" />
                                        <p className="create-meeting__placeholder-text">{t('ALL_TASKS_FINISHED')}</p>
                                    </>
                                ) : (
                                    <div className="create-meeting__check-list custom-scrollbar">
                                        {incompleteTasks.map(task => (
                                            <div 
                                                key={task.id}
                                                onClick={() => toggleTaskSelection(task.id)}
                                                className={`create-meeting__check-item ${tasksToCarryForward.includes(task.id) ? 'create-meeting__check-item--active' : ''}`}
                                            >
                                                <div className="create-meeting__checkbox">
                                                    {tasksToCarryForward.includes(task.id) && <CheckCircle size={12} strokeWidth={3} />}
                                                </div>
                                                <div className="create-meeting__check-content">
                                                    <p className="create-meeting__check-title">{task.title}</p>
                                                    <p className="create-meeting__check-subtitle">{t('DUE', { date: task.deadline })}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right: Previous Notes */}
                        <div className="create-meeting__history-col">
                            <label className="create-meeting__history-label">{t('PREVIOUS_NOTES')}</label>
                            <div className={`create-meeting__continuity-placeholder ${selectedMeetingForContinuity ? 'create-meeting__continuity-placeholder--active' : ''}`}>
                                {!selectedMeetingForContinuity ? (
                                    <>
                                        <MessageSquare size={24} className="text-slate-200 mb-3" />
                                        <p className="create-meeting__placeholder-text">{t('OLD_NOTES_PLACEHOLDER')}</p>
                                    </>
                                ) : previousNotes.length === 0 ? (
                                    <>
                                        <MessageSquare size={24} className="text-slate-200 opacity-50 mb-3" />
                                        <p className="create-meeting__placeholder-text">{t('NO_NOTES_FOUND')}</p>
                                    </>
                                ) : (
                                    <div className="create-meeting__check-list custom-scrollbar">
                                        {normalizeNotesArray(previousNotes).map((note, idx) => (
                                            <div 
                                                key={note.id || idx} 
                                                onClick={() => toggleNoteSelection(note.id)}
                                                className={`create-meeting__check-item ${notesToCarryForward.includes(note.id) ? 'create-meeting__check-item--active' : ''}`}
                                            >
                                                <div className="create-meeting__checkbox">
                                                    {notesToCarryForward.includes(note.id) && <CheckCircle size={12} strokeWidth={3} />}
                                                </div>
                                                <div className="create-meeting__check-content">
                                                    <p className="create-meeting__check-note">"{note.content}"</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="create-meeting__continuity-footer">
                        <AppButton variant="ghost" onClick={() => setStep('DEPARTMENT')} className="create-meeting__footer-btn-ghost">{t('BACK_TO_STEP_1')}</AppButton>
                        <div className="create-meeting__footer-actions">
                            <AppButton 
                                variant="secondary" 
                                onClick={() => { setSelectedMeetingForContinuity(null); setStep('FORM'); }}
                                className="create-meeting__footer-btn"
                            >
                                <span className="uppercase text-xs font-bold tracking-widest">{t('NEW_MEETING')}</span>
                            </AppButton>
                            <AppButton 
                                onClick={() => setStep('FORM')} 
                                disabled={!selectedMeetingForContinuity || fetchingContinuity}
                                variant="primary"
                                className="create-meeting__footer-btn"
                            >
                                <span className="uppercase text-xs font-bold tracking-widest">{t('NEXT_ENTER_DETAILS')}</span> <ChevronRight size={18} strokeWidth={3} className="ms-2" />
                            </AppButton>
                        </div>
                    </div>
                </div>
            )}

            {step === 'FORM' && (
               <MeetingForm 
                 onSubmit={handleFormSubmit} 
                 loading={loading} 
                 department={selectedDept} 
                 departments={departments}
                 submitLabelKey="CREATE_MEETING_BTN"
                 initialData={selectedMeetingForContinuity ? {
                    ...selectedMeetingForContinuity,
                    title: isRescheduleFlow ? selectedMeetingForContinuity.title : `Follow-up: ${selectedMeetingForContinuity.title}`,
                    agenda: selectedMeetingForContinuity.agenda || (
                        isRescheduleFlow && previousNotes.length > 0
                            ? normalizeNotesArray(previousNotes).map((note) => note.content).join('\n')
                            : ''
                    ),
                    meetingDate: new Date().toISOString().split('T')[0], 
                    startTime: '',    
                    attendeeIds: selectedMeetingForContinuity.attendees?.map(a => a.id) || []
                 } : null}
                 previousNotes={previousNotes} // Passing History Notes to form
               />
            )}
        </div>
    );
};

export default CreateMeetingPage;

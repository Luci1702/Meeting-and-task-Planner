import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Video, MapPin, Users, Loader2, Save, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import meetingService from '../services/meetingService';
import { useLanguage } from '../context/LanguageContext';
import { validateFileUpload } from '../utils/fileValidation';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppInput from '../shared/components/ui/Input/AppInput';
import AppSelect from '../shared/components/ui/Select/AppSelect';
import AppTextarea from '../shared/components/ui/Textarea/AppTextarea';

/**
 * Session Registry & Protocol Form
 * Refactored with React Hook Form + Zod for professional-grade validation.
 */
const MeetingForm = ({ initialData, onSubmit, loading, department, departments = [], previousNotes = [], submitLabelKey }) => {
    const { t } = useLanguage();
    const [file, setFile] = useState(null);
    const [conflictUserIds, setConflictUserIds] = useState([]);
    const [userMeetingsCache, setUserMeetingsCache] = useState({});
    const [deptUsers, setDeptUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [serverError, setServerError] = useState(null);

    const translateDepartmentName = (departmentName) => {
        const translationKey = departmentName?.toUpperCase().trim().replace(/\s+/g, '_') || '';
        const translatedValue = t(translationKey);
        return translatedValue === translationKey ? departmentName : translatedValue;
    };

    const departmentOptions = departments
        .map((departmentOption) => typeof departmentOption === 'string' ? departmentOption : departmentOption?.name)
        .filter(Boolean);
    const isDepartmentLocked = Boolean(department?.trim());

    // 1. Define Zod Schema
    const meetingSchema = z.object({
        title: z.string().min(1, t('Meeting Title is required')),
        meetingDate: z.string().min(1, t('Meeting Date is required'))
        .refine((date) => {
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const selectedDate = new Date(date);
            return selectedDate >= today;
        }, t('Cannot schedule meeting in the past')),
        startTime: z.string().min(1, t('Start Time is required')),
        durationMinutes: z.string().min(1, t('Duration is required')).refine(val => !isNaN(val) && parseInt(val) > 0, t('Must be a positive number')),
        mode: z.enum(['ONLINE', 'OFFLINE']),
        venue: z.string().optional(),
        meetingLink: z.string().optional().refine((val) => {
            if (!val) return true;
            try {
                new URL(val);
                return true;
            } catch {
                return false;
            }
        }, t('Invalid URL format')),
        department: z.string().min(1, t('Department is required')),
        agenda: z.string().min(1, t('Agenda is required')),
        attendeeIds: z.array(z.number()).default([]),
    }).superRefine((data, ctx) => {
        if (data.mode === 'OFFLINE' && (!data.venue || data.venue.trim() === '')) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: t('Venue is required for offline meetings'),
                path: ['venue'],
            });
        }
        if (data.mode === 'ONLINE' && (!data.meetingLink || data.meetingLink.trim() === '')) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: t('Meeting Link is required for online meetings'),
                path: ['meetingLink'],
            });
        }

        // Past time check for today
        if (data.meetingDate && data.startTime) {
            const now = new Date();
            const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            if (data.meetingDate === todayStr) {
                const [hours, minutes] = data.startTime.split(':').map(Number);
                const selectedTime = new Date();
                selectedTime.setHours(hours, minutes, 0, 0);
                if (selectedTime < now) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: t('Cannot schedule meeting in the past'),
                        path: ['startTime'],
                    });
                }
            }
        }
    });

    // 2. Initialize Hook Form
    const {
        register,
        handleSubmit,
        watch,
        setValue,
        setError,
        formState: { errors, isDirty },
    } = useForm({
        resolver: zodResolver(meetingSchema),
        mode: 'onChange',
        defaultValues: useMemo(() => ({
            title: initialData?.title || '',
            meetingDate: initialData?.meetingDate || '',
            startTime: initialData?.startTime || '',
            durationMinutes: initialData?.durationMinutes?.toString() || '',
            mode: initialData?.mode || 'ONLINE',
            venue: initialData?.venue || '',
            meetingLink: initialData?.meetingLink || '',
            department: initialData?.department || department || '',
            agenda: initialData?.agenda || '',
            attendeeIds: initialData?.attendeeIds || (initialData?.attendees ? initialData.attendees.map(a => a.id) : []),
        }), [initialData, department]),
    });

    // 3. Explicitly register hidden fields
    useEffect(() => {
        register('mode');
        register('attendeeIds');
    }, [register]);

    // Watch fields for logic
    const mode = watch('mode');
    const meetingDate = watch('meetingDate');
    const startTime = watch('startTime');
    const durationMinutes = watch('durationMinutes');
    const attendeeIds = watch('attendeeIds');

    // Warning before refresh/unload
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (isDirty) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    // Load the full employee directory for staff selection
    useEffect(() => {
        const loadPersonnel = async () => {
            setLoadingUsers(true);
            try {
                const data = await meetingService.getEmployees();
                const sortedUsers = [...data].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                setDeptUsers(sortedUsers);
                setServerError(null);
            } catch (err) {
                setServerError(t('Failed to load departmental personnel.'));
            } finally {
                setLoadingUsers(false);
            }
        };
        loadPersonnel();
    }, [t]);

    // Conflict detection logic
    const buildEndTime = (start, duration) => {
        if (!start || !duration) return null;
        const [hour, minute] = start.split(':').map(Number);
        const date = new Date(2000, 0, 1, hour, minute, 0, 0);
        date.setMinutes(date.getMinutes() + parseInt(duration, 10));
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    };

    useEffect(() => {
        const checkConflicts = async () => {
            if (!meetingDate || !startTime || !durationMinutes || !attendeeIds?.length) {
                setConflictUserIds([]);
                return;
            }

            const endTime = buildEndTime(startTime, durationMinutes);
            const conflicts = [];

            for (const attendeeId of attendeeIds) {
                try {
                    const meetings = userMeetingsCache[attendeeId] || await meetingService.getMeetingsByAttendee(attendeeId);
                    if (!userMeetingsCache[attendeeId]) {
                        setUserMeetingsCache(prev => ({ ...prev, [attendeeId]: meetings }));
                    }

                    const meetingsList = Array.isArray(meetings) ? meetings : [];
                    const hasConflict = meetingsList.find(m => {
                        if (initialData?.id && m.id === initialData.id) return false;
                        if (!m.meetingDate || !m.startTime || !m.endTime || m.status === 'CANCELLED') return false;
                        if (m.meetingDate !== meetingDate) return false;
                        return startTime < m.endTime && endTime > m.startTime;
                    });

                    if (hasConflict) conflicts.push(attendeeId);
                } catch (err) {
                    console.error("Conflict check failed", err);
                }
            }
            setConflictUserIds(conflicts);
        };
        checkConflicts();
    }, [meetingDate, startTime, durationMinutes, attendeeIds, initialData?.id, userMeetingsCache]);

    const handleAttendeeToggle = async (userId) => {
        const currentIds = attendeeIds || [];
        if (currentIds.includes(userId)) {
            setValue('attendeeIds', currentIds.filter(id => id !== userId), { shouldDirty: true });
        } else {
            setValue('attendeeIds', [...currentIds, userId], { shouldDirty: true });
        }
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (!selectedFile) return;
        const validation = validateFileUpload(selectedFile);
        if (!validation.isValid) {
            setServerError(t(validation.error));
            e.target.value = '';
            setFile(null);
            return;
        }
        setServerError(null);
        setFile(selectedFile);
    };

    const onFormSubmit = async (data) => {
        setServerError(null);
        try {
            const normalizedAttendeeIds = data.attendeeIds || [];

            console.log("Submitting meeting data:", data);
            await onSubmit({
                ...data,
                attendeeIds: normalizedAttendeeIds,
                durationMinutes: parseInt(data.durationMinutes, 10),
                file
            });
        } catch (err) {
            console.error("Submission failed. Error object:", err);
            const errorData = err.response?.data;
            console.error("Error response data:", errorData);
            
            if (errorData?.data && typeof errorData.data === 'object' && !Array.isArray(errorData.data)) {
                // Handle field-specific validation errors (400)
                Object.keys(errorData.data).forEach((key) => {
                    setError(key, { type: 'manual', message: t(errorData.data[key]) });
                });
            }
            
            const finalMessage = errorData?.message || errorData?.error || err.message || t('An unexpected error occurred.');
            setServerError(finalMessage);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <form onSubmit={handleSubmit(onFormSubmit)} className="meeting-form">
            <div className="d-flex flex-column gap-5">
                {/* Basic Details Section */}
                <div>
                    <div className="meeting-form__section-header">
                        <div className="meeting-form__section-indicator"></div>
                        <h3 className="meeting-form__section-title">{t('BASIC_DETAILS')}</h3>
                    </div>

                    <div className="mt-4 d-flex flex-column gap-4">
                        <div className="meeting-form__field">
                            <label className="meeting-form__label">{t('MEETING_TITLE')} <span className="required-indicator">*</span></label>
                            <AppInput
                                {...register('title')}
                                placeholder={t('ENTER_MEETING_NAME')}
                                invalid={!!errors.title}
                            />
                            {errors.title && <p className="text-xs text-danger mt-1">{errors.title.message}</p>}
                        </div>

                        <div className="meeting-form__row">
                            <div className="meeting-form__field">
                                <label className="meeting-form__label">{t('MEETING_DATE')} <span className="required-indicator">*</span></label>
                                <AppInput
                                    type="date"
                                    {...register('meetingDate')}
                                    invalid={!!errors.meetingDate}
                                />
                                {errors.meetingDate && <p className="text-xs text-danger mt-1">{errors.meetingDate.message}</p>}
                            </div>
                            <div className="meeting-form__field">
                                <label className="meeting-form__label">{t('DURATION_MIN')} <span className="required-indicator">*</span></label>
                                <AppInput {...register('durationMinutes')} placeholder={t('DURATION_PLACEHOLDER')} invalid={!!errors.durationMinutes} />
                                {errors.durationMinutes && <p className="text-xs text-danger mt-1">{errors.durationMinutes.message}</p>}
                            </div>
                        </div>

                        <div className="meeting-form__field">
                            <label className="meeting-form__label">{t('START_TIME')} <span className="required-indicator">*</span></label>
                            <div className="meeting-form__input-wrap">
                                <Clock className="meeting-form__input-icon" size={16} strokeWidth={2.5} />
                                <AppInput
                                    type="time"
                                    {...register('startTime')}
                                    className="meeting-form__input--with-icon"
                                    invalid={!!errors.startTime}
                                />
                            </div>
                            {errors.startTime && <p className="text-xs text-danger mt-1">{errors.startTime.message}</p>}
                        </div>

                        <div className="meeting-form__field">
                            <label className="meeting-form__label">{t('DEPARTMENT')} <span className="required-indicator">*</span></label>
                            <AppInput 
                                {...register('department')} 
                                list={isDepartmentLocked ? undefined : 'department-list'}
                                placeholder={t('SELECT_OR_TYPE_DEPT')}
                                className="fw-bold" 
                                invalid={!!errors.department}
                                readOnly={isDepartmentLocked}
                                aria-readonly={isDepartmentLocked}
                            />
                            {!isDepartmentLocked && (
                                <datalist id="department-list">
                                    {departmentOptions.map((departmentOption) => (
                                        <option key={departmentOption} value={departmentOption}>
                                            {translateDepartmentName(departmentOption)}
                                        </option>
                                    ))}
                                </datalist>
                            )}
                            {errors.department && <p className="text-xs text-danger mt-1">{errors.department.message}</p>}
                        </div>
                    </div>
                </div>

                {/* Location Section */}
                <div>
                    <div className="meeting-form__section-header">
                        <div className="meeting-form__section-indicator meeting-form__section-indicator--light"></div>
                        <h3 className="meeting-form__section-title">{t('LOCATION')}</h3>
                    </div>

                    <div className="mt-4 meeting-form__row">
                        <div className="meeting-form__field">
                            <label className="meeting-form__label">{t('MODE')} <span className="required-indicator">*</span></label>
                            <div className="meeting-form__mode-selector">
                                {['ONLINE','OFFLINE'].map(m => (
                                    <button
                                        key={m}
                                        type="button"
                                        onClick={() => {
                                            setValue('mode', m, { shouldDirty: true, shouldValidate: true });
                                            // Clear the other field when switching
                                            if (m === 'ONLINE') {
                                                setValue('venue', '');
                                            } else {
                                                setValue('meetingLink', '');
                                            }
                                        }}
                                        className={`meeting-form__mode-btn ${mode === m ? 'meeting-form__mode-btn--active' : ''}`}
                                    >
                                        {m === 'ONLINE' ? <Video size={14} strokeWidth={2.5} /> : <MapPin size={14} strokeWidth={2.5} />} {t(m)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {mode === 'ONLINE' ? (
                            <div className="meeting-form__field">
                                <label className="meeting-form__label">{t('MEETING_LINK')}</label>
                                <AppInput
                                    {...register('meetingLink')}
                                    placeholder={t('MEETING_LINK_PLACEHOLDER')}
                                    invalid={!!errors.meetingLink}
                                />
                                {errors.meetingLink && <p className="text-xs text-danger mt-1">{errors.meetingLink.message}</p>}
                            </div>
                        ) : (
                            <div className="meeting-form__field">
                                <label className="meeting-form__label">{t('VENUE_ROOM')}</label>
                                <AppInput
                                    {...register('venue')}
                                    placeholder={t('VENUE_PLACEHOLDER')}
                                    invalid={!!errors.venue}
                                />
                                {errors.venue && <p className="text-xs text-danger mt-1">{errors.venue.message}</p>}
                            </div>
                        )}
                    </div>
                </div>

                {/* Agenda & Staff Section */}
                <div>
                    <div className="meeting-form__section-header">
                        <div className="meeting-form__section-indicator"></div>
                        <h3 className="meeting-form__section-title">{t('AGENDA_STAFF')}</h3>
                    </div>

                    <div className="mt-4 d-flex flex-column gap-4">
                        <div className="meeting-form__field">
                            <label className="meeting-form__label">{t('WHAT_TO_DISCUSS')} <span className="required-indicator">*</span></label>
                            <AppTextarea {...register('agenda')} rows="4" placeholder={t('AGENDA_PLACEHOLDER')} className="text-xs min-h-140" invalid={!!errors.agenda} />
                            {errors.agenda && <p className="text-xs text-danger mt-1">{errors.agenda.message}</p>}
                        </div>

                        <div className="meeting-form__field">
                            <div className="meeting-form__staff-header">
                                <label className="meeting-form__label mb-0">{t('PERSONNEL')}</label>
                                {!loadingUsers && deptUsers.length > 0 && (
                                    <span className="meeting-form__staff-count">
                                        {attendeeIds?.length || 0} {t('STAFF_SELECTED')}
                                    </span>
                                )}
                            </div>

                            {conflictUserIds.length > 0 && (
                                <div className="meeting-form__error-alert mb-3 animate-in">
                                    <AlertCircle size={16} strokeWidth={2.5} className="shrink-0" />
                                    <span>{t('SCHEDULE_CONFLICT')}</span>
                                </div>
                            )}

                            <div className="meeting-form__staff-grid custom-scrollbar">
                                {loadingUsers ? (
                                    <div className="meeting-form__staff-empty">
                                        <Loader2 className="animate-spin text-primary-light" size={32} />
                                        <p className="meeting-form__staff-empty-text">{t('LOADING_STAFF')}</p>
                                    </div>
                                ) : deptUsers.length > 0 ? (
                                    deptUsers.map(user => {
                                        const isSelected = attendeeIds?.includes(user.id);
                                        const isConflict = conflictUserIds.includes(user.id);
                                        return (
                                            <div
                                                key={user.id}
                                                onClick={() => handleAttendeeToggle(user.id)}
                                                className={`meeting-form__staff-card ${isSelected ? 'meeting-form__staff-card--selected' : ''} ${isConflict ? 'meeting-form__staff-card--conflict' : ''}`}
                                                title={isConflict ? t('CONFLICT_MSG') : user.name}
                                            >
                                                <div className="meeting-form__staff-avatar">
                                                    {user.name.charAt(0)}
                                                </div>
                                                <div className="meeting-form__staff-info">
                                                    <p className="meeting-form__staff-name">{user.name}</p>
                                                    {isConflict && (
                                                        <p className="meeting-form__staff-status">
                                                            {t('ALREADY_SCHEDULED')}
                                                        </p>
                                                    )}
                                                </div>
                                                {isSelected && (
                                                    <div className="position-absolute top-0 end-0 p-2">
                                                        <CheckCircle size={14} strokeWidth={3} />
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="meeting-form__staff-empty">
                                        <Users size={32} className="text-slate-200" />
                                        <p className="meeting-form__staff-empty-text">{t('NO_STAFF_FOUND')}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Meeting History */}
                {previousNotes?.length > 0 && (
                    <div>
                        <div className="meeting-form__section-header">
                            <div className="meeting-form__section-indicator bg-primary-light"></div>
                            <h3 className="meeting-form__section-title">{t('MEETING_HISTORY')}</h3>
                        </div>
                        <div className="mt-4 meeting-form__notes-list custom-scrollbar">
                            {previousNotes.map((note, idx) => (
                                <div key={idx} className="meeting-form__note-item">
                                    <p className="meeting-form__note-text">"{note.content}"</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Attached Files Section */}
                <div>
                    <div className="meeting-form__section-header">
                        <div className="meeting-form__section-indicator meeting-form__section-indicator--light"></div>
                        <h3 className="meeting-form__section-title">{t('ATTACHED_FILES')}</h3>
                    </div>

                    <div className="mt-4 meeting-form__field">
                        <label className="meeting-form__label">{t('ATTACH_FILE_OPTIONAL')}</label>
                        <div className="meeting-form__file-dropzone">
                            <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.docx"
                                onChange={handleFileChange}
                                className="meeting-form__file-input"
                            />
                            <p className="meeting-form__file-info">{file ? file.name : t('MAX_FILE_SIZE_INFO')}</p>
                        </div>
                        {serverError && (
                          <div className="meeting-form__error-alert animate-in mt-2" style={{ border: '2px solid #b71c1c' }}>
                            <AlertCircle size={18} strokeWidth={2.5} className="text-danger" />
                            <p className="mb-0 fw-bold">{serverError}</p>
                          </div>
                        )}
                    </div>
                </div>

                <div className="pt-4 border-top border-slate-100">
                    <AppButton type="submit" disabled={loading} className="meeting-form__submit-btn">
                        {loading ? <><Loader2 className="animate-spin me-2" size={18} /> {t('SAVING')}</> : <><Save size={18} strokeWidth={2.5} className="me-2" /> {submitLabelKey ? t(submitLabelKey) : initialData ? t('UPDATE_MEETING_BTN') : t('CREATE_MEETING_BTN')}</>}
                    </AppButton>
                </div>
            </div>
        </form>
    );
};

export default MeetingForm;

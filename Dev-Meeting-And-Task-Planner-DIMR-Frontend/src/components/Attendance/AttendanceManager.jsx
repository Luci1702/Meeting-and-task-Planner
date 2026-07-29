import React, { useState, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Search, Loader2, Save, CheckCircle, XCircle, HelpCircle, ChevronRight, UserCircle2, Clock } from 'lucide-react';
import { updateAttendance } from '../../services/attendanceService';
import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import AlertService from '../../services/alertService';
import AppButton from '../../shared/components/ui/Button/AppButton';
import AppInput from '../../shared/components/ui/Input/AppInput';

const normalizeAttendanceItems = (items = []) =>
  items.map((item) => ({
    ...item,
    arrivalTime: item?.status === 'PRESENT' ? item.arrivalTime || '' : ''
  }));

/**
 * Institutional Attendance Management
 * Refactored with React Hook Form + useFieldArray for high-performance bulk operations.
 */
const AttendanceManager = ({ meetingId, initialAttendance = [], onNext }) => {
  const { notify } = useNotifications();
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // 1. Initialize Hook Form
  const { control, handleSubmit, setValue, watch, reset, formState: { isDirty } } = useForm({
    defaultValues: {
      items: normalizeAttendanceItems(initialAttendance)
    }
  });

  const { fields } = useFieldArray({
    control,
    name: "items",
    keyName: "fieldId" // Avoid collision with userId
  });

  // Watch all items for search filtering
  const watchedItems = watch("items") || [];

  useEffect(() => {
    reset({ items: normalizeAttendanceItems(initialAttendance) });
  }, [initialAttendance, reset]);

  const onSave = async (data) => {
    setIsSaving(true); 
    try { 
      await updateAttendance(meetingId, data.items); 
      notify({
        type: 'success',
        title: t('ATTENDANCE_SAVED'),
        message: t('ATTENDANCE_UPDATED_SUCCESS')
      });
      reset(data); // Clear dirty state
    } catch (error) { 
      // Handled by global interceptor but local feedback if needed
    } finally { 
      setIsSaving(false); 
    }
  };

  const markAllPresent = () => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const updated = watchedItems.map(item => ({
      ...item,
      status: 'PRESENT',
      arrivalTime: item.arrivalTime || now
    }));
    setValue('items', updated, { shouldDirty: true });
  };

  const handleNext = async () => {
    if (isDirty) {
      const result = await AlertService.confirm(
        t('UNSAVED_CHANGES'),
        t('UNSAVED_CHANGES_MSG'),
        t('YES_PROCEED'),
        t('GO_BACK')
      );
      if (result.isConfirmed) onNext();
    } else {
      onNext();
    }
  };

  const filteredFields = useMemo(() => {
    return fields.map((field, index) => ({ field, index }))
      .filter(({ field }) => field.userName.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [fields, searchTerm]);

  return (
    <div className="attendance-manager">
      <div className="attendance-manager__header">
        <div className="attendance-manager__title-wrap">
           <h3 className="attendance-manager__title">{t('MARK_ATTENDANCE')}</h3>
           <p className="attendance-manager__subtitle">{t('MARK_WHO_PRESENT')}</p>
        </div>
        <div className="attendance-manager__controls">
          <div className="attendance-manager__search-wrap">
            <Search className="attendance-manager__search-icon" size={14} />
            <AppInput 
              type="text" 
              placeholder={t('SEARCH_STAFF_PLACEHOLDER')} 
              className="attendance-manager__search-input" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
          <AppButton variant="secondary" onClick={markAllPresent} className="attendance-manager__mark-all-btn">{t('MARK_ALL_PRESENT')}</AppButton>
        </div>
      </div>

      <div className="attendance-manager__list custom-scrollbar">
        {filteredFields.length === 0 ? (
          <div className="attendance-manager__empty">
             <div className="attendance-manager__empty-icon-box"><UserCircle2 size={48} className="text-slate-200" /></div>
             <p className="attendance-manager__empty-text">{t('NO_STAFF_FOUND')}</p>
          </div>
        ) : filteredFields.map(({ field, index }) => {
          const currentItem = watchedItems[index];
          const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

          return (
            <div key={field.fieldId} className="attendance-manager__item">
              <div className="attendance-manager__item-user">
                <div className="attendance-manager__item-avatar">{field.userName.charAt(0)}</div>
                <div className="attendance-manager__item-info">
                   <h4 className="attendance-manager__item-name">{field.userName}</h4>
                   <p className="attendance-manager__item-dept">{t((field.department || '').toUpperCase().replace(' ', '_'))}</p>
                </div>
              </div>

              <div className="attendance-manager__item-actions">
                <div className="attendance-manager__status-selector">
                  {[
                    { id: 'PRESENT', icon: CheckCircle, label: t('PRESENT'), activeClass: 'attendance-manager__status-btn--present' },
                    { id: 'ABSENT', icon: XCircle, label: t('ABSENT'), activeClass: 'attendance-manager__status-btn--absent' },
                    { id: 'UNMARKED', icon: HelpCircle, label: t('UNMARKED'), activeClass: 'attendance-manager__status-btn--unmarked' }
                  ].map(opt => (
                    <button 
                      key={opt.id} 
                      type="button"
                      onClick={() => {
                        setValue(`items.${index}.status`, opt.id, { shouldDirty: true });
                        if (opt.id === 'PRESENT' && !currentItem.arrivalTime) {
                          setValue(`items.${index}.arrivalTime`, now, { shouldDirty: true });
                        } else if (opt.id !== 'PRESENT') {
                          setValue(`items.${index}.arrivalTime`, '', { shouldDirty: true });
                        }
                      }}
                      className={`attendance-manager__status-btn ${opt.activeClass} ${currentItem?.status === opt.id ? 'attendance-manager__status-btn--active' : ''}`}
                    >
                      <opt.icon size={14} strokeWidth={3}/> {opt.label}
                    </button>
                  ))}
                </div>
                <div className="attendance-manager__time-wrap">
                   <Clock size={14} className="attendance-manager__time-icon" strokeWidth={2.5} />
                   <input 
                      type="time" 
                      disabled={currentItem?.status !== 'PRESENT'} 
                      className="attendance-manager__time-input tabular-nums" 
                      {...control.register(`items.${index}.arrivalTime`)}
                   />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="attendance-manager__footer">
        <AppButton onClick={handleSubmit(onSave)} disabled={isSaving} className="attendance-manager__save-btn">
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin"/> : <><Save className="w-4 h-4" strokeWidth={3} /> <span>{t('SAVE_ATTENDANCE')}</span></>}
        </AppButton>
        
        {onNext && (
          <AppButton variant="secondary" onClick={handleNext} className="attendance-manager__next-btn">
             <span>{t('NEXT_STEP')}</span> <ChevronRight size={18} strokeWidth={3} />
          </AppButton>
        )}
      </div>
    </div>
  );
};

export default AttendanceManager;


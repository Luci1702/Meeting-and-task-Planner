import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MomNotesManager from '../components/MomNotesManager';
import meetingService from '../services/meetingService';
import MeetingWorkflowLayout from '../components/common/MeetingWorkflowLayout';
import { Loader2, ChevronRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import AppButton from '../shared/components/ui/Button/AppButton';

const MomPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        setError('');
        const data = await meetingService.getMeetingById(id);
        setMeeting(data);
      } catch (error) {
        console.error("Failed to fetch meeting", error);
        setError(error?.response?.data?.message || t('MEETING_LOAD_ERROR'));
      } finally {
        setLoading(false);
      }
    };
    fetchMeeting();
  }, [id]);

  if (loading) return (
    <div className="d-flex align-items-center justify-content-center min-vh-60">
      <Loader2 className="w-10 h-10 text-primary-light animate-spin" />
    </div>
  );

  if (error || !meeting) {
    return (
      <div className="container py-5">
        <div className="app-card p-4 d-flex align-items-start gap-3">
          <AlertCircle className="text-danger flex-shrink-0 mt-1" size={20} />
          <div>
            <h2 className="h5 fw-bold mb-1">{t('MOM_SESSION_UNAVAILABLE')}</h2>
            <p className="mb-3 text-secondary">{error || t('MEETING_LOAD_ERROR')}</p>
            <AppButton onClick={() => navigate(`/meetings/${id}`)}>
              {t('BACK_TO_MEETING')}
            </AppButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <MeetingWorkflowLayout meeting={meeting}>
      <div className="mom-page__content">
        <MomNotesManager 
          meetingId={id} 
          onCreateTask={(noteId) => navigate(`/meetings/${id}/tasks?prefilledNoteId=${noteId}`)}
        />
        
        <div className="mom-page__footer">
           <AppButton 
             variant="secondary"
             onClick={() => navigate(`/meetings/${id}/attendance`)}
             className="mom-page__nav-btn"
           >
             <ArrowLeft size={14} className="me-2" />
             <span className="text-sm font-semibold text-muted">{t('PREV_STEP_ATTENDANCE')}</span>
           </AppButton>

           <AppButton 
             variant="primary"
             onClick={() => navigate(`/meetings/${id}/tasks`)}
             className="mom-page__nav-btn"
           >
             <span className="text-sm font-semibold">{t('NEXT_STEP_TASKS')}</span>
             <ChevronRight size={14} className="ms-2" />
           </AppButton>
        </div>
      </div>
    </MeetingWorkflowLayout>
  );
};

export default MomPage;

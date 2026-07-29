import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import MeetingWorkflowLayout from '../components/common/MeetingWorkflowLayout';
import TaskAssignmentManager from '../components/task/TaskAssignmentManager';
import { useLanguage } from '../context/LanguageContext';
import meetingService from '../services/meetingService';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppPageState from '../shared/components/ui/PageState/AppPageState';

const TaskAssignmentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const prefilledNoteId = searchParams.get('prefilledNoteId');
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        const data = await meetingService.getMeetingById(id);
        setMeeting(data);
      } catch (error) {
        console.error('Failed to fetch meeting', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMeeting();
  }, [id]);

  if (loading) {
    return (
      <AppPageState
        icon={ShieldCheck}
        title={t('LOADING')}
        description={t('PREPARING_WORKFLOW')}
        tone="warning"
        loading
      />
    );
  }

  return (
    <MeetingWorkflowLayout meeting={meeting}>
      <div className="tasks-page__content">
        <TaskAssignmentManager meetingId={id} prefilledNoteId={prefilledNoteId} />

        <div className="tasks-page__footer">
          <div className="tasks-page__footer-actions">
            <AppButton variant="secondary" onClick={() => navigate(`/meetings/${id}/mom`)} className="tasks-page__nav-btn">
              <ArrowLeft size={16} />
              <span>{t('PREVIOUS_MOM_LOGS')}</span>
            </AppButton>

            <AppButton onClick={() => navigate(`/meetings/${id}`)} className="tasks-page__nav-btn">
              <CheckCircle size={18} />
              <span>{t('FINISH_SESSION')}</span>
            </AppButton>
          </div>
        </div>
      </div>
    </MeetingWorkflowLayout>
  );
};

export default TaskAssignmentPage;

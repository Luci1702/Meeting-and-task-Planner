import React from 'react';
import { ArrowLeft, CheckSquare, FileText, LayoutDashboard, Users } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useLanguage } from '../../context/LanguageContext';
import AppButton from '../../shared/components/ui/Button/AppButton';
import AppCard from '../../shared/components/ui/Card/AppCard';

const MeetingWorkflowLayout = ({ meeting, children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { t } = useLanguage();

  const steps = [
    { id: 'attendance', label: t('ATTENDANCE'), path: `/meetings/${id}/attendance`, icon: Users },
    { id: 'mom', label: t('MINUTES'), path: `/meetings/${id}/mom`, icon: FileText },
    { id: 'tasks', label: t('TASKS'), path: `/meetings/${id}/tasks`, icon: CheckSquare }
  ];

  const currentStepIndex = steps.findIndex((step) => location.pathname.includes(step.id));

  return (
    <div className="meeting-workflow animate-in">
      <div className="meeting-workflow__header">
        <div className="meeting-workflow__heading">
          <button
            onClick={() => navigate(`/meetings/${id}`)}
            className="meeting-workflow__back"
            aria-label={t('BACK_TO_MEETING')}
          >
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0">
            <h1 className="meeting-workflow__title">{meeting?.title || t('MEETING_SESSION')}</h1>
            <p className="meeting-workflow__subtitle">
              {t('COMPLETE_STEPS_FINALIZE')}
            </p>
          </div>
        </div>

        <AppButton
          variant="secondary"
          onClick={() => navigate('/dashboard/organizer')}
          className="meeting-workflow__exit"
        >
          <LayoutDashboard size={16} />
          <span>{t('EXIT_SESSION')}</span>
        </AppButton>
      </div>

      <div className="meeting-workflow__steps">
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isActive = index === currentStepIndex;

          return (
            <div
              key={step.id}
              className={`meeting-workflow__step ${
                isActive ? 'meeting-workflow__step--active' : isCompleted ? 'meeting-workflow__step--complete' : ''
              }`}
            >
              <div className="meeting-workflow__step-circle">
                <step.icon size={18} strokeWidth={isActive ? 3 : 2} />
              </div>
              <p className="meeting-workflow__step-label">{step.label}</p>
            </div>
          );
        })}
      </div>

      <AppCard className="meeting-workflow__body">{children}</AppCard>
    </div>
  );
};

export default MeetingWorkflowLayout;

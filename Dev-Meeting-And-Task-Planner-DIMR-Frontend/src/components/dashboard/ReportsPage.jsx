import React from 'react';
import { FileText, Sheet, BarChart, ShieldCheck, Clock, Download } from 'lucide-react';

import { useLanguage } from '../../context/LanguageContext';
import analyticsService from '../../services/analyticsService';
import AppButton from '../../shared/components/ui/Button/AppButton';
import AppCard from '../../shared/components/ui/Card/AppCard';
import AppPageHeader from '../../shared/components/ui/PageHeader/AppPageHeader';

const ReportCard = ({ id, title, description, icon: Icon, onExport }) => {
  const { t } = useLanguage();

  return (
    <AppCard className="reports-page__card">
      <div className="reports-page__card-head">
        <div className="reports-page__card-icon">
          <Icon size={16} />
        </div>
        <div>
          <h3 className="reports-page__card-title">{t(title)}</h3>
        </div>
      </div>

      <p className="reports-page__card-description">{t(description)}</p>

      <div className="reports-page__card-actions">
        <AppButton
          onClick={() => onExport(id, 'pdf')}
          className="reports-page__card-action reports-page__card-action--primary"
        >
          <FileText size={14} /> {t('Export PDF')}
        </AppButton>
        <AppButton
          variant="secondary"
          onClick={() => onExport(id, 'excel')}
          className="reports-page__card-action"
          title={t('Export Excel')}
        >
          <Sheet size={16} />
        </AppButton>
      </div>
    </AppCard>
  );
};

const ReportsPage = () => {
  const { t } = useLanguage();
  const reports = [
    {
      id: 'team-performance',
      title: 'Department Performance',
      description: 'Analysis of task completion rates and efficiency across all organizational units.',
      icon: BarChart
    },
    {
      id: 'dept-accountability',
      title: 'Task Status Report',
      description: 'Comprehensive list of all tasks, their current status, and assigned owners.',
      icon: ShieldCheck
    },
    {
      id: 'meeting-attendance',
      title: 'Attendance Records',
      description: 'Detailed logs of meeting participation, including arrival times and attendance status.',
      icon: Clock
    },
    {
      id: 'all-meeting-minutes',
      title: 'Minutes Registry',
      description: 'The master archive of all meetings, including status, organizers and key metadata.',
      icon: FileText
    },
    {
      id: 'overdue-task-audit',
      title: 'Overdue Task Audit',
      description: 'Identification of delayed tasks and bottlenecks requiring management attention.',
      icon: Download
    }
  ];

  const handleExport = async (reportId, format) => {
    try {
      await analyticsService.downloadReport(reportId, format);
    } catch (error) {
      console.error('Export failed', error);
    }
  };

  return (
    <div className="reports-page animate-in">
      <AppPageHeader
        title={t('Reports & Analytics')}
        description={t('Generate and download official reports for review.')}
      />

      <div className="reports-page__grid">
        {reports.map((report) => (
          <ReportCard key={report.id} {...report} onExport={handleExport} />
        ))}
      </div>
    </div>
  );
};

export default ReportsPage;

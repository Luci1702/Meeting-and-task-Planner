import React from 'react';

import { useLanguage } from '../../../../context/LanguageContext';

const getStatusVariant = (value) => {
  switch (value?.toUpperCase()) {
    case 'ACTIVE':
    case 'LOGIN':
      return 'success';
    case 'INACTIVE':
    case 'LOGOUT':
      return 'warning';
    case 'PLANNED':
    case 'PENDING':
    case 'TODO':
    case 'IN_PROGRESS':
    case 'SCHEDULED':
    case 'ONGOING':
      return 'primary';
    case 'CLOSED':
    case 'COMPLETED':
    case 'DONE':
      return 'success';
    case 'CANCELLED':
    case 'OVERDUE':
      return 'danger';
    default:
      return 'warning';
  }
};

const AppStatusBadge = ({ status, className = '' }) => {
  const { t } = useLanguage();
  const classes = ['app-badge', `app-badge-${getStatusVariant(status)}`, className].filter(Boolean).join(' ');

  return <span className={classes}>{t(status?.toUpperCase() || 'UNKNOWN')}</span>;
};

export default AppStatusBadge;

import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

import AppButton from '../Button/AppButton';
import AppCard from '../Card/AppCard';

const AppPageState = ({
  icon: Icon = AlertCircle,
  title,
  description,
  actionLabel,
  onAction,
  tone = 'neutral',
  compact = false,
  loading = false
}) => {
  const toneClass = ['neutral', 'warning', 'danger'].includes(tone) ? tone : 'neutral';

  return (
    <AppCard
      className={`app-page-state app-page-state--${toneClass} ${
        compact ? 'app-page-state--compact' : 'app-page-state--regular'
      }`}
    >
      <div className="app-page-state__icon">
        {loading ? <Loader2 size={32} className="app-page-state__spinner" /> : <Icon size={32} strokeWidth={2.5} />}
      </div>
      <h2 className="app-page-state__title">{title}</h2>
      <p className="app-page-state__description">{description}</p>
      {actionLabel && onAction ? (
        <AppButton onClick={onAction} className="app-page-state__action">
          {actionLabel}
        </AppButton>
      ) : null}
    </AppCard>
  );
};

export default AppPageState;

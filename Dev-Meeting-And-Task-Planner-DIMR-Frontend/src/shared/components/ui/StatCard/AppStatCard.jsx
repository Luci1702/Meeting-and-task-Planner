import React from 'react';

import { useLanguage } from '../../../../context/LanguageContext';
import AppCard from '../Card/AppCard';

const AppStatCard = ({
  label,
  value,
  description,
  icon: Icon,
  colorClass,
  valueClassName = '',
  className = '',
  onClick
}) => {
  const { t } = useLanguage();

  return (
    <AppCard 
      className={`app-stat-card ${className} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      {Icon ? (
        <div className={`app-stat-card__icon ${colorClass || 'text-primary'}`}>
          <Icon size={20} strokeWidth={2.5} />
        </div>
      ) : null}
      <div className="app-stat-card__body">
        <p className="app-stat-card__label">{t(label)}</p>
        <h3 className={`app-stat-card__value ${valueClassName}`.trim()}>{value}</h3>
        {description ? <p className="app-stat-card__description">{t(description)}</p> : null}
      </div>
    </AppCard>
  );
};

export default AppStatCard;

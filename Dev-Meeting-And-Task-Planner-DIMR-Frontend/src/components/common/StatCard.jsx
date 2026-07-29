import React from 'react';

import AppStatCard from '../../shared/components/ui/StatCard/AppStatCard';

const StatCard = ({ label, value, icon, colorClass, bgClass }) => {
  return <AppStatCard label={label} value={value} icon={icon} colorClass={colorClass} bgClass={bgClass} />;
};

export default StatCard;

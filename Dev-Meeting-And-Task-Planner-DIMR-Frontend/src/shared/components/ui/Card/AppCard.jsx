import React from 'react';

const AppCard = ({ as: Component = 'div', className = '', children, ...props }) => {
  const classes = ['app-card', className].filter(Boolean).join(' ');

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
};

export default AppCard;

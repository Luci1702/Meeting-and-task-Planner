import React from 'react';

const AppPageHeader = ({ title, description, actions = null, className = '' }) => {
  const classes = ['app-page-header', className].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      <div className="app-page-header__content">
        <h1 className="app-page-header__title">{title}</h1>
        {description ? <p className="app-page-header__description">{description}</p> : null}
      </div>
      {actions ? <div className="app-page-header__actions">{actions}</div> : null}
    </div>
  );
};

export default AppPageHeader;

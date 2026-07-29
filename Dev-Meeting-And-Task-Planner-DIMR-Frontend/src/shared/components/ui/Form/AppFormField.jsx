import React from 'react';

const AppFormField = ({ label, error, children, className = '' }) => {
  return (
    <div className={`app-form-field ${className} ${error ? 'app-form-field--error' : ''}`}>
      {label && <label className="app-form-field__label">{label}</label>}
      <div className="app-form-field__control">
        {children}
      </div>
      {error && <p className="app-form-field__error-msg">{error}</p>}
    </div>
  );
};

export default AppFormField;

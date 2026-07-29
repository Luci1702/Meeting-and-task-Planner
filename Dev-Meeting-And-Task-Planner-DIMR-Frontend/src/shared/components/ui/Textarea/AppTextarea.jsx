import React, { forwardRef } from 'react';

const AppTextarea = forwardRef(({ className = '', invalid = false, ...props }, ref) => {
  const classes = ['app-textarea', invalid ? 'app-input-invalid' : '', className].filter(Boolean).join(' ');

  return <textarea ref={ref} className={classes} {...props} />;
});

AppTextarea.displayName = 'AppTextarea';

export default AppTextarea;

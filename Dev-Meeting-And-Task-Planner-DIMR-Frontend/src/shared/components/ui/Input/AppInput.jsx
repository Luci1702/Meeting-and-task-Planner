import React, { forwardRef } from 'react';

const AppInput = forwardRef(({ className = '', invalid = false, ...props }, ref) => {
  const classes = ['app-input', invalid ? 'app-input-invalid' : '', className].filter(Boolean).join(' ');

  return <input ref={ref} className={classes} {...props} />;
});

AppInput.displayName = 'AppInput';

export default AppInput;

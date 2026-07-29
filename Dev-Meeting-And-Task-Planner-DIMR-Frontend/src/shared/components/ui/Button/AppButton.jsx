import React from 'react';

const AppButton = ({
  as: Component = 'button',
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}) => {
  const classes = ['app-btn', `app-btn-${variant}`, className].filter(Boolean).join(' ');

  return (
    <Component className={classes} type={Component === 'button' ? type : undefined} {...props}>
      {children}
    </Component>
  );
};

export default AppButton;

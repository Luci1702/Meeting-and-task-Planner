import React from 'react';

const AppLoader = ({ size = 24, className = '', center = false }) => {
  const loader = (
    <div className={`app-loader ${className}`}>
      <div className="app-loader__spinner" style={{ width: size, height: size }}></div>
    </div>
  );

  if (center) {
    return (
      <div className="d-flex align-items-center justify-content-center w-100 p-4">
        {loader}
      </div>
    );
  }

  return loader;
};

export default AppLoader;

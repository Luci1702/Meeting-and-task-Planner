import { toast } from 'react-toastify';

/**
 * Institutional Toast Service
 * Provides consistent notification feedback across the platform.
 */
const AppToast = {
  success: (message, title) => {
    toast.success(
      <div>
        {title && <div className="fw-bold">{title}</div>}
        <div className="small">{message}</div>
      </div>
    );
  },
  error: (message, title) => {
    toast.error(
      <div>
        {title && <div className="fw-bold">{title}</div>}
        <div className="small">{message}</div>
      </div>
    );
  },
  info: (message, title) => {
    toast.info(
      <div>
        {title && <div className="fw-bold">{title}</div>}
        <div className="small">{message}</div>
      </div>
    );
  },
  warning: (message, title) => {
    toast.warning(
      <div>
        {title && <div className="fw-bold">{title}</div>}
        <div className="small">{message}</div>
      </div>
    );
  }
};

export default AppToast;

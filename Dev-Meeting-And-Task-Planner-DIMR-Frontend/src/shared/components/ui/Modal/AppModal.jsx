import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import AppButton from '../Button/AppButton';

const AppModal = ({ 
  show, 
  onClose, 
  title, 
  subtitle, 
  children, 
  footer, 
  size = 'md',
  icon: Icon
}) => {
  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [show]);

  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className={`task-modal task-modal--${size}`} 
        onClick={e => e.stopPropagation()}
      >
        <div className="task-modal__header">
          <div className="task-modal__title-wrap">
            {Icon && (
              <div className="task-modal__icon-box">
                <Icon size={20} strokeWidth={3} />
              </div>
            )}
            <div>
              <h3 className="task-modal__title">{title}</h3>
              {subtitle && <p className="task-modal__subtitle">{subtitle}</p>}
            </div>
          </div>
          <button onClick={onClose} className="task-modal__close">
            <X size={20} strokeWidth={3} />
          </button>
        </div>
        
        <div className="task-modal__body custom-scrollbar">
          {children}
        </div>
        
        {footer && (
          <div className="task-modal__footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default AppModal;

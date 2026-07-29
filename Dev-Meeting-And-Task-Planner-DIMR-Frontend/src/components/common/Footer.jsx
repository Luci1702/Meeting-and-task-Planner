import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

const Footer = () => {
  const { t } = useLanguage();
  return (
    <footer className="app-footer">
      <div className="app-footer__inner">
        <div className="app-footer__content">
          <p className="app-footer__text">
            {t('COPYRIGHT', { year: new Date().getFullYear() })}
          </p>
          <span className="app-footer__divider" aria-hidden="true" />
          <p className="app-footer__text">
            {t('DEVELOPED_BY')} {' '}
            <a href="https://settribe.com/" target="_blank" rel="noreferrer" className="app-footer__link">
              SETTribe
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

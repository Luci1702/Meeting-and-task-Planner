import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User, 
  Mail, 
  Shield, 
  Building2, 
  Lock, 
  Settings,
  ChevronRight,
  UserCircle,
  Clock
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import AppButton from '../shared/components/ui/Button/AppButton';

const ProfilePage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const profileLoading = !user;

  if (profileLoading) {
    return (
      <div className="profile-page animate-pulse">
        <div className="profile-page__header">
          <div className="h-8 w-56 bg-slate-200" />
          <div className="mt-3 h-4 w-80 bg-slate-100" />
        </div>

        <div className="profile-page__grid">
          <div className="profile-page__sidebar">
             <div className="profile-card profile-card--sidebar">
                <div className="profile-avatar h-24 w-24 mx-auto bg-slate-200" />
                <div className="d-flex flex-column gap-2 mt-3">
                   <div className="h-6 w-36 bg-slate-200 mx-auto" />
                   <div className="h-3 w-20 bg-slate-100 mx-auto" />
                </div>
                <div className="profile-id-box">
                   <div className="h-3 w-20 bg-slate-100 mx-auto mb-2" />
                   <div className="h-4 w-24 bg-slate-200 mx-auto" />
                </div>
             </div>

             <div className="profile-card profile-card--security">
                <div className="h-4 w-28 bg-white/10 mb-3" />
                <div className="h-12 w-full bg-white/10" />
             </div>
          </div>

          <div className="profile-page__main">
             <div className="profile-card profile-card--main">
                <div className="profile-section">
                   <div className="h-4 w-40 bg-slate-200 mb-4" />
                   <div className="profile-info-grid">
                      {Array.from({ length: 4 }, (_, index) => (
                        <div key={index} className="profile-info-item">
                          <div className="h-3 w-24 bg-slate-100 mb-2" />
                          <div className="h-12 w-full bg-slate-50 border border-slate-100" />
                        </div>
                      ))}
                   </div>
                </div>

                <div className="profile-section mt-5 pt-4">
                   <div className="h-4 w-36 bg-slate-200 mb-4" />
                   <div className="profile-action-list">
                      <div className="w-full h-14 border border-slate-100 bg-slate-50" />
                      <div className="w-full h-14 border border-slate-100 bg-slate-50" />
                   </div>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-page__header">
        <h1 className="profile-page__title">{t('PERSONNEL_PROFILE')}</h1>
        <p className="profile-page__subtitle">{t('MANAGE_CREDENTIALS')}</p>
      </div>

      <div className="profile-page__grid">
        {/* Left: Avatar & Quick Info */}
        <div className="profile-page__sidebar">
           <div className="profile-card profile-card--sidebar">
              <div className="profile-avatar">
                 {user?.name?.charAt(0) || 'U'}
              </div>
              <div>
                 <h2 className="profile-name">{user?.name || 'User Name'}</h2>
                 <p className="profile-role">{t(user?.role || '').replace('ROLE_', '')}</p>
              </div>
              <div className="profile-id-box">
                 <p className="profile-id-label">{t('EMPLOYEE_ID')}</p>
                 <p className="profile-id-value">#EMP-{user?.id || '000'}</p>
              </div>
           </div>

           <div className="profile-card profile-card--security">
              <div className="profile-security-header">
                 <Shield size={18} />
                 <h3 className="profile-security-title">{t('SECURITY_STATUS')}</h3>
              </div>
              <p className="profile-security-text">{t('SECURITY_DESC')}</p>
           </div>
        </div>

        {/* Right: Detailed Info & Actions */}
        <div className="profile-page__main">
           <div className="profile-card profile-card--main">
              <div className="profile-section">
                 <div className="profile-section-header">
                    <UserCircle size={18} className="text-primary" />
                    <h3 className="profile-section-title">{t('OFFICIAL_ID')}</h3>
                 </div>
                 
                 <div className="profile-info-grid">
                    <div className="profile-info-item">
                       <label className="profile-info-label">
                          <User size={12} /> {t('FULL_NAME')}
                       </label>
                       <p className="profile-info-value">{user?.name}</p>
                    </div>
                    <div className="profile-info-item">
                       <label className="profile-info-label">
                          <Mail size={12} /> {t('EMAIL_ADDRESS')}
                       </label>
                       <p className="profile-info-value">{user?.email || t('NA')}</p>
                    </div>
                    <div className="profile-info-item">
                       <label className="profile-info-label">
                          <Building2 size={12} /> {t('UNIT_DEPT')}
                       </label>
                       <p className="profile-info-value">{t((user?.department || 'OPERATIONS').toUpperCase())}</p>
                    </div>
                    <div className="profile-info-item">
                       <label className="profile-info-label">
                          <Shield size={12} /> {t('SYSTEM_PERMISSIONS')}
                       </label>
                       <p className="profile-info-value">{t(user?.role || '')}</p>
                    </div>
                    {user?.lastLoginAt && (
                      <div className="profile-info-item">
                         <label className="profile-info-label">
                            <Clock size={12} /> {t('LAST_ACCESS')}
                         </label>
                         <p className="profile-info-value">
                            {new Date(user.lastLoginAt).toLocaleString(undefined, {
                               dateStyle: 'medium',
                               timeStyle: 'short'
                            })}
                         </p>
                      </div>
                    )}
                 </div>
              </div>

              <div className="profile-section mt-5 pt-4 border-top">
                 <div className="profile-section-header">
                    <Settings size={18} className="text-muted" />
                    <h3 className="profile-section-title">{t('ACCOUNT_MANAGEMENT')}</h3>
                 </div>
                 
                 <div className="profile-action-list">
                    <AppButton variant="none" className="profile-action-btn">
                       <div className="profile-action-left">
                          <div className="profile-action-icon-box">
                             <Lock size={16} />
                          </div>
                          <span className="profile-action-text">{t('CHANGE_PASSWORD')}</span>
                       </div>
                       <ChevronRight size={16} className="text-muted" />
                    </AppButton>
                    
                    <AppButton variant="none" className="profile-action-btn">
                       <div className="profile-action-left">
                          <div className="profile-action-icon-box">
                             <Settings size={16} />
                          </div>
                          <span className="profile-action-text">{t('NOTIF_PREFS')}</span>
                       </div>
                       <ChevronRight size={16} className="text-muted" />
                    </AppButton>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Lock, User, Loader2, ArrowRight, AlertCircle, Languages } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import GovPlannerLogo from '../components/common/GovPlannerLogo';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppInput from '../shared/components/ui/Input/AppInput';
import AppSelect from '../shared/components/ui/Select/AppSelect';
import AppCard from '../shared/components/ui/Card/AppCard';

const LoginPage = () => {
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const { login } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  // Define validation schema with Zod
  const loginSchema = z.object({
    email: z.string()
      // .min(1, { message: t('Email is required') })
      // .email({ message: t('Please enter a valid email address') })
      .transform(val => val.toLowerCase().trim()),
    password: z.string(), // .min(1, { message: t('Password is required') }),
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const { user } = useAuth();

  // Redirect if user is already logged in
  useEffect(() => {
    if (user) {
      const role = user.role?.toString().toUpperCase();
      const defaultRoute =
        role === 'ROLE_COLLECTOR' || role === 'COLLECTOR'
          ? '/dashboard/collector'
          : role === 'ROLE_ORGANIZER' || role === 'ORGANIZER'
            ? '/dashboard/organizer'
            : role === 'ROLE_EMPLOYEE' || role === 'EMPLOYEE'
              ? '/dashboard/employee'
              : '/profile';
      
      navigate(defaultRoute, { replace: true });
    }
  }, [user, navigate]);

  // Reset form on mount to ensure empty fields on refresh
  useEffect(() => {
    reset({
      email: '',
      password: '',
    });
  }, [reset]);

  const onSubmit = async (data) => {
    setLoading(true);
    setServerError('');
    try {
      const normalizedEmail = data.email.trim().toLowerCase();
      const result = await login(normalizedEmail, data.password);
      if (result.success) {
        const role = result.user?.role?.toString().toUpperCase();

        const defaultRoute =
          role === 'ROLE_COLLECTOR' || role === 'COLLECTOR'
            ? '/dashboard/collector'
            : role === 'ROLE_ORGANIZER' || role === 'ORGANIZER'
              ? '/dashboard/organizer'
              : role === 'ROLE_EMPLOYEE' || role === 'EMPLOYEE'
                ? '/dashboard/employee'
                : '/profile';

        navigate(defaultRoute, { replace: true });
      } else {
        if (result.errors) {
          Object.keys(result.errors).forEach((key) => {
            setError(key, { type: 'manual', message: t(result.errors[key]) });
          });
        }
        setServerError(t(result.message) || t('INVALID_CREDENTIALS'));
      }
    } catch (err) {
      setServerError(t('SYSTEM_FAILURE'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Language Switcher Overlay */}
      <div className="login-page__lang-switcher">
        <div className="login-page__lang-switcher-inner">
          <Languages size={14} className="login-page__lang-icon" />
          <AppSelect
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="login-page__lang-select"
          >
            {languages.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </AppSelect>
        </div>
      </div>

      {/* Left Side: Modern Branding */}
      <div className="login-page__branding">
        <div className="login-page__branding-overlay"></div>

        <div className="login-page__branding-content">
          <div className="login-page__logo-wrap">
            <GovPlannerLogo
              white
              centered={false}
              stacked={false}
              gapClassName="gap-4"
              imageWrapperClassName="d-inline-flex align-items-center justify-content-center login-page__logo-circle-wrapper"
              emblemClassName="w-full h-full object-contain p-2"
              invertImage={false}
              textClassName="text-start"
              titleClassName="text-2xl login-page__district-title"
              subtitleClassName="text-lg uppercase tracking-wider"
            />
          </div>

          <div className="login-page__branding-text">
            <h2 className="login-page__branding-title">
              {t('LOGIN_TITLE')}
            </h2>
            <div className="login-page__branding-divider"></div>
            <p className="login-page__branding-desc">
              {t('LOGIN_DESC')}
            </p>

            <div className="login-page__branding-stats">
              <div className="login-page__stat-item">
                <p className="login-page__stat-value">100%</p>
                <p className="login-page__stat-label">{t('COMPLIANCE_NOTICE')}</p>
              </div>
              <div className="login-page__stat-item">
                <p className="login-page__stat-value">{t('SECURE')}</p>
                <p className="login-page__stat-label">{t('AUTHORIZED_ONLY')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Clean Login Form */}
      <div className="login-page__form-side">
        <div className="login-page__form-container">
          {/* Mobile Logo Only */}
          <div className="login-page__mobile-logo">
            <GovPlannerLogo
              centered={true}
              stacked={true}
              gapClassName="gap-3"
              imageWrapperClassName="d-inline-flex align-items-center justify-content-center login-page__logo-circle-wrapper"
              emblemClassName="w-full h-full object-contain p-2"
              invertImage={false}
              textClassName="text-center"
              titleClassName="text-xl login-page__district-title"
              subtitleClassName="text-xs uppercase tracking-wide"
            />
          </div>

          <AppCard className="py-5 px-4 py-md-6 px-md-5 login-page__form-card">
            <div className="login-page__form-header">
              <h2 className="login-page__title">{t('SIGN_IN')}</h2>
              <p className="login-page__subtitle">{t('SIGN_IN_SUB')}</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="login-page__form">
              <div className="login-page__field">
                <label className="login-page__label">{t('EMAIL_ADDRESS')}</label>
                <div className="login-page__input-wrap">
                  <AppInput
                    type="email"
                    {...register('email', {
                      onChange: (event) => {
                        event.target.value = event.target.value.toLowerCase();
                      }
                    })}
                    placeholder={t('OFFICIAL_EMAIL')}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck="false"
                    invalid={Boolean(errors.email)}
                    className="login-page__input"
                    style={{ textTransform: 'lowercase' }}
                  />
                  <User size={16} className="login-page__input-icon" />
                </div>
                {errors.email && <p className="text-xs font-medium text-danger mt-1">{errors.email.message}</p>}
              </div>

              <div className="login-page__field">
                <label className="login-page__label">{t('PASSWORD')}</label>
                <div className="login-page__input-wrap">
                  <AppInput
                    type="password"
                    {...register('password')}
                    placeholder="••••••••••"
                    invalid={Boolean(errors.password)}
                    className="login-page__input"
                  />
                  <Lock size={16} className="login-page__input-icon" />
                </div>
                {errors.password && <p className="text-xs font-medium text-danger mt-1">{errors.password.message}</p>}
              </div>

              {serverError && (
                <div className="login-page__error-alert">
                  <AlertCircle size={16} className="text-danger shrink-0" />
                  <p className="login-page__error-text">{serverError}</p>
                </div>
              )}

              <AppButton
                type="submit"
                disabled={loading}
                className="login-page__submit-btn"
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin d-block mx-auto" />
                ) : (
                  <span className="d-flex align-items-center justify-content-center gap-2">
                    {t('LOGIN')} <ArrowRight size={16} />
                  </span>
                )}
              </AppButton>
            </form>
          </AppCard>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

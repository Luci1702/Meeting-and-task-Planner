import React from 'react';
import { Users, UserCheck, UserX, Clock, Activity, Target } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const AttendanceSummary = ({ attendance = [] }) => {
  const { t } = useLanguage();
  const total = attendance.length;
  const present = attendance.filter(a => a.status === 'PRESENT').length;
  const absent = attendance.filter(a => a.status === 'ABSENT').length;
  const rate = total > 0 ? Math.round((present / total) * 100) : 0;

  const CircularProgress = ({ percentage }) => {
    const r = 32, c = 2 * Math.PI * r, offset = c - (percentage / 100) * c;
    return (
      <div className="attendance-summary__progress-wrap">
        <svg className="attendance-summary__progress-svg">
           <circle cx="40" cy="40" r={r} stroke="#F1F4F8" strokeWidth="8" fill="none" opacity="0.35" />
           <circle cx="40" cy="40" r={r} stroke="#002D62" strokeWidth="8" fill="none" strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-1000" />
        </svg>
        <span className="attendance-summary__progress-text">{percentage}%</span>
      </div>
    );
  };

  return (
    <div className="attendance-summary">
      <div className="attendance-summary__grid">
        {[
          { label: t('Authorized Delegates'), value: total, icon: Users, color: 'text-dark', bg: 'bg-white' },
          { label: t('Verified Present'), value: present, icon: UserCheck, color: 'text-primary', bg: 'bg-light' },
          { label: t('Absent/Authorized'), value: absent, icon: UserX, color: 'text-primary', bg: 'bg-light' },
        ].map((m, i) => (
          <div key={i} className="attendance-summary__stat-card">
            <div className="attendance-summary__stat-info">
               <p className="attendance-summary__stat-label">{m.label}</p>
               <p className="attendance-summary__stat-value">{m.value}</p>
            </div>
            <div className={`attendance-summary__stat-icon-box ${m.bg} ${m.color}`}>
                <m.icon size={18} strokeWidth={2.5} />
            </div>
          </div>
        ))}
        <div className="attendance-summary__progress-card">
            <CircularProgress percentage={rate} />
            <div className="attendance-summary__progress-info">
               <p className="attendance-summary__progress-label">{t('Participation')}</p>
               <p className="attendance-summary__progress-desc">{t('Quorum')} <br />{t('Efficiency')}</p>
            </div>
        </div>
      </div>

      <div className="attendance-summary__log-card">
        <div className="attendance-summary__log-header">
           <div className="attendance-summary__log-title-wrap">
              <p className="attendance-summary__log-eyebrow">{t('Verifiable Audit')}</p>
              <h3 className="attendance-summary__log-title">{t('Staff Attendance Log')}</h3>
           </div>
           <Activity size={18} className="text-slate-200" />
        </div>
        <div className="attendance-summary__log-table-wrap">
          <table className="attendance-summary__log-table">
            <thead>
              <tr>
                <th>{t('Delegate Profile')}</th>
                <th>{t('Regional Designation')}</th>
                <th>{t('Temporal Log')}</th>
                <th className="text-end">{t('Protocol Status')}</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map(item => (
                <tr key={item.userId}>
                  <td>
                     <div className="attendance-summary__log-user">
                        <div className="attendance-summary__log-avatar">
                           {item.userName.charAt(0)}
                        </div>
                        <span className="attendance-summary__log-name">{item.userName}</span>
                     </div>
                  </td>
                  <td>
                     <span className="attendance-summary__log-dept">{t(item.department)}</span>
                  </td>
                  <td>
                     <div className="attendance-summary__log-time">
                        <Clock size={12} /> {item.arrivalTime || '---:---'}
                     </div>
                  </td>
                  <td className="text-end">
                     <span className={`badge ${item.status === 'PRESENT' ? 'bg-success' : item.status === 'ABSENT' ? 'bg-danger' : 'bg-secondary'}`}>{t(item.status)}</span>
                  </td>
                </tr>
              ))}
              {attendance.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-5 text-center">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{t('Empty Audit Trail')}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="attendance-summary__log-footer">
           <p className="attendance-summary__log-certified"><Target size={10} /> {t('Certified Digital Record: Participation Audit Complete')}</p>
        </div>
      </div>
    </div>
  );
};

export default AttendanceSummary;


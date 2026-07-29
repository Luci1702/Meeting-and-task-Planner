import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Users, Info, Loader2, AlertCircle } from 'lucide-react';
import { getAttendance } from '../services/attendanceService';
import { useAuth } from '../context/AuthContext';
import AttendanceManager from './Attendance/AttendanceManager';
import AttendanceSummary from './Attendance/AttendanceSummary';

const MeetingDetailPage = () => {
  const { meetingId } = useParams();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('attendance');
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const isOrganizer = user?.role === 'ROLE_ORGANIZER' || user?.role === 'ORGANIZER';

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getAttendance(meetingId);
        setAttendanceData(data);
      } catch (err) {
        console.error('Attendance fetch error:', err);
        setError('Failed to load real-time attendance records. Please check your connection.');
      } finally {
        setLoading(false);
      }
    };

    if (meetingId) {
      fetchAttendance();
    }
  }, [meetingId]);

  if (loading) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center min-vh-50 text-secondary">
        <Loader2 className="w-8 h-8 animate-spin mb-2" />
        <p>Loading meeting details...</p>
      </div>
    );
  }

  return (
    <div className="container-xl py-4 py-md-5">
      {/* Page Header */}
      <div className="d-flex flex-column md-row align-items-md-end justify-content-between gap-4 border-bottom pb-4 mb-4">
        <div>
          <h1 className="h2 fw-bold text-dark mb-1">Meeting Details</h1>
          <p className="text-secondary mb-0">Manage and track your meeting's progress</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="d-flex align-items-center gap-1 bg-light p-1 rounded-0 w-fit">
        <button
          onClick={() => setActiveTab('details')}
          className={`btn btn-sm d-flex align-items-center gap-2 px-4 py-2 rounded-0 fw-semibold transition-all ${
            activeTab === 'details' 
              ? 'bg-white text-primary shadow-sm border' 
              : 'text-secondary border-transparent'
          }`}
        >
          <Info className="w-4 h-4" />
          General Info
        </button>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`btn btn-sm d-flex align-items-center gap-2 px-4 py-2 rounded-0 fw-semibold transition-all ${
            activeTab === 'attendance' 
              ? 'bg-white text-primary shadow-sm border' 
              : 'text-secondary border-transparent'
          }`}
        >
          <Users className="w-4 h-4" />
          Attendance
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-4">
        {activeTab === 'details' && (
          <div className="app-card p-5 text-center py-5">
            <Info className="w-12 h-12 text-secondary opacity-25 mx-auto mb-4" />
            <h3 className="h5 fw-bold text-dark">Meeting Info</h3>
            <p className="text-secondary mw-xs mx-auto mt-2">
              This section contains the meeting title, description, and schedule details.
            </p>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="animate-in">
            {error && (
              <div className="mb-4 p-3 bg-light border border-info-subtle rounded-0 d-flex align-items-center gap-3 text-primary small">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
              </div>
            )}
            
            {isOrganizer ? (
              <AttendanceManager 
                meetingId={meetingId} 
                initialAttendance={attendanceData} 
              />
            ) : (
              <AttendanceSummary 
                attendance={attendanceData} 
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MeetingDetailPage;

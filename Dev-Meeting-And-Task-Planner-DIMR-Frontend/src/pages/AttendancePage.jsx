import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AttendanceManager from '../components/Attendance/AttendanceManager';
import meetingService from '../services/meetingService';
import { getAttendance } from '../services/attendanceService';
import MeetingWorkflowLayout from '../components/common/MeetingWorkflowLayout';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const mergeAttendanceWithAttendees = (meetingData, attendanceData = []) => {
  const attendees = Array.isArray(meetingData?.attendees) ? meetingData.attendees : [];
  const attendanceList = Array.isArray(attendanceData) ? attendanceData : [];

  if (attendees.length === 0) {
    return attendanceList;
  }

  const attendanceByUserId = new Map(
    attendanceList
      .filter((record) => record?.userId != null)
      .map((record) => [record.userId, record])
  );

  const attendeeIds = new Set();
  const mergedAttendance = attendees.map((attendee) => {
    attendeeIds.add(attendee.id);

    return attendanceByUserId.get(attendee.id) || {
      userId: attendee.id,
      userName: attendee.name,
      department: attendee.department || 'N/A',
      status: 'UNMARKED',
      arrivalTime: ''
    };
  });

  const extraRecords = attendanceList.filter((record) => !attendeeIds.has(record.userId));
  return [...mergedAttendance, ...extraRecords];
};

const AttendancePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [meeting, setMeeting] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meetingData, attendanceData] = await Promise.all([
          meetingService.getMeetingById(id),
          getAttendance(id)
        ]);
        
        setMeeting(meetingData);
        setAttendance(mergeAttendanceWithAttendees(meetingData, attendanceData));
      } catch (error) {
        console.error("Failed to fetch data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, t]);

  if (loading) return (
    <div className="d-flex align-items-center justify-content-center min-vh-60">
      <Loader2 className="w-10 h-10 text-primary-light animate-spin" />
    </div>
  );

  return (
    <MeetingWorkflowLayout meeting={meeting}>
      <AttendanceManager 
        meetingId={id} 
        initialAttendance={attendance} 
        onNext={() => navigate(`/meetings/${id}/mom`)}
      />
    </MeetingWorkflowLayout>
  );
};

export default AttendancePage;


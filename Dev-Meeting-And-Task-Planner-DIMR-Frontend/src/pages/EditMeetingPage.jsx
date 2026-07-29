import React, { useEffect, useState } from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import MeetingForm from '../components/MeetingForm';
import { useNotifications } from '../context/NotificationContext';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppCard from '../shared/components/ui/Card/AppCard';
import AppPageHeader from '../shared/components/ui/PageHeader/AppPageHeader';
import { getMeetingById, getUserList, updateMeeting } from '../services/meetingService';

const EditMeetingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useNotifications();
  const [meetingData, setMeetingData] = useState(null);
  const [userList, setUserList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meetingRes, usersRes] = await Promise.all([getMeetingById(id), getUserList()]);
        if (meetingRes.status === 'COMPLETED') {
          navigate('/meetings');
          return;
        }
        setMeetingData({
          ...meetingRes,
          attendeeIds: meetingRes.attendees ? meetingRes.attendees.map((attendee) => attendee.id) : []
        });
        setUserList(usersRes);
      } catch (error) {
        navigate('/meetings');
      } finally {
        setFetching(false);
      }
    };

    fetchData();
  }, [id, navigate]);

  const handleFormSubmit = async (formData) => {
    setLoading(true);
    try {
      await updateMeeting(id, formData);
      navigate('/meetings');
    } catch (error) {
      console.error('Failed to update meeting', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error';
      notify({
        type: 'error',
        title: 'Meeting update was rejected',
        message: errorMessage
      });
      throw error; // Rethrow to let the form handle it as well
    } finally { 
      setLoading(false); 
    }  };

  return (
    <div className="meeting-edit-page animate-in">
      <AppPageHeader
        title="Update Record"
        description="Registry Modification"
        actions={
          <AppButton variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={14} strokeWidth={2.5} />
            <span>Return</span>
          </AppButton>
        }
      />

      {fetching ? (
        <AppCard className="meeting-edit-page__loading">
          <div className="meeting-edit-page__spinner" />
          <p className="meeting-edit-page__loading-text">Loading authorized data...</p>
        </AppCard>
      ) : (
        <div className="meeting-edit-page__form-wrap">
          <div className="meeting-edit-page__badge">
            <Shield size={20} className="animate-pulse" />
          </div>
          <MeetingForm
            initialData={meetingData}
            onSubmit={handleFormSubmit}
            userList={userList}
            loading={loading}
          />
        </div>
      )}
    </div>
  );
};

export default EditMeetingPage;

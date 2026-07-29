import apiClient from './apiClient';

export const getComplianceRanking = async () => {
  const response = await apiClient.get('/compliance/ranking');
  return response.data;
};

export const getStagnantTasks = async () => {
  const response = await apiClient.get('/compliance/stagnant');
  return response.data;
};

export const getReworkHotspots = async () => {
  const response = await apiClient.get('/compliance/rework-hotspots');
  return response.data;
};

const complianceService = {
  getComplianceRanking,
  getStagnantTasks,
  getReworkHotspots
};

export default complianceService;

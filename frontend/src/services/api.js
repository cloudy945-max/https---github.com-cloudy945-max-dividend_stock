import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const initPortfolio = async (holdings) => {
  const response = await api.post('/portfolio/init', holdings);
  return response.data;
};

export const getPortfolioStats = async () => {
  const response = await api.get('/portfolio/stats');
  return response.data;
};

export const getHoldings = async () => {
  const response = await api.get('/holdings');
  return response.data;
};

export const getHolding = async (stockCode) => {
  const response = await api.get(`/holdings/${stockCode}`);
  return response.data;
};

export const updateHolding = async (stockCode, data) => {
  const response = await api.put(`/holdings/${stockCode}`, data);
  return response.data;
};

export const addTransaction = async (transaction) => {
  const response = await api.post('/transactions', transaction);
  return response.data;
};

export const getTransactions = async () => {
  const response = await api.get('/transactions');
  return response.data;
};

export const calculateMonthlyOperation = async () => {
  const response = await api.get('/monthly-operation/calculate');
  return response.data;
};

export const executeMonthlyOperation = async () => {
  const response = await api.post('/monthly-operation/execute');
  return response.data;
};

export const getMonthlyOperations = async () => {
  const response = await api.get('/monthly-operations');
  return response.data;
};

export const getFilterStatus = async () => {
  const response = await api.get('/filter-status');
  return response.data;
};

export const getSingleFilterStatus = async (stockCode) => {
  const response = await api.get(`/filter-status/${stockCode}`);
  return response.data;
};

export const getFilterTriggers = async () => {
  const response = await api.get('/filter-triggers');
  return response.data;
};

export const addFilterTrigger = async (triggerData) => {
  const response = await api.post('/filter-triggers', triggerData);
  return response.data;
};

export const getTargetWeights = async () => {
  const response = await api.get('/target-weights');
  return response.data;
};

export const healthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;

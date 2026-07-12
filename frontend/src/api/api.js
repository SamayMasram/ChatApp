import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 8000,
});

// Automatically inject Authorization token if available in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('chat-app-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Normalizes axios errors into plain messages so components
// don't need to know about axios's error shape.
const unwrap = async (promise) => {
  try {
    const res = await promise;
    return res.data.data;
  } catch (err) {
    const message =
      err.response?.data?.message || err.message || 'Something went wrong. Please try again.';
    throw new Error(message);
  }
};

export const loginRequest = (username, password) => 
  unwrap(api.post('/auth/login', { username, password }));

export const registerRequest = (username, password, tagname) =>
  unwrap(api.post('/auth/register', { username, password, tagname }));

export const fetchMessages = (params = {}) => unwrap(api.get('/messages', { params }));

export const sendMessageRequest = (recipientTag, text) =>
  unwrap(api.post('/messages', { recipientTag, text }));

export const fetchChats = () => unwrap(api.get('/users/chats'));

export const addContactRequest = (tagname) => unwrap(api.post('/users/contacts', { tagname }));

export default api;

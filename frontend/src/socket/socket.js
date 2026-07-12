import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// autoConnect is false so we only open the socket once a user has
// "logged in" with a username, avoiding anonymous connections.
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
});

export const connectSocket = (username) => {
  const token = localStorage.getItem('chat-app-token');
  socket.auth = { token };

  if (!socket.connected) {
    socket.connect();
  }
  socket.emit('user:join', username);
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};

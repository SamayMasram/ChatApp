import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';
import Signup from './components/Signup';
import ChatWindow from './components/ChatWindow';
import './styles/index.css';

function Gate() {
  const { username } = useAuth();
  const [isLoginView, setIsLoginView] = useState(true);

  if (username) {
    return <ChatWindow />;
  }

  return isLoginView ? (
    <Login onSwitchToSignup={() => setIsLoginView(false)} />
  ) : (
    <Signup onSwitchToLogin={() => setIsLoginView(true)} />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}

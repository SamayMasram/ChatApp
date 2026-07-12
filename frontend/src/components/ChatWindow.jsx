import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { socket, connectSocket } from '../socket/socket';
import { fetchMessages, sendMessageRequest, fetchChats } from '../api/api';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import UserList from './UserList';
import TypingIndicator from './TypingIndicator';

export default function ChatWindow() {
  const { username, tagname, logout } = useAuth();
  
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [loadError, setLoadError] = useState('');
  const [banner, setBanner] = useState('');

  // Dual Theme State
  const [theme, setTheme] = useState(() => localStorage.getItem('chat-theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chat-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // ---- load chat conversations list --------------------------
  const loadChatsList = useCallback(async (selectTag = null) => {
    try {
      const data = await fetchChats();
      setChats(data);
      if (data.length > 0) {
        if (!activeChat) {
          // Default to first chat
          setActiveChat(data[0]);
        } else if (selectTag) {
          const found = data.find(c => c.tagname === selectTag);
          if (found) setActiveChat(found);
        } else {
          // Keep active chat but update its details if they changed
          const updated = data.find(c => c.tagname === activeChat.tagname);
          if (updated) setActiveChat(updated);
        }
      }
    } catch (err) {
      setLoadError('Failed to load chats: ' + err.message);
    }
  }, [activeChat]);

  // Load chats list on mount
  useEffect(() => {
    loadChatsList();
  }, []);

  // ---- load message history when activeChat changes -----------
  useEffect(() => {
    if (!activeChat) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoadError('');
        const history = await fetchMessages({ chatWith: activeChat.tagname, limit: 50 });
        if (!cancelled) setMessages(history);
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeChat]);

  // ---- socket lifecycle -------------------------------------------------
  useEffect(() => {
    if (!socket.connected) connectSocket(username);

    const handleConnect = () => {
      setIsConnected(true);
      setBanner('');
      socket.emit('user:join');
    };
    const handleDisconnect = () => {
      setIsConnected(false);
      setBanner('Connection lost — trying to reconnect…');
    };
    const handleNewMessage = (message) => {
      // If message is in the current conversation, append it
      if (activeChat && 
          ((message.senderTag === tagname && message.recipientTag === activeChat.tagname) || 
           (message.senderTag === activeChat.tagname && message.recipientTag === tagname))) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
      }
      // Refresh chats list to update sidebar message previews
      loadChatsList();
    };
    const handlePresence = ({ onlineUsers: users }) => setOnlineUsers(users);
    const handleTyping = ({ tagname: who, isTyping }) => {
      if (!activeChat || who !== activeChat.tagname) return; // ignore typing from other chats
      setTypingUsers((prev) => {
        if (who === tagname) return prev;
        if (isTyping) return prev.includes(who) ? prev : [...prev, who];
        return prev.filter((u) => u !== who);
      });
    };
    const handleStatus = ({ messageId, status, readBy }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, status, readBy } : m))
      );
      // Refresh chats list to update sidebar delivery status ticks
      loadChatsList();
    };
    const handleSocketError = ({ message }) => setBanner(message);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('message:new', handleNewMessage);
    socket.on('presence:update', handlePresence);
    socket.on('typing:update', handleTyping);
    socket.on('message:status', handleStatus);
    socket.on('error:socket', handleSocketError);

    // Join manually if already connected
    if (socket.connected) {
      socket.emit('user:join');
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('message:new', handleNewMessage);
      socket.off('presence:update', handlePresence);
      socket.off('typing:update', handleTyping);
      socket.off('message:status', handleStatus);
      socket.off('error:socket', handleSocketError);
    };
  }, [tagname, activeChat, loadChatsList]);

  // ---- sending ------------------------------------------------------------
  const handleSend = useCallback(
    async (text) => {
      if (!activeChat) return;

      if (socket.connected) {
        socket.emit('message:send', { recipientTag: activeChat.tagname, text }, (response) => {
          if (!response?.success) {
            setBanner(response?.message || 'Message failed to send');
          }
        });
        return;
      }

      // Fallback to REST if the socket is temporarily down
      try {
        const message = await sendMessageRequest(activeChat.tagname, text);
        setMessages((prev) => [...prev, message]);
        loadChatsList();
      } catch (err) {
        setBanner(err.message);
      }
    },
    [activeChat, loadChatsList]
  );

  // ---- read receipts --------------------------------------------------
  const handleVisibleUnread = useCallback((unreadMessages) => {
    unreadMessages.forEach((m) => {
      socket.emit('message:read', { messageId: m._id });
    });
  }, []);

  const handleContactAdded = (newContactTag) => {
    loadChatsList(newContactTag);
  };

  return (
    <div className="chat-shell">
      <UserList 
        chats={chats}
        activeChat={activeChat}
        onSelectChat={setActiveChat}
        onContactAdded={handleContactAdded}
        currentUserTag={tagname}
        onlineUsers={onlineUsers}
      />

      <main className="chat-main">
        {activeChat ? (
          <>
            <header className="chat-header">
              <div>
                <h2 className="chat-header-title">{activeChat.username}</h2>
                <p className="chat-header-subtitle">
                  <span 
                    className={`status-dot ${
                      onlineUsers.includes(activeChat.tagname) ? 'status-dot--live' : 'status-dot--down'
                    }`} 
                  />
                  {onlineUsers.includes(activeChat.tagname) ? 'Online' : 'Offline'}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button className="theme-toggle-button" onClick={toggleTheme}>
                  {theme === 'dark' ? '☀️' : '🌙'}
                </button>
                <button className="logout-button" onClick={logout}>
                  Log out
                </button>
              </div>
            </header>

            {banner && <div className="chat-banner">{banner}</div>}
            {loadError && <div className="chat-banner chat-banner--error">{loadError}</div>}

            <MessageList
              messages={messages}
              currentUserTag={tagname}
              onVisibleUnread={handleVisibleUnread}
            />

            <TypingIndicator typingUsers={typingUsers.map(t => {
              const chat = chats.find(c => c.tagname === t);
              return chat ? chat.username : t;
            })} />
            
            <MessageInput 
              onSend={handleSend} 
              disabled={activeChat.tagname === 'lobby' && tagname !== 'admin'} 
              recipientTag={activeChat.tagname}
            />
          </>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: 'var(--ink-soft)',
            padding: '40px',
            textAlign: 'center',
            position: 'relative'
          }}>
            <div style={{ position: 'absolute', top: '24px', right: '24px', display: 'flex', gap: '12px' }}>
              <button className="theme-toggle-button" onClick={toggleTheme} style={{ marginRight: 0 }}>
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>
            </div>
            <div className="login-mark" aria-hidden="true" style={{ marginBottom: '24px' }}>
              <span className="login-mark-dot" />
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', margin: '0 0 8px' }}>
              Welcome to ChatLogs
            </h2>
            <p style={{ maxWidth: '320px', fontSize: '14px', margin: 0 }}>
              Search and add a contact by their unique tagname on the left sidebar to start chatting.
            </p>
            <button className="logout-button" onClick={logout} style={{ marginTop: '30px' }}>
              Log out
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

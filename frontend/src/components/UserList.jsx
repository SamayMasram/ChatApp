import { useState } from 'react';
import { addContactRequest } from '../api/api';

const formatMessageTime = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  const today = new Date();
  
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

export default function UserList({ 
  chats = [], 
  activeChat = null, 
  onSelectChat, 
  onContactAdded, 
  currentUserTag,
  onlineUsers = [] 
}) {
  const [tagToSearch, setTagToSearch] = useState('');
  const [searchError, setSearchError] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAddContact = async (e) => {
    e.preventDefault();
    setSearchError('');

    const cleanTag = tagToSearch.trim().toLowerCase().replace(/^@/, '');
    if (!cleanTag) return;

    if (cleanTag === currentUserTag) {
      setSearchError('You cannot add yourself');
      return;
    }

    if (cleanTag === 'lobby') {
      setSearchError('Notice is already available');
      return;
    }

    setIsAdding(true);
    try {
      await addContactRequest(cleanTag);
      setTagToSearch('');
      if (onContactAdded) {
        onContactAdded(cleanTag);
      }
    } catch (err) {
      setSearchError(err.message || 'Failed to add user');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-mark" aria-hidden="true">
          <span className="brand-dot" />
        </div>
        <span className="brand-name">ChatLogs</span>
        <span style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.4)', marginLeft: 'auto' }}>
          @{currentUserTag}
        </span>
      </div>

      {/* Add Contact Search Section */}
      <div className="sidebar-add-contact">
        <div className="sidebar-section-label">Add Conversation</div>
        <form onSubmit={handleAddContact} className="sidebar-add-input-wrapper">
          <input
            type="text"
            className="sidebar-add-input"
            placeholder="Type tagname (e.g. bob)"
            value={tagToSearch}
            onChange={(e) => setTagToSearch(e.target.value)}
            disabled={isAdding}
          />
          <button type="submit" className="sidebar-add-button" disabled={isAdding || !tagToSearch.trim()}>
            {isAdding ? 'Adding…' : 'Add'}
          </button>
        </form>
        {searchError && <p className="sidebar-add-error">{searchError}</p>}
      </div>

      <div className="sidebar-section-label" style={{ marginTop: '10px' }}>
        Chats
      </div>

      {/* WhatsApp style Chat List */}
      <div className="chat-list">
        {chats.map((chat) => {
          const isOnline = onlineUsers.includes(chat.tagname);
          const isActive = activeChat && activeChat.tagname === chat.tagname;
          const initials = chat.tagname === 'lobby'
            ? 'N'
            : (chat.username ? chat.username.substring(0, 2).toUpperCase() : '??');
          
          let lastMsgPrefix = '';
          if (chat.lastMessage) {
            lastMsgPrefix = chat.lastMessage.senderTag === currentUserTag ? 'You: ' : '';
          }

          return (
            <div
              key={chat.tagname}
              className={`chat-item ${isActive ? 'chat-item--active' : ''}`}
              onClick={() => onSelectChat(chat)}
            >
              <div className="chat-item-avatar">
                {initials}
                <span className={`chat-item-status-dot ${isOnline ? 'chat-item-status-dot--online' : 'chat-item-status-dot--offline'}`} />
              </div>
              <div className="chat-item-info">
                <div className="chat-item-top">
                  <span className="chat-item-name">{chat.username}</span>
                  {chat.lastMessage && (
                    <span className="chat-item-time">
                      {formatMessageTime(chat.lastMessage.createdAt)}
                    </span>
                  )}
                </div>
                <div className="chat-item-bottom">
                  <span className="chat-item-lastmsg">
                    {chat.lastMessage ? `${lastMsgPrefix}${chat.lastMessage.text}` : 'No messages yet'}
                  </span>
                  <span className="chat-item-tag">@{chat.tagname}</span>
                </div>
              </div>
            </div>
          );
        })}
        
        {chats.length === 0 && (
          <div className="presence-empty" style={{ padding: '20px 0', textAlign: 'center' }}>
            No chats started yet.<br />Add people using their unique tagname above!
          </div>
        )}
      </div>
    </aside>
  );
}

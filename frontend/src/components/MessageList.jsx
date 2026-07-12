import { useEffect, useRef } from 'react';

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const formatDayLabel = (iso) => {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a, b) => a.toDateString() === b.toDateString();

  if (sameDay(date, today)) return 'Today';
  if (sameDay(date, yesterday)) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

const StatusTicks = ({ status }) => {
  if (status === 'read') return <span className="ticks ticks--read">✓✓</span>;
  if (status === 'delivered') return <span className="ticks ticks--delivered">✓✓</span>;
  return <span className="ticks ticks--sent">✓</span>;
};

export default function MessageList({ messages, currentUserTag, onVisibleUnread }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Mark incoming messages as read once they're rendered in the log.
  useEffect(() => {
    const unread = messages.filter(
      (m) => m.senderTag !== currentUserTag && m.status !== 'read' && !m.readBy?.includes(currentUserTag)
    );
    if (unread.length > 0) onVisibleUnread(unread);
  }, [messages, currentUserTag, onVisibleUnread]);

  let lastDayLabel = null;

  return (
    <div className="message-log">
      {messages.length === 0 && (
        <div className="empty-log">
          <p>No messages yet.</p>
          <p className="empty-log-sub">Say something to start the conversation.</p>
        </div>
      )}

      {messages.map((msg) => {
        const dayLabel = formatDayLabel(msg.createdAt);
        const showDayDivider = dayLabel !== lastDayLabel;
        lastDayLabel = dayLabel;
        const isOwn = msg.senderTag === currentUserTag;

        return (
          <div key={msg._id}>
            {showDayDivider && (
              <div className="day-divider">
                <span>{dayLabel}</span>
              </div>
            )}
            <div className={`message-row ${isOwn ? 'message-row--own' : ''}`}>
              <div className={`message-bubble ${isOwn ? 'message-bubble--own' : ''}`}>
                {!isOwn && <div className="message-sender">{msg.sender}</div>}
                <div className="message-text">{msg.text}</div>
                <div className="message-meta">
                  <span className="message-time">{formatTime(msg.createdAt)}</span>
                  {isOwn && <StatusTicks status={msg.status} />}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}

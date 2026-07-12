export default function TypingIndicator({ typingUsers }) {
  if (typingUsers.length === 0) return <div className="typing-slot" />;

  const label =
    typingUsers.length === 1
      ? `${typingUsers[0]} is typing`
      : `${typingUsers.join(', ')} are typing`;

  return (
    <div className="typing-slot">
      <div className="typing-indicator">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-label">{label}</span>
      </div>
    </div>
  );
}

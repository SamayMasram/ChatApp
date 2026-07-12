import { useRef, useState } from 'react';
import { socket } from '../socket/socket';

const TYPING_TIMEOUT_MS = 1500;
const EMOJIS = ['😀', '😂', '😍', '👍', '❤️', '🔥', '🎉', '👏', '🙌', '😎', '😢', '😮', '🤔', '💯', '✨'];

export default function MessageInput({ onSend, disabled, recipientTag }) {
  const [text, setText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef(null);

  const stopTyping = () => {
    if (isTypingRef.current) {
      socket.emit('typing:stop', { recipientTag });
      isTypingRef.current = false;
    }
    clearTimeout(typingTimeoutRef.current);
  };

  const handleChange = (e) => {
    setText(e.target.value);

    if (!isTypingRef.current) {
      socket.emit('typing:start', { recipientTag });
      isTypingRef.current = true;
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, TYPING_TIMEOUT_MS);
  };

  const handleEmojiClick = (emoji) => {
    setText((prev) => prev + emoji);
    setShowEmojis(false);

    if (!isTypingRef.current) {
      socket.emit('typing:start', { recipientTag });
      isTypingRef.current = true;
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, TYPING_TIMEOUT_MS);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    onSend(trimmed);
    setText('');
    setShowEmojis(false);
    stopTyping();
  };

  const placeholderText = disabled
    ? (recipientTag === 'lobby' ? 'Only Admin can post messages here' : 'Reconnecting…')
    : 'Write a message';

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <div className="composer-wrapper">
        <button
          type="button"
          className="emoji-trigger-button"
          onClick={() => setShowEmojis((prev) => !prev)}
          disabled={disabled}
          title="Select emoji"
        >
          😀
        </button>

        {showEmojis && (
          <div className="emoji-popover">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="emoji-item"
                onClick={() => handleEmojiClick(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <input
          className="composer-input"
          type="text"
          value={text}
          onChange={handleChange}
          placeholder={placeholderText}
          disabled={disabled}
          maxLength={2000}
          autoFocus
        />
        
        <button type="submit" className="composer-send" disabled={disabled || !text.trim()}>
          Send
        </button>
      </div>
    </form>
  );
}

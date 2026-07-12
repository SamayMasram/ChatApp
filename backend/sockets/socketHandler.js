const Message = require('../models/Message');
const User = require('../models/User');

// tagname -> socketId, kept in memory for fast presence lookups.
const onlineUsers = new Map();

const getOnlineTags = () => Array.from(onlineUsers.keys());

/**
 * Attaches all chat-related event handlers to a Socket.io server.
 */
function registerSocketHandlers(io) {
  // Authentication middleware for Socket.io connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }
    const jwt = require('jsonwebtoken');
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkeyforyouchatappjwt');
      socket.data.userId = decoded.id;
      socket.data.username = decoded.username;
      socket.data.tagname = decoded.tagname;
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const tagname = socket.data.tagname;
    const connectedUsername = socket.data.username;
    console.log(`[socket] connected: ${socket.id} (${connectedUsername} / @${tagname})`);

    // All connected users automatically join the Common Lobby room
    socket.join('lobby');

    // ---- presence -----------------------------------------------------
    socket.on('user:join', async () => {
      try {
        if (!tagname) {
          throw new Error('Tagname is required to join the chat');
        }

        onlineUsers.set(tagname, socket.id);
        // Each user joins a private room named after their unique tagname
        socket.join(tagname);

        await User.findOneAndUpdate(
          { tagname },
          { isOnline: true, socketId: socket.id, lastSeen: new Date() },
          { upsert: false }
        );

        // Broadcast presence update to everyone
        io.emit('presence:update', {
          onlineUsers: getOnlineTags(),
        });

        console.log(`[socket] ${tagname} joined and subscribed to private room (${socket.id})`);
      } catch (err) {
        socket.emit('error:socket', { message: err.message });
      }
    });

    // ---- messaging ------------------------------------------------------
    socket.on('message:send', async (payload, ack) => {
      try {
        const senderTag = socket.data.tagname;
        const senderName = socket.data.username;
        if (!senderTag) throw new Error('You must join before sending messages');

        const { recipientTag, text } = payload;
        if (!recipientTag) throw new Error('Recipient tag is required');

        const cleanText = (text || '').trim();
        if (!cleanText) throw new Error('Message text cannot be empty');

        let message;

        if (recipientTag === 'lobby') {
          // Only Admin can write to the Notice lobby
          if (senderTag !== 'admin') {
            throw new Error('Only Admin can send messages to the Notice');
          }

          message = await Message.create({
            sender: senderName,
            senderTag: senderTag,
            recipient: 'Notice',
            recipientTag: 'lobby',
            text: cleanText,
            status: 'delivered',
          });

          // Broadcast to everyone in the lobby
          io.to('lobby').emit('message:new', message);
        } else {
          const recipientUser = await User.findOne({ tagname: recipientTag });
          if (!recipientUser) throw new Error('Recipient user not found');

          const isRecipientOnline = onlineUsers.has(recipientTag);

          message = await Message.create({
            sender: senderName,
            senderTag: senderTag,
            recipient: recipientUser.username,
            recipientTag: recipientTag,
            text: cleanText,
            status: isRecipientOnline ? 'delivered' : 'sent',
          });

          // Broadcast to sender and recipient private rooms
          io.to(senderTag).to(recipientTag).emit('message:new', message);
        }

        // acknowledge back to the sender so the UI can confirm send success
        if (typeof ack === 'function') ack({ success: true, data: message });
      } catch (err) {
        socket.emit('error:socket', { message: err.message });
        if (typeof ack === 'function') ack({ success: false, message: err.message });
      }
    });

    // client tells the server it has displayed a message on screen
    socket.on('message:read', async ({ messageId } = {}) => {
      try {
        const readerTag = socket.data.tagname;
        if (!readerTag || !messageId) return;

        const message = await Message.findById(messageId);
        if (!message) return;

        // Skip lobby read confirmations
        if (message.recipientTag === 'lobby') return;

        // Update to read if reader is the recipient
        if (message.recipientTag === readerTag) {
          message.status = 'read';
          if (!message.readBy.includes(readerTag)) {
            message.readBy.push(readerTag);
          }
          await message.save();

          // Notify both sender and recipient of the status update
          io.to(message.senderTag).to(message.recipientTag).emit('message:status', {
            messageId: message._id,
            status: message.status,
            readBy: message.readBy,
          });
        }
      } catch (err) {
        socket.emit('error:socket', { message: err.message });
      }
    });

    // ---- typing indicator -----------------------------------------------
    socket.on('typing:start', ({ recipientTag }) => {
      const senderTag = socket.data.tagname;
      if (!senderTag || !recipientTag) return;
      
      if (recipientTag === 'lobby') {
        // Only broadcast admin typing state in the lobby
        if (senderTag === 'admin') {
          socket.to('lobby').emit('typing:update', { tagname: senderTag, isTyping: true });
        }
      } else {
        socket.to(recipientTag).emit('typing:update', { tagname: senderTag, isTyping: true });
      }
    });

    socket.on('typing:stop', ({ recipientTag }) => {
      const senderTag = socket.data.tagname;
      if (!senderTag || !recipientTag) return;

      if (recipientTag === 'lobby') {
        if (senderTag === 'admin') {
          socket.to('lobby').emit('typing:update', { tagname: senderTag, isTyping: false });
        }
      } else {
        socket.to(recipientTag).emit('typing:update', { tagname: senderTag, isTyping: false });
      }
    });

    // ---- disconnect -----------------------------------------------------
    socket.on('disconnect', async () => {
      if (!tagname) return;

      // Only remove presence if this socket is still the one on record
      if (onlineUsers.get(tagname) === socket.id) {
        onlineUsers.delete(tagname);

        try {
          await User.findOneAndUpdate(
            { tagname },
            { isOnline: false, socketId: null, lastSeen: new Date() }
          );
        } catch (err) {
          console.error('[socket] failed to persist offline status:', err.message);
        }

        io.emit('presence:update', {
          onlineUsers: getOnlineTags(),
        });
      }

      console.log(`[socket] disconnected: ${socket.id} (${connectedUsername} / @${tagname})`);
    });
  });
}

module.exports = { registerSocketHandlers };

const Message = require('../models/Message');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/messages
 * Returns chat history between current user and the specified 'chatWith' user,
 * or lobby messages if chatWith is 'lobby'.
 */
const getMessages = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const before = req.query.before ? new Date(req.query.before) : null;
  const { chatWith } = req.query;

  if (!chatWith) {
    res.status(400);
    throw new Error('chatWith parameter is required');
  }

  const currentUserTag = req.user.tagname;
  const isLobby = chatWith === 'lobby';

  let query = isLobby
    ? { recipientTag: 'lobby' }
    : {
        $or: [
          { senderTag: currentUserTag, recipientTag: chatWith },
          { senderTag: chatWith, recipientTag: currentUserTag },
        ],
      };

  if (before) {
    query.createdAt = { $lt: before };
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  // return in chronological order (oldest -> newest)
  res.status(200).json({
    success: true,
    data: messages.reverse(),
  });
});

/**
 * POST /api/messages
 * Persists a message via REST. Used as a fallback.
 */
const sendMessage = asyncHandler(async (req, res) => {
  const { recipientTag, text } = req.body;

  if (!recipientTag || !recipientTag.trim() || !text || !text.trim()) {
    res.status(400);
    throw new Error('Both recipientTag and text are required');
  }

  const cleanRecipientTag = recipientTag.trim().toLowerCase().replace(/^@/, '');
  const senderName = req.user.username;
  const senderTag = req.user.tagname;
  const io = req.app.get('io');

  let message;

  if (cleanRecipientTag === 'lobby') {
    // Only Admin can write to the Notice lobby
    if (senderTag !== 'admin') {
      res.status(403);
      throw new Error('Only Admin can send messages to the Notice');
    }

    message = await Message.create({
      sender: senderName,
      senderTag: senderTag,
      recipient: 'Notice',
      recipientTag: 'lobby',
      text: text.trim(),
      status: 'delivered',
    });

    if (io) {
      io.to('lobby').emit('message:new', message);
    }
  } else {
    const recipientUser = await User.findOne({ tagname: cleanRecipientTag });
    if (!recipientUser) {
      res.status(404);
      throw new Error(`Recipient @${cleanRecipientTag} not found`);
    }

    message = await Message.create({
      sender: senderName,
      senderTag: senderTag,
      recipient: recipientUser.username,
      recipientTag: cleanRecipientTag,
      text: text.trim(),
    });

    if (io) {
      io.to(senderTag).to(cleanRecipientTag).emit('message:new', message);
    }
  }

  res.status(201).json({
    success: true,
    data: message,
  });
});

module.exports = { getMessages, sendMessage };

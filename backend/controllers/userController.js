const User = require('../models/User');
const Message = require('../models/Message');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/users/chats
 * Fetches all chats (contacts + active conversations) for the logged-in user,
 * including details and the last message.
 */
const getChats = asyncHandler(async (req, res) => {
  const currentUserTag = req.user.tagname;

  // 1. Fetch all distinct people we have exchanged messages with
  const sentMessages = await Message.distinct('recipientTag', { senderTag: currentUserTag });
  const receivedMessages = await Message.distinct('senderTag', { recipientTag: currentUserTag });
  const convoTags = new Set([...sentMessages, ...receivedMessages]);

  // 2. Fetch all contacts added by the user
  const user = await User.findById(req.user._id).populate('contacts', 'username tagname isOnline lastSeen');
  const contactTags = user ? user.contacts.map((c) => c.tagname) : [];

  // Combine both sets and exclude ourselves
  const allConvoTags = Array.from(new Set([...convoTags, ...contactTags])).filter(
    (tag) => tag !== currentUserTag
  );

  // Fetch details for all of them
  const chatUsers = await User.find({ tagname: { $in: allConvoTags } }).select(
    'username tagname isOnline lastSeen'
  );

  // Fetch the last message for each conversation
  const chatsWithLastMessage = await Promise.all(
    chatUsers.map(async (u) => {
      const lastMsg = await Message.findOne({
        $or: [
          { senderTag: currentUserTag, recipientTag: u.tagname },
          { senderTag: u.tagname, recipientTag: currentUserTag },
        ],
      })
        .sort({ createdAt: -1 })
        .lean();

      return {
        username: u.username,
        tagname: u.tagname,
        isOnline: u.isOnline,
        lastSeen: u.lastSeen,
        lastMessage: lastMsg
          ? {
              text: lastMsg.text,
              createdAt: lastMsg.createdAt,
              senderTag: lastMsg.senderTag,
              status: lastMsg.status,
            }
          : null,
      };
    })
  );

  // Sort: chats with recent messages first, fallback to alphabetical on username
  chatsWithLastMessage.sort((a, b) => {
    const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
    const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
    if (timeA !== timeB) return timeB - timeA;
    return a.username.localeCompare(b.username);
  });

  // Fetch last message sent to lobby
  const lobbyLastMsg = await Message.findOne({ recipientTag: 'lobby' })
    .sort({ createdAt: -1 })
    .lean();

  const lobbyChat = {
    username: 'Notice',
    tagname: 'lobby',
    isOnline: true,
    lastSeen: new Date(),
    lastMessage: lobbyLastMsg
      ? {
          text: lobbyLastMsg.text,
          createdAt: lobbyLastMsg.createdAt,
          senderTag: lobbyLastMsg.senderTag,
          status: lobbyLastMsg.status,
        }
      : null,
  };

  chatsWithLastMessage.unshift(lobbyChat);

  res.status(200).json({
    success: true,
    data: chatsWithLastMessage,
  });
});

/**
 * POST /api/users/contacts
 * Adds a contact by their unique tagname.
 */
const addContact = asyncHandler(async (req, res) => {
  const { tagname } = req.body;

  if (!tagname) {
    res.status(400);
    throw new Error('Tagname is required');
  }

  const cleanTag = tagname.trim().toLowerCase().replace(/^@/, '');

  if (cleanTag === req.user.tagname) {
    res.status(400);
    throw new Error('You cannot add yourself');
  }

  const contactUser = await User.findOne({ tagname: cleanTag });
  if (!contactUser) {
    res.status(404);
    throw new Error(`User with tagname @${cleanTag} not found`);
  }

  const currentUser = await User.findById(req.user._id);

  if (currentUser.contacts.includes(contactUser._id)) {
    res.status(400);
    throw new Error('User is already in your contacts');
  }

  currentUser.contacts.push(contactUser._id);
  await currentUser.save();

  res.status(200).json({
    success: true,
    data: {
      username: contactUser.username,
      tagname: contactUser.tagname,
      isOnline: contactUser.isOnline,
      lastSeen: contactUser.lastSeen,
      lastMessage: null,
    },
  });
});

module.exports = { getChats, addContact };

const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { asyncHandler } = require('../middleware/errorHandler');

const generateToken = (id, username, tagname) => {
  return jwt.sign(
    { id, username, tagname },
    process.env.JWT_SECRET || 'supersecretkeyforyouchatappjwt',
    { expiresIn: '30d' }
  );
};

/**
 * POST /api/auth/register
 * Registers a new user.
 */
const register = asyncHandler(async (req, res) => {
  const { username, password, tagname } = req.body;

  if (!username || !username.trim() || !password || !tagname || !tagname.trim()) {
    res.status(400);
    throw new Error('Username, password, and tagname are required');
  }

  const cleanUsername = username.trim();
  const cleanTagname = tagname.trim().toLowerCase().replace(/^@/, '');

  if (cleanUsername.length < 2 || cleanUsername.length > 30) {
    res.status(400);
    throw new Error('Username must be between 2 and 30 characters');
  }

  if (cleanTagname.length < 3 || cleanTagname.length > 20) {
    res.status(400);
    throw new Error('Tagname must be between 3 and 20 characters');
  }

  if (!/^[a-zA-Z0-9_]+$/.test(cleanTagname)) {
    res.status(400);
    throw new Error('Tagname can only contain letters, numbers, and underscores');
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  const userExists = await User.findOne({
    $or: [
      { username: cleanUsername },
      { tagname: cleanTagname }
    ]
  });

  if (userExists) {
    res.status(400);
    if (userExists.username === cleanUsername) {
      throw new Error('Username is already taken');
    } else {
      throw new Error('Tagname is already taken');
    }
  }

  const user = await User.create({
    username: cleanUsername,
    tagname: cleanTagname,
    password,
  });

  res.status(201).json({
    success: true,
    data: {
      username: user.username,
      tagname: user.tagname,
      token: generateToken(user._id, user.username, user.tagname),
    },
  });
});

/**
 * POST /api/auth/login
 * Logins an existing user.
 */
const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  if (!username || !username.trim() || !password) {
    res.status(400);
    throw new Error('Username and password are required');
  }

  const cleanUsername = username.trim();
  const isTagSearch = cleanUsername.startsWith('@');
  const searchValue = isTagSearch ? cleanUsername.substring(1).toLowerCase() : cleanUsername;

  const query = isTagSearch
    ? { tagname: searchValue }
    : { $or: [{ username: cleanUsername }, { tagname: cleanUsername.toLowerCase() }] };

  const user = await User.findOne(query);
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error('Invalid username/tagname or password');
  }

  res.status(200).json({
    success: true,
    data: {
      username: user.username,
      tagname: user.tagname,
      token: generateToken(user._id, user.username, user.tagname),
    },
  });
});

module.exports = { login, register };

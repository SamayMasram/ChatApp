# ChatLogs - Real-Time Chat Application

A modern, real-time chat application built with React, Node.js, Express, MongoDB, and Socket.io. Features user authentication, multiple chat rooms, emoji support, and dual-theme UI (light and dark modes).

## 🌟 Features

- **Real-Time Messaging** - Instant message delivery using Socket.io WebSockets
- **User Authentication** - Secure login/signup with JWT tokens and bcrypt password hashing
- **Dual Theme Support** - Light and dark mode themes with localStorage persistence
- **Chat Rooms** - Create and join conversations with other users
- **Presence Indicators** - See who's online in real-time
- **Message History** - View past conversations
- **Emoji Support** - Emoji picker for expressive communication
- **Responsive Design** - Works seamlessly on desktop and mobile devices
- **Day Dividers** - Messages organized by date for easy reference
- **Typing Indicators** - See when others are typing

## 🛠️ Tech Stack

### Frontend
- **React** 18.3.1 - UI library
- **Vite** 5.3.1 - Build tool and dev server
- **Socket.io Client** 4.7.5 - Real-time communication
- **Axios** 1.7.2 - HTTP client
- **CSS3** - Custom styling with CSS variables for theming

### Backend
- **Node.js** - JavaScript runtime
- **Express** 4.19.2 - Web framework
- **Socket.io** 4.7.5 - Real-time server
- **MongoDB** 8.4.0 - Database with Mongoose ODM
- **JWT** 9.0.3 - Token-based authentication
- **bcryptjs** 3.0.3 - Password hashing
- **CORS** 2.8.5 - Cross-origin resource sharing

## 📋 Prerequisites

- **Node.js** (v14 or higher)
- **npm** or **yarn**
- **MongoDB** (local or cloud instance)
- **Git** (optional, for cloning)

## 🚀 Quick Start

### Installation
```bash
# 1. Navigate to project
cd chat-app

# 2. Backend setup
cd backend
npm install
# Create .env file with MongoDB connection
echo MONGO_URI=mongodb://127.0.0.1:27017/chatapp > .env
echo PORT=5000 >> .env
echo CLIENT_URL=http://localhost:5174 >> .env
echo JWT_SECRET=supersecretkeyforyouchatappjwt >> .env

# 3. Frontend setup
cd ../frontend
npm install
```

### Running the App
```bash
# Terminal 1: Start Backend
cd backend
npm run dev    # or npm start for production

# Terminal 2: Start Frontend
cd frontend
npm run dev

# Open browser: http://localhost:5174
```

For **detailed setup instructions**, see [SETUP_INSTRUCTIONS.txt](SETUP_INSTRUCTIONS.txt)

## 📁 Project Structure

```
chat-app/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection setup
│   ├── controllers/
│   │   ├── authController.js     # Authentication logic
│   │   ├── messageController.js  # Message operations
│   │   └── userController.js     # User operations
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification
│   │   └── errorHandler.js       # Error handling
│   ├── models/
│   │   ├── Message.js            # Message schema
│   │   └── User.js               # User schema
│   ├── routes/
│   │   ├── authRoutes.js         # Auth endpoints
│   │   ├── messageRoutes.js      # Message endpoints
│   │   └── userRoutes.js         # User endpoints
│   ├── sockets/
│   │   └── socketHandler.js      # Socket.io event handlers
│   ├── .env                      # Environment variables
│   ├── package.json
│   └── server.js                 # Entry point
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── api.js            # Axios API client
│   │   ├── components/
│   │   │   ├── ChatWindow.jsx    # Main chat interface
│   │   │   ├── Login.jsx         # Login form
│   │   │   ├── Signup.jsx        # Signup form
│   │   │   ├── MessageInput.jsx  # Message composer
│   │   │   ├── MessageList.jsx   # Message display
│   │   │   ├── UserList.jsx      # Sidebar with users
│   │   │   └── TypingIndicator.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Auth state management
│   │   ├── socket/
│   │   │   └── socket.js         # Socket.io client setup
│   │   ├── styles/
│   │   │   └── index.css         # All styling with themes
│   │   ├── App.jsx               # Root component
│   │   ├── main.jsx              # Entry point
│   │   └── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env (optional)
│
├── README.md                     # This file
└── SETUP_INSTRUCTIONS.txt        # Detailed setup guide
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user profile

### Messages
- `GET /api/messages/:roomId` - Get messages from a room
- `POST /api/messages` - Send a message
- `DELETE /api/messages/:id` - Delete a message

## 📡 Socket.io Events

### Client → Server
| Event | Payload | Purpose |
|-------|---------|---------|
| `connect` | — | User connects |
| `send_message` | `{ content, roomId }` | Send real-time message |
| `user_typing` | `{ roomId }` | User is typing |
| `stop_typing` | `{ roomId }` | User stopped typing |

### Server → Client
| Event | Payload | Purpose |
|-------|---------|---------|
| `receive_message` | message data | New message received |
| `message_delivered` | `{ messageId }` | Message delivered |
| `user_online` | `{ userId, status }` | User came online |
| `user_offline` | `{ userId, status }` | User went offline |
| `typing_update` | `{ userId, isTyping }` | Typing indicator update |

## 🎨 Environment Variables

### Backend (.env)
```
MONGO_URI=mongodb://127.0.0.1:27017/chatapp
PORT=5000
CLIENT_URL=http://localhost:5174
JWT_SECRET=supersecretkeyforyouchatappjwt
```

See [SETUP_INSTRUCTIONS.txt](SETUP_INSTRUCTIONS.txt) for detailed explanation of each variable.

## 🎨 Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  tagname: String (unique),
  email: String (unique),
  password: String (bcrypt hashed),
  createdAt: Date
}
```

### Messages Collection
```javascript
{
  _id: ObjectId,
  sender: ObjectId (ref: User),
  receiver: ObjectId (ref: User),
  content: String,
  timestamp: Date,
  isRead: Boolean
}
```

## 🎨 Theming

The app supports **light** and **dark** themes with persistent storage:

- Click the theme toggle (🌙/☀️) button to switch
- Theme preference saved to `localStorage`
- CSS variables enable easy theme customization
- Both themes optimized for readability and contrast

**Theme Variables:**
- Light: Beige background, dark text, light sidebar
- Dark: Navy background, light text, very dark sidebar (#111827)

## 🧪 Testing

### Manual Testing Steps
1. **Create Account** - Sign up with unique tagname
2. **Add Contact** - Add another user by tagname
3. **Send Message** - Type and send a message
4. **Receive Message** - Join same chat on another device/window
5. **Theme Toggle** - Switch between light/dark modes
6. **Real-Time** - Verify instant message delivery

### Test Accounts
- Use any unique tagname to create test accounts
- Example: `alice_dev`, `bob_smith`, `charlie_test`

## 🐛 Troubleshooting

**MongoDB Connection Failed**
```
Error: ECONNREFUSED 127.0.0.1:27017
→ Start MongoDB: net start MongoDB (Windows)
```

**CORS Error**
```
Error: Access-Control-Allow-Origin
→ Update CLIENT_URL in backend .env to match frontend URL
```

**Port Already in Use**
```
Error: EADDRINUSE :::5000
→ Change PORT in .env or kill the process
```

**Socket.io Not Connecting**
```
Error: WebSocket connection failed
→ Verify backend is running on correct port
→ Check socket.js connection URL in frontend
```

See [SETUP_INSTRUCTIONS.txt](SETUP_INSTRUCTIONS.txt) for more troubleshooting.

## 🔒 Security Features

- **Password Hashing** - bcryptjs for secure password storage
- **JWT Authentication** - Token-based user authentication
- **CORS** - Configured for frontend origin only
- **Environment Variables** - Sensitive data not hardcoded
- **MongoDB Injection Prevention** - Mongoose schema validation

## 📈 Performance

- Real-time Socket.io for instant message delivery
- MongoDB indexing on frequently queried fields
- Responsive UI with Vite build optimization
- Message pagination for large chat histories

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Need Help?

1. Check [SETUP_INSTRUCTIONS.txt](SETUP_INSTRUCTIONS.txt) for detailed setup
2. Review browser console for error messages (F12)
3. Check backend console logs
4. Verify all services are running (MongoDB, backend, frontend)
5. Clear browser cache if issues persist

---

**Last Updated:** July 12, 2026  
**Version:** 1.0.0  
**Status:** ✅ Production Ready

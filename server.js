const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 10e6 // 10MB for photo sharing
});

app.use(express.static(path.join(__dirname, 'public')));

// Hardcoded credentials
const USERS = {
  sachin: { password: 'sachin123', name: 'Sachin' },
  manisha: { password: 'manisha123', name: 'Manisha' }
};

// In-memory chat storage (cleared on "End Timeline")
let chatMessages = [];
let connectedUsers = {};

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  // Login handler
  socket.on('login', ({ userId, password }, callback) => {
    const user = USERS[userId.toLowerCase()];
    if (!user || user.password !== password) {
      return callback({ success: false, error: 'Invalid ID or password' });
    }

    const userName = user.name;

    // Check if this user is already connected
    const existingSocketId = Object.keys(connectedUsers).find(
      sid => connectedUsers[sid] === userName
    );
    if (existingSocketId && existingSocketId !== socket.id) {
      // Disconnect old socket
      const oldSocket = io.sockets.sockets.get(existingSocketId);
      if (oldSocket) {
        oldSocket.emit('force-disconnect', 'Logged in from another device');
        oldSocket.disconnect(true);
      }
      delete connectedUsers[existingSocketId];
    }

    connectedUsers[socket.id] = userName;
    socket.userName = userName;

    // Send existing messages to newly logged-in user
    callback({ success: true, name: userName, messages: chatMessages });

    // Notify other user
    socket.broadcast.emit('user-status', { name: userName, status: 'online' });

    // Send current online users
    const onlineUsers = [...new Set(Object.values(connectedUsers))];
    io.emit('online-users', onlineUsers);
  });

  // Chat message handler
  socket.on('chat-message', (data) => {
    if (!socket.userName) return;

    const message = {
      id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      sender: socket.userName,
      text: data.text,
      type: data.type || 'text', // 'text', 'sticker', 'photo'
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    };

    chatMessages.push(message);
    io.emit('new-message', message);
  });

  // Typing indicator
  socket.on('typing', (isTyping) => {
    if (!socket.userName) return;
    socket.broadcast.emit('user-typing', { name: socket.userName, isTyping });
  });

  // End Timeline - clear all chats
  socket.on('end-timeline', () => {
    if (!socket.userName) return;
    chatMessages = [];
    io.emit('timeline-ended', { by: socket.userName });
  });

  // Disconnect handler
  socket.on('disconnect', () => {
    const userName = connectedUsers[socket.id];
    if (userName) {
      delete connectedUsers[socket.id];
      io.emit('user-status', { name: userName, status: 'offline' });
      const onlineUsers = [...new Set(Object.values(connectedUsers))];
      io.emit('online-users', onlineUsers);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Chat server running on port ${PORT}`);
});

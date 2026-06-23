const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');

const db = require('./config/db');
const apiRoutes = require('./routes/apiRoutes');
const errorMiddleware = require('./middlewares/errorMiddleware');
const { BidRepository, MessageRepository } = require('./repositories/dbRepository');

// Load settings
dotenv.config();

const app = express();
const server = http.createServer(app);

// Allow dynamic client connections (Vite default is 5173)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root Health Probe
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'ONLINE',
    timestamp: new Date(),
    service: 'Smart Farmers Marketplace Enterprise Backend',
    database: db.getIsMockDB() ? 'IN_MEMORY_FALLBACK' : 'MYSQL'
  });
});

// Bind routers
app.use('/api', apiRoutes);

// Catch-all system error logger
app.use(errorMiddleware);

// Dynamic WebSockets Gateways setup
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Real-time Active Socket mappings (UserId -> Array of Socket IDs)
const activeConnections = new Map();

io.on('connection', (socket) => {
  console.log('Socket Client connected:', socket.id);

  // Authenticate & Register user connection
  socket.on('register_user', (userId) => {
    if (!userId) return;
    
    if (!activeConnections.has(userId)) {
      activeConnections.set(userId, []);
    }
    activeConnections.get(userId).push(socket.id);
    console.log(`Registered Socket for User: ${userId}. Active Connections:`, activeConnections.get(userId));
    
    // Broadcast status online if needed
    socket.emit('registration_success', { status: 'CONNECTED' });
  });

  // Dynamic Typing Indicators
  socket.on('typing_start', ({ receiverId, productId }) => {
    const peerSockets = activeConnections.get(receiverId);
    if (peerSockets) {
      peerSockets.forEach(sid => {
        io.to(sid).emit('peer_typing', { senderId: socket.id, productId, typing: true });
      });
    }
  });

  socket.on('typing_stop', ({ receiverId, productId }) => {
    const peerSockets = activeConnections.get(receiverId);
    if (peerSockets) {
      peerSockets.forEach(sid => {
        io.to(sid).emit('peer_typing', { senderId: socket.id, productId, typing: false });
      });
    }
  });

  // Real-time direct chat message pipeline
  socket.on('send_direct_message', async (data) => {
    try {
      const { senderId, receiverId, productId, bidId, content, attachmentUrl } = data;
      if (!senderId || !receiverId || !content) return;

      // Persist to database
      const msg = await MessageRepository.create({
        senderId, receiverId, productId, bidId, content, attachmentUrl
      });

      // Dispatch to recipient active socket sessions
      const recipientSockets = activeConnections.get(receiverId);
      if (recipientSockets) {
        recipientSockets.forEach(sid => {
          io.to(sid).emit('receive_direct_message', msg);
          io.to(sid).emit('new_notification', {
            type: 'CHAT',
            title: 'New Message Received',
            content: content.substring(0, 60) + (content.length > 60 ? '...' : '')
          });
        });
      }

      // Echo back to sender to confirm delivery
      socket.emit('message_sent_confirm', msg);
    } catch (err) {
      console.error('Socket message exchange failure:', err.message);
      socket.emit('message_error', { error: 'Failed to deliver message.' });
    }
  });

  // Handle manual disconnects
  socket.on('disconnect', () => {
    console.log('Socket Client disconnected:', socket.id);
    
    // Clean up mapping
    for (const [uid, sockets] of activeConnections.entries()) {
      const filtered = sockets.filter(sid => sid !== socket.id);
      if (filtered.length === 0) {
        activeConnections.delete(uid);
      } else {
        activeConnections.set(uid, filtered);
      }
    }
  });
});

// Expose io object globally if needed for controller pushes
app.set('io', io);
app.set('activeConnections', activeConnections);

// Startup procedure
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Check PostgreSQL Database connection
    await db.checkConnection();

    // 2. Initialize relational schema & defaults
    await db.initializeSchema();

    // 3. Boot listener
    server.listen(PORT, () => {
      console.log(`===========================================================`);
      console.log(` Farmers Marketplace Server is running on port ${PORT}`);
      console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(` DB Mode: ${db.getIsMockDB() ? 'IN-MEMORY MOCK' : 'MYSQL'}`);
      console.log(`===========================================================`);
    });

    // 4. Background Scheduler: Expire older bids every hour
    setInterval(async () => {
      try {
        console.log('Running background scheduler: Expiring older pending bids...');
        const count = await BidRepository.autoExpireBids();
        if (count > 0) {
          console.log(`Background scheduler completed: Expired ${count} bids.`);
        }
      } catch (err) {
        console.error('Failed to run automatic bid expiry cron:', err.message);
      }
    }, 1 * 60 * 60 * 1000);

  } catch (error) {
    console.error('Fatal initialization error. Stopping server.', error.message);
    process.exit(1);
  }
};

startServer();

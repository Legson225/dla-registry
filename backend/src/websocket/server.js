const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');
const { config } = require('../config');
const logger = require('../utils/logger');

let io = null;

const initializeWebSocket = (server) => {
  io = new Server(server, {
    path: config.websocket.path,
    cors: {
      origin: config.env === 'production'
        ? config.app.frontendUrl
        : ['http://localhost:5173', 'http://localhost:3000'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token ||
                    socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = verifyToken(token);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.debug(`WebSocket: user ${socket.userId} connected`);

    // Join user's personal room
    socket.join(`user:${socket.userId}`);

    // Admin room
    if (['ADMIN', 'SUPER_ADMIN'].includes(socket.userRole)) {
      socket.join('admins');
    }

    // Chat handler
    socket.on('chat:message', async (data) => {
      try {
        const { message, sessionId, agentType } = data;
        const { AgentOrchestrator } = require('../agents/AgentOrchestrator');
        const { ChatMessage } = require('../models');
        const { v4: uuidv4 } = require('uuid');

        const sid = sessionId || uuidv4();

        await ChatMessage.create({ userId: socket.userId, sessionId: sid, role: 'user', content: message, agentType: agentType || 'SUPPORT' });

        const history = await ChatMessage.findAll({
          where: { userId: socket.userId, sessionId: sid },
          order: [['createdAt', 'ASC']],
          limit: 20,
        });

        const orchestrator = new AgentOrchestrator(socket.userId);
        const response = await orchestrator.processMessage(message, agentType || 'SUPPORT', history);

        await ChatMessage.create({ userId: socket.userId, sessionId: sid, role: 'assistant', content: response.content, agentType: agentType || 'SUPPORT' });

        socket.emit('chat:response', { sessionId: sid, content: response.content, agentType });
      } catch (err) {
        socket.emit('chat:error', { message: 'Failed to process message' });
      }
    });

    // License validation subscription
    socket.on('subscribe:validations', (licenseId) => {
      socket.join(`validations:${licenseId}`);
    });

    socket.on('disconnect', (reason) => {
      logger.debug(`WebSocket: user ${socket.userId} disconnected (${reason})`);
    });
  });

  logger.info(`✅ WebSocket server initialized at path ${config.websocket.path}`);
  return io;
};

const getIO = () => io;

// Emit to specific user
const emitToUser = (userId, event, data) => {
  if (io) io.to(`user:${userId}`).emit(event, data);
};

// Emit to all admins
const emitToAdmins = (event, data) => {
  if (io) io.to('admins').emit(event, data);
};

// Broadcast to all
const broadcast = (event, data) => {
  if (io) io.emit(event, data);
};

module.exports = { initializeWebSocket, getIO, emitToUser, emitToAdmins, broadcast };

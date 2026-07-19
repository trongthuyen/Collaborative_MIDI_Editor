import type { JwtPayload, IWebSocketEvent } from '../shared';
import { WEBSOCKET_ROOM_PREFIX, SocketEvent } from '../shared';
import { COLLABORATOR_COLOR_DEFAULT } from '../constants';
import { logger } from '../utils/logger';
import { Server, type Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import jwt from 'jsonwebtoken';
import type { Server as HttpServer } from 'node:http';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Redis key for tracking who's in a song room
const contributorsKey = (songId: string) => `song:${songId}:contributors`;

interface ContributorInfo {
  userId: string;
  displayName: string;
  email: string;
  color: string;
  joinedAt: string;
}

export class WebSocketService {
  private static instance: WebSocketService;
  private io!: Server;
  private pubClient!: Redis;
  private subClient!: Redis;
  private socketRooms = new Map<string, Set<string>>();

  static getInstance(): WebSocketService {
    if (!WebSocketService.instance) {
      WebSocketService.instance = new WebSocketService();
    }
    return WebSocketService.instance;
  }

  async initialize(httpServer: HttpServer): Promise<void> {
    this.pubClient = new Redis(REDIS_URL, {
      retryStrategy: (times) => Math.min(times * 1000, 10_000),
      maxRetriesPerRequest: null,
    });
    this.subClient = this.pubClient.duplicate();

    await Promise.all([
      new Promise<void>((resolve, reject) => {
        this.pubClient.on('ready', () => {
          logger.info('WebSocket', `Redis pub connected (${REDIS_URL})`);
          resolve();
        });
        this.pubClient.on('error', (err) => reject(err));
      }),
      new Promise<void>((resolve, reject) => {
        this.subClient.on('ready', () => {
          logger.info('WebSocket', `Redis sub connected (${REDIS_URL})`);
          resolve();
        });
        this.subClient.on('error', (err) => reject(err));
      }),
    ]);

    this.io = new Server(httpServer, {
      adapter: createAdapter(this.pubClient, this.subClient),
      cors: {
        origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 60_000,
      pingInterval: 25_000,
    });

    this.io.use((socket, next) => {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));
      try {
        (socket as any).user = jwt.verify(token, JWT_SECRET) as JwtPayload;
        next();
      } catch {
        next(new Error('Invalid token'));
      }
    });

    this.io.on('connection', this.handleConnection.bind(this));
    logger.info('WebSocket', 'Initialized with Redis adapter');
  }

  private handleConnection(socket: Socket): void {
    const user = (socket as any).user as JwtPayload;
    logger.debug('WebSocket', 'User connected', { userId: user.sub });

    socket.on(SocketEvent.SONG_JOIN, async (songId: string) => {
      const room = `${WEBSOCKET_ROOM_PREFIX}${songId}`;
      socket.join(room);

      if (!this.socketRooms.has(socket.id)) this.socketRooms.set(socket.id, new Set());
      this.socketRooms.get(socket.id)!.add(songId);

      const contributor: ContributorInfo = {
        userId: user.sub,
        displayName: user.displayName ?? user.email ?? user.sub,
        email: user.email,
        color: COLLABORATOR_COLOR_DEFAULT,
        joinedAt: new Date().toISOString(),
      };

      const key = contributorsKey(songId);
      await this.pubClient.sadd(key, JSON.stringify(contributor));
      await this.pubClient.expire(key, 1800);

      socket.to(room).emit(SocketEvent.USER_JOINED, {
        userId: user.sub,
        displayName: contributor.displayName,
        email: contributor.email,
        color: contributor.color,
        songId,
        timestamp: contributor.joinedAt,
      });

      const members = await this.pubClient.smembers(key);
      const contributors: ContributorInfo[] = members.map((m) => JSON.parse(m));
      socket.emit(SocketEvent.CONTRIBUTORS_LIST, { songId, contributors });
    });

    socket.on(SocketEvent.SONG_LEAVE, async (songId: string) => {
      const room = `${WEBSOCKET_ROOM_PREFIX}${songId}`;
      socket.leave(room);

      this.socketRooms.get(socket.id)?.delete(songId);

      const key = contributorsKey(songId);
      const members = await this.pubClient.smembers(key);
      for (const m of members) {
        const parsed: ContributorInfo = JSON.parse(m);
        if (parsed.userId === user.sub) {
          await this.pubClient.srem(key, m);
          break;
        }
      }

      socket.to(room).emit(SocketEvent.USER_LEFT, {
        userId: user.sub,
        songId,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on(SocketEvent.CONTRIBUTORS_GET, async (songId: string) => {
      const key = contributorsKey(songId);
      const members = await this.pubClient.smembers(key);
      const contributors: ContributorInfo[] = members.map((m) => JSON.parse(m));
      socket.emit(SocketEvent.CONTRIBUTORS_LIST, { songId, contributors });
    });

    socket.on(SocketEvent.CURSOR_MOVE, (data: { songId: string; track: number; time: number }) => {
      socket.to(`${WEBSOCKET_ROOM_PREFIX}${data.songId}`).emit(SocketEvent.CURSOR_MOVED, {
        userId: user.sub,
        ...data,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('disconnect', async () => {
      logger.debug('WebSocket', 'User disconnected', { userId: user.sub });
      const songIds = this.socketRooms.get(socket.id);
      if (songIds) {
        for (const songId of songIds) {
          const room = `${WEBSOCKET_ROOM_PREFIX}${songId}`;
          const key = contributorsKey(songId);
          const members = await this.pubClient.smembers(key);
          for (const m of members) {
            const parsed: ContributorInfo = JSON.parse(m);
            if (parsed.userId === user.sub) {
              await this.pubClient.srem(key, m);
              break;
            }
          }
          socket.to(room).emit(SocketEvent.USER_LEFT, {
            userId: user.sub,
            songId,
            timestamp: new Date().toISOString(),
          });
        }
        this.socketRooms.delete(socket.id);
      }
    });
  }

  emitToSong(songId: string, event: IWebSocketEvent): void {
    if (this.io) {
      this.io.to(`${WEBSOCKET_ROOM_PREFIX}${songId}`).emit(event.type, event);
    }
  }
}

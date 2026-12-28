import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, disconnectDB } from './db';
import { apiRouter } from './routes/api';
import { voiceProvidersRouter, publicVoiceRouter } from './routes/voice';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors({
  origin: 'http://localhost:3000',
  exposedHeaders: [
    'x-voice-cache',
    'x-voice-latency-ms',
    'x-voice-provider',
    'x-voice-model',
    'x-voice-voice-id'
  ]
}));
app.use(express.json());

// Voice routes mount before the main API so public voice calls do not need x-user-id.
app.use('/api/voice/providers', voiceProvidersRouter);
app.use('/api/voice', publicVoiceRouter);
app.use('/api', apiRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'openlang-tutor', timestamp: new Date().toISOString() });
});

async function startServer() {
  try {
    await connectDB();
    const httpServer = app.listen(PORT, '127.0.0.1', () => {
      console.log(`🚀 [Server] OpenLang AI Language Tutor Backend running on http://localhost:${PORT}`);
    });

    const shutdown = (signal: string) => {
      console.log(`[Server] ${signal} received; closing database connection...`);
      httpServer.close(() => {
        disconnectDB()
          .then(() => process.exit(0))
          .catch(error => {
            console.error('[Database] Shutdown failed:', error);
            process.exit(1);
          });
      });
    };
    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Fatal server startup failure:', error);
    process.exit(1);
  }
}

startServer();

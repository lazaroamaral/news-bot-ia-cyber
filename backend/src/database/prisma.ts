import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';
import * as path from 'path';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL || `file:${path.join(__dirname, '../../dev.db')}`,
      },
    },
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// Helper para conectar com retry
export async function connectWithRetry(maxRetries = 5, delay = 2000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await prisma.$connect();
      logger.info('✅ Conectado ao banco de dados');
      return;
    } catch (err) {
      logger.warn({ attempt: i + 1, maxRetries }, 'Tentando conectar ao banco...');
      if (i === maxRetries - 1) throw err;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

// Helper para desconectar graciosamente
export async function disconnectPrisma() {
  await prisma.$disconnect();
  logger.info('🔌 Desconectado do banco de dados');
}
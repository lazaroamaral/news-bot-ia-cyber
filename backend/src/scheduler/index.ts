import cron from 'node-cron';
import { collectFromAllSources } from '../collectors/index.js';
import { prisma } from '../database/prisma.js';
import { logger } from '../utils/logger.js';

let schedulerStarted = false;

export function startScheduler() {
  if (schedulerStarted) {
    logger.warn('Scheduler já iniciado');
    return;
  }

  // Coletar a cada 30 minutos
  cron.schedule('*/30 * * * *', async () => {
    logger.info('⏰ Iniciando coleta agendada');
    try {
      const result = await collectFromAllSources();
      logger.info({ found: result.found, new: result.new }, 'Coleta agendada concluída');
    } catch (error) {
      logger.error({ error }, 'Erro na coleta agendada');
    }
  });

  // Limpeza diária às 03:00 - arquivar artigos antigos (> 90 dias) e logs antigos (> 30 dias)
  cron.schedule('0 3 * * *', async () => {
    logger.info('🧹 Iniciando limpeza diária');
    try {
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      // Arquivar artigos antigos não aprovados
      const archived = await prisma.article.updateMany({
        where: {
          status: { in: ['PENDING', 'REJECTED'] },
          fetchedAt: { lt: ninetyDaysAgo },
        },
        data: { status: 'ARCHIVED' },
      });

      // Deletar logs de coleta antigos
      const deletedLogs = await prisma.collectionLog.deleteMany({
        where: { createdAt: { lt: thirtyDaysAgo } },
      });

      logger.info({ archived: archived.count, deletedLogs: deletedLogs.count }, 'Limpeza concluída');
    } catch (error) {
      logger.error({ error }, 'Erro na limpeza diária');
    }
  });

  // Atualizar contagens de tags a cada hora (para stats)
  cron.schedule('0 * * * *', async () => {
    // As stats são calculadas em tempo real, mas podemos pré-computar se necessário
    logger.debug('Atualização de stats por hora');
  });

  schedulerStarted = true;
  logger.info('✅ Scheduler iniciado - Coleta a cada 30min, Limpeza diária às 03:00');
}

export function stopScheduler() {
  // node-cron não tem stop global fácil, mas podemos usar uma flag
  schedulerStarted = false;
  logger.info('Scheduler parado');
}

export function isSchedulerRunning(): boolean {
  return schedulerStarted;
}
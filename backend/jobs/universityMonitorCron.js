import cron from 'node-cron';
import MonitoringConfig from '../models/MonitoringConfig.js';
import { runAllActiveMonitors } from '../services/universityMonitor.service.js';

let cronTask = null;
let isSyncRunning = false;

export async function executeMonitorCycle() {
  if (isSyncRunning) {
    return { skipped: true, reason: 'Sync already in progress' };
  }
  isSyncRunning = true;
  try {
    const results = await runAllActiveMonitors();
    await MonitoringConfig.findOneAndUpdate(
      { key: 'global_monitor_config' },
      { lastRunAt: new Date(), lastRunStatus: 'success' },
      { upsert: true }
    );
    return { skipped: false, results };
  } catch (err) {
    await MonitoringConfig.findOneAndUpdate(
      { key: 'global_monitor_config' },
      { lastRunAt: new Date(), lastRunStatus: `error: ${err.message}` },
      { upsert: true }
    );
    return { skipped: false, error: err.message };
  } finally {
    isSyncRunning = false;
  }
}

export async function startUniversityMonitorCron() {
  if (process.env.NODE_ENV === 'test') return;

  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }

  const config = await MonitoringConfig.findOne({ key: 'global_monitor_config' }).lean();
  if (config && config.cronEnabled === false) {
    console.log('[UniversityMonitorCron] Disabled via MonitoringConfig.');
    return;
  }

  const minutes = Math.max(5, Math.min(59, config?.intervalMinutes || 15));
  const expr = `*/${minutes} * * * *`;

  cronTask = cron.schedule(expr, () => {
    executeMonitorCycle().catch((err) =>
      console.error('[UniversityMonitorCron] Cycle error:', err.message)
    );
  });

  console.log(`[UniversityMonitorCron] Scheduled every ${minutes} minutes (${expr}).`);
}

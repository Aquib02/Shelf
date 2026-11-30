import SourceConfiguration from '../models/SourceConfiguration.js';
import { discoverFromSource } from '../services/noticeDiscovery.service.js';

let timer = null;

export async function runScheduledNoticeDiscovery() {
  try {
    const sources = await SourceConfiguration.find({ isEnabled: true });
    for (const src of sources) {
      await discoverFromSource(src);
    }
  } catch (err) {
    console.error('[NoticeScheduler] Error checking sources:', err.message);
  }
}

export function startNoticeScheduler() {
  if (process.env.NODE_ENV === 'test') return;
  const minutes = Math.max(5, Number(process.env.NOTICE_POLL_INTERVAL_MINUTES) || 30);
  const intervalMs = minutes * 60 * 1000;

  if (timer) clearInterval(timer);
  timer = setInterval(runScheduledNoticeDiscovery, intervalMs);
  if (timer.unref) timer.unref();
  console.log(`[NoticeScheduler] Polling enabled official university sources every ${minutes}m.`);
}

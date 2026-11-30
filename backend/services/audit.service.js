import AuditLog from '../models/AuditLog.js';

export async function recordAuditLog({ req, actor, action, targetModel, targetId = null, details = {} }) {
  try {
    const user = actor || req?.user;
    if (!user) return;

    await AuditLog.create({
      actor: user._id,
      actorEmail: user.email,
      action,
      targetModel,
      targetId: targetId ? String(targetId) : undefined,
      details,
      ipAddress: req?.ip || '',
      userAgent: req?.headers?.['user-agent'] || '',
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
  }
}

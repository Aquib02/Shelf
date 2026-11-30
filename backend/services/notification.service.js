import Notification from '../models/Notification.js';
import NotificationPreference from '../models/NotificationPreference.js';
import { sendEmail } from './email.service.js';

export async function dispatchNotification({
  title,
  message,
  type = 'notice',
  universityId = null,
  linkUrl = '/notices',
  createdBy = null,
}) {
  const notification = await Notification.create({
    title,
    message,
    type,
    university: universityId || null,
    linkUrl,
    createdBy,
  });

  // Queue email delivery asynchronously to opted-in students
  const prefQuery = { emailEnabled: true };
  if (universityId) {
    prefQuery.subscribedUniversities = universityId;
  }

  NotificationPreference.find(prefQuery)
    .populate('user', 'email name isActive')
    .lean()
    .then((prefs) => {
      const jobs = prefs
        .filter((p) => p.user?.isActive && p.user?.email)
        .map((p) =>
          sendEmail({
            to: p.user.email,
            subject: `[Shelf] ${title}`,
            text: `${message}\n\nView details: ${linkUrl}`,
            html: `<p><strong>${title}</strong></p><p>${message}</p>`,
          })
        );
      return Promise.allSettled(jobs);
    })
    .catch((err) => {
      console.error('[Notification] Email dispatch error:', err.message);
    });

  return notification;
}

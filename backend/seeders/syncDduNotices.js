import { connectDB, disconnectDB } from '../config/db.js';
import University from '../models/University.js';
import UniversitySource from '../models/UniversitySource.js';
import UniversityUpdate from '../models/UniversityUpdate.js';
import { monitorSingleSource } from '../services/universityMonitor.service.js';

const TARGET_COURSE_REGEX = /\b(b\.?a\.?|b\.?sc\.?|m\.?a\.?|m\.?sc\.?|b\.?tech|m\.?tech|ug|pg|semester|internal marks|practical marks|exam|timetable|datesheet|result|admit card)\b/i;
const EXCLUDE_REGEX = /\b(ph\.?d|ret\b|research eligibility|eventfile|naac|magaz|bhasha|icici|nasha|internship|afab|view all notices)\b/i;

async function filterAndPublishDdu() {
  await connectDB();

  const ddu = await University.findOne({ $or: [{ code: 'DDUGU' }, { slug: 'ddugu' }] });
  if (!ddu) throw new Error('DDUGU university not found');

  // Also add & sync ddugu.ac.in/notifications.php for full course notices
  let notifSource = await UniversitySource.findOne({
    university: ddu._id,
    pageUrl: 'https://ddugu.ac.in/notifications.php',
  });
  if (!notifSource) {
    notifSource = await UniversitySource.create({
      university: ddu._id,
      name: 'DDUGU Notifications Page',
      category: 'circulars-notices',
      pageUrl: 'https://ddugu.ac.in/notifications.php',
      sourceType: 'html_page',
      isActive: true,
    });
  }

  await monitorSingleSource(notifSource);

  const allDdu = await UniversityUpdate.find({ university: ddu._id });
  const toDeleteIds = [];
  const toPublishIds = [];

  for (const u of allDdu) {
    const text = `${u.title} ${u.description || ''} ${u.documentUrl || ''}`;
    if (EXCLUDE_REGEX.test(text) || !TARGET_COURSE_REGEX.test(text)) {
      toDeleteIds.push(u._id);
    } else {
      toPublishIds.push(u._id);
    }
  }

  if (toDeleteIds.length > 0) {
    await UniversityUpdate.deleteMany({ _id: { $in: toDeleteIds } });
  }

  if (toPublishIds.length > 0) {
    await UniversityUpdate.updateMany(
      { _id: { $in: toPublishIds } },
      { $set: { status: 'published', needsAdminReview: false, publishedAt: new Date() } }
    );
  }

  const published = await UniversityUpdate.find({ university: ddu._id, status: 'published' })
    .sort({ detectedAt: -1 })
    .select('title category documentUrl')
    .lean();

  console.log(`[DDU] Removed ${toDeleteIds.length} unrelated notices.`);
  console.log(`[DDU] Published ${published.length} BA/BSc/MA/MSc/BTech/MTech related notices:`);
  for (const p of published) {
    console.log(` - (${p.category}) ${p.title} -> ${p.documentUrl}`);
  }

  await disconnectDB();
}

filterAndPublishDdu()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[DDU] Error:', err);
    process.exit(1);
  });

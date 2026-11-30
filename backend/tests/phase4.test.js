import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.SUPER_ADMIN_EMAIL = 'admin@shelf.local';
process.env.SUPER_ADMIN_PASSWORD = 'AdminStrongPass123!';

import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { provisionSuperAdmin } from '../seeders/seedAdmin.js';
import SourceConfiguration from '../models/SourceConfiguration.js';
import Notice from '../models/Notice.js';
import { discoverFromSource } from '../services/noticeDiscovery.service.js';

describe('Shelf Phase 4 – Notice Management, Discovery & Notifications', () => {
  let adminToken = '';
  let studentToken = '';
  let uniId = '';

  before(async () => {
    await connectDB();
    await provisionSuperAdmin();

    const adminRes = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'admin@shelf.local',
      password: 'AdminStrongPass123!',
    });
    adminToken = adminRes.body.data.accessToken;

    const studentRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Notice Student',
      email: 'noticestudent@edu.in',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    studentToken = studentRes.body.data.accessToken;

    const uniRes = await request(app)
      .post('/api/v1/admin/universities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'University of Mumbai',
        shortName: 'MU',
        code: 'MU',
        state: 'Maharashtra',
        city: 'Mumbai',
      });
    uniId = uniRes.body.data.university._id;
  });

  after(async () => {
    await disconnectDB();
  });

  it('Student can subscribe to a university and receive notifications when Admin publishes a verified notice', async () => {
    const prefRes = await request(app)
      .put('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ emailEnabled: true, subscribedUniversities: [uniId] });
    assert.equal(prefRes.status, 200);

    const noticeRes = await request(app)
      .post('/api/v1/admin/notices')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Winter 2026 Exam Timetable Released',
        description: 'Official timetable for Engineering & Science.',
        university: uniId,
        category: 'timetable',
        officialSourceUrl: 'https://mu.ac.in/timetable.pdf',
      });
    assert.equal(noticeRes.status, 201);

    const pubList = await request(app).get('/api/v1/notices?category=timetable');
    assert.equal(pubList.status, 200);
    assert.equal(pubList.body.data.notices.length, 1);

    const notifList = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(notifList.status, 200);
    assert.equal(notifList.body.data.notifications.length, 1);
    assert.equal(notifList.body.data.notifications[0].isRead, false);

    const markRes = await request(app)
      .patch(`/api/v1/notifications/${notifList.body.data.notifications[0]._id}/read`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(markRes.status, 200);
  });

  it('Automated notice discovery puts new notices into Pending Verification (Draft) and prevents duplicates', async () => {
    const src = await SourceConfiguration.create({
      university: uniId,
      name: 'MU RSS Feed',
      sourceType: 'rss',
      sourceUrl: 'https://mu.ac.in/rss.xml',
      defaultCategory: 'exam_notification',
    });

    const mockRss = `
      <rss><channel>
        <item>
          <title>Revaluation Form Dates 2026</title>
          <link>https://mu.ac.in/reval-2026</link>
          <description>Apply before Dec 15.</description>
        </item>
      </channel></rss>
    `;
    const mockFetch = async () => ({
      ok: true,
      status: 200,
      text: async () => mockRss,
    });

    const run1 = await discoverFromSource(src, mockFetch);
    assert.equal(run1.ok, true);
    assert.equal(run1.newCount, 1);

    // Must NOT be auto-published
    const discoveredNotice = await Notice.findOne({ title: 'Revaluation Form Dates 2026' });
    assert.equal(discoveredNotice.verificationStatus, 'pending');
    assert.equal(discoveredNotice.publicationStatus, 'draft');

    // Duplicate check on second run
    const run2 = await discoverFromSource(src, mockFetch);
    assert.equal(run2.newCount, 0);
    assert.equal(run2.duplicateCount, 1);

    // Admin verifies & publishes
    const verRes = await request(app)
      .patch(`/api/v1/admin/notices/${discoveredNotice._id}/verify-publish`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'verified', publicationStatus: 'published', notify: true });
    assert.equal(verRes.status, 200);
    assert.equal(verRes.body.data.notice.publicationStatus, 'published');
  });

  it('Automated discovery stops cleanly on CAPTCHA-protected pages without bypassing', async () => {
    const src = await SourceConfiguration.create({
      university: uniId,
      name: 'Blocked Page',
      sourceType: 'public_page',
      sourceUrl: 'https://example.edu/protected',
    });
    const captchaFetch = async () => ({
      ok: true,
      status: 200,
      text: async () => '<html><div>Please verify you are human - cf-turnstile</div></html>',
    });

    const res = await discoverFromSource(src, captchaFetch);
    assert.equal(res.ok, false);
    assert.match(res.error, /CAPTCHA/i);
  });

  it('Auto-categorizes notices by title and supports opt-in autoPublish for trusted official sources', async () => {
    const src = await SourceConfiguration.create({
      university: uniId,
      name: 'MU Trusted JSON API',
      sourceType: 'api',
      sourceUrl: 'https://mu.ac.in/api/notices',
      autoPublish: true,
    });

    const mockApiFetch = async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify([
          { title: 'B.Tech Sem 4 Result Declared 2026', url: 'https://mu.ac.in/res1' },
          { title: 'B.Com Exam Timetable May 2026', url: 'https://mu.ac.in/tt1' },
        ]),
    });

    const res = await discoverFromSource(src, mockApiFetch);
    assert.equal(res.ok, true);
    assert.equal(res.newCount, 2);

    const resultNotice = await Notice.findOne({ title: 'B.Tech Sem 4 Result Declared 2026' });
    const ttNotice = await Notice.findOne({ title: 'B.Com Exam Timetable May 2026' });
    assert.equal(resultNotice.category, 'result');
    assert.equal(resultNotice.publicationStatus, 'published');
    assert.equal(ttNotice.category, 'timetable');
    assert.equal(ttNotice.publicationStatus, 'published');
  });
});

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
import { seedUpdateMonitoringDefaults } from '../seeders/seedUpdateMonitoring.js';
import UniversitySource from '../models/UniversitySource.js';
import UniversityUpdate from '../models/UniversityUpdate.js';
import { monitorSingleSource } from '../services/universityMonitor.service.js';

describe('Automated University Updates Monitoring System (AKTU)', () => {
  let adminToken = '';
  let aktuId = '';

  before(async () => {
    await connectDB();
    await provisionSuperAdmin();
    await seedUpdateMonitoringDefaults();

    const adminRes = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'admin@shelf.local',
      password: 'AdminStrongPass123!',
    });
    adminToken = adminRes.body.data.accessToken;

    const uniRes = await request(app)
      .post('/api/v1/admin/universities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dr. A.P.J. Abdul Kalam Technical University',
        shortName: 'AKTU',
        code: 'AKTU',
        state: 'Uttar Pradesh',
        city: 'Lucknow',
        officialWebsite: 'https://aktu.ac.in/',
      });
    aktuId = uniRes.body.data.university._id;
  });

  after(async () => {
    await disconnectDB();
  });

  it('Seeds all 8 monitoring categories (A-H)', async () => {
    const res = await request(app).get('/api/v1/updates/categories');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.categories.length, 8);
  });

  it('Extracts AKTU HTML announcements & relative PDF links, detects duplicates and revised versions via SHA-256', async () => {
    const src = await UniversitySource.create({
      university: aktuId,
      name: 'AKTU Homepage',
      category: 'circulars-notices',
      pageUrl: 'https://aktu.ac.in/',
      sourceType: 'homepage',
    });

    const htmlPage = `
      <html><body>
        <ul>
          <li><a href="/circulars/btech-cse-sem5-syllabus.pdf">B.Tech CSE Semester 5 Syllabus 2025-26</a></li>
          <li><a href="/circulars/odd-sem-exam-schedule.pdf">Odd Semester Examination Schedule 2026</a></li>
        </ul>
      </body></html>
    `;

    let pdfVersion = 1;
    const mockFetcher = async (url) => {
      if (url.endsWith('.pdf')) {
        return { status: 200, data: Buffer.from(`%PDF-1.4 content v${pdfVersion} for ${url}`) };
      }
      return { status: 200, data: htmlPage };
    };

    // Run 1: Detects 2 new pending updates
    const run1 = await monitorSingleSource(src, mockFetcher);
    assert.equal(run1.ok, true);
    assert.equal(run1.newUpdatesCount, 2);
    assert.equal(run1.revisedUpdatesCount, 0);

    // Run 2 (unchanged): Detects 2 duplicates, 0 new
    const run2 = await monitorSingleSource(src, mockFetcher);
    assert.equal(run2.newUpdatesCount, 0);
    assert.equal(run2.duplicateCount, 2);

    // Run 3 (modified PDF bytes at same filename!): Detects revised version v2!
    pdfVersion = 2;
    const run3 = await monitorSingleSource(src, mockFetcher);
    assert.equal(run3.revisedUpdatesCount, 2);

    const syllabusVersions = await UniversityUpdate.find({
      university: aktuId,
      title: 'B.Tech CSE Semester 5 Syllabus 2025-26',
    }).sort({ version: 1 });

    assert.equal(syllabusVersions.length, 2);
    assert.equal(syllabusVersions[0].version, 1);
    assert.equal(syllabusVersions[1].version, 2);
    assert.equal(syllabusVersions[1].isRevised, true);
    assert.equal(
      syllabusVersions[1].previousVersionReference.toString(),
      syllabusVersions[0]._id.toString()
    );
    assert.equal(syllabusVersions[1].category, 'syllabus-academic-updates');
  });

  it('Public API hides pending/rejected updates and exposes only approved published updates', async () => {
    const beforeApprove = await request(app).get('/api/v1/updates');
    assert.equal(beforeApprove.status, 200);
    assert.equal(beforeApprove.body.data.updates.length, 0);

    const pending = await UniversityUpdate.findOne({ status: 'pending' });
    const approveRes = await request(app)
      .patch(`/api/v1/admin/monitoring/updates/${pending._id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.update.status, 'published');

    const afterApprove = await request(app).get('/api/v1/updates');
    assert.equal(afterApprove.status, 200);
    assert.equal(afterApprove.body.data.updates.length, 1);
  });

  it('Admin can configure monitoring interval and view dashboard stats', async () => {
    const cfgRes = await request(app)
      .put('/api/v1/admin/monitoring/config')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ intervalMinutes: 15, cronEnabled: true });
    assert.equal(cfgRes.status, 200);
    assert.equal(cfgRes.body.data.config.intervalMinutes, 15);

    const dashRes = await request(app)
      .get('/api/v1/admin/monitoring/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.data.stats.totalUpdates, 4);
    assert.equal(dashRes.body.data.stats.publishedUpdates, 1);
    assert.equal(dashRes.body.data.stats.pendingUpdates, 3);
  });
});

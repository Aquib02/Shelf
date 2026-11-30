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
import { seedResourceCategories } from '../seeders/seedCategories.js';

describe('Shelf Phase 3 – Intelligent Search, Bookmarks, History & Reporting', () => {
  let adminToken = '';
  let studentToken = '';
  let resourceId = '';
  let reportId = '';

  before(async () => {
    await connectDB();
    await provisionSuperAdmin();
    await seedResourceCategories();

    const adminRes = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'admin@shelf.local',
      password: 'AdminStrongPass123!',
    });
    adminToken = adminRes.body.data.accessToken;

    const studentRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Phase3 Student',
      email: 'phase3@student.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    studentToken = studentRes.body.data.accessToken;

    const uniRes = await request(app)
      .post('/api/v1/admin/universities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dr. A.P.J. Abdul Kalam Technical University',
        shortName: 'AKTU',
        code: 'AKTU',
        state: 'Uttar Pradesh',
        city: 'Lucknow',
      });
    const uniId = uniRes.body.data.university._id;

    const courseRes = await request(app)
      .post('/api/v1/admin/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        university: uniId,
        name: 'Bachelor of Technology',
        shortName: 'B.Tech',
        code: 'BTECH',
      });
    const courseId = courseRes.body.data.course._id;

    const branchRes = await request(app)
      .post('/api/v1/admin/branches')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        university: uniId,
        course: courseId,
        name: 'Computer Science',
        shortName: 'CSE',
        code: 'CSE',
      });
    const branchId = branchRes.body.data.branch._id;

    const catRes = await request(app).get('/api/v1/resources/categories');
    const pyqCatId = catRes.body.data.categories.find((c) => c.slug === 'pyqs')._id;

    const fakePdf = Buffer.from('%PDF-1.4\n%%EOF');
    const resUpload = await request(app)
      .post('/api/v1/admin/resources/direct')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'AKTU B.Tech CSE DBMS Question Paper')
      .field('university', uniId)
      .field('course', courseId)
      .field('branch', branchId)
      .field('category', pyqCatId)
      .field('subjectCode', 'BCS501')
      .field('examYear', '2024')
      .field('publicationStatus', 'published')
      .field('verificationStatus', 'verified')
      .attach('files', fakePdf, { filename: 'aktu-dbms.pdf', contentType: 'application/pdf' });
    resourceId = resUpload.body.data.resource._id;
  });

  after(async () => {
    await disconnectDB();
  });

  it('Deterministic NLP search parses "AKTU B.Tech CSE DBMS PYQ 2024" and records search history for logged-in student', async () => {
    const res = await request(app)
      .get('/api/v1/resources/search?q=AKTU%20B.Tech%20CSE%20DBMS%20PYQ%202024')
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.parsedFilters.university, 'AKTU');
    assert.equal(res.body.data.parsedFilters.course, 'B.Tech');
    assert.equal(res.body.data.parsedFilters.branch, 'CSE');
    assert.equal(res.body.data.parsedFilters.categorySlug, 'pyqs');
    assert.equal(res.body.data.parsedFilters.examYear, 2024);
    assert.equal(res.body.data.resources.length, 1);

    const hist = await request(app)
      .get('/api/v1/student/search-history')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(hist.status, 200);
    assert.equal(hist.body.data.items.length, 1);
  });

  it('Autocomplete suggestions return matching university and resource', async () => {
    const res = await request(app).get('/api/v1/resources/suggestions?q=AKTU');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.suggestions.length >= 1);
  });

  it('Student can bookmark, view recently viewed, and record download history', async () => {
    const bmAdd = await request(app)
      .post(`/api/v1/student/bookmarks/${resourceId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(bmAdd.status, 201);

    const bmList = await request(app)
      .get('/api/v1/student/bookmarks')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(bmList.body.data.bookmarks.length, 1);

    // Accessing and downloading records RecentlyViewed and DownloadHistory
    await request(app)
      .get(`/api/v1/resources/${resourceId}/access?download=1`)
      .set('Authorization', `Bearer ${studentToken}`);

    const rv = await request(app)
      .get('/api/v1/student/recently-viewed')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(rv.body.data.items.length, 1);

    const dl = await request(app)
      .get('/api/v1/student/downloads')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(dl.body.data.items.length, 1);
  });

  it('Student can report a resource and Super Admin can resolve the report', async () => {
    const repRes = await request(app)
      .post('/api/v1/student/reports')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        resourceId,
        reason: 'broken_pdf',
        details: 'Page 3 is blank',
      });
    assert.equal(repRes.status, 201);
    reportId = repRes.body.data.report._id;

    const adminList = await request(app)
      .get('/api/v1/admin/reports')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.data.reports.length, 1);

    const resolveRes = await request(app)
      .patch(`/api/v1/admin/reports/${reportId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved', adminNote: 'Replaced file' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.data.report.status, 'resolved');
  });
});

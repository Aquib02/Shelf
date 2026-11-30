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

describe('Shelf Phase 2 – Resource Upload, Bulk Import, Verification & Login-Gated Access', () => {
  let adminToken = '';
  let studentToken = '';
  let uniId = '';
  let courseId = '';
  let categoryId = '';
  let uploadedResourceId = '';
  let externalResourceId = '';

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
      name: 'Phase2 Student',
      email: 'phase2student@edu.in',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    studentToken = studentRes.body.data.accessToken;

    const uniRes = await request(app)
      .post('/api/v1/admin/universities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Technical University',
        shortName: 'TTU',
        code: 'TTU',
        state: 'Delhi',
        city: 'New Delhi',
      });
    uniId = uniRes.body.data.university._id;

    const courseRes = await request(app)
      .post('/api/v1/admin/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        university: uniId,
        name: 'Bachelor of Technology',
        shortName: 'B.Tech',
        code: 'BTECH',
      });
    courseId = courseRes.body.data.course._id;

    const catRes = await request(app).get('/api/v1/resources/categories');
    categoryId = catRes.body.data.categories.find((c) => c.slug === 'pyqs')._id;
  });

  after(async () => {
    await disconnectDB();
  });

  it('Seeds all 9 primary resource categories', async () => {
    const res = await request(app).get('/api/v1/resources/categories');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.categories.length, 9);
  });

  it('Admin can direct-upload a PDF resource and publish it', async () => {
    const fakePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    const res = await request(app)
      .post('/api/v1/admin/resources/direct')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'TTU DBMS PYQ 2024')
      .field('university', uniId)
      .field('course', courseId)
      .field('category', categoryId)
      .field('examYear', '2024')
      .field('publicationStatus', 'published')
      .field('verificationStatus', 'verified')
      .attach('files', fakePdf, { filename: 'dbms-2024.pdf', contentType: 'application/pdf' });

    assert.equal(res.status, 201);
    uploadedResourceId = res.body.data.resource._id;
    assert.equal(res.body.data.resource.publicationStatus, 'published');
    assert.equal(res.body.data.resource.verificationStatus, 'verified');
  });

  it('Admin can attach an External URL resource and keep it as draft then publish', async () => {
    const res = await request(app)
      .post('/api/v1/admin/resources/external')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Official TTU Syllabus',
        university: uniId,
        course: courseId,
        category: categoryId,
        sourceUrl: 'https://ttu.ac.in/syllabus.pdf',
        isOfficialSource: true,
        publicationStatus: 'draft',
        verificationStatus: 'pending',
      });

    assert.equal(res.status, 201);
    externalResourceId = res.body.data.resource._id;

    // Draft should NOT appear in public listing
    const pubBefore = await request(app).get('/api/v1/resources');
    assert.equal(pubBefore.body.data.resources.some((r) => r._id === externalResourceId), false);

    // Publish it
    const pubPatch = await request(app)
      .patch(`/api/v1/admin/resources/${externalResourceId}/publication`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ publicationStatus: 'published' });
    assert.equal(pubPatch.status, 200);
  });

  it('Login-gated access: Guests can view metadata (without fileKey/sourceUrl) but get 401 on /access and /file', async () => {
    const listRes = await request(app).get('/api/v1/resources');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.resources.length, 2);
    for (const item of listRes.body.data.resources) {
      assert.equal(item.fileKey, undefined);
      assert.equal(item.sourceUrl, undefined);
    }

    const guestAccess = await request(app).get(`/api/v1/resources/${uploadedResourceId}/access`);
    assert.equal(guestAccess.status, 401);

    const guestFile = await request(app).get(`/api/v1/resources/${uploadedResourceId}/file`);
    assert.equal(guestFile.status, 401);

    const guestExternal = await request(app).get(`/api/v1/resources/${externalResourceId}/access`);
    assert.equal(guestExternal.status, 401);
  });

  it('Authenticated student can access PDF stream and external URL', async () => {
    const accessRes = await request(app)
      .get(`/api/v1/resources/${uploadedResourceId}/access`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(accessRes.status, 200);
    assert.equal(accessRes.body.data.accessType, 'file');

    const fileRes = await request(app)
      .get(`/api/v1/resources/${uploadedResourceId}/file?download=1`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(fileRes.status, 200);
    assert.match(fileRes.headers['content-type'], /application\/pdf/);

    const extRes = await request(app)
      .get(`/api/v1/resources/${externalResourceId}/access`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(extRes.status, 200);
    assert.equal(extRes.body.data.sourceUrl, 'https://ttu.ac.in/syllabus.pdf');
  });

  it('Admin can preview and execute bulk CSV + PDF import', async () => {
    const csvContent = [
      'filename,title,universityCode,courseCode,branchCode,periodNumber,subjectCode,categorySlug,examYear,author,language,description',
      'os-2024.pdf,TTU OS PYQ 2024,TTU,BTECH,,,BCS401,pyqs,2024,,English,OS Paper',
      'missing.pdf,Invalid Row,TTU,BTECH,,,BCS402,pyqs,2024,,English,Missing file',
    ].join('\n');

    const fakePdf = Buffer.from('%PDF-1.4\n%%EOF');
    const previewRes = await request(app)
      .post('/api/v1/admin/resources/bulk-preview')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('metadataCsv', Buffer.from(csvContent), { filename: 'meta.csv', contentType: 'text/csv' })
      .attach('files', fakePdf, { filename: 'os-2024.pdf', contentType: 'application/pdf' });

    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.body.data.validCount, 1);
    assert.equal(previewRes.body.data.invalidCount, 1);

    const importRes = await request(app)
      .post('/api/v1/admin/resources/bulk-import')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('publicationStatus', 'draft')
      .attach('metadataCsv', Buffer.from(csvContent), { filename: 'meta.csv', contentType: 'text/csv' })
      .attach('files', fakePdf, { filename: 'os-2024.pdf', contentType: 'application/pdf' });

    assert.equal(importRes.status, 201);
    assert.equal(importRes.body.data.job.successCount, 1);
    assert.equal(importRes.body.data.job.failedCount, 1);
  });

  it('Admin can mark resource outdated and delete resource', async () => {
    const verRes = await request(app)
      .patch(`/api/v1/admin/resources/${uploadedResourceId}/verification`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'outdated' });
    assert.equal(verRes.status, 200);
    assert.equal(verRes.body.data.resource.verificationStatus, 'outdated');

    const delRes = await request(app)
      .delete(`/api/v1/admin/resources/${uploadedResourceId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRes.status, 200);
  });
});

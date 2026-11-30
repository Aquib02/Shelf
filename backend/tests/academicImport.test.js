import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import * as XLSX from 'xlsx';

process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.SUPER_ADMIN_EMAIL = 'admin@shelf.local';
process.env.SUPER_ADMIN_PASSWORD = 'AdminStrongPass123!';

import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { provisionSuperAdmin } from '../seeders/seedAdmin.js';

function makeXlsxBuffer(rows) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

describe('Academic Structure Excel (.xlsx) Bulk Import', () => {
  let adminToken = '';
  let uniId = '';

  before(async () => {
    await connectDB();
    await provisionSuperAdmin();

    const adminRes = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'admin@shelf.local',
      password: 'AdminStrongPass123!',
    });
    adminToken = adminRes.body.data.accessToken;

    const uniRes = await request(app)
      .post('/api/v1/admin/universities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'AKTU',
        shortName: 'AKTU',
        code: 'AKTU',
        state: 'Uttar Pradesh',
        city: 'Lucknow',
      });
    uniId = uniRes.body.data.university._id;
  });

  after(async () => {
    await disconnectDB();
  });

  it('Downloads .xlsx template and imports Courses, Branches, Periods, and Subjects from Excel', async () => {
    const tplRes = await request(app)
      .get('/api/v1/admin/academic-import/subjects/template')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(tplRes.status, 200);

    // 1. Import Courses
    const coursesBuf = makeXlsxBuffer([
      ['name', 'shortName', 'code'],
      ['Bachelor of Technology', 'B.Tech', 'BTECH'],
    ]);
    const cRes = await request(app)
      .post('/api/v1/admin/academic-import/courses/confirm')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('universityId', uniId)
      .attach('spreadsheet', coursesBuf, {
        filename: 'courses.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    assert.equal(cRes.status, 201);
    assert.equal(cRes.body.data.job.successCount, 1);

    // 2. Import Branches
    const branchesBuf = makeXlsxBuffer([
      ['courseCode', 'name', 'shortName', 'code'],
      ['BTECH', 'Computer Science', 'CSE', 'CSE'],
    ]);
    const bRes = await request(app)
      .post('/api/v1/admin/academic-import/branches/confirm')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('universityId', uniId)
      .attach('spreadsheet', branchesBuf, {
        filename: 'branches.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    assert.equal(bRes.status, 201);
    assert.equal(bRes.body.data.job.successCount, 1);

    // 3. Import Periods
    const periodsBuf = makeXlsxBuffer([
      ['courseCode', 'name', 'periodNumber', 'periodType'],
      ['', 'Semester 1', 1, 'semester'],
    ]);
    const pRes = await request(app)
      .post('/api/v1/admin/academic-import/periods/confirm')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('universityId', uniId)
      .attach('spreadsheet', periodsBuf, {
        filename: 'periods.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    assert.equal(pRes.status, 201);
    assert.equal(pRes.body.data.job.successCount, 1);

    // 4. Preview & Import Subjects (using Course,Branch,Period,Subject Code,Subject Name + Roman numeral Semester I + CSE Stream)
    const subjectsBuf = makeXlsxBuffer([
      ['Course', 'Branch', 'Period', 'Subject Code', 'Subject Name'],
      ['B.Tech', 'CSE Stream', 'Semester I', 'BAS101', 'Engineering Physics'],
      ['UNKNOWN', 'CSE Stream', 'Semester I', 'BAD101', 'Bad Row'],
    ]);
    const prevRes = await request(app)
      .post('/api/v1/admin/academic-import/subjects/preview')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('universityId', uniId)
      .attach('spreadsheet', subjectsBuf, {
        filename: 'subjects.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    assert.equal(prevRes.status, 200);
    assert.equal(prevRes.body.data.validCount, 1);
    assert.equal(prevRes.body.data.invalidCount, 1);

    const sRes = await request(app)
      .post('/api/v1/admin/academic-import/subjects/confirm')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('universityId', uniId)
      .attach('spreadsheet', subjectsBuf, {
        filename: 'subjects.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    assert.equal(sRes.status, 201);
    assert.equal(sRes.body.data.job.successCount, 1);
    assert.equal(sRes.body.data.job.failedCount, 1);
  });
});

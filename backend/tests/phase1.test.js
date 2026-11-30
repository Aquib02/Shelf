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

describe('Shelf Phase 1 – Auth, RBAC, University & Academic Structure APIs', () => {
  let studentToken = '';
  let adminToken = '';
  let createdUniversityId = '';
  let createdCourseId = '';
  let createdBranchId = '';
  let createdPeriodId = '';

  before(async () => {
    await connectDB();
    await provisionSuperAdmin();
  });

  after(async () => {
    await disconnectDB();
  });

  it('GET /api/v1/health returns 200 and connected dbState', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.dbState, 'connected');
  });

  it('POST /api/v1/auth/register registers a student (ignoring any injected role) and rejects duplicate email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@student.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      role: 'super_admin',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.role, 'student');
    assert.ok(res.body.data.accessToken);
    studentToken = res.body.data.accessToken;

    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Aarav Duplicate',
      email: 'aarav@student.edu',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    assert.equal(dup.status, 409);
  });

  it('POST /api/v1/auth/login logs in student and rejects admin login on student portal', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'aarav@student.edu',
      password: 'Password123!',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.role, 'student');

    const adminOnStudent = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@shelf.local',
      password: 'AdminStrongPass123!',
    });
    assert.equal(adminOnStudent.status, 403);
  });

  it('POST /api/v1/auth/admin/login rejects students and authenticates Super Admin', async () => {
    const studentOnAdmin = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'aarav@student.edu',
      password: 'Password123!',
    });
    assert.equal(studentOnAdmin.status, 403);

    const adminRes = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'admin@shelf.local',
      password: 'AdminStrongPass123!',
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.data.user.role, 'super_admin');
    adminToken = adminRes.body.data.accessToken;
  });

  it('RBAC: Guests and students cannot access /api/v1/admin/* routes', async () => {
    const guestRes = await request(app).get('/api/v1/admin/stats');
    assert.equal(guestRes.status, 401);

    const studentRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentRes.status, 403);

    const studentCreateUni = await request(app)
      .post('/api/v1/admin/universities')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        name: 'Fake Uni',
        shortName: 'FAKE',
        code: 'FAKE',
        state: 'Delhi',
        city: 'New Delhi',
      });
    assert.equal(studentCreateUni.status, 403);
  });

  it('Admin can create a University, Course, Branch, AcademicPeriod, and Subject dynamically', async () => {
    const uniRes = await request(app)
      .post('/api/v1/admin/universities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Savitribai Phule Pune University',
        shortName: 'SPPU',
        code: 'SPPU',
        country: 'India',
        state: 'Maharashtra',
        city: 'Pune',
        officialWebsite: 'http://www.unipune.ac.in',
        structure: {
          systemType: 'semester',
          usesFaculties: false,
          usesBranches: true,
          periodLabel: 'Semester',
        },
      });
    assert.equal(uniRes.status, 201);
    createdUniversityId = uniRes.body.data.university._id;

    const courseRes = await request(app)
      .post('/api/v1/admin/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        university: createdUniversityId,
        name: 'Bachelor of Engineering',
        shortName: 'B.E.',
        code: 'BE',
        degreeLevel: 'UG',
        durationValue: 4,
        durationUnit: 'years',
        systemType: 'semester',
      });
    assert.equal(courseRes.status, 201);
    createdCourseId = courseRes.body.data.course._id;

    const branchRes = await request(app)
      .post('/api/v1/admin/branches')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        university: createdUniversityId,
        course: createdCourseId,
        name: 'Computer Engineering',
        shortName: 'COMP',
        code: 'COMP',
      });
    assert.equal(branchRes.status, 201);
    createdBranchId = branchRes.body.data.branch._id;

    const periodRes = await request(app)
      .post('/api/v1/admin/periods')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        university: createdUniversityId,
        course: createdCourseId,
        name: 'Semester 5',
        periodNumber: 5,
        periodType: 'semester',
      });
    assert.equal(periodRes.status, 201);
    createdPeriodId = periodRes.body.data.period._id;

    const subjectRes = await request(app)
      .post('/api/v1/admin/subjects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        university: createdUniversityId,
        course: createdCourseId,
        branch: createdBranchId,
        academicPeriod: createdPeriodId,
        name: 'Database Management Systems',
        code: '310241',
        credits: 4,
      });
    assert.equal(subjectRes.status, 201);
  });

  it('Public discovery endpoints return created university, structure, and subjects', async () => {
    const listRes = await request(app).get('/api/v1/universities?search=SPPU');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.universities.length, 1);

    const treeRes = await request(app).get(`/api/v1/universities/${createdUniversityId}/structure`);
    assert.equal(treeRes.status, 200);
    assert.equal(treeRes.body.data.courses.length, 1);
    assert.equal(treeRes.body.data.branches.length, 1);
    assert.equal(treeRes.body.data.periods.length, 1);

    const subRes = await request(app).get(
      `/api/v1/universities/${createdUniversityId}/subjects?courseId=${createdCourseId}&branchId=${createdBranchId}`
    );
    assert.equal(subRes.status, 200);
    assert.equal(subRes.body.data.subjects.length, 1);
    assert.equal(subRes.body.data.subjects[0].code, '310241');
  });

  it('Admin stats & audit logs reflect real database records', async () => {
    const statsRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.stats.totalUniversities, 1);
    assert.equal(statsRes.body.data.stats.totalCourses, 1);
    assert.equal(statsRes.body.data.stats.totalSubjects, 1);
    assert.ok(statsRes.body.data.recentActivity.length >= 1);
  });

  it('Student and Super Admin can update their password via POST /api/v1/auth/change-password', async () => {
    const unauth = await request(app).post('/api/v1/auth/change-password').send({
      currentPassword: 'Password123!',
      newPassword: 'NewPassword123!',
      confirmNewPassword: 'NewPassword123!',
    });
    assert.equal(unauth.status, 401);

    const wrongCur = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        currentPassword: 'WrongPassword!',
        newPassword: 'NewPassword123!',
        confirmNewPassword: 'NewPassword123!',
      });
    assert.equal(wrongCur.status, 400);

    const studentChange = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        currentPassword: 'Password123!',
        newPassword: 'NewPassword123!',
        confirmNewPassword: 'NewPassword123!',
      });
    assert.equal(studentChange.status, 200);

    const loginNew = await request(app).post('/api/v1/auth/login').send({
      email: 'aarav@student.edu',
      password: 'NewPassword123!',
    });
    assert.equal(loginNew.status, 200);

    const adminChange = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        currentPassword: 'AdminStrongPass123!',
        newPassword: 'NewAdminPass123!',
        confirmNewPassword: 'NewAdminPass123!',
      });
    assert.equal(adminChange.status, 200);

    const adminLoginNew = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'admin@shelf.local',
      password: 'NewAdminPass123!',
    });
    assert.equal(adminLoginNew.status, 200);

    // Public forgot-password must never issue a reset token for Super Admin
    const adminForgot = await request(app).post('/api/v1/auth/forgot-password').send({
      email: 'admin@shelf.local',
    });
    assert.equal(adminForgot.status, 200);
    assert.equal(adminForgot.body.data.devResetToken, undefined);
  });
});

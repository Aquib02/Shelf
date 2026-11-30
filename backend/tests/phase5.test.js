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

describe('Shelf Phase 5 – Website CMS, Theme Customization & Analytics', () => {
  let adminToken = '';

  before(async () => {
    await connectDB();
    await provisionSuperAdmin();

    const adminRes = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'admin@shelf.local',
      password: 'AdminStrongPass123!',
    });
    adminToken = adminRes.body.data.accessToken;
  });

  after(async () => {
    await disconnectDB();
  });

  it('CMS draft & publish workflow works and hides unpublished drafts from public', async () => {
    const draftRes = await request(app)
      .put('/api/v1/admin/cms/pages/about')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'About Shelf Draft',
        content: { body: 'Draft body' },
        publish: false,
      });
    assert.equal(draftRes.status, 200);

    const pub404 = await request(app).get('/api/v1/cms/pages/about');
    assert.equal(pub404.status, 404);

    const pubRes = await request(app)
      .put('/api/v1/admin/cms/pages/about')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'About Shelf',
        content: { body: 'Published mission statement' },
        seoTitle: 'About | Shelf',
        publish: true,
      });
    assert.equal(pubRes.status, 200);

    const publicGet = await request(app).get('/api/v1/cms/pages/about');
    assert.equal(publicGet.status, 200);
    assert.equal(publicGet.body.data.page.publishedContent.body, 'Published mission statement');
  });

  it('Theme customization validates controlled tokens and supports draft & publish', async () => {
    const invalidRes = await request(app)
      .put('/api/v1/admin/cms/theme')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ primaryColor: 'not-a-hex' });
    assert.equal(invalidRes.status, 400);

    const validRes = await request(app)
      .put('/api/v1/admin/cms/theme')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ primaryColor: '#1d4ed8', mode: 'dark', publish: true });
    assert.equal(validRes.status, 200);

    const siteRes = await request(app).get('/api/v1/cms/site');
    assert.equal(siteRes.status, 200);
    assert.equal(siteRes.body.data.theme.primaryColor, '#1d4ed8');
    assert.equal(siteRes.body.data.theme.mode, 'dark');
  });

  it('Analytics endpoint and CSV export return real database metrics', async () => {
    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analyticsRes.status, 200);
    assert.ok('storageUsage' in analyticsRes.body.data);
    assert.ok(Array.isArray(analyticsRes.body.data.mostDownloaded));

    const csvRes = await request(app)
      .get('/api/v1/admin/analytics/export')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
  });
});

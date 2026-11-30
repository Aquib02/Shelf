import { z } from 'zod';
import WebsitePage from '../models/WebsitePage.js';
import HomepageSection from '../models/HomepageSection.js';
import ThemeSetting from '../models/ThemeSetting.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { recordAuditLog } from '../services/audit.service.js';

const DEFAULT_SECTIONS = [
  { key: 'hero', title: 'Hero & Global Search', isVisible: true, displayOrder: 1 },
  { key: 'categories', title: 'Explore Resource Categories', isVisible: true, displayOrder: 2 },
  { key: 'universities', title: 'Browse Universities', isVisible: true, displayOrder: 3 },
  { key: 'recent_resources', title: 'Recently Uploaded Resources', isVisible: true, displayOrder: 4 },
  { key: 'popular_pyqs', title: 'Popular Previous Year Papers', isVisible: true, displayOrder: 5 },
  { key: 'faq', title: 'Frequently Asked Questions', isVisible: true, displayOrder: 6 },
];

const themeSchema = z.object({
  mode: z.enum(['light', 'dark']).optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid primary hex color').optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid secondary hex color').optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid accent hex color').optional(),
  backgroundColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid background hex color').optional(),
  fontFamily: z.enum(['Inter', 'Plus Jakarta Sans', 'Roboto', 'Merriweather', 'system-ui']).optional(),
  buttonStyle: z.enum(['rounded', 'pill', 'sharp']).optional(),
  cardStyle: z.enum(['elevated', 'bordered', 'flat']).optional(),
  borderRadius: z.enum(['sm', 'md', 'lg', 'xl']).optional(),
  homepageLayoutPreset: z.enum(['classic', 'compact', 'discovery']).optional(),
});

async function ensureDefaultSections() {
  const count = await HomepageSection.countDocuments();
  if (count === 0) {
    await HomepageSection.insertMany(DEFAULT_SECTIONS);
  }
}

// Public CMS
export const getPublicSiteConfig = asyncHandler(async (_req, res) => {
  await ensureDefaultSections();
  const [pages, sections, themeDoc] = await Promise.all([
    WebsitePage.find({ status: 'published' }).select('slug title publishedContent seoTitle seoDescription').lean(),
    HomepageSection.find({ isVisible: true }).sort({ displayOrder: 1 }).lean(),
    ThemeSetting.findOne({ key: 'active_theme' }).lean(),
  ]);

  const pagesMap = Object.fromEntries(pages.map((p) => [p.slug, p]));
  res.status(200).json(
    new ApiResponse(200, {
      pages: pagesMap,
      sections,
      theme: themeDoc?.published || null,
    })
  );
});

export const getPublicPage = asyncHandler(async (req, res) => {
  const page = await WebsitePage.findOne({ slug: req.params.slug.toLowerCase(), status: 'published' }).lean();
  if (!page) throw new ApiError(404, 'Page not found.');
  res.status(200).json(new ApiResponse(200, { page }));
});

// Admin CMS
export const adminGetCmsState = asyncHandler(async (_req, res) => {
  await ensureDefaultSections();
  const [pages, sections, themeDoc] = await Promise.all([
    WebsitePage.find().sort({ slug: 1 }).lean(),
    HomepageSection.find().sort({ displayOrder: 1 }).lean(),
    ThemeSetting.findOne({ key: 'active_theme' }).lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      pages,
      sections,
      theme: themeDoc || (await ThemeSetting.create({ key: 'active_theme' })),
    })
  );
});

export const upsertWebsitePage = asyncHandler(async (req, res) => {
  const slug = req.params.slug.toLowerCase();
  const { title, content, seoTitle = '', seoDescription = '', publish = false } = req.body;

  if (!title) throw new ApiError(400, 'Page title is required.');

  const existing = await WebsitePage.findOne({ slug });
  const update = {
    slug,
    title,
    draftContent: content || {},
    seoTitle,
    seoDescription,
    updatedBy: req.user._id,
    ...(publish
      ? {
          publishedContent: content || {},
          status: 'published',
          publishedAt: new Date(),
        }
      : existing
      ? {}
      : { status: 'draft' }),
  };

  const page = await WebsitePage.findOneAndUpdate({ slug }, update, { new: true, upsert: true });

  await recordAuditLog({
    req,
    action: publish ? 'PUBLISH_CMS_PAGE' : 'SAVE_CMS_DRAFT',
    targetModel: 'WebsitePage',
    targetId: page._id,
    details: { slug, publish },
  });

  res.status(200).json(new ApiResponse(200, { page }, publish ? 'Page published' : 'Draft saved'));
});

export const updateHomepageSections = asyncHandler(async (req, res) => {
  const { sections } = req.body;
  if (!Array.isArray(sections)) throw new ApiError(400, 'sections array is required.');

  for (const s of sections) {
    await HomepageSection.findOneAndUpdate(
      { key: s.key },
      {
        title: s.title,
        subtitle: s.subtitle || '',
        isVisible: Boolean(s.isVisible),
        displayOrder: Number(s.displayOrder) || 1,
        config: s.config || {},
      },
      { upsert: true }
    );
  }

  const updated = await HomepageSection.find().sort({ displayOrder: 1 }).lean();
  await recordAuditLog({
    req,
    action: 'UPDATE_HOMEPAGE_SECTIONS',
    targetModel: 'HomepageSection',
    details: { count: updated.length },
  });

  res.status(200).json(new ApiResponse(200, { sections: updated }, 'Homepage sections updated'));
});

export const updateThemeSettings = asyncHandler(async (req, res) => {
  const { publish = false, ...themeFields } = req.body;
  const parsed = themeSchema.safeParse(themeFields);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message || 'Invalid theme settings.');
  }

  let doc = await ThemeSetting.findOne({ key: 'active_theme' });
  if (!doc) doc = new ThemeSetting({ key: 'active_theme' });

  doc.draft = { ...(doc.draft?.toObject?.() || doc.draft || {}), ...parsed.data };
  if (publish) {
    doc.published = { ...doc.draft.toObject() };
    doc.publishedAt = new Date();
  }
  doc.updatedBy = req.user._id;
  await doc.save();

  await recordAuditLog({
    req,
    action: publish ? 'PUBLISH_THEME' : 'SAVE_THEME_DRAFT',
    targetModel: 'ThemeSetting',
    targetId: doc._id,
    details: { publish, mode: doc.draft.mode },
  });

  res.status(200).json(
    new ApiResponse(200, { theme: doc }, publish ? 'Theme published' : 'Theme draft saved')
  );
});

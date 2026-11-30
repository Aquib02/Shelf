import crypto from 'crypto';
import Notice from '../models/Notice.js';
import { dispatchNotification } from './notification.service.js';

function computeHash(universityId, title, url) {
  return crypto
    .createHash('sha256')
    .update(`${universityId}:${title.trim().toLowerCase()}:${(url || '').trim()}`)
    .digest('hex');
}

export function classifyNoticeCategory(title = '', description = '', fallback = 'exam_notification') {
  const text = `${title} ${description}`.toLowerCase();
  if (/\b(timetable|time table|datesheet|date sheet|exam schedule|schedule of exam)\b/.test(text)) {
    return 'timetable';
  }
  if (/\b(admit card|hall ticket|roll number)\b/.test(text)) {
    return 'admit_card';
  }
  if (/\b(result|results|merit list|scorecard|marks)\b/.test(text)) {
    return 'result';
  }
  if (/\b(revaluation|re-evaluation|scrutiny|challenge evaluation|rechecking)\b/.test(text)) {
    return 'revaluation';
  }
  if (/\b(registration|exam form|examination form|last date|deadline)\b/.test(text)) {
    return 'registration_deadline';
  }
  if (/\b(academic calendar|holiday list|session calendar)\b/.test(text)) {
    return 'academic_calendar';
  }
  if (/\b(circular|office order|general notice)\b/.test(text)) {
    return 'circular';
  }
  return fallback || 'exam_notification';
}

export function extractRssItems(xmlText) {
  const items = [];
  const itemMatches = xmlText.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches) {
    const title = (block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '')
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .trim();
    const link = (block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] || '').trim();
    const description = (block.match(/<description[^>]*>([\s\S]*?)<\/description>/i)?.[1] || '')
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (title) items.push({ title, officialSourceUrl: link, description });
  }
  return items;
}

export function extractApiItems(jsonData) {
  const arr = Array.isArray(jsonData) ? jsonData : jsonData?.items || jsonData?.notices || [];
  return arr
    .filter((i) => i && i.title)
    .map((i) => ({
      title: String(i.title).trim(),
      officialSourceUrl: String(i.url || i.link || '').trim(),
      description: String(i.description || '').trim(),
    }));
}

export function extractPublicPageLinks(htmlText, baseUrl) {
  const items = [];
  const anchorRegex = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRegex.exec(htmlText)) !== null && items.length < 30) {
    const href = match[1].trim();
    const text = match[2].replace(/<[^>]+>/g, '').trim();
    if (text.length < 10 || href.startsWith('#') || href.startsWith('javascript:')) continue;
    let resolvedUrl = href;
    try {
      resolvedUrl = new URL(href, baseUrl).toString();
    } catch {
      continue;
    }
    items.push({ title: text, officialSourceUrl: resolvedUrl, description: '' });
  }
  return items;
}

export async function discoverFromSource(sourceConfig, fetchImpl = fetch) {
  let discovered = [];
  let newCount = 0;
  let duplicateCount = 0;

  try {
    const response = await fetchImpl(sourceConfig.sourceUrl, {
      headers: { 'User-Agent': 'ShelfBot/1.0 (+https://shelf.local)' },
    });

    if (response.status === 401 || response.status === 403) {
      throw new Error(`Access restricted by source (${response.status}); skipped.`);
    }
    if (!response.ok) {
      throw new Error(`Source returned HTTP ${response.status}`);
    }

    const bodyText = await response.text();
    if (/captcha|cf-turnstile|verify you are human/i.test(bodyText)) {
      throw new Error('Source is protected by anti-bot/CAPTCHA gate; skipped.');
    }

    if (sourceConfig.sourceType === 'api') {
      discovered = extractApiItems(JSON.parse(bodyText));
    } else if (sourceConfig.sourceType === 'rss') {
      discovered = extractRssItems(bodyText);
    } else {
      discovered = extractPublicPageLinks(bodyText, sourceConfig.sourceUrl);
    }

    const shouldAutoPublish = Boolean(sourceConfig.autoPublish);

    for (const item of discovered) {
      const contentHash = computeHash(sourceConfig.university, item.title, item.officialSourceUrl);
      const exists = await Notice.findOne({ contentHash }).lean();
      if (exists) {
        duplicateCount += 1;
        continue;
      }

      const category = classifyNoticeCategory(
        item.title,
        item.description,
        sourceConfig.defaultCategory || 'exam_notification'
      );

      const notice = await Notice.create({
        title: item.title.slice(0, 300),
        description: item.description.slice(0, 4000),
        category,
        university: sourceConfig.university,
        officialSourceUrl: item.officialSourceUrl,
        discoveryMethod: sourceConfig.sourceType,
        contentHash,
        verificationStatus: shouldAutoPublish ? 'verified' : 'pending',
        publicationStatus: shouldAutoPublish ? 'published' : 'draft',
        publishedAt: shouldAutoPublish ? new Date() : null,
      });

      if (shouldAutoPublish) {
        await dispatchNotification({
          title: notice.title,
          message: notice.description || `New ${category.replace(/_/g, ' ')} published.`,
          type: category === 'timetable' ? 'timetable' : 'notice',
          universityId: sourceConfig.university,
          linkUrl: '/notices',
        });
      }

      newCount += 1;
    }

    sourceConfig.lastCheckedAt = new Date();
    sourceConfig.lastStatus = 'success';
    sourceConfig.lastError = '';
    await sourceConfig.save();

    return { ok: true, discoveredCount: discovered.length, newCount, duplicateCount };
  } catch (err) {
    sourceConfig.lastCheckedAt = new Date();
    sourceConfig.lastStatus = 'error';
    sourceConfig.lastError = err.message;
    await sourceConfig.save();
    return { ok: false, error: err.message, newCount: 0, duplicateCount: 0 };
  }
}

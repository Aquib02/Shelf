import crypto from 'crypto';
import axios from 'axios';
import * as cheerio from 'cheerio';
import UniversitySource from '../models/UniversitySource.js';
import UniversityUpdate from '../models/UniversityUpdate.js';
import MonitoringLog from '../models/MonitoringLog.js';
import { classifyUniversityUpdate } from './aiClassification.service.js';

const USER_AGENT = 'ShelfMonitor/1.0 (+https://shelf.local)';
const DOC_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx'];

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

async function fetchWithRetry(url, options = {}, retries = 2) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await axios.get(url, {
        timeout: 15000,
        maxRedirects: 5,
        headers: { 'User-Agent': USER_AGENT },
        validateStatus: (s) => s < 500,
        ...options,
      });
      if (res.status === 401 || res.status === 403) {
        throw new Error(`Access blocked (${res.status}) – skipping protected resource`);
      }
      if (res.status >= 400) {
        throw new Error(`HTTP ${res.status} returned from ${url}`);
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (err.message.includes('Access blocked')) throw err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

function resolveUrl(href, baseUrl) {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return '';
  }
}

function detectFormat(url) {
  const lower = (url || '').toLowerCase().split('?')[0];
  for (const ext of DOC_EXTENSIONS) {
    if (lower.endsWith(ext)) return ext.replace('.', '');
  }
  return 'html';
}

export function extractUpdatesFromHtml(html, baseUrl) {
  const $ = cheerio.load(html);
  const items = [];
  const seenUrls = new Set();

  $('a[href]').each((_idx, el) => {
    if (items.length >= 60) return;
    const rawHref = ($(el).attr('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:')) {
      return;
    }

    const resolved = resolveUrl(rawHref, baseUrl);
    if (!resolved || seenUrls.has(resolved)) return;

    const title = $(el).text().replace(/\s+/g, ' ').trim();
    const format = detectFormat(resolved);
    const isDoc = format !== 'html';
    const isRelevantText =
      title.length >= 12 &&
      /(circular|notice|syllabus|exam|result|calendar|admission|scholarship|schedule|datesheet|admit|merit|counselling|form|notification|order|revised)/i.test(
        `${title} ${resolved}`
      );

    if (!isDoc && !isRelevantText) return;
    seenUrls.add(resolved);

    const cleanTitle = title.length >= 5 ? title : resolved.split('/').pop() || 'University Update';
    items.push({
      title: cleanTitle.slice(0, 400),
      sourceUrl: baseUrl,
      documentUrl: resolved,
      documentFormat: format,
      description: $(el).closest('li, tr, div, p').text().replace(/\s+/g, ' ').trim().slice(0, 600),
    });
  });

  return items;
}

export function extractUpdatesFromSitemap(xml, baseUrl) {
  const $ = cheerio.load(xml, { xmlMode: true });
  const items = [];
  $('url > loc').each((_i, el) => {
    if (items.length >= 60) return;
    const loc = $(el).text().trim();
    if (!loc) return;
    const format = detectFormat(loc);
    if (format !== 'html' || /(circular|notice|syllabus|exam|result|calendar|admission|scholarship)/i.test(loc)) {
      items.push({
        title: loc.split('/').pop() || loc,
        sourceUrl: baseUrl,
        documentUrl: loc,
        documentFormat: format,
        description: '',
      });
    }
  });
  return items;
}

async function computeDocumentFingerprint(item, fetcher) {
  if (item.documentFormat === 'pdf') {
    try {
      const res = await fetcher(item.documentUrl, { responseType: 'arraybuffer', maxContentLength: 15 * 1024 * 1024 });
      const buffer = Buffer.from(res.data);
      const hash = sha256(buffer);
      let extractedText = '';
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const parsed = await pdfParse(buffer);
        extractedText = (parsed?.text || '').slice(0, 3000);
      } catch {
        // PDF text extraction optional; SHA-256 buffer hash still succeeds
      }
      return { documentHash: hash, extractedText };
    } catch {
      // Fallback to normalized URL + title hash if remote PDF temporarily unreachable
    }
  }
  return {
    documentHash: sha256(`${item.documentUrl}|${item.title.toLowerCase()}|${item.description.toLowerCase()}`),
    extractedText: item.description,
  };
}

export async function monitorSingleSource(source, fetcher = fetchWithRetry) {
  const started = Date.now();
  let newUpdatesCount = 0;
  let revisedUpdatesCount = 0;
  let duplicateCount = 0;

  try {
    const res = await fetcher(source.pageUrl, { responseType: 'text' });
    const bodyText = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);

    if (/captcha|cf-turnstile|verify you are human/i.test(bodyText)) {
      throw new Error('CAPTCHA or anti-bot gate detected; stopped safely.');
    }

    let extracted = [];
    if (source.sourceType === 'sitemap') {
      extracted = extractUpdatesFromSitemap(bodyText, source.pageUrl);
    } else if (source.sourceType === 'api') {
      const json = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
      const arr = Array.isArray(json) ? json : json?.items || json?.updates || [];
      extracted = arr
        .filter((x) => x?.title)
        .map((x) => ({
          title: String(x.title).trim(),
          sourceUrl: source.pageUrl,
          documentUrl: resolveUrl(x.documentUrl || x.url || source.pageUrl, source.pageUrl),
          documentFormat: detectFormat(x.documentUrl || x.url || ''),
          description: String(x.description || '').trim(),
        }));
    } else {
      extracted = extractUpdatesFromHtml(bodyText, source.pageUrl);
    }

    for (const item of extracted) {
      const { documentHash, extractedText } = await computeDocumentFingerprint(item, fetcher);

      const exactDup = await UniversityUpdate.findOne({
        university: source.university,
        documentHash,
      }).lean();

      if (exactDup) {
        duplicateCount += 1;
        continue;
      }

      // Check if an earlier version exists with same documentUrl or same title (modified document!)
      const existingVersion = await UniversityUpdate.findOne({
        university: source.university,
        $or: [
          ...(item.documentUrl ? [{ documentUrl: item.documentUrl }] : []),
          { title: item.title },
        ],
      })
        .sort({ version: -1 })
        .lean();

      const classification = await classifyUniversityUpdate({
        title: item.title,
        description: item.description,
        extractedText,
        fallbackCategory: source.category,
      });

      const isRevised = Boolean(existingVersion) || classification.isRevisedHint;
      const version = existingVersion ? existingVersion.version + 1 : 1;

      await UniversityUpdate.create({
        university: source.university,
        source: source._id,
        title: item.title,
        description: item.description,
        category: classification.category,
        sourceUrl: item.sourceUrl,
        documentUrl: item.documentUrl,
        documentFormat: item.documentFormat,
        documentHash,
        detectedAt: new Date(),
        status: 'pending',
        affectedCourse: classification.affectedCourse,
        branch: classification.branch,
        semester: classification.semester,
        academicSession: classification.academicSession,
        isRevised,
        version,
        previousVersionReference: existingVersion?._id || null,
        aiSummary: classification.aiSummary,
        needsAdminReview: classification.needsAdminReview,
      });

      if (existingVersion) {
        revisedUpdatesCount += 1;
      } else {
        newUpdatesCount += 1;
      }
    }

    source.lastCheckedAt = new Date();
    source.lastSuccessfulCheck = new Date();
    source.monitoringStatus = 'healthy';
    source.lastError = '';
    await source.save();

    await MonitoringLog.create({
      source: source._id,
      university: source.university,
      status: 'success',
      newUpdatesCount,
      revisedUpdatesCount,
      duplicateCount,
      durationMs: Date.now() - started,
    });

    return { ok: true, newUpdatesCount, revisedUpdatesCount, duplicateCount };
  } catch (err) {
    source.lastCheckedAt = new Date();
    source.monitoringStatus = /blocked|captcha/i.test(err.message) ? 'blocked' : 'failed';
    source.lastError = err.message;
    await source.save();

    await MonitoringLog.create({
      source: source._id,
      university: source.university,
      status: 'failed',
      errorMessage: err.message,
      durationMs: Date.now() - started,
    });

    return { ok: false, error: err.message, newUpdatesCount: 0, revisedUpdatesCount: 0, duplicateCount: 0 };
  }
}

export async function runAllActiveMonitors() {
  const sources = await UniversitySource.find({ isActive: true });
  const results = [];
  for (const src of sources) {
    const r = await monitorSingleSource(src);
    results.push({ sourceId: src._id, name: src.name, ...r });
  }
  return results;
}

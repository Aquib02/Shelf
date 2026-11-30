import University from '../models/University.js';
import Course from '../models/Course.js';
import Branch from '../models/Branch.js';
import Subject from '../models/Subject.js';
import Resource from '../models/Resource.js';

const CATEGORY_KEYWORDS = [
  { slug: 'pyqs', terms: ['pyq', 'pyqs', 'previous', 'question', 'paper', 'papers'] },
  { slug: 'books-ebooks', terms: ['book', 'books', 'ebook', 'ebooks', 'textbook'] },
  { slug: 'subject-notes', terms: ['note', 'notes', 'handwritten'] },
  { slug: 'important-questions', terms: ['important', 'imp'] },
  { slug: 'solved-papers', terms: ['solved', 'solution', 'solutions'] },
  { slug: 'syllabus', terms: ['syllabus', 'curriculum'] },
  { slug: 'assignments-projects', terms: ['assignment', 'assignments', 'project', 'projects'] },
  { slug: 'exam-notices-timetables', terms: ['notice', 'notices', 'timetable', 'datesheet'] },
  { slug: 'results-updates', terms: ['result', 'results'] },
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export async function parseNaturalQuery(rawQuery) {
  const tokens = rawQuery
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const parsed = {
    university: null,
    course: null,
    branch: null,
    categorySlug: null,
    examYear: null,
    subjectCode: null,
    keywords: [],
  };

  if (tokens.length === 0) return parsed;

  const [universities, courses, branches] = await Promise.all([
    University.find({ status: 'active' }).select('name shortName code').lean(),
    Course.find({ status: 'active' }).select('university name shortName code').lean(),
    Branch.find({ status: 'active' }).select('university course name shortName code').lean(),
  ]);

  const consumed = new Set();

  tokens.forEach((tok, idx) => {
    const lower = tok.toLowerCase();
    const norm = lower.replace(/[^a-z0-9]/g, '');

    // 1. Exam year (e.g., 2024)
    if (/^(19|20)\d{2}$/.test(norm) && !parsed.examYear) {
      parsed.examYear = Number(norm);
      consumed.add(idx);
      return;
    }

    // 2. Category keyword
    if (!parsed.categorySlug) {
      const matchedCat = CATEGORY_KEYWORDS.find((c) => c.terms.includes(norm));
      if (matchedCat) {
        parsed.categorySlug = matchedCat.slug;
        consumed.add(idx);
        return;
      }
    }

    // 3. University match (exact shortName/code or close typo <= 1)
    if (!parsed.university) {
      const matchedUni = universities.find(
        (u) =>
          u.shortName.toLowerCase() === lower ||
          u.code.toLowerCase() === lower ||
          u.name.toLowerCase().includes(lower) ||
          (norm.length >= 3 && levenshtein(norm, u.code.toLowerCase()) <= 1)
      );
      if (matchedUni) {
        parsed.university = matchedUni;
        consumed.add(idx);
        return;
      }
    }

    // 4. Course match (e.g., B.Tech, BTECH, B.Com)
    if (!parsed.course) {
      const matchedCourse = courses.find((c) => {
        const cShort = c.shortName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cCode = c.code.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cShort === norm || cCode === norm;
      });
      if (matchedCourse) {
        parsed.course = matchedCourse;
        consumed.add(idx);
        return;
      }
    }

    // 5. Branch match (e.g., CSE, ECE)
    if (!parsed.branch) {
      const matchedBranch = branches.find((b) => {
        const bShort = b.shortName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const bCode = b.code.toLowerCase().replace(/[^a-z0-9]/g, '');
        return bShort === norm || bCode === norm;
      });
      if (matchedBranch) {
        parsed.branch = matchedBranch;
        consumed.add(idx);
        return;
      }
    }

    // 6. Subject code pattern (alphanumeric with digits, e.g. BCS501)
    if (/^[a-z]{2,6}\d{2,5}$/i.test(norm) && !parsed.subjectCode) {
      parsed.subjectCode = norm.toUpperCase();
    }
  });

  parsed.keywords = tokens.filter((_, idx) => !consumed.has(idx));
  return parsed;
}

export async function searchPublishedResources({
  q = '',
  universityId,
  courseId,
  branchId,
  academicPeriodId,
  subjectId,
  categorySlug,
  verificationStatus,
  examYear,
  sort = 'relevance',
  page = 1,
  limit = 20,
}) {
  const parsed = q.trim() ? await parseNaturalQuery(q) : null;

  const query = { publicationStatus: 'published' };
  const effectiveUni = universityId || parsed?.university?._id;
  const effectiveCourse = courseId || parsed?.course?._id;
  const effectiveBranch = branchId || parsed?.branch?._id;
  const effectiveCat = categorySlug || parsed?.categorySlug;
  const effectiveYear = examYear ? Number(examYear) : parsed?.examYear;

  if (effectiveUni) query.university = effectiveUni;
  if (effectiveCourse) query.course = effectiveCourse;
  if (effectiveBranch) query.branch = effectiveBranch;
  if (academicPeriodId) query.academicPeriod = academicPeriodId;
  if (subjectId) query.subject = subjectId;
  if (effectiveCat) query.categorySlug = effectiveCat.toLowerCase();
  if (effectiveYear) query.examYear = effectiveYear;
  if (verificationStatus) query.verificationStatus = verificationStatus;

  const keywords = parsed?.keywords || [];
  if (keywords.length > 0) {
    query.$and = keywords.map((kw) => {
      const regex = new RegExp(escapeRegex(kw), 'i');
      return {
        $or: [{ title: regex }, { subjectCode: regex }, { author: regex }, { description: regex }],
      };
    });
  }

  const sortMap = {
    relevance: { downloadCount: -1, createdAt: -1 },
    latest: { createdAt: -1 },
    popular: { downloadCount: -1, createdAt: -1 },
  };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  let [resources, total] = await Promise.all([
    Resource.find(query)
      .select('-fileKey -sourceUrl')
      .populate('university', 'name shortName slug')
      .populate('course', 'name shortName code')
      .populate('branch', 'name shortName code')
      .populate('academicPeriod', 'name periodNumber')
      .populate('subject', 'name code')
      .populate('category', 'name slug')
      .sort(sortMap[sort] || sortMap.relevance)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Resource.countDocuments(query),
  ]);

  // Typo-tolerant fallback if strict keyword search returned 0 results
  if (total === 0 && keywords.length > 0) {
    const fallbackQuery = { publicationStatus: 'published' };
    if (effectiveUni) fallbackQuery.university = effectiveUni;
    if (effectiveCat) fallbackQuery.categorySlug = effectiveCat.toLowerCase();

    const candidates = await Resource.find(fallbackQuery)
      .select('-fileKey -sourceUrl')
      .populate('university', 'name shortName slug')
      .populate('course', 'name shortName code')
      .populate('branch', 'name shortName code')
      .populate('academicPeriod', 'name periodNumber')
      .populate('subject', 'name code')
      .populate('category', 'name slug')
      .limit(100)
      .lean();

    const fuzzy = candidates.filter((item) => {
      const words = `${item.title} ${item.subjectCode}`.toLowerCase().split(/\s+/);
      return keywords.some((kw) =>
        words.some((w) => w.includes(kw.toLowerCase()) || levenshtein(kw.toLowerCase(), w) <= 2)
      );
    });

    resources = fuzzy.slice(skip, skip + limitNum);
    total = fuzzy.length;
  }

  return {
    resources,
    parsedFilters: parsed
      ? {
          university: parsed.university?.shortName || null,
          course: parsed.course?.shortName || null,
          branch: parsed.branch?.shortName || null,
          categorySlug: parsed.categorySlug,
          examYear: parsed.examYear,
          keywords: parsed.keywords,
        }
      : {},
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  };
}

export async function getSearchSuggestions(q = '') {
  const trimmed = q.trim();
  if (!trimmed) return [];
  const regex = new RegExp(escapeRegex(trimmed), 'i');

  const [unis, subjects, resources] = await Promise.all([
    University.find({ status: 'active', $or: [{ name: regex }, { shortName: regex }] })
      .select('name shortName')
      .limit(4)
      .lean(),
    Subject.find({ status: 'active', $or: [{ name: regex }, { code: regex }] })
      .select('name code')
      .limit(4)
      .lean(),
    Resource.find({ publicationStatus: 'published', $or: [{ title: regex }, { subjectCode: regex }] })
      .select('title subjectCode')
      .limit(5)
      .lean(),
  ]);

  const suggestions = [
    ...unis.map((u) => ({ type: 'university', label: `${u.shortName} – ${u.name}`, query: u.shortName })),
    ...subjects.map((s) => ({ type: 'subject', label: `${s.code} – ${s.name}`, query: s.code })),
    ...resources.map((r) => ({ type: 'resource', label: r.title, query: r.title })),
  ];

  return suggestions.slice(0, 10);
}

import axios from 'axios';
import UpdateCategory from '../models/UpdateCategory.js';

function deterministicClassify(title = '', text = '', categories = []) {
  const combined = `${title} ${text}`.toLowerCase();
  let matchedSlug = 'other-important-updates';

  for (const cat of categories) {
    if ((cat.keywords || []).some((kw) => combined.includes(kw.toLowerCase()))) {
      matchedSlug = cat.slug;
      break;
    }
  }

  const courseMatch = combined.match(/\b(b\.?tech|m\.?tech|b\.?pharm|m\.?pharm|mba|mca|b\.?arch|bba|bca|ph\.?d)\b/i);
  const branchMatch = combined.match(/\b(cse|cs|it|ece|ee|me|ce|civil|mechanical|electrical|ai|ml|ds)\b/i);
  const semMatch = combined.match(/\b(odd semester|even semester|sem(?:ester)?\s*[1-8ivx]+)\b/i);
  const sessionMatch = combined.match(/\b(20\d{2}\s*-\s*\d{2,4})\b/);
  const isRevisedHint = /\b(revised|corrigendum|amended|updated|modified)\b/i.test(combined);

  return {
    category: matchedSlug,
    affectedCourse: courseMatch ? courseMatch[0].toUpperCase() : '',
    branch: branchMatch ? branchMatch[0].toUpperCase() : '',
    semester: semMatch ? semMatch[0] : '',
    academicSession: sessionMatch ? sessionMatch[1].replace(/\s+/g, '') : '',
    isRevisedHint,
    aiSummary: '',
    needsAdminReview: matchedSlug === 'other-important-updates',
  };
}

export async function classifyUniversityUpdate({ title, description = '', extractedText = '', fallbackCategory }) {
  const categories = await UpdateCategory.find({ isActive: true }).sort({ displayOrder: 1 }).lean();
  const base = deterministicClassify(title, `${description} ${extractedText}`, categories);
  if (base.category === 'other-important-updates' && fallbackCategory) {
    base.category = fallbackCategory;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return base;
  }

  try {
    const validSlugs = categories.map((c) => c.slug).join(', ');
    const prompt = [
      'You are classifying an official Indian university update for students.',
      'Return ONLY valid JSON with keys: category, affectedCourse, branch, semester, academicSession, summary, uncertain.',
      `Valid category slugs: ${validSlugs}.`,
      'Rules: Do NOT invent any facts. Leave fields as empty string "" if not explicitly present. Keep summary under 2 sentences.',
      `Title: ${title}`,
      `Content snippet: ${(description || extractedText || '').slice(0, 1500)}`,
    ].join('\n');

    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      },
      { timeout: 10000 }
    );

    const rawText = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);
    const validSlugSet = new Set(categories.map((c) => c.slug));

    return {
      category: validSlugSet.has(parsed.category) ? parsed.category : base.category,
      affectedCourse: parsed.affectedCourse || base.affectedCourse,
      branch: parsed.branch || base.branch,
      semester: parsed.semester || base.semester,
      academicSession: parsed.academicSession || base.academicSession,
      isRevisedHint: base.isRevisedHint,
      aiSummary: parsed.summary ? String(parsed.summary).trim() : '',
      needsAdminReview: Boolean(parsed.uncertain) || base.needsAdminReview,
    };
  } catch (err) {
    console.warn('[AIClassification] Gemini fallback to deterministic:', err.message);
    return base;
  }
}

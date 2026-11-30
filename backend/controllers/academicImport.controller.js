import fs from 'fs';
import * as XLSX from 'xlsx';
import University from '../models/University.js';
import Course from '../models/Course.js';
import Branch from '../models/Branch.js';
import AcademicPeriod from '../models/AcademicPeriod.js';
import Subject from '../models/Subject.js';
import ImportJob from '../models/ImportJob.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { cleanupTempFiles } from '../services/storage.service.js';
import { recordAuditLog } from '../services/audit.service.js';

const TEMPLATES = {
  courses: {
    filename: 'courses-import-template.xlsx',
    headers: ['name', 'shortName', 'code', 'degreeLevel', 'durationValue', 'durationUnit', 'systemType'],
    sample: ['Bachelor of Technology', 'B.Tech', 'BTECH', 'UG', 4, 'years', 'semester'],
  },
  branches: {
    filename: 'branches-import-template.xlsx',
    headers: ['courseCode', 'name', 'shortName', 'code'],
    sample: ['BTECH', 'Computer Science and Engineering', 'CSE', 'CSE'],
  },
  periods: {
    filename: 'semesters-periods-import-template.xlsx',
    headers: ['courseCode', 'name', 'periodNumber', 'periodType'],
    sample: ['', 'Semester 1', 1, 'semester'],
  },
  subjects: {
    filename: 'subjects-import-template.xlsx',
    headers: ['Course', 'Branch', 'Period', 'Subject Code', 'Subject Name'],
    sample: ['B.Tech', 'CSE Stream', 'Semester I', 'AAS101A', 'Quantum Physics and Applications'],
  },
};

function normalizeHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function pickField(row, aliases) {
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== '') {
      return row[alias];
    }
  }
  return '';
}

const ROMAN_MAP = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };

function parsePeriodNumber(raw) {
  const str = String(raw || '').trim().toUpperCase();
  const digit = str.match(/\d+/)?.[0];
  if (digit) return Number(digit);
  const romanMatch = str.match(/\b(VIII|VII|VI|IV|IX|III|II|I|V|X)\b/);
  if (romanMatch && ROMAN_MAP[romanMatch[1]]) return ROMAN_MAP[romanMatch[1]];
  return null;
}

async function readSpreadsheetRows(filePath) {
  const buf = await fs.promises.readFile(filePath);
  const workbook = XLSX.read(buf, { type: 'buffer' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const sheet = workbook.Sheets[firstSheet];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (matrix.length === 0) return [];

  // Auto-detect header row within first 10 rows by picking the row with the most matching header keywords
  const headerKeywords = new Set([
    'name', 'subjectname', 'coursename', 'branchname', 'title',
    'code', 'subjectcode', 'coursecode', 'branchcode', 'periodnumber', 'semester', 'sem',
    'course', 'branch', 'period',
  ]);
  let headerRowIdx = 0;
  let bestScore = 0;
  for (let i = 0; i < Math.min(10, matrix.length); i += 1) {
    const normalizedCells = matrix[i].map(normalizeHeader);
    const score = normalizedCells.filter((c) => headerKeywords.has(c)).length;
    if (score > bestScore) {
      bestScore = score;
      headerRowIdx = i;
    }
  }

  const headers = matrix[headerRowIdx].map(normalizeHeader);
  const rows = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r += 1) {
    const rawCells = matrix[r];
    if (!rawCells || rawCells.every((c) => String(c ?? '').trim() === '')) continue;
    const obj = { _rowNumber: r + 1 };
    headers.forEach((h, colIdx) => {
      if (h) obj[h] = typeof rawCells[colIdx] === 'string' ? rawCells[colIdx].trim() : rawCells[colIdx];
    });
    rows.push(obj);
  }
  return rows;
}

async function evaluateAcademicRows(type, universityId, rows) {
  const uni = await University.findById(universityId).lean();
  if (!uni) throw new ApiError(404, 'University not found.');

  const [existingCourses, existingBranches, existingPeriods, existingSubjects] = await Promise.all([
    Course.find({ university: universityId }).lean(),
    Branch.find({ university: universityId }).lean(),
    AcademicPeriod.find({ university: universityId }).lean(),
    Subject.find({ university: universityId }).lean(),
  ]);

  const courseByCode = new Map();
  for (const c of existingCourses) {
    courseByCode.set(c.code.toUpperCase(), c);
    if (c.shortName) {
      courseByCode.set(c.shortName.toUpperCase(), c);
      courseByCode.set(c.shortName.toUpperCase().replace(/\./g, ''), c);
    }
  }
  const seenKeys = new Set();
  const evaluated = [];

  for (const row of rows) {
    const errors = [];
    let payload = null;

    if (type === 'courses') {
      const name = String(pickField(row, ['name', 'coursename', 'title'])).trim();
      const shortName = String(pickField(row, ['shortname', 'short']) || name).trim();
      const code = String(pickField(row, ['code', 'coursecode'])).trim().toUpperCase();
      if (!name) errors.push('Missing name');
      if (!shortName) errors.push('Missing shortName');
      if (!code) errors.push('Missing code');
      if (code && courseByCode.has(code)) errors.push(`Course code "${code}" already exists`);
      if (code && seenKeys.has(code)) errors.push(`Duplicate course code "${code}" in file`);
      if (code) seenKeys.add(code);

      payload = {
        university: universityId,
        name,
        shortName,
        code,
        degreeLevel: pickField(row, ['degreelevel', 'level']) || 'UG',
        durationValue: Number(pickField(row, ['durationvalue', 'duration'])) || 4,
        durationUnit: pickField(row, ['durationunit']) || 'years',
        systemType: pickField(row, ['systemtype']) || 'semester',
      };
    } else if (type === 'branches') {
      const courseCode = String(pickField(row, ['coursecode', 'course'])).trim().toUpperCase();
      const name = String(pickField(row, ['name', 'branchname', 'title'])).trim();
      const shortName = String(pickField(row, ['shortname', 'short']) || code || name).trim();
      const code = String(pickField(row, ['code', 'branchcode'])).trim().toUpperCase();
      const course = courseByCode.get(courseCode);

      if (!course) errors.push(`Unknown courseCode "${courseCode}"`);
      if (!name) errors.push('Missing name');
      if (!shortName) errors.push('Missing shortName');
      if (!code) errors.push('Missing code');

      const key = `${course?._id}:${code}`;
      if (course && code && existingBranches.some((b) => b.course.toString() === course._id.toString() && b.code === code)) {
        errors.push(`Branch "${code}" already exists in ${courseCode}`);
      }
      if (seenKeys.has(key)) errors.push(`Duplicate branch "${code}" in file`);
      seenKeys.add(key);

      payload = { university: universityId, course: course?._id, name, shortName, code };
    } else if (type === 'periods') {
      const courseCode = String(pickField(row, ['coursecode', 'course'])).trim().toUpperCase();
      const name = String(pickField(row, ['name', 'periodname', 'semester', 'title'])).trim();
      const rawNum = String(pickField(row, ['periodnumber', 'semesternumber', 'sem', 'number']) || name).match(/\d+/)?.[0];
      const periodNumber = Number(rawNum);
      const periodType = String(pickField(row, ['periodtype', 'type']) || 'semester').trim().toLowerCase();
      const course = courseCode ? courseByCode.get(courseCode) : null;

      if (courseCode && !course) errors.push(`Unknown courseCode "${courseCode}"`);
      if (!name) errors.push('Missing name');
      if (!Number.isInteger(periodNumber) || periodNumber < 1) errors.push('Invalid periodNumber');

      const key = `${course?._id || 'all'}:${periodNumber}:${periodType}`;
      if (
        existingPeriods.some(
          (p) =>
            (p.course ? p.course.toString() : 'all') === (course?._id?.toString() || 'all') &&
            p.periodNumber === periodNumber &&
            p.periodType === periodType
        )
      ) {
        errors.push(`Period #${periodNumber} (${periodType}) already exists`);
      }
      if (seenKeys.has(key)) errors.push(`Duplicate period #${periodNumber} in file`);
      seenKeys.add(key);

      payload = {
        university: universityId,
        course: course?._id || null,
        name,
        periodNumber,
        periodType,
      };
    } else if (type === 'subjects') {
      const courseCode = String(pickField(row, ['coursecode', 'course'])).trim().toUpperCase();
      const branchCode = String(pickField(row, ['branchcode', 'branch'])).trim().toUpperCase();
      const rawPeriod = pickField(row, ['periodnumber', 'semesternumber', 'semester', 'sem', 'period']);
      const periodNum = parsePeriodNumber(rawPeriod);
      const name = String(pickField(row, ['name', 'subjectname', 'title'])).trim();
      const code = String(pickField(row, ['code', 'subjectcode'])).trim().toUpperCase();
      const course = courseByCode.get(courseCode);

      if (!course) errors.push(`Unknown courseCode "${courseCode}"`);
      if (!name) errors.push('Missing name');
      if (!code) errors.push('Missing code');

      let branch = null;
      if (course && branchCode) {
        const cleanBranch = branchCode.replace(/\bSTREAM\b/g, '').trim();
        branch = existingBranches.find(
          (b) =>
            b.course.toString() === course._id.toString() &&
            (b.code.toUpperCase() === branchCode ||
              b.shortName.toUpperCase() === branchCode ||
              b.name.toUpperCase() === branchCode ||
              b.code.toUpperCase() === cleanBranch ||
              b.shortName.toUpperCase() === cleanBranch ||
              cleanBranch.startsWith(b.code.toUpperCase()))
        );
        if (!branch) errors.push(`Unknown branch "${branchCode}" for ${courseCode}`);
      }

      let period = null;
      if (periodNum) {
        period = existingPeriods.find(
          (p) =>
            p.periodNumber === periodNum &&
            (!p.course || (course && p.course.toString() === course._id.toString()))
        );
        if (!period) errors.push(`Academic period #${periodNum} not found`);
      }

      const key = `${course?._id}:${branch?._id || 'none'}:${period?._id || 'none'}:${code}`;
      if (
        course &&
        code &&
        existingSubjects.some(
          (s) =>
            s.course.toString() === course._id.toString() &&
            (s.branch?.toString() || 'none') === (branch?._id?.toString() || 'none') &&
            (s.academicPeriod?.toString() || 'none') === (period?._id?.toString() || 'none') &&
            s.code === code
        )
      ) {
        errors.push(`Subject "${code}" already exists`);
      }
      if (seenKeys.has(key)) errors.push(`Duplicate subject "${code}" in file`);
      seenKeys.add(key);

      payload = {
        university: universityId,
        course: course?._id,
        branch: branch?._id || null,
        academicPeriod: period?._id || null,
        name,
        code,
        credits: Number(row.credits) || 4,
        description: String(row.description || '').trim(),
      };
    } else {
      throw new ApiError(400, 'Invalid import type.');
    }

    evaluated.push({
      rowNumber: row._rowNumber,
      label: payload?.code ? `${payload.code} – ${payload.name}` : payload?.name || `Row ${row._rowNumber}`,
      valid: errors.length === 0,
      errors,
      payload,
    });
  }

  return evaluated;
}

export const downloadTemplate = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const tpl = TEMPLATES[type];
  if (!tpl) throw new ApiError(400, 'Invalid template type.');

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([tpl.headers, tpl.sample]);
  XLSX.utils.book_append_sheet(wb, ws, type);
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${tpl.filename}"`);
  res.status(200).send(buffer);
});

export const previewImport = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { universityId } = req.body;
  const file = req.file;

  try {
    if (!file) throw new ApiError(400, 'Excel or CSV file is required.');
    if (!universityId) throw new ApiError(400, 'University is required.');

    const rows = await readSpreadsheetRows(file.path);
    if (rows.length === 0) throw new ApiError(400, 'Spreadsheet contains no data rows.');

    const evaluated = await evaluateAcademicRows(type, universityId, rows);
    const validCount = evaluated.filter((r) => r.valid).length;

    res.status(200).json(
      new ApiResponse(200, {
        totalRows: evaluated.length,
        validCount,
        invalidCount: evaluated.length - validCount,
        rows: evaluated.map(({ payload, ...rest }) => rest),
      })
    );
  } finally {
    cleanupTempFiles(file ? [file] : []);
  }
});

export const confirmImport = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { universityId } = req.body;
  const file = req.file;

  try {
    if (!file) throw new ApiError(400, 'Excel or CSV file is required.');
    if (!universityId) throw new ApiError(400, 'University is required.');

    const rows = await readSpreadsheetRows(file.path);
    const evaluated = await evaluateAcademicRows(type, universityId, rows);

    const ModelMap = {
      courses: Course,
      branches: Branch,
      periods: AcademicPeriod,
      subjects: Subject,
    };
    const Model = ModelMap[type];
    const errors = [];
    let successCount = 0;

    for (const item of evaluated) {
      if (!item.valid) {
        errors.push({ row: item.rowNumber, identifier: item.label, message: item.errors.join('; ') });
        continue;
      }
      await Model.create(item.payload);
      successCount += 1;
    }

    const failedCount = evaluated.length - successCount;
    const job = await ImportJob.create({
      jobType: 'academic_bulk',
      performedBy: req.user._id,
      totalRows: evaluated.length,
      successCount,
      failedCount,
      errors,
      status: failedCount === 0 ? 'completed' : successCount > 0 ? 'partial' : 'failed',
    });

    await recordAuditLog({
      req,
      action: `BULK_IMPORT_${type.toUpperCase()}`,
      targetModel: 'ImportJob',
      targetId: job._id,
      details: { totalRows: evaluated.length, successCount, failedCount },
    });

    res.status(201).json(new ApiResponse(201, { job }, `Imported ${successCount} ${type}`));
  } finally {
    cleanupTempFiles(file ? [file] : []);
  }
});

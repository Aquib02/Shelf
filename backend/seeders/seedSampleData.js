import { connectDB, disconnectDB } from '../config/db.js';
import University from '../models/University.js';
import AcademicStructure from '../models/AcademicStructure.js';
import Course from '../models/Course.js';
import Branch from '../models/Branch.js';
import AcademicPeriod from '../models/AcademicPeriod.js';
import Subject from '../models/Subject.js';
import { provisionSuperAdmin } from './seedAdmin.js';

/**
 * DEVELOPMENT SEED DATA ONLY
 * Clearly labeled sample universities to demonstrate multi-university dynamic structures.
 * Admin can add, edit, or delete any university via the Super Admin Panel.
 */
export async function seedSampleUniversities(adminId) {
  const count = await University.countDocuments();
  if (count > 0) {
    console.log('[Seed] Universities already exist; skipping sample seed.');
    return;
  }

  const samples = [
    {
      name: 'Dr. A.P.J. Abdul Kalam Technical University',
      shortName: 'AKTU',
      code: 'AKTU',
      slug: 'aktu',
      country: 'India',
      state: 'Uttar Pradesh',
      city: 'Lucknow',
      officialWebsite: 'https://aktu.ac.in',
      examinationPortal: 'https://erp.aktu.ac.in',
      description: 'Sample development entry: State technical university with semester-based engineering and management programs.',
      structure: {
        systemType: 'semester',
        usesFaculties: false,
        usesBranches: true,
        periodLabel: 'Semester',
        levels: ['course', 'branch', 'period', 'subject'],
      },
      course: {
        name: 'Bachelor of Technology',
        shortName: 'B.Tech',
        code: 'BTECH',
        degreeLevel: 'UG',
        durationValue: 4,
        durationUnit: 'years',
        systemType: 'semester',
      },
      branches: [
        { name: 'Computer Science & Engineering', shortName: 'CSE', code: 'CSE' },
        { name: 'Electronics & Communication Engineering', shortName: 'ECE', code: 'ECE' },
      ],
      periods: [
        { name: 'Semester 1', periodNumber: 1, periodType: 'semester' },
        { name: 'Semester 4', periodNumber: 4, periodType: 'semester' },
      ],
      subjects: [
        { name: 'Database Management System', code: 'BCS501', credits: 4 },
        { name: 'Data Structures', code: 'BCS301', credits: 4 },
      ],
    },
    {
      name: 'University of Delhi',
      shortName: 'DU',
      code: 'DU',
      slug: 'university-of-delhi',
      country: 'India',
      state: 'Delhi',
      city: 'New Delhi',
      officialWebsite: 'https://www.du.ac.in',
      examinationPortal: 'https://exam.du.ac.in',
      description: 'Sample development entry: Central university supporting semester & annual/NEP undergraduate programs.',
      structure: {
        systemType: 'semester',
        usesFaculties: true,
        usesBranches: false,
        periodLabel: 'Semester',
        levels: ['faculty', 'course', 'period', 'subject'],
      },
      course: {
        name: 'Bachelor of Commerce (Hons.)',
        shortName: 'B.Com (H)',
        code: 'BCOMH',
        degreeLevel: 'UG',
        durationValue: 3,
        durationUnit: 'years',
        systemType: 'semester',
      },
      branches: [],
      periods: [
        { name: 'Semester 1', periodNumber: 1, periodType: 'semester' },
        { name: 'Semester 2', periodNumber: 2, periodType: 'semester' },
      ],
      subjects: [
        { name: 'Financial Accounting', code: 'BC101', credits: 4 },
        { name: 'Corporate Law', code: 'BC202', credits: 4 },
      ],
    },
    {
      name: 'Visvesvaraya Technological University',
      shortName: 'VTU',
      code: 'VTU',
      slug: 'vtu',
      country: 'India',
      state: 'Karnataka',
      city: 'Belagavi',
      officialWebsite: 'https://vtu.ac.in',
      examinationPortal: 'https://results.vtu.ac.in',
      description: 'Sample development entry: Technological university in Karnataka with scheme-based semester structure.',
      structure: {
        systemType: 'semester',
        usesFaculties: false,
        usesBranches: true,
        periodLabel: 'Semester',
        levels: ['course', 'branch', 'period', 'subject'],
      },
      course: {
        name: 'Bachelor of Engineering',
        shortName: 'B.E.',
        code: 'BE',
        degreeLevel: 'UG',
        durationValue: 4,
        durationUnit: 'years',
        systemType: 'semester',
      },
      branches: [{ name: 'Computer Science & Engineering', shortName: 'CSE', code: 'CSE' }],
      periods: [{ name: 'Semester 3', periodNumber: 3, periodType: 'semester' }],
      subjects: [{ name: 'Engineering Mathematics III', code: 'BMATS301', credits: 4 }],
    },
  ];

  for (const item of samples) {
    const uni = await University.create({
      name: item.name,
      shortName: item.shortName,
      code: item.code,
      slug: item.slug,
      country: item.country,
      state: item.state,
      city: item.city,
      officialWebsite: item.officialWebsite,
      examinationPortal: item.examinationPortal,
      description: item.description,
      status: 'active',
      createdBy: adminId,
    });

    await AcademicStructure.create({
      university: uni._id,
      ...item.structure,
    });

    const course = await Course.create({
      university: uni._id,
      ...item.course,
    });

    let firstBranchId = null;
    for (const b of item.branches) {
      const branch = await Branch.create({
        university: uni._id,
        course: course._id,
        ...b,
      });
      if (!firstBranchId) firstBranchId = branch._id;
    }

    let firstPeriodId = null;
    for (const p of item.periods) {
      const period = await AcademicPeriod.create({
        university: uni._id,
        course: course._id,
        ...p,
      });
      if (!firstPeriodId) firstPeriodId = period._id;
    }

    for (const s of item.subjects) {
      await Subject.create({
        university: uni._id,
        course: course._id,
        branch: firstBranchId,
        academicPeriod: firstPeriodId,
        ...s,
      });
    }
  }

  console.log('[Seed] Sample development universities seeded.');
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  connectDB()
    .then(async () => {
      const admin = await provisionSuperAdmin();
      await seedSampleUniversities(admin._id);
    })
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}

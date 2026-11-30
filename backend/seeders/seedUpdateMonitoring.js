import UpdateCategory from '../models/UpdateCategory.js';
import University from '../models/University.js';
import UniversitySource from '../models/UniversitySource.js';
import MonitoringConfig from '../models/MonitoringConfig.js';

export const DEFAULT_UPDATE_CATEGORIES = [
  {
    name: 'Circulars & Notices',
    slug: 'circulars-notices',
    description: 'University circulars, important announcements, administrative notices, guidelines',
    keywords: ['circular', 'notice', 'announcement', 'guideline', 'instruction', 'order'],
    displayOrder: 1,
  },
  {
    name: 'Syllabus & Academic Updates',
    slug: 'syllabus-academic-updates',
    description: 'New or revised syllabus, subject updates, scheme changes, academic regulations',
    keywords: ['syllabus', 'curriculum', 'scheme', 'course structure', 'regulation', 'ordinance'],
    displayOrder: 2,
  },
  {
    name: 'Examination Updates',
    slug: 'examination-updates',
    description: 'Exam schedules, exam forms, admit cards, back paper, carry over, scrutiny',
    keywords: ['exam', 'examination', 'schedule', 'datesheet', 'time table', 'admit card', 'back paper', 'carry over', 'cop', 'scrutiny', 'challenge evaluation'],
    displayOrder: 3,
  },
  {
    name: 'Results',
    slug: 'results',
    description: 'Semester results, back paper results, revaluation results',
    keywords: ['result', 'merit list', 'scorecard', 'revaluation result', 'oneview'],
    displayOrder: 4,
  },
  {
    name: 'Academic Calendar',
    slug: 'academic-calendar',
    description: 'Odd/Even semester calendars, commencement dates, holidays, registration deadlines',
    keywords: ['academic calendar', 'odd semester', 'even semester', 'holiday', 'commencement'],
    displayOrder: 5,
  },
  {
    name: 'Admissions & Registration',
    slug: 'admissions-registration',
    description: 'Admission notifications, counselling updates, enrollment, eligibility',
    keywords: ['admission', 'counselling', 'uptac', 'enrollment', 'registration', 'eligibility'],
    displayOrder: 6,
  },
  {
    name: 'Scholarship & Student Welfare',
    slug: 'scholarship-welfare',
    description: 'Scholarship notifications, fee announcements, student welfare schemes',
    keywords: ['scholarship', 'fee', 'welfare', 'stipend', 'financial aid'],
    displayOrder: 7,
  },
  {
    name: 'Other Important Updates',
    slug: 'other-important-updates',
    description: 'Other university announcements relevant to students',
    keywords: [],
    displayOrder: 8,
  },
];

export async function seedUpdateMonitoringDefaults() {
  for (const cat of DEFAULT_UPDATE_CATEGORIES) {
    await UpdateCategory.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }

  await MonitoringConfig.updateOne(
    { key: 'global_monitor_config' },
    { $setOnInsert: { key: 'global_monitor_config', intervalMinutes: 15, cronEnabled: true } },
    { upsert: true }
  );

  // Seed verified official AKTU public homepage source if AKTU exists and has no monitoring sources yet
  const aktu = await University.findOne({ code: 'AKTU' }).lean();
  if (aktu) {
    const existingCount = await UniversitySource.countDocuments({ university: aktu._id });
    if (existingCount === 0) {
      await UniversitySource.create({
        university: aktu._id,
        name: 'AKTU Official Website (Homepage & Circular Links)',
        category: 'circulars-notices',
        pageUrl: 'https://aktu.ac.in/',
        sourceType: 'homepage',
        isActive: true,
      });
    }
  }
}

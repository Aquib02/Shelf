import ResourceCategory from '../models/ResourceCategory.js';

export const DEFAULT_RESOURCE_CATEGORIES = [
  { name: 'Books / E-books', slug: 'books-ebooks', displayOrder: 1, isSystemDefault: true },
  { name: 'Previous Year Question Papers (PYQs)', slug: 'pyqs', displayOrder: 2, isSystemDefault: true },
  { name: 'Subject-wise Notes', slug: 'subject-notes', displayOrder: 3, isSystemDefault: true },
  { name: 'Important Questions', slug: 'important-questions', displayOrder: 4, isSystemDefault: true },
  { name: 'Solved Question Papers', slug: 'solved-papers', displayOrder: 5, isSystemDefault: true },
  { name: 'University Syllabus', slug: 'syllabus', displayOrder: 6, isSystemDefault: true },
  { name: 'Assignments & Projects', slug: 'assignments-projects', displayOrder: 7, isSystemDefault: true },
  { name: 'Examination Notices & Timetables', slug: 'exam-notices-timetables', displayOrder: 8, isSystemDefault: true },
  { name: 'Results & Academic Updates', slug: 'results-updates', displayOrder: 9, isSystemDefault: true },
];

export async function seedResourceCategories() {
  for (const cat of DEFAULT_RESOURCE_CATEGORIES) {
    await ResourceCategory.updateOne(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Layers,
  ScrollText,
  Sparkles,
  Target,
} from 'lucide-react';
import { useSiteConfig } from '../../context/ThemeContext';

const PROVIDED_ITEMS = [
  {
    id: 'pyqs',
    title: 'Previous Year Papers',
    description: 'Find previous examination papers to prepare better.',
    detail: 'Access organized semester-wise and subject-wise PYQs across universities to understand exam patterns and recurring questions.',
    icon: ScrollText,
    to: '/resources?categorySlug=pyqs',
    cta: 'Browse PYQs',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    id: 'books',
    title: 'Books & E-books',
    description: 'Access useful academic books and reference materials.',
    detail: 'Download or read recommended textbooks, reference guides, and subject e-books without paying for subscriptions.',
    icon: BookOpen,
    to: '/resources?categorySlug=books-ebooks',
    cta: 'Browse Books',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    id: 'notes',
    title: 'Subject Notes',
    description: 'Find notes according to your subjects and semesters.',
    detail: 'Explore unit-wise lecture notes and concise revision PDFs mapped directly to your course, branch, and semester.',
    icon: FileText,
    to: '/resources?categorySlug=notes',
    cta: 'Browse Notes',
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    id: 'important-questions',
    title: 'Important Questions',
    description: 'Get useful questions for exam preparation.',
    detail: 'Practice curated question banks and high-weightage topics to boost your confidence before semester exams.',
    icon: HelpCircle,
    to: '/resources',
    cta: 'Explore Questions',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    id: 'syllabus',
    title: 'Syllabus',
    description: 'Explore university-wise course syllabi.',
    detail: 'Check official university syllabus structures, subject codes, and credit breakdowns for your exact degree program.',
    icon: Layers,
    to: '/resources?categorySlug=syllabus',
    cta: 'View Syllabi',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    id: 'updates',
    title: 'Exam Updates',
    description: 'Stay updated with examination notices, timetables, and results.',
    detail: 'Never miss an important circular, date sheet, or official university announcement with verified updates.',
    icon: Bell,
    to: '/updates',
    cta: 'View Updates',
    color: 'bg-rose-50 text-rose-600',
  },
  {
    id: 'materials',
    title: 'Study Materials',
    description: 'Find assignments, solved papers, and other learning resources.',
    detail: 'Get lab manuals, assignments, solved papers, and practical files all organized cleanly by subject.',
    icon: FolderOpen,
    to: '/resources',
    cta: 'All Materials',
    color: 'bg-cyan-50 text-cyan-600',
  },
];

const WHY_ITEMS = [
  'Resources from multiple universities.',
  'Easy search and navigation.',
  'University-wise and subject-wise materials.',
  'Free access without advertisements or subscriptions.',
  'Regularly updated academic resources.',
];

export default function AboutPage() {
  const { pages } = useSiteConfig();
  const about = pages?.about;

  const [selectedFeature, setSelectedFeature] = useState(PROVIDED_ITEMS[0]);
  const [activeGoalTab, setActiveGoalTab] = useState('mission');
  const [checkedWhy, setCheckedWhy] = useState(0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-blue-900 p-5 sm:p-12 text-white shadow-lg">
        <div className="max-w-3xl space-y-3.5 sm:space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] sm:text-xs font-semibold tracking-wide text-indigo-100 ring-1 ring-white/20">
            <Sparkles className="h-3.5 w-3.5" />
            100% Free • Multi-University • Zero Ads
          </span>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-5xl">
            {about?.title || 'About Shelf'}
          </h1>

          <p className="text-base sm:text-lg text-indigo-100 leading-relaxed">
            Shelf is a free academic resource platform created to help students across India find all their study
            materials in one place.
          </p>

          <p className="text-sm sm:text-base text-indigo-200 leading-relaxed">
            We understand that students often spend a lot of time searching different websites for books, notes, previous
            year question papers, syllabi, and university examination updates. Our goal is to make this process simple
            and save students&apos; valuable time.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/universities"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-900 shadow transition hover:bg-indigo-50"
            >
              <GraduationCap className="h-4 w-4" />
              Explore Universities
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/resources"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <Compass className="h-4 w-4" />
              Browse Resources
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive "What We Provide" Section */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">What We Provide</h2>
          <p className="mt-1 text-sm text-slate-600">
            Click any category card below to preview what&apos;s included and jump straight in.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Interactive Cards Grid */}
          <div className="lg:col-span-2 grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-2">
            {PROVIDED_ITEMS.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedFeature.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedFeature(item)}
                  className={`flex flex-col sm:flex-row items-start gap-2.5 sm:gap-4 rounded-xl sm:rounded-2xl border p-3.5 sm:p-5 text-left transition ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/40 shadow-md ring-1 ring-indigo-500/20'
                      : 'border-slate-200 bg-white shadow-sm hover:border-indigo-300 hover:shadow'
                  }`}
                >
                  <div className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs leading-relaxed text-slate-600 line-clamp-2 sm:line-clamp-none">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Selected Preview Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${selectedFeature.color}`}
                >
                  <selectedFeature.icon className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    Selected Category
                  </span>
                  <h3 className="text-xl font-bold text-slate-900">{selectedFeature.title}</h3>
                </div>
              </div>

              <p className="mt-4 text-sm font-medium text-slate-800">{selectedFeature.description}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{selectedFeature.detail}</p>
            </div>

            <Link
              to={selectedFeature.to}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
            >
              {selectedFeature.cta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Mission & Vision Tabs */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Our Purpose</h2>
            <p className="mt-1 text-sm text-slate-600">Switch between our Mission and Vision.</p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveGoalTab('mission')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeGoalTab === 'mission'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Target className="h-4 w-4" />
              Our Mission
            </button>
            <button
              type="button"
              onClick={() => setActiveGoalTab('vision')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeGoalTab === 'vision'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-4 w-4" />
              Our Vision
            </button>
          </div>
        </div>

        <div className="mt-6">
          {activeGoalTab === 'mission' ? (
            <div className="flex flex-col sm:flex-row items-start gap-5 rounded-2xl bg-indigo-50/60 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                <Target className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Our Mission</h3>
                <p className="mt-2 text-base leading-relaxed text-slate-700">
                  Our mission is to make academic resources easily available to every student, regardless of their
                  university or location.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-start gap-5 rounded-2xl bg-blue-50/60 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                <Eye className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Our Vision</h3>
                <p className="mt-2 text-base leading-relaxed text-slate-700">
                  We want to build a platform where students can find everything they need for their studies without
                  searching across multiple websites.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive "Why Shelf?" Section */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Why Shelf?</h2>
          <p className="mt-1 text-sm text-slate-600">
            Built around what students actually need during semester preparation.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {WHY_ITEMS.map((point, index) => {
            const active = checkedWhy === index;
            return (
              <button
                key={point}
                type="button"
                onClick={() => setCheckedWhy(index)}
                className={`flex flex-col justify-between rounded-xl sm:rounded-2xl border p-3.5 sm:p-5 text-left transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <CheckCircle2
                  className={`h-5 w-5 sm:h-6 sm:w-6 ${active ? 'text-emerald-600' : 'text-indigo-500'}`}
                />
                <p className="mt-2.5 sm:mt-4 text-xs sm:text-sm font-semibold text-slate-800 leading-snug">{point}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Closing Banner */}
      <section className="rounded-3xl bg-slate-900 p-8 sm:p-10 text-center text-white">
        <p className="text-lg sm:text-2xl font-extrabold tracking-tight text-indigo-300">
          Shelf – One Platform, Every University, All Your Study Resources.
        </p>
        <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-slate-300">
          We believe finding study materials should be easy, so students can focus more on learning and less on
          searching.
        </p>
        {about?.publishedContent?.body && (
          <p className="mx-auto mt-4 max-w-2xl text-xs text-slate-400 whitespace-pre-line">
            {about.publishedContent.body}
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/universities"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Start Exploring <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

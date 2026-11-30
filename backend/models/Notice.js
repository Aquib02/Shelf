import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    category: {
      type: String,
      enum: [
        'exam_notification',
        'timetable',
        'admit_card',
        'result',
        'registration_deadline',
        'academic_calendar',
        'revaluation',
        'circular',
      ],
      required: true,
      default: 'exam_notification',
      index: true,
    },
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      default: null,
    },
    academicPeriod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicPeriod',
      default: null,
    },
    publicationDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    deadlineDate: {
      type: Date,
      default: null,
    },
    officialSourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    attachmentFileKey: {
      type: String,
      select: false,
      default: '',
    },
    attachmentFileName: {
      type: String,
      default: '',
    },
    discoveryMethod: {
      type: String,
      enum: ['manual', 'rss', 'api', 'public_page'],
      default: 'manual',
    },
    contentHash: {
      type: String,
      sparse: true,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unverified', 'outdated'],
      default: 'pending',
      index: true,
    },
    publicationStatus: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

noticeSchema.index({ title: 'text', description: 'text' });

export default mongoose.model('Notice', noticeSchema);

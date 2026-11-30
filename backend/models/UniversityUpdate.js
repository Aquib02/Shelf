import mongoose from 'mongoose';

const universityUpdateSchema = new mongoose.Schema(
  {
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      index: true,
    },
    source: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UniversitySource',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      default: 'other-important-updates',
      index: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true,
    },
    documentUrl: {
      type: String,
      trim: true,
      default: '',
    },
    documentFormat: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'html',
    },
    documentHash: {
      type: String,
      required: true,
      index: true,
    },
    publishedDate: {
      type: Date,
      default: null,
      index: true,
    },
    detectedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'published', 'rejected'],
      default: 'pending',
      index: true,
    },
    affectedCourse: {
      type: String,
      trim: true,
      default: '',
    },
    branch: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    semester: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    academicSession: {
      type: String,
      trim: true,
      default: '',
    },
    deadlineDate: {
      type: Date,
      default: null,
    },
    isRevised: {
      type: Boolean,
      default: false,
      index: true,
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
    },
    previousVersionReference: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UniversityUpdate',
      default: null,
    },
    aiSummary: {
      type: String,
      trim: true,
      default: '',
    },
    needsAdminReview: {
      type: Boolean,
      default: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

universityUpdateSchema.index({ university: 1, documentHash: 1 });
universityUpdateSchema.index({ university: 1, documentUrl: 1, title: 1 });
universityUpdateSchema.index({ title: 'text', description: 'text', aiSummary: 'text' });

export default mongoose.model('UniversityUpdate', universityUpdateSchema);

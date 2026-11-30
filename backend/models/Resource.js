import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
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
      required: true,
      index: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
      index: true,
    },
    academicPeriod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicPeriod',
      default: null,
      index: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
      index: true,
    },
    subjectCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResourceCategory',
      required: true,
      index: true,
    },
    categorySlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    examYear: {
      type: Number,
      min: 1990,
      max: 2100,
      default: null,
      index: true,
    },
    author: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    language: {
      type: String,
      trim: true,
      default: 'English',
    },
    uploadMethod: {
      type: String,
      enum: ['direct', 'external_url', 'bulk'],
      required: true,
      default: 'direct',
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isOfficialSource: {
      type: Boolean,
      default: false,
    },
    storageProvider: {
      type: String,
      enum: ['local_secure', 's3', 'cloudinary', 'external'],
      default: 'local_secure',
    },
    fileKey: {
      type: String,
      select: false,
      default: '',
    },
    originalFileName: {
      type: String,
      default: '',
    },
    fileFormat: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'pdf',
    },
    mimeType: {
      type: String,
      default: '',
    },
    fileSize: {
      type: Number,
      default: 0,
      min: 0,
    },
    coverImageUrl: {
      type: String,
      trim: true,
      default: '',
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
    downloadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

resourceSchema.index({ title: 'text', description: 'text', subjectCode: 'text', author: 'text' });

export default mongoose.model('Resource', resourceSchema);

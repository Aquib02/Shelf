import mongoose from 'mongoose';

const universitySourceSchema = new mongoose.Schema(
  {
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    category: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'circulars-notices',
    },
    pageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    sourceType: {
      type: String,
      enum: ['homepage', 'html_page', 'sitemap', 'rss', 'api'],
      default: 'html_page',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    lastSuccessfulCheck: {
      type: Date,
      default: null,
    },
    monitoringStatus: {
      type: String,
      enum: ['idle', 'healthy', 'failed', 'blocked'],
      default: 'idle',
    },
    lastError: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

universitySourceSchema.index({ university: 1, pageUrl: 1 }, { unique: true });

export default mongoose.model('UniversitySource', universitySourceSchema);

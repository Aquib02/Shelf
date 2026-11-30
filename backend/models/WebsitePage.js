import mongoose from 'mongoose';

const websitePageSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    draftContent: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    publishedContent: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    seoTitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    seoDescription: {
      type: String,
      trim: true,
      maxlength: 320,
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('WebsitePage', websitePageSchema);

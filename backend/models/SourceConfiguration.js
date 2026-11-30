import mongoose from 'mongoose';

const sourceConfigurationSchema = new mongoose.Schema(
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
    sourceType: {
      type: String,
      enum: ['rss', 'api', 'public_page'],
      required: true,
      default: 'rss',
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true,
    },
    defaultCategory: {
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
      default: 'exam_notification',
    },
    isEnabled: {
      type: Boolean,
      default: true,
    },
    autoPublish: {
      type: Boolean,
      default: false,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    lastStatus: {
      type: String,
      default: 'never_run',
    },
    lastError: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('SourceConfiguration', sourceConfigurationSchema);

import mongoose from 'mongoose';

const monitoringLogSchema = new mongoose.Schema(
  {
    source: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UniversitySource',
      default: null,
      index: true,
    },
    university: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      default: null,
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'skipped'],
      required: true,
    },
    newUpdatesCount: {
      type: Number,
      default: 0,
    },
    revisedUpdatesCount: {
      type: Number,
      default: 0,
    },
    duplicateCount: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      default: '',
    },
    durationMs: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

monitoringLogSchema.index({ createdAt: -1 });

export default mongoose.model('MonitoringLog', monitoringLogSchema);

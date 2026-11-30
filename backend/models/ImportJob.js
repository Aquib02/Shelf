import mongoose from 'mongoose';

const importJobSchema = new mongoose.Schema(
  {
    jobType: {
      type: String,
      enum: ['resources_bulk', 'academic_bulk'],
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    totalRows: { type: Number, default: 0 },
    successCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
    publicationMode: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
    },
    errors: [
      {
        row: Number,
        identifier: String,
        message: String,
      },
    ],
    status: {
      type: String,
      enum: ['completed', 'partial', 'failed'],
      default: 'completed',
    },
  },
  { timestamps: true }
);

export default mongoose.model('ImportJob', importJobSchema);

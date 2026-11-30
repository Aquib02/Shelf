import mongoose from 'mongoose';

const monitoringConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global_monitor_config',
      unique: true,
    },
    intervalMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 1440,
    },
    cronEnabled: {
      type: Boolean,
      default: true,
    },
    lastRunAt: {
      type: Date,
      default: null,
    },
    lastRunStatus: {
      type: String,
      default: 'never_run',
    },
  },
  { timestamps: true }
);

export default mongoose.model('MonitoringConfig', monitoringConfigSchema);

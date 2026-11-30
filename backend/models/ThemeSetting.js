import mongoose from 'mongoose';

const hexRegex = /^#[0-9A-Fa-f]{6}$/;

const themeConfigSubSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['light', 'dark'], default: 'light' },
    primaryColor: { type: String, match: hexRegex, default: '#4f46e5' },
    secondaryColor: { type: String, match: hexRegex, default: '#1e1b4b' },
    accentColor: { type: String, match: hexRegex, default: '#2563eb' },
    backgroundColor: { type: String, match: hexRegex, default: '#f8fafc' },
    fontFamily: {
      type: String,
      enum: ['Inter', 'Plus Jakarta Sans', 'Roboto', 'Merriweather', 'system-ui'],
      default: 'Inter',
    },
    buttonStyle: { type: String, enum: ['rounded', 'pill', 'sharp'], default: 'rounded' },
    cardStyle: { type: String, enum: ['elevated', 'bordered', 'flat'], default: 'elevated' },
    borderRadius: { type: String, enum: ['sm', 'md', 'lg', 'xl'], default: 'lg' },
    homepageLayoutPreset: { type: String, enum: ['classic', 'compact', 'discovery'], default: 'classic' },
  },
  { _id: false }
);

const themeSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'active_theme',
      unique: true,
    },
    draft: {
      type: themeConfigSubSchema,
      default: () => ({}),
    },
    published: {
      type: themeConfigSubSchema,
      default: () => ({}),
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

export default mongoose.model('ThemeSetting', themeSettingSchema);

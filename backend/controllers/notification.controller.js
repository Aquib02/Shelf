import Notification from '../models/Notification.js';
import NotificationPreference from '../models/NotificationPreference.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { dispatchNotification } from '../services/notification.service.js';

export const listMyNotifications = asyncHandler(async (req, res) => {
  const pref = await NotificationPreference.findOne({ user: req.user._id }).lean();
  const uniIds = pref?.subscribedUniversities || [];

  const query =
    uniIds.length > 0
      ? { $or: [{ university: null }, { university: { $in: uniIds } }] }
      : {};

  const items = await Notification.find(query)
    .populate('university', 'name shortName')
    .sort({ createdAt: -1 })
    .limit(40)
    .lean();

  const userIdStr = req.user._id.toString();
  const notifications = items.map((n) => ({
    ...n,
    isRead: (n.readBy || []).some((id) => id.toString() === userIdStr),
  }));

  res.status(200).json(new ApiResponse(200, { notifications }));
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { readBy: req.user._id } },
    { new: true }
  );
  if (!notif) throw new ApiError(404, 'Notification not found.');
  res.status(200).json(new ApiResponse(200, null, 'Marked as read'));
});

export const getPreferences = asyncHandler(async (req, res) => {
  let pref = await NotificationPreference.findOne({ user: req.user._id })
    .populate('subscribedUniversities', 'name shortName')
    .lean();
  if (!pref) {
    pref = { emailEnabled: true, subscribedUniversities: [], subscribedCategories: [] };
  }
  res.status(200).json(new ApiResponse(200, { preferences: pref }));
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const { emailEnabled, subscribedUniversities, subscribedCategories } = req.body;
  const pref = await NotificationPreference.findOneAndUpdate(
    { user: req.user._id },
    {
      user: req.user._id,
      ...(typeof emailEnabled === 'boolean' ? { emailEnabled } : {}),
      ...(Array.isArray(subscribedUniversities) ? { subscribedUniversities } : {}),
      ...(Array.isArray(subscribedCategories) ? { subscribedCategories } : {}),
    },
    { new: true, upsert: true }
  ).populate('subscribedUniversities', 'name shortName');

  res.status(200).json(new ApiResponse(200, { preferences: pref }, 'Preferences saved'));
});

export const adminCreateNotification = asyncHandler(async (req, res) => {
  const { title, message, type = 'announcement', universityId = null, linkUrl = '/notices' } = req.body;
  if (!title || !message) {
    throw new ApiError(400, 'Title and message are required.');
  }
  const notification = await dispatchNotification({
    title,
    message,
    type,
    universityId,
    linkUrl,
    createdBy: req.user._id,
  });
  res.status(201).json(new ApiResponse(201, { notification }, 'Notification sent'));
});

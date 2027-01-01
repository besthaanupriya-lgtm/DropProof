const mongoose = require('mongoose');

const readingSchema = new mongoose.Schema(
  {
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      required: true,
      index: true,
    },
    tankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tank',
      required: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    stage: {
      type: String,
      enum: ['before', 'after'],
      required: true,
    },
    depthMeters: {
      type: Number,
      required: [true, 'Depth reading (meters) is required'],
      min: [0, 'Water depth cannot be negative'],
      max: [30, 'Depth reading seems unrealistically high'],
    },
    estimatedLevelLitres: {
      type: Number,
      required: true,
      min: 0,
    },
    readingMethod: {
      type: String,
      enum: ['dipstick', 'ultrasonic_manual', 'gauge_scale', 'float_marker'],
      default: 'dipstick',
    },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

readingSchema.index({ deliveryId: 1, stage: 1 }, { unique: true });

module.exports = mongoose.model('Reading', readingSchema);

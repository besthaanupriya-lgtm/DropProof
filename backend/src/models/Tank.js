const mongoose = require('mongoose');

const tankSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Tank name is required'],
      trim: true,
      maxlength: 100,
    },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    shape: {
      type: String,
      enum: ['rectangular', 'cylindrical'],
      required: [true, 'Tank shape is required'],
    },
    lengthMeters: { type: Number, min: 0.1, max: 100, default: null },
    widthMeters: { type: Number, min: 0.1, max: 100, default: null },
    radiusMeters: { type: Number, min: 0.1, max: 50, default: null },
    maxHeightMeters: {
      type: Number,
      required: [true, 'Maximum height (meters) is required'],
      min: 0.2,
      max: 30,
    },
    capacityLitres: {
      type: Number,
      required: true,
      min: 100,
    },
    tolerancePercent: {
      type: Number,
      min: 0.5,
      max: 25,
      default: 5,
    },
    notes: { type: String, trim: true, maxlength: 400, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

tankSchema.index({ organizationId: 1, name: 1 });

module.exports = mongoose.model('Tank', tankSchema);

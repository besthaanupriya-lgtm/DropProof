const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ['apartment', 'platform'],
      default: 'apartment',
    },
    address: { type: String, trim: true, maxlength: 240, default: '' },
    city: { type: String, trim: true, maxlength: 60, default: 'Bengaluru' },
    contactPhone: { type: String, trim: true, maxlength: 20, default: '' },
    totalUnits: { type: Number, min: 1, max: 10000, default: 120 },
    tolerancePercent: {
      type: Number,
      min: 0.5,
      max: 25,
      default: 5,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

organizationSchema.index({ name: 1, city: 1 });

module.exports = mongoose.model('Organization', organizationSchema);

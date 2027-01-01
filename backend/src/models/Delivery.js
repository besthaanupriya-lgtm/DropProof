const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema(
  {
    deliveryCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    tankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tank',
      required: true,
    },
    driverName: { type: String, trim: true, default: '' },
    driverPhone: { type: String, trim: true, default: '' },
    vehicleRegistration: { type: String, trim: true, default: '' },

    // The four core DropProof quantities
    orderedLitres: { type: Number, required: true, min: 0 },
    supplierDeclaredLitres: { type: Number, required: true, min: 0 },
    estimatedReceivedLitres: { type: Number, min: 0, default: null },
    acceptedLitres: { type: Number, min: 0, default: null },

    // Calculation summary (explicitly marked as estimated from manual depth readings)
    measurementSummary: {
      tankShape: { type: String, enum: ['rectangular', 'cylindrical', null], default: null },
      beforeDepthMeters: { type: Number, default: null },
      afterDepthMeters: { type: Number, default: null },
      depthChangeMeters: { type: Number, default: null },
      formulaUsed: { type: String, default: '' },
      varianceLitres: { type: Number, default: null },
      shortageLitres: { type: Number, default: null },
      discrepancyPercent: { type: Number, default: null },
      tolerancePercent: { type: Number, default: 5 },
      discrepancyLevel: {
        type: String,
        enum: ['pending', 'none', 'minor', 'major', 'critical'],
        default: 'pending',
      },
      isDiscrepant: { type: Boolean, default: false },
      disclaimer: {
        type: String,
        default: 'Estimated volume derived from manual depth readings. Not a certified physical measurement.',
      },
    },

    // OTP arrival verification (stored strictly as bcrypt hash)
    otpHash: { type: String, default: null, select: false },
    otpExpiresAt: { type: Date, default: null },
    otpVerified: { type: Boolean, default: false },
    otpVerifiedAt: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },

    beforeReadingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reading', default: null },
    afterReadingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reading', default: null },

    status: {
      type: String,
      enum: ['scheduled', 'otp_verified', 'in_progress', 'completed', 'disputed'],
      default: 'scheduled',
      index: true,
    },
    arrivalTime: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

deliverySchema.index({ organizationId: 1, createdAt: -1 });
deliverySchema.index({ supplierId: 1, createdAt: -1 });
deliverySchema.index({ 'measurementSummary.isDiscrepant': 1 });

module.exports = mongoose.model('Delivery', deliverySchema);

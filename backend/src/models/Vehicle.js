const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
      uppercase: true,
      maxlength: 25,
    },
    capacityLitres: {
      type: Number,
      required: [true, 'Vehicle capacity is required'],
      min: [500, 'Capacity must be at least 500 litres'],
      max: [100000, 'Capacity cannot exceed 100,000 litres'],
    },
    vehicleType: {
      type: String,
      enum: ['mini_tanker', 'standard_tanker', 'jumbo_tanker'],
      default: 'standard_tanker',
    },
    driverName: {
      type: String,
      required: [true, 'Driver name is required'],
      trim: true,
      maxlength: 80,
    },
    driverPhone: {
      type: String,
      required: [true, 'Driver phone is required'],
      trim: true,
      maxlength: 20,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

vehicleSchema.index({ supplierId: 1, registrationNumber: 1 }, { unique: true });

module.exports = mongoose.model('Vehicle', vehicleSchema);

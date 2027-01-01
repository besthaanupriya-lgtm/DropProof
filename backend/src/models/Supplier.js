const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Supplier company name is required'],
      trim: true,
      maxlength: 120,
    },
    city: { type: String, trim: true, maxlength: 60, default: 'Bengaluru' },
    address: { type: String, trim: true, maxlength: 240, default: '' },
    contactPhone: { type: String, trim: true, maxlength: 20, default: '' },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    serviceAreas: [{ type: String, trim: true }],
    ratePerThousandLitres: { type: Number, min: 0, default: 110 },
    isVerified: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

supplierSchema.index({ companyName: 1, city: 1 });
supplierSchema.index({ isActive: 1 });

module.exports = mongoose.model('Supplier', supplierSchema);

const mongoose = require('mongoose');

const evidenceSchema = new mongoose.Schema(
  {
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      required: true,
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    disputeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispute',
      default: null,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: ['before_reading', 'after_reading', 'tanker_plate', 'delivery_slip', 'dispute_proof', 'other'],
      default: 'other',
    },
    originalName: { type: String, required: true, trim: true },
    storedName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    caption: { type: String, trim: true, maxlength: 240, default: '' },
  },
  { timestamps: true }
);

evidenceSchema.index({ deliveryId: 1, createdAt: -1 });

module.exports = mongoose.model('Evidence', evidenceSchema);

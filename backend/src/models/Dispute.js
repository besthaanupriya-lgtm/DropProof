const mongoose = require('mongoose');

const supplierResponseSchema = new mongoose.Schema(
  {
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    proposedAction: {
      type: String,
      enum: ['accept_claim', 'offer_credit', 'schedule_top_up', 'contest_reading', 'request_recheck'],
      default: 'contest_reading',
    },
    offeredLitres: { type: Number, min: 0, default: null },
    respondedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const disputeSchema = new mongoose.Schema(
  {
    disputeCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      required: true,
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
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
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: ['short_delivery', 'measurement_mismatch', 'quality_issue', 'late_delivery', 'other'],
      default: 'short_delivery',
    },
    title: {
      type: String,
      required: [true, 'Dispute title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Dispute description is required'],
      trim: true,
      maxlength: 1500,
    },
    claimedShortageLitres: { type: Number, min: 0, default: 0 },
    supplierDeclaredLitres: { type: Number, min: 0, default: 0 },
    estimatedReceivedLitres: { type: Number, min: 0, default: 0 },
    requestedResolution: {
      type: String,
      enum: ['partial_refund', 'credit_note', 'top_up_delivery', 'record_correction', 'other'],
      default: 'credit_note',
    },
    status: {
      type: String,
      enum: ['open', 'supplier_responded', 'under_review', 'resolved', 'rejected'],
      default: 'open',
      index: true,
    },
    supplierResponses: [supplierResponseSchema],
    resolutionSummary: { type: String, trim: true, maxlength: 1000, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

disputeSchema.index({ organizationId: 1, status: 1, createdAt: -1 });
disputeSchema.index({ supplierId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Dispute', disputeSchema);

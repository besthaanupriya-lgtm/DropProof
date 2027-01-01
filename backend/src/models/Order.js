const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },
    tankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tank',
      required: true,
    },
    orderedLitres: {
      type: Number,
      required: [true, 'Ordered litres is required'],
      min: [100, 'Minimum order is 100 litres'],
      max: [200000, 'Maximum order is 200,000 litres'],
    },
    pricePerThousandLitres: {
      type: Number,
      min: 0,
      default: 0,
    },
    estimatedAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    scheduledFor: {
      type: Date,
      required: [true, 'Scheduled delivery time is required'],
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'dispatched', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    assignedVehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    supplierDeclaredLitres: { type: Number, min: 0, default: null },
    driverName: { type: String, trim: true, default: '' },
    driverPhone: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    supplierNotes: { type: String, trim: true, maxlength: 400, default: '' },
    rejectionReason: { type: String, trim: true, maxlength: 300, default: '' },
    acceptedAt: { type: Date, default: null },
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.index({ organizationId: 1, createdAt: -1 });
orderSchema.index({ supplierId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);

const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorRole: { type: String, default: 'system' },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', default: null, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    action: { type: String, required: true, trim: true, index: true },
    entityType: {
      type: String,
      enum: ['User', 'Organization', 'Supplier', 'Vehicle', 'Tank', 'Order', 'Delivery', 'Reading', 'Evidence', 'Dispute'],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    summary: { type: String, required: true, trim: true, maxlength: 400 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);

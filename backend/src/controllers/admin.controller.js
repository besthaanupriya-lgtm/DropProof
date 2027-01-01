const User = require('../models/User');
const Organization = require('../models/Organization');
const Supplier = require('../models/Supplier');
const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const Dispute = require('../models/Dispute');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');

const getAdminOverview = asyncHandler(async (_req, res) => {
  const [
    userCount,
    organizationCount,
    supplierCount,
    orderCount,
    deliveryCount,
    openDisputeCount,
    volumeAgg,
    disputeBreakdown,
    recentDisputes,
    recentLogs,
    recentDeliveries,
  ] = await Promise.all([
    User.countDocuments(),
    Organization.countDocuments({ type: 'apartment' }),
    Supplier.countDocuments(),
    Order.countDocuments(),
    Delivery.countDocuments(),
    Dispute.countDocuments({ status: { $in: ['open', 'supplier_responded', 'under_review'] } }),
    Delivery.aggregate([
      {
        $group: {
          _id: null,
          totalDeclaredLitres: { $sum: '$supplierDeclaredLitres' },
          totalEstimatedLitres: { $sum: { $ifNull: ['$estimatedReceivedLitres', 0] } },
          totalShortageLitres: { $sum: { $ifNull: ['$measurementSummary.shortageLitres', 0] } },
          discrepantCount: {
            $sum: { $cond: ['$measurementSummary.isDiscrepant', 1, 0] },
          },
        },
      },
    ]),
    Dispute.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Dispute.find()
      .populate('organizationId', 'name')
      .populate('supplierId', 'companyName')
      .populate('deliveryId', 'deliveryCode measurementSummary')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    AuditLog.find()
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
    Delivery.find()
      .populate('organizationId', 'name')
      .populate('supplierId', 'companyName')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const metrics = volumeAgg[0] || {
    totalDeclaredLitres: 0,
    totalEstimatedLitres: 0,
    totalShortageLitres: 0,
    discrepantCount: 0,
  };

  res.json({
    success: true,
    data: {
      metrics: {
        userCount,
        organizationCount,
        supplierCount,
        orderCount,
        deliveryCount,
        openDisputeCount,
        ...metrics,
      },
      disputeBreakdown: disputeBreakdown.map((d) => ({ status: d._id, count: d.count })),
      recentDisputes,
      recentLogs,
      recentDeliveries,
    },
  });
});

const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find()
    .populate('organizationId', 'name city')
    .populate('supplierId', 'companyName city')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: users });
});

module.exports = { getAdminOverview, listUsers };

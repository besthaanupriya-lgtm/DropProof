const mongoose = require('mongoose');
const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const Dispute = require('../models/Dispute');
const Tank = require('../models/Tank');
const Vehicle = require('../models/Vehicle');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Apartment dashboard summary computed strictly from real MongoDB collections.
 */
const getApartmentDashboard = asyncHandler(async (req, res) => {
  const orgId = new mongoose.Types.ObjectId(req.user.organizationId);

  const [
    tankCount,
    totalOrders,
    pendingOrders,
    openDisputes,
    volumeAgg,
    recentDeliveries,
    chartDeliveries,
    recentActivity,
  ] = await Promise.all([
    Tank.countDocuments({ organizationId: orgId, isActive: true }),
    Order.countDocuments({ organizationId: orgId }),
    Order.countDocuments({ organizationId: orgId, status: 'pending' }),
    Dispute.countDocuments({
      organizationId: orgId,
      status: { $in: ['open', 'supplier_responded', 'under_review'] },
    }),
    Delivery.aggregate([
      { $match: { organizationId: orgId } },
      {
        $group: {
          _id: null,
          totalDeliveries: { $sum: 1 },
          measuredDeliveries: {
            $sum: { $cond: [{ $ne: ['$estimatedReceivedLitres', null] }, 1, 0] },
          },
          totalOrderedLitres: { $sum: '$orderedLitres' },
          totalDeclaredLitres: { $sum: '$supplierDeclaredLitres' },
          totalEstimatedLitres: { $sum: { $ifNull: ['$estimatedReceivedLitres', 0] } },
          totalAcceptedLitres: { $sum: { $ifNull: ['$acceptedLitres', 0] } },
          totalShortageLitres: { $sum: { $ifNull: ['$measurementSummary.shortageLitres', 0] } },
          discrepantCount: {
            $sum: { $cond: ['$measurementSummary.isDiscrepant', 1, 0] },
          },
        },
      },
    ]),
    Delivery.find({ organizationId: orgId })
      .populate('supplierId', 'companyName')
      .populate('tankId', 'name')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Delivery.find({ organizationId: orgId, estimatedReceivedLitres: { $ne: null } })
      .sort({ createdAt: -1 })
      .limit(8)
      .select('deliveryCode orderedLitres supplierDeclaredLitres estimatedReceivedLitres acceptedLitres measurementSummary createdAt')
      .lean(),
    AuditLog.find({ organizationId: orgId }).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const metrics = volumeAgg[0] || {
    totalDeliveries: 0,
    measuredDeliveries: 0,
    totalOrderedLitres: 0,
    totalDeclaredLitres: 0,
    totalEstimatedLitres: 0,
    totalAcceptedLitres: 0,
    totalShortageLitres: 0,
    discrepantCount: 0,
  };

  res.json({
    success: true,
    data: {
      metrics: {
        tankCount,
        totalOrders,
        pendingOrders,
        openDisputes,
        ...metrics,
      },
      volumeChart: chartDeliveries.reverse().map((d) => ({
        label: d.deliveryCode.slice(-6),
        code: d.deliveryCode,
        ordered: d.orderedLitres,
        declared: d.supplierDeclaredLitres,
        estimated: d.estimatedReceivedLitres || 0,
        accepted: d.acceptedLitres || 0,
        discrepancyPercent: d.measurementSummary?.discrepancyPercent ?? 0,
      })),
      recentDeliveries,
      recentActivity,
    },
  });
});

/**
 * Supplier dashboard summary computed strictly from real MongoDB collections.
 */
const getSupplierDashboard = asyncHandler(async (req, res) => {
  const supId = new mongoose.Types.ObjectId(req.user.supplierId);

  const [
    vehicleCount,
    pendingOrders,
    acceptedOrders,
    openDisputes,
    volumeAgg,
    pendingOrderList,
    recentDeliveries,
  ] = await Promise.all([
    Vehicle.countDocuments({ supplierId: supId, isActive: true }),
    Order.countDocuments({ supplierId: supId, status: 'pending' }),
    Order.countDocuments({ supplierId: supId, status: { $in: ['accepted', 'dispatched'] } }),
    Dispute.countDocuments({
      supplierId: supId,
      status: { $in: ['open', 'supplier_responded', 'under_review'] },
    }),
    Delivery.aggregate([
      { $match: { supplierId: supId } },
      {
        $group: {
          _id: null,
          totalDeliveries: { $sum: 1 },
          totalDeclaredLitres: { $sum: '$supplierDeclaredLitres' },
          totalEstimatedLitres: { $sum: { $ifNull: ['$estimatedReceivedLitres', 0] } },
          discrepantCount: {
            $sum: { $cond: ['$measurementSummary.isDiscrepant', 1, 0] },
          },
          avgDiscrepancyPercent: { $avg: '$measurementSummary.discrepancyPercent' },
        },
      },
    ]),
    Order.find({ supplierId: supId, status: 'pending' })
      .populate('organizationId', 'name city')
      .populate('tankId', 'name capacityLitres')
      .sort({ scheduledFor: 1 })
      .limit(6)
      .lean(),
    Delivery.find({ supplierId: supId })
      .populate('organizationId', 'name city')
      .populate('tankId', 'name')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const metrics = volumeAgg[0] || {
    totalDeliveries: 0,
    totalDeclaredLitres: 0,
    totalEstimatedLitres: 0,
    discrepantCount: 0,
    avgDiscrepancyPercent: 0,
  };

  const chartDeliveries = recentDeliveries
    .filter((d) => d.estimatedReceivedLitres !== null)
    .slice()
    .reverse()
    .map((d) => ({
      label: d.deliveryCode.slice(-6),
      code: d.deliveryCode,
      declared: d.supplierDeclaredLitres,
      estimated: d.estimatedReceivedLitres,
      accepted: d.acceptedLitres || 0,
    }));

  res.json({
    success: true,
    data: {
      metrics: {
        vehicleCount,
        pendingOrders,
        acceptedOrders,
        openDisputes,
        ...metrics,
        avgDiscrepancyPercent: Math.round((metrics.avgDiscrepancyPercent || 0) * 100) / 100,
      },
      volumeChart: chartDeliveries,
      pendingOrders: pendingOrderList,
      recentDeliveries,
    },
  });
});

module.exports = { getApartmentDashboard, getSupplierDashboard };

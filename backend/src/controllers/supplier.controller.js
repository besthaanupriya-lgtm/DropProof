const Supplier = require('../models/Supplier');
const Delivery = require('../models/Delivery');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listSuppliers = asyncHandler(async (_req, res) => {
  const suppliers = await Supplier.find({ isActive: true }).sort({ companyName: 1 }).lean();

  // Attach real reliability metrics computed from Delivery records
  const stats = await Delivery.aggregate([
    {
      $match: {
        estimatedReceivedLitres: { $ne: null },
      },
    },
    {
      $group: {
        _id: '$supplierId',
        totalDeliveries: { $sum: 1 },
        discrepantDeliveries: {
          $sum: { $cond: ['$measurementSummary.isDiscrepant', 1, 0] },
        },
        avgDiscrepancyPercent: { $avg: '$measurementSummary.discrepancyPercent' },
      },
    },
  ]);

  const statsMap = new Map(stats.map((s) => [String(s._id), s]));

  const enriched = suppliers.map((sup) => {
    const st = statsMap.get(String(sup._id));
    return {
      ...sup,
      stats: st
        ? {
            totalDeliveries: st.totalDeliveries,
            discrepantDeliveries: st.discrepantDeliveries,
            avgDiscrepancyPercent: Math.round((st.avgDiscrepancyPercent || 0) * 100) / 100,
          }
        : { totalDeliveries: 0, discrepantDeliveries: 0, avgDiscrepancyPercent: 0 },
    };
  });

  res.json({ success: true, data: enriched });
});

const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id).lean();
  if (!supplier) throw new ApiError(404, 'Supplier not found.');
  res.json({ success: true, data: supplier });
});

module.exports = { listSuppliers, getSupplierById };

const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectId = z.string().regex(objectIdRegex, 'Invalid ID format');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  role: z.enum(['apartment_admin', 'supplier']).default('apartment_admin'),
  organizationName: z.string().trim().min(2, 'Organization / company name is required').max(120),
  city: z.string().trim().min(2).max(60).optional().default('Bengaluru'),
  address: z.string().trim().max(240).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const updateOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().max(240).optional(),
  city: z.string().trim().max(60).optional(),
  contactPhone: z.string().trim().max(20).optional(),
  tolerancePercent: z.coerce.number().min(0.5).max(25).optional(),
  totalUnits: z.coerce.number().int().min(1).max(10000).optional(),
});

const tankSchema = z
  .object({
    name: z.string().trim().min(2, 'Tank name is required').max(100),
    location: z.string().trim().max(120).optional().default(''),
    shape: z.enum(['rectangular', 'cylindrical']),
    lengthMeters: z.coerce.number().positive('Length must be > 0').max(100).optional(),
    widthMeters: z.coerce.number().positive('Width must be > 0').max(100).optional(),
    radiusMeters: z.coerce.number().positive('Radius must be > 0').max(50).optional(),
    maxHeightMeters: z.coerce.number().positive('Max height must be > 0').max(30),
    tolerancePercent: z.coerce.number().min(0.5).max(25).optional(),
    notes: z.string().trim().max(400).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.shape === 'rectangular') {
      if (!data.lengthMeters || data.lengthMeters <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lengthMeters'],
          message: 'Length (meters) is required for rectangular tanks',
        });
      }
      if (!data.widthMeters || data.widthMeters <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['widthMeters'],
          message: 'Width (meters) is required for rectangular tanks',
        });
      }
    } else if (data.shape === 'cylindrical') {
      if (!data.radiusMeters || data.radiusMeters <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['radiusMeters'],
          message: 'Radius (meters) is required for cylindrical tanks',
        });
      }
    }
  });

const vehicleSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(4, 'Registration number is required')
    .max(25)
    .transform((v) => v.toUpperCase()),
  capacityLitres: z.coerce.number().positive('Capacity must be positive').max(100000),
  driverName: z.string().trim().min(2, 'Driver name is required').max(80),
  driverPhone: z.string().trim().min(6, 'Driver phone is required').max(20),
  vehicleType: z.enum(['mini_tanker', 'standard_tanker', 'jumbo_tanker']).optional().default('standard_tanker'),
});

const createOrderSchema = z.object({
  supplierId: objectId,
  tankId: objectId,
  orderedLitres: z.coerce.number().positive('Ordered litres must be positive').max(200000),
  pricePerThousandLitres: z.coerce.number().min(0).max(50000).optional().default(0),
  scheduledFor: z.string().min(1, 'Scheduled date/time is required'),
  notes: z.string().trim().max(500).optional().default(''),
});

const acceptOrderSchema = z.object({
  vehicleId: objectId,
  driverName: z.string().trim().min(2).max(80).optional(),
  driverPhone: z.string().trim().min(6).max(20).optional(),
  supplierDeclaredLitres: z.coerce.number().positive('Declared litres must be positive').max(200000),
  supplierNotes: z.string().trim().max(400).optional().default(''),
});

const rejectOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a brief rejection reason').max(300),
});

const verifyOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit number'),
});

const readingSchema = z.object({
  tankId: objectId.optional(),
  depthMeters: z.coerce.number().min(0, 'Water depth cannot be negative').max(30),
  readingMethod: z.enum(['dipstick', 'ultrasonic_manual', 'gauge_scale', 'float_marker']).default('dipstick'),
  notes: z.string().trim().max(300).optional().default(''),
});

const completeDeliverySchema = z.object({
  acceptedLitres: z.coerce.number().min(0, 'Accepted litres cannot be negative').max(200000),
  notes: z.string().trim().max(400).optional().default(''),
});

const createDisputeSchema = z.object({
  deliveryId: objectId,
  category: z.enum(['short_delivery', 'measurement_mismatch', 'quality_issue', 'late_delivery', 'other']).default('short_delivery'),
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140),
  description: z.string().trim().min(10, 'Please describe the discrepancy clearly').max(1500),
  claimedShortageLitres: z.coerce.number().min(0).max(200000).optional(),
  requestedResolution: z.enum(['partial_refund', 'credit_note', 'top_up_delivery', 'record_correction', 'other']).default('credit_note'),
});

const respondDisputeSchema = z.object({
  message: z.string().trim().min(5, 'Response message must be at least 5 characters').max(1500),
  proposedAction: z.enum(['accept_claim', 'offer_credit', 'schedule_top_up', 'contest_reading', 'request_recheck']).default('contest_reading'),
  offeredLitres: z.coerce.number().min(0).max(200000).optional(),
});

const resolveDisputeSchema = z.object({
  status: z.enum(['resolved', 'rejected', 'under_review']),
  resolutionSummary: z.string().trim().min(5, 'Resolution summary is required').max(1000),
  adjustedAcceptedLitres: z.coerce.number().min(0).max(200000).optional(),
});

module.exports = {
  objectId,
  registerSchema,
  loginSchema,
  updateOrganizationSchema,
  tankSchema,
  vehicleSchema,
  createOrderSchema,
  acceptOrderSchema,
  rejectOrderSchema,
  verifyOtpSchema,
  readingSchema,
  completeDeliverySchema,
  createDisputeSchema,
  respondDisputeSchema,
  resolveDisputeSchema,
};

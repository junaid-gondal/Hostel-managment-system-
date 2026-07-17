import { Router } from 'express';
import * as hostelController from './hostel.controller';
import { asyncHandler } from '../../utils/asyncHandler';
import { authMiddleware } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  createHostelSchema,
  updateHostelSchema,
  hostelIdParamSchema,
} from './hostel.schema';

const router = Router();

// All hostel routes require authentication
router.use(authMiddleware);

// FR-2.1 — Only Super Admin manages hostels
router.post(
  '/',
  requireRole('SUPER_ADMIN'),
  validate(createHostelSchema),
  asyncHandler(hostelController.createHostel)
);

// Readable by any authenticated role (Warden/Student dashboards need hostel info)
router.get('/', asyncHandler(hostelController.listHostels));

router.get(
  '/:id',
  validate(hostelIdParamSchema),
  asyncHandler(hostelController.getHostel)
);

router.patch(
  '/:id',
  requireRole('SUPER_ADMIN'),
  validate(updateHostelSchema),
  asyncHandler(hostelController.updateHostel)
);

router.delete(
  '/:id',
  requireRole('SUPER_ADMIN'),
  validate(hostelIdParamSchema),
  asyncHandler(hostelController.deleteHostel)
);

export default router;
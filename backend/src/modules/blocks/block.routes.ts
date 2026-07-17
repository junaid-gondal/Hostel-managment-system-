import { Router } from 'express';
import * as blockController from './block.controller';
import { asyncHandler } from '../../utils/asyncHandler';
import { authMiddleware } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  createBlockSchema,
  updateBlockSchema,
  blockIdParamSchema,
  listBlocksQuerySchema,
} from './block.schema';

const router = Router();

// All block routes require authentication
router.use(authMiddleware);

// FR-2.2 — Admin/Warden creates/edits/deletes blocks
router.post(
  '/',
  requireRole('SUPER_ADMIN', 'WARDEN'),
  validate(createBlockSchema),
  asyncHandler(blockController.createBlock)
);

router.get(
  '/',
  validate(listBlocksQuerySchema),
  asyncHandler(blockController.listBlocks)
);

router.get(
  '/:id',
  validate(blockIdParamSchema),
  asyncHandler(blockController.getBlock)
);

router.patch(
  '/:id',
  requireRole('SUPER_ADMIN', 'WARDEN'),
  validate(updateBlockSchema),
  asyncHandler(blockController.updateBlock)
);

router.delete(
  '/:id',
  requireRole('SUPER_ADMIN', 'WARDEN'),
  validate(blockIdParamSchema),
  asyncHandler(blockController.deleteBlock)
);

export default router;
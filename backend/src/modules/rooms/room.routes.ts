import { Router } from 'express';
import * as roomController from './room.controller';
import { asyncHandler } from '../../utils/asyncHandler';
import { authMiddleware } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  createRoomSchema,
  updateRoomSchema,
  roomIdParamSchema,
  listRoomsQuerySchema,
} from './room.schema';

const router = Router();

// All room routes require authentication
router.use(authMiddleware);

// FR-2.3 — Admin/Warden creates/edits/deletes rooms
router.post(
  '/',
  requireRole('SUPER_ADMIN', 'WARDEN'),
  validate(createRoomSchema),
  asyncHandler(roomController.createRoom)
);

// FR-2.6 — filter/search (available to all authenticated roles, e.g. students
// picking a preferred room during allocation requests)
router.get(
  '/',
  validate(listRoomsQuerySchema),
  asyncHandler(roomController.listRooms)
);

router.get(
  '/:id',
  validate(roomIdParamSchema),
  asyncHandler(roomController.getRoom)
);

router.patch(
  '/:id',
  requireRole('SUPER_ADMIN', 'WARDEN'),
  validate(updateRoomSchema),
  asyncHandler(roomController.updateRoom)
);

router.delete(
  '/:id',
  requireRole('SUPER_ADMIN', 'WARDEN'),
  validate(roomIdParamSchema),
  asyncHandler(roomController.deleteRoom)
);

export default router;
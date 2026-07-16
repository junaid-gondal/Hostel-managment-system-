import { Router } from 'express';
import * as authController from './auth.controller';
import { asyncHandler } from '../../utils/asyncHandler';
import { authMiddleware } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  registerStudentSchema,
  createStaffUserSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from './auth.schema';

const router = Router();

// ---------- Public routes ----------

// FR-1.1 — Student self-registration
router.post(
  '/register',
  validate(registerStudentSchema),
  asyncHandler(authController.register)
);

// FR-1.4 — Login (all roles)
router.post('/login', validate(loginSchema), asyncHandler(authController.login));

// FR-1.6 — Forgot / reset password
router.post(
  '/forgot-password',
  validate(forgotPasswordSchema),
  asyncHandler(authController.forgotPassword)
);
router.post(
  '/reset-password',
  validate(resetPasswordSchema),
  asyncHandler(authController.resetPassword)
);

// ---------- Authenticated routes ----------

router.post('/logout', authMiddleware, asyncHandler(authController.logout));

router.get('/me', authMiddleware, asyncHandler(authController.getMe));

router.patch(
  '/me',
  authMiddleware,
  validate(updateProfileSchema),
  asyncHandler(authController.updateMe)
);

router.post(
  '/change-password',
  authMiddleware,
  validate(changePasswordSchema),
  asyncHandler(authController.changePassword)
);

// FR-1.2 — Super Admin creates Warden/Admin accounts
router.post(
  '/staff',
  authMiddleware,
  requireRole('SUPER_ADMIN'),
  validate(createStaffUserSchema),
  asyncHandler(authController.createStaff)
);

export default router;
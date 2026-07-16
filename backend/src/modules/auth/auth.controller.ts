import { Request, Response } from 'express';
import * as authService from './auth.service';
import { AppError } from '../../utils/asyncHandler';
import { env } from '../../config/env';

export async function register(req: Request, res: Response) {
  const { confirmPassword, ...input } = req.body;
  const result = await authService.registerStudent(input);
  res.status(201).json({ success: true, data: result });
}

export async function createStaff(req: Request, res: Response) {
  const result = await authService.createStaffUser(req.body);
  res.status(201).json({ success: true, data: result });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  res.json({ success: true, data: result });
}

export async function logout(req: Request, res: Response) {
  // Stateless JWT — logout is handled client-side by discarding the token.
  // This endpoint exists so the frontend has a consistent call to make
  // (and a place to hook token blacklisting later, if ever needed).
  res.json({ success: true, message: 'Logged out successfully.' });
}

export async function changePassword(req: Request, res: Response) {
  if (!req.user) throw new AppError('Not authenticated.', 401);
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user.userId, currentPassword, newPassword);
  res.json({ success: true, message: 'Password updated successfully.' });
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = req.body;
  const { devToken } = await authService.forgotPassword(email);

  res.json({
    success: true,
    message: 'If an account with that email exists, a reset link has been sent.',
    // Only exposed outside production, since there's no email service wired up yet
    ...(env.isProduction ? {} : { devToken }),
  });
}

export async function resetPassword(req: Request, res: Response) {
  const { token, newPassword } = req.body;
  await authService.resetPassword(token, newPassword);
  res.json({ success: true, message: 'Password has been reset. You can now log in.' });
}

export async function getMe(req: Request, res: Response) {
  if (!req.user) throw new AppError('Not authenticated.', 401);
  const profile = await authService.getOwnProfile(req.user.userId);
  res.json({ success: true, data: profile });
}

export async function updateMe(req: Request, res: Response) {
  if (!req.user) throw new AppError('Not authenticated.', 401);
  const updated = await authService.updateOwnProfile(req.user.userId, req.body);
  res.json({ success: true, data: updated });
}
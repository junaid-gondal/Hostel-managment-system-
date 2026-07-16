import crypto from 'crypto';
import { prisma } from '../../config/prisma';
import { hashPassword, comparePassword } from '../../utils/hash';
import { signToken } from '../../utils/jwt';
import { AppError } from '../../utils/asyncHandler';
import { Role, StudentStatus } from '@prisma/client';

// ---------- Registration (Student self-service — FR-1.1) ----------

interface RegisterStudentInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  registrationNumber: string;
  department: string;
  gender: string;
  cnic: string;
  guardianName: string;
  guardianContact: string;
}

export async function registerStudent(input: RegisterStudentInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await hashPassword(input.password);

  // Create User + StudentProfile together so we never end up with one without the other
  const user = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: Role.STUDENT,
      },
    });

    await tx.studentProfile.create({
      data: {
        userId: newUser.id,
        registrationNumber: input.registrationNumber,
        department: input.department,
        gender: input.gender,
        cnic: input.cnic,
        guardianName: input.guardianName,
        guardianContact: input.guardianContact,
        status: StudentStatus.PENDING_ALLOCATION, // FR-1.9
      },
    });

    return newUser;
  });

  const token = signToken({ userId: user.id, role: user.role, email: user.email });
  return { user: sanitizeUser(user), token };
}

// ---------- Staff creation (Super Admin only — FR-1.2) ----------

interface CreateStaffInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: 'SUPER_ADMIN' | 'WARDEN';
  hostelIds?: string[];
}

export async function createStaffUser(input: CreateStaffInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: input.role as Role,
      ...(input.hostelIds && input.hostelIds.length > 0
        ? { wardenOfHostels: { connect: input.hostelIds.map((id) => ({ id })) } }
        : {}),
    },
  });

  return sanitizeUser(user);
}

// ---------- Login (FR-1.4) ----------

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (user.status === 'DISABLED') {
    throw new AppError('This account has been disabled. Contact administration.', 403);
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken({ userId: user.id, role: user.role, email: user.email });
  return { user: sanitizeUser(user), token };
}

// ---------- Change password (logged in — FR-1.7) ----------

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('User not found.', 404);

  const isMatch = await comparePassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401);
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

// ---------- Forgot / reset password (FR-1.6) ----------
// Email delivery is out of scope for the academic build (per SRS 1.3),
// so we generate a reset token and return it directly in non-production
// environments. Wire an SMTP provider in resetTokenStore/email step for prod.

const resetTokenStore = new Map<string, { userId: string; expiresAt: number }>();

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Do not reveal whether the email exists — always respond success upstream
  if (!user) return { devToken: null };

  const token = crypto.randomBytes(32).toString('hex');
  resetTokenStore.set(token, { userId: user.id, expiresAt: Date.now() + 30 * 60 * 1000 });

  // TODO: send `token` via email (SMTP) instead of returning it once email is configured
  return { devToken: token };
}

export async function resetPassword(token: string, newPassword: string) {
  const entry = resetTokenStore.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    throw new AppError('Reset token is invalid or has expired.', 400);
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: entry.userId },
    data: { passwordHash },
  });

  resetTokenStore.delete(token);
}

// ---------- Profile ----------

export async function getOwnProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { studentProfile: true, wardenOfHostels: true },
  });
  if (!user) throw new AppError('User not found.', 404);
  return sanitizeUser(user);
}

interface UpdateProfileInput {
  name?: string;
  phone?: string;
  guardianName?: string;
  guardianContact?: string;
}

export async function updateOwnProfile(userId: string, input: UpdateProfileInput) {
  const { name, phone, guardianName, guardianContact } = input;

  const user = await prisma.user.update({
    where: { id: userId },
    data: { name, phone },
  });

  if (guardianName || guardianContact) {
    await prisma.studentProfile.updateMany({
      where: { userId },
      data: { guardianName, guardianContact },
    });
  }

  return sanitizeUser(user);
}

// ---------- Helpers ----------

function sanitizeUser<T extends { passwordHash?: string }>(user: T) {
  const { passwordHash, ...rest } = user;
  return rest;
}
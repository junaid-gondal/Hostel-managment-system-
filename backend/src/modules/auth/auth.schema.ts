import { z } from 'zod';

// Password rule: min 8 chars, at least one uppercase, at least one number
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

// FR-1.1 — Student self-registration
export const registerStudentSchema = {
  body: z.object({
    name: z.string().min(2, 'Name is required'),
    email: z.string().email('Invalid email address'),
    phone: z.string().min(7).optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
    registrationNumber: z.string().min(1, 'Registration number is required'),
    department: z.string().min(1, 'Department is required'),
    gender: z.string().min(1, 'Gender is required'),
    cnic: z.string().min(5, 'CNIC is required'),
    guardianName: z.string().min(1, 'Guardian name is required'),
    guardianContact: z.string().min(7, 'Guardian contact is required'),
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),
};

// FR-1.2 — Super Admin creates Warden/Admin accounts
export const createStaffUserSchema = {
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(7).optional(),
    password: passwordSchema,
    role: z.enum(['SUPER_ADMIN', 'WARDEN']),
    hostelIds: z.array(z.string().uuid()).optional(), // hostels this warden manages
  }),
};

// FR-1.4 — Login
export const loginSchema = {
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
};

// FR-1.7 — Change password
export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
  }),
};

// FR-1.6 — Forgot / reset password
export const forgotPasswordSchema = {
  body: z.object({
    email: z.string().email(),
  }),
};

export const resetPasswordSchema = {
  body: z.object({
    token: z.string().min(10),
    newPassword: passwordSchema,
  }),
};

// FR-1.7 — Update own profile
export const updateProfileSchema = {
  body: z.object({
    name: z.string().min(2).optional(),
    phone: z.string().min(7).optional(),
    guardianName: z.string().optional(),
    guardianContact: z.string().optional(),
  }),
};

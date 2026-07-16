import { z } from 'zod';

// FR-2.1 — Super Admin creates/edits a Hostel
export const createHostelSchema = {
  body: z.object({
    name: z.string().min(2, 'Hostel name is required'),
    address: z.string().min(2, 'Address is required'),
    totalCapacity: z.number().int().positive('Total capacity must be a positive number'),
    contactNumber: z.string().min(7, 'Contact number is required'),
    wardenIds: z.array(z.string().uuid()).optional(),
  }),
};

export const updateHostelSchema = {
  body: z.object({
    name: z.string().min(2).optional(),
    address: z.string().min(2).optional(),
    totalCapacity: z.number().int().positive().optional(),
    contactNumber: z.string().min(7).optional(),
    wardenIds: z.array(z.string().uuid()).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
};

export const hostelIdParamSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};
import { z } from 'zod';

// FR-2.2 — Admin/Warden creates/edits a Block within a hostel
export const createBlockSchema = {
  body: z.object({
    hostelId: z.string().uuid('Valid hostelId is required'),
    name: z.string().min(1, 'Block name/code is required'),
    floors: z.number().int().positive('Floors must be a positive number'),
    description: z.string().optional(),
  }),
};

export const updateBlockSchema = {
  body: z.object({
    name: z.string().min(1).optional(),
    floors: z.number().int().positive().optional(),
    description: z.string().optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
};

export const blockIdParamSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};

export const listBlocksQuerySchema = {
  query: z.object({
    hostelId: z.string().uuid().optional(),
  }),
};
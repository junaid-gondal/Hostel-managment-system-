import { z } from 'zod';

const roomTypeEnum = z.enum(['SINGLE', 'SHARED', 'DORMITORY']);
const roomStatusEnum = z.enum(['AVAILABLE', 'FULL', 'UNDER_MAINTENANCE']);

// FR-2.3 — Admin/Warden creates/edits a Room within a block
export const createRoomSchema = {
  body: z.object({
    blockId: z.string().uuid('Valid blockId is required'),
    roomNumber: z.string().min(1, 'Room number is required'),
    floor: z.number().int().nonnegative(),
    roomType: roomTypeEnum,
    bedCapacity: z.number().int().positive('Bed capacity must be positive'),
    acFlag: z.boolean().optional().default(false),
    monthlyRent: z.number().positive('Monthly rent must be positive'),
    status: roomStatusEnum.optional().default('AVAILABLE'),
  }),
};

export const updateRoomSchema = {
  body: z.object({
    roomNumber: z.string().min(1).optional(),
    floor: z.number().int().nonnegative().optional(),
    roomType: roomTypeEnum.optional(),
    bedCapacity: z.number().int().positive().optional(),
    acFlag: z.boolean().optional(),
    monthlyRent: z.number().positive().optional(),
    status: roomStatusEnum.optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
};

export const roomIdParamSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};

// FR-2.6 — filter/search rooms by block, room type, status, and availability
export const listRoomsQuerySchema = {
  query: z.object({
    blockId: z.string().uuid().optional(),
    hostelId: z.string().uuid().optional(),
    roomType: roomTypeEnum.optional(),
    status: roomStatusEnum.optional(),
    availableOnly: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
  }),
};
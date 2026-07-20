import { z } from 'zod';

const roomTypeEnum = z.enum(['SINGLE', 'SHARED', 'DORMITORY']);

// FR-3.1 — Student submits a Room Allocation Request
export const createAllocationRequestSchema = {
  body: z.object({
    preferredBlockId: z.string().uuid().optional(),
    preferredRoomType: roomTypeEnum.optional(),
  }),
};

// FR-3.5 — Student submits a Room Change Request
export const createRoomChangeRequestSchema = {
  body: z.object({
    reason: z.string().min(3, 'Reason is required'),
    preferredBlockId: z.string().uuid().optional(),
    preferredRoomType: roomTypeEnum.optional(),
  }),
};

// FR-3.3 — Warden approves a request by selecting a room + bed number
export const approveRequestSchema = {
  body: z.object({
    roomId: z.string().uuid('roomId is required'),
    bedNumber: z.number().int().positive('bedNumber must be a positive number'),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
};

// FR-3.4 — Warden rejects a request with a mandatory reason
export const rejectRequestSchema = {
  body: z.object({
    reason: z.string().min(3, 'A rejection reason is required'),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
};

// FR-3.6 — Warden manually vacates/de-allocates a student
export const vacateAllocationSchema = {
  body: z.object({
    reason: z.string().optional(),
  }),
  params: z.object({
    id: z.string().uuid(), // allocation id
  }),
};

export const listAllocationRequestsQuerySchema = {
  query: z.object({
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
    studentId: z.string().uuid().optional(),
  }),
};

export const idParamSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};
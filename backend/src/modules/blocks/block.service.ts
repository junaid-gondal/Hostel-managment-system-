import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/asyncHandler';

interface CreateBlockInput {
  hostelId: string;
  name: string;
  floors: number;
  description?: string;
}

interface UpdateBlockInput {
  name?: string;
  floors?: number;
  description?: string;
}

export async function createBlock(input: CreateBlockInput) {
  const hostel = await prisma.hostel.findUnique({ where: { id: input.hostelId } });
  if (!hostel) throw new AppError('Hostel not found.', 404);

  return prisma.block.create({ data: input });
}

export async function listBlocks(hostelId?: string) {
  const blocks = await prisma.block.findMany({
    where: hostelId ? { hostelId } : undefined,
    include: {
      hostel: { select: { id: true, name: true } },
      rooms: { select: { id: true, bedCapacity: true, status: true } },
    },
    orderBy: { name: 'asc' },
  });

  // FR-2.5 style rollup at block level
  return blocks.map((b) => {
    const totalBeds = b.rooms.reduce((sum, r) => sum + r.bedCapacity, 0);
    const { rooms, ...rest } = b;
    return { ...rest, roomCount: rooms.length, totalBeds };
  });
}

export async function getBlockById(id: string) {
  const block = await prisma.block.findUnique({
    where: { id },
    include: {
      hostel: { select: { id: true, name: true } },
      rooms: true,
    },
  });

  if (!block) throw new AppError('Block not found.', 404);
  return block;
}

export async function updateBlock(id: string, input: UpdateBlockInput) {
  const existing = await prisma.block.findUnique({ where: { id } });
  if (!existing) throw new AppError('Block not found.', 404);

  return prisma.block.update({ where: { id }, data: input });
}

// FR-2.4 — Prevent deletion if active allocations exist against any room in this block
export async function deleteBlock(id: string) {
  const existing = await prisma.block.findUnique({ where: { id } });
  if (!existing) throw new AppError('Block not found.', 404);

  const activeAllocations = await prisma.allocation.findMany({
    where: {
      status: 'ACTIVE',
      room: { blockId: id },
    },
    select: {
      id: true,
      student: { select: { registrationNumber: true } },
      room: { select: { roomNumber: true } },
    },
  });

  if (activeAllocations.length > 0) {
    throw new AppError(
      'Cannot delete block: active student allocations exist against its rooms.',
      409,
      { activeAllocations }
    );
  }

  await prisma.block.delete({ where: { id } });
}
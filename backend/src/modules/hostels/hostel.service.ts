import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/asyncHandler';

interface CreateHostelInput {
  name: string;
  address: string;
  totalCapacity: number;
  contactNumber: string;
  wardenIds?: string[];
}

interface UpdateHostelInput {
  name?: string;
  address?: string;
  totalCapacity?: number;
  contactNumber?: string;
  wardenIds?: string[];
}

export async function createHostel(input: CreateHostelInput) {
  const { wardenIds, ...rest } = input;

  return prisma.hostel.create({
    data: {
      ...rest,
      ...(wardenIds && wardenIds.length > 0
        ? { wardens: { connect: wardenIds.map((id) => ({ id })) } }
        : {}),
    },
    include: { wardens: { select: { id: true, name: true, email: true } } },
  });
}

export async function listHostels() {
  const hostels = await prisma.hostel.findMany({
    include: {
      wardens: { select: { id: true, name: true, email: true } },
      blocks: {
        include: { rooms: { select: { id: true, bedCapacity: true } } },
      },
    },
    orderBy: { name: 'asc' },
  });

  // FR-2.5 style rollup: occupancy at hostel level too, useful for dashboards
  return hostels.map((h) => {
    const totalBeds = h.blocks.reduce(
      (sum, b) => sum + b.rooms.reduce((s, r) => s + r.bedCapacity, 0),
      0
    );
    const { blocks, ...rest } = h;
    return { ...rest, blockCount: blocks.length, totalBeds };
  });
}

export async function getHostelById(id: string) {
  const hostel = await prisma.hostel.findUnique({
    where: { id },
    include: {
      wardens: { select: { id: true, name: true, email: true } },
      blocks: { include: { rooms: true } },
    },
  });

  if (!hostel) throw new AppError('Hostel not found.', 404);
  return hostel;
}

export async function updateHostel(id: string, input: UpdateHostelInput) {
  const { wardenIds, ...rest } = input;

  const existing = await prisma.hostel.findUnique({ where: { id } });
  if (!existing) throw new AppError('Hostel not found.', 404);

  return prisma.hostel.update({
    where: { id },
    data: {
      ...rest,
      ...(wardenIds
        ? { wardens: { set: wardenIds.map((wid) => ({ id: wid })) } }
        : {}),
    },
    include: { wardens: { select: { id: true, name: true, email: true } } },
  });
}

// FR-2.4 — Prevent deletion if active allocations exist against any room in this hostel
export async function deleteHostel(id: string) {
  const existing = await prisma.hostel.findUnique({ where: { id } });
  if (!existing) throw new AppError('Hostel not found.', 404);

  const activeAllocations = await prisma.allocation.findMany({
    where: {
      status: 'ACTIVE',
      room: { block: { hostelId: id } },
    },
    select: {
      id: true,
      student: { select: { registrationNumber: true } },
      room: { select: { roomNumber: true } },
    },
  });

  if (activeAllocations.length > 0) {
    throw new AppError(
      'Cannot delete hostel: active student allocations exist against its rooms.',
      409,
      { activeAllocations }
    );
  }

  await prisma.hostel.delete({ where: { id } });
}
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/asyncHandler';
import { Prisma, RoomStatus, RoomType } from '@prisma/client';

interface CreateRoomInput {
  blockId: string;
  roomNumber: string;
  floor: number;
  roomType: RoomType;
  bedCapacity: number;
  acFlag?: boolean;
  monthlyRent: number;
  status?: RoomStatus;
}

interface UpdateRoomInput {
  roomNumber?: string;
  floor?: number;
  roomType?: RoomType;
  bedCapacity?: number;
  acFlag?: boolean;
  monthlyRent?: number;
  status?: RoomStatus;
}

interface ListRoomsFilters {
  blockId?: string;
  hostelId?: string;
  roomType?: RoomType;
  status?: RoomStatus;
  availableOnly?: boolean;
}

export async function createRoom(input: CreateRoomInput) {
  const block = await prisma.block.findUnique({ where: { id: input.blockId } });
  if (!block) throw new AppError('Block not found.', 404);

  const duplicate = await prisma.room.findUnique({
    where: { blockId_roomNumber: { blockId: input.blockId, roomNumber: input.roomNumber } },
  });
  if (duplicate) {
    throw new AppError('A room with this number already exists in this block.', 409);
  }

  return prisma.room.create({ data: input });
}

// FR-2.5 — auto-calculated occupancy + FR-2.6 filtering
export async function listRooms(filters: ListRoomsFilters) {
  const where: Prisma.RoomWhereInput = {
    blockId: filters.blockId,
    roomType: filters.roomType,
    status: filters.status,
    ...(filters.hostelId ? { block: { hostelId: filters.hostelId } } : {}),
  };

  const rooms = await prisma.room.findMany({
    where,
    include: {
      block: { select: { id: true, name: true, hostelId: true, hostel: { select: { name: true } } } },
      allocations: { where: { status: 'ACTIVE' }, select: { id: true } },
    },
    orderBy: [{ block: { name: 'asc' } }, { roomNumber: 'asc' }],
  });

  const withOccupancy = rooms.map((r) => {
    const occupiedBeds = r.allocations.length;
    const { allocations, ...rest } = r;
    return {
      ...rest,
      occupiedBeds,
      availableBeds: r.bedCapacity - occupiedBeds,
    };
  });

  if (filters.availableOnly) {
    return withOccupancy.filter(
      (r) => r.availableBeds > 0 && r.status !== 'UNDER_MAINTENANCE'
    );
  }

  return withOccupancy;
}

export async function getRoomById(id: string) {
  const room = await prisma.room.findUnique({
    where: { id },
    include: {
      block: { include: { hostel: { select: { id: true, name: true } } } },
      allocations: {
        where: { status: 'ACTIVE' },
        include: { student: { select: { id: true, registrationNumber: true, user: { select: { name: true } } } } },
      },
    },
  });

  if (!room) throw new AppError('Room not found.', 404);

  return {
    ...room,
    occupiedBeds: room.allocations.length,
    availableBeds: room.bedCapacity - room.allocations.length,
  };
}

export async function updateRoom(id: string, input: UpdateRoomInput) {
  const existing = await prisma.room.findUnique({ where: { id } });
  if (!existing) throw new AppError('Room not found.', 404);

  // Guard against shrinking bed capacity below currently occupied beds
  if (input.bedCapacity !== undefined) {
    const activeCount = await prisma.allocation.count({
      where: { roomId: id, status: 'ACTIVE' },
    });
    if (input.bedCapacity < activeCount) {
      throw new AppError(
        `Cannot reduce bed capacity below ${activeCount}: that many beds are currently occupied.`,
        409
      );
    }
  }

  return prisma.room.update({ where: { id }, data: input });
}

// FR-2.4 — Prevent deletion if active allocations exist
export async function deleteRoom(id: string) {
  const existing = await prisma.room.findUnique({ where: { id } });
  if (!existing) throw new AppError('Room not found.', 404);

  const activeAllocations = await prisma.allocation.findMany({
    where: { roomId: id, status: 'ACTIVE' },
    select: {
      id: true,
      student: { select: { registrationNumber: true } },
    },
  });

  if (activeAllocations.length > 0) {
    throw new AppError(
      'Cannot delete room: active student allocations exist against it.',
      409,
      { activeAllocations }
    );
  }

  await prisma.room.delete({ where: { id } });
}
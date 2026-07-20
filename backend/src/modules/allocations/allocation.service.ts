import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/asyncHandler';
import { RoomType } from '@prisma/client';

// ---------- FR-3.1 — Student submits a Room Allocation Request ----------

interface CreateAllocationRequestInput {
  preferredBlockId?: string;
  preferredRoomType?: RoomType;
}

export async function createAllocationRequest(
  userId: string,
  input: CreateAllocationRequestInput
) {
  const student = await getStudentProfileOrThrow(userId);

  if (student.status === 'ALLOCATED') {
    throw new AppError(
      'You already have an active room allocation. Submit a Room Change Request instead.',
      409
    );
  }

  const existingPending = await prisma.allocationRequest.findFirst({
    where: { studentId: student.id, status: 'PENDING' },
  });
  if (existingPending) {
    throw new AppError('You already have a pending allocation request.', 409);
  }

  return prisma.allocationRequest.create({
    data: {
      studentId: student.id,
      preferredBlockId: input.preferredBlockId,
      preferredRoomType: input.preferredRoomType,
      isRoomChangeRequest: false,
      status: 'PENDING',
    },
  });
}

// ---------- FR-3.5 — Student submits a Room Change Request ----------

interface CreateRoomChangeRequestInput {
  reason: string;
  preferredBlockId?: string;
  preferredRoomType?: RoomType;
}

export async function createRoomChangeRequest(
  userId: string,
  input: CreateRoomChangeRequestInput
) {
  const student = await getStudentProfileOrThrow(userId);

  if (student.status !== 'ALLOCATED') {
    throw new AppError('You must have an active allocation to request a room change.', 409);
  }

  const existingPending = await prisma.allocationRequest.findFirst({
    where: { studentId: student.id, status: 'PENDING' },
  });
  if (existingPending) {
    throw new AppError('You already have a pending request.', 409);
  }

  return prisma.allocationRequest.create({
    data: {
      studentId: student.id,
      preferredBlockId: input.preferredBlockId,
      preferredRoomType: input.preferredRoomType,
      isRoomChangeRequest: true,
      reason: input.reason,
      status: 'PENDING',
    },
  });
}

// ---------- FR-3.2 — Warden views pending requests, sorted by submission date ----------

interface ListRequestsFilters {
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  studentId?: string;
}

export async function listAllocationRequests(filters: ListRequestsFilters) {
  return prisma.allocationRequest.findMany({
    where: {
      status: filters.status,
      studentId: filters.studentId,
    },
    include: {
      student: {
        select: {
          id: true,
          registrationNumber: true,
          department: true,
          user: { select: { name: true, email: true } },
        },
      },
      preferredBlockId: false,
    },
    orderBy: { createdAt: 'asc' },
  });
}

// ---------- FR-3.3 — Warden approves a request ----------

export async function approveRequest(
  requestId: string,
  roomId: string,
  bedNumber: number,
  approvedByUserId: string
) {
  const request = await prisma.allocationRequest.findUnique({
    where: { id: requestId },
    include: { student: true },
  });
  if (!request) throw new AppError('Allocation request not found.', 404);
  if (request.status !== 'PENDING') {
    throw new AppError('Only pending requests can be approved.', 409);
  }

  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) throw new AppError('Selected room not found.', 404);
  if (room.status === 'UNDER_MAINTENANCE') {
    throw new AppError('Selected room is under maintenance and cannot be allocated.', 409);
  }
  if (bedNumber < 1 || bedNumber > room.bedCapacity) {
    throw new AppError(`Bed number must be between 1 and ${room.bedCapacity}.`, 400);
  }

  const bedTaken = await prisma.allocation.findFirst({
    where: { roomId, bedNumber, status: 'ACTIVE' },
  });
  if (bedTaken) {
    throw new AppError(`Bed ${bedNumber} in this room is already occupied.`, 409);
  }

  const result = await prisma.$transaction(async (tx) => {
    // If this is a room change request, release the previous bed first (FR-3.5)
    if (request.isRoomChangeRequest) {
      await tx.allocation.updateMany({
        where: { studentId: request.studentId, status: 'ACTIVE' },
        data: { status: 'VACATED', dateOut: new Date() },
      });
    }

    const allocation = await tx.allocation.create({
      data: {
        studentId: request.studentId,
        roomId,
        bedNumber,
        status: 'ACTIVE',
      },
    });

    await tx.studentProfile.update({
      where: { id: request.studentId },
      data: { status: 'ALLOCATED' },
    });

    await tx.allocationRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED', roomId },
    });

    // Recompute room status: FULL if all beds now occupied
    const activeCount = await tx.allocation.count({ where: { roomId, status: 'ACTIVE' } });
    await tx.room.update({
      where: { id: roomId },
      data: { status: activeCount >= room.bedCapacity ? 'FULL' : 'AVAILABLE' },
    });

    // Auto-generate the first fee invoice based on the room's fee structure (FR-3.3)
    const invoice = await generateInvoiceForNewAllocation(tx, request.studentId, room);

    return { allocation, invoice };
  });

  // NOTE: In-app/email notification hook goes here (FR-3.3). The SRS data
  // model (Section 6) doesn't define a Notification entity, so this is a
  // placeholder for wiring a notifications module later.
  console.log(
    `[notify] Allocation approved for student ${request.studentId} — room ${room.roomNumber}, bed ${bedNumber}.`
  );

  return result;
}

// Helper: creates the first invoice for a newly allocated student,
// using the most recent effective FeeStructure matching the room's type.
async function generateInvoiceForNewAllocation(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  studentId: string,
  room: { roomType: RoomType; monthlyRent: any }
) {
  const feeStructure = await tx.feeStructure.findFirst({
    where: { roomType: room.roomType, effectiveDate: { lte: new Date() } },
    orderBy: { effectiveDate: 'desc' },
  });

  // Fall back to the room's own monthlyRent if no matching FeeStructure exists yet
  const amountDue = feeStructure ? feeStructure.amount : room.monthlyRent;
  const term = feeStructure ? feeStructure.term : 'Current Term';

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 14); // 2-week default due window

  const invoiceNumber = `INV-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  return tx.feeInvoice.create({
    data: {
      invoiceNumber,
      studentId,
      billingPeriod: term,
      amountDue,
      dueDate,
      status: 'UNPAID',
    },
  });
}

// ---------- FR-3.4 — Warden rejects a request with mandatory reason ----------

export async function rejectRequest(requestId: string, reason: string) {
  const request = await prisma.allocationRequest.findUnique({ where: { id: requestId } });
  if (!request) throw new AppError('Allocation request not found.', 404);
  if (request.status !== 'PENDING') {
    throw new AppError('Only pending requests can be rejected.', 409);
  }

  const updated = await prisma.allocationRequest.update({
    where: { id: requestId },
    data: { status: 'REJECTED', decisionRemark: reason },
  });

  console.log(`[notify] Allocation request ${requestId} rejected: ${reason}`);
  return updated;
}

// ---------- FR-3.6 — Warden manually vacates/de-allocates a student ----------

export async function vacateAllocation(allocationId: string, reason?: string) {
  const allocation = await prisma.allocation.findUnique({
    where: { id: allocationId },
    include: { room: true },
  });
  if (!allocation) throw new AppError('Allocation not found.', 404);
  if (allocation.status !== 'ACTIVE') {
    throw new AppError('This allocation is already vacated.', 409);
  }

  await prisma.$transaction(async (tx) => {
    await tx.allocation.update({
      where: { id: allocationId },
      data: { status: 'VACATED', dateOut: new Date() },
    });

    await tx.studentProfile.update({
      where: { id: allocation.studentId },
      data: { status: 'VACATED' },
    });

    // Room is no longer full now that a bed is free
    await tx.room.update({
      where: { id: allocation.roomId },
      data: { status: 'AVAILABLE' },
    });
  });

  console.log(
    `[notify] Allocation ${allocationId} vacated.${reason ? ` Reason: ${reason}` : ''}`
  );
}

// ---------- FR-3.7 — Allocation history per student ----------

export async function getAllocationHistory(studentId: string) {
  const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
  if (!student) throw new AppError('Student not found.', 404);

  return prisma.allocation.findMany({
    where: { studentId },
    include: {
      room: {
        select: {
          roomNumber: true,
          block: { select: { name: true, hostel: { select: { name: true } } } },
        },
      },
    },
    orderBy: { dateIn: 'desc' },
  });
}

export async function getMyAllocationHistory(userId: string) {
  const student = await getStudentProfileOrThrow(userId);
  return getAllocationHistory(student.id);
}

export async function getCurrentAllocation(studentId: string) {
  return prisma.allocation.findFirst({
    where: { studentId, status: 'ACTIVE' },
    include: {
      room: {
        include: { block: { include: { hostel: true } } },
      },
    },
  });
}

// ---------- Helper ----------

async function getStudentProfileOrThrow(userId: string) {
  const student = await prisma.studentProfile.findUnique({ where: { userId } });
  if (!student) {
    throw new AppError('No student profile found for this user.', 404);
  }
  return student;
}
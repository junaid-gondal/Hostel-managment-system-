import { Request, Response } from 'express';
import * as roomService from './room.service';

export async function createRoom(req: Request, res: Response) {
  const room = await roomService.createRoom(req.body);
  res.status(201).json({ success: true, data: room });
}

export async function listRooms(req: Request, res: Response) {
  const { blockId, hostelId, roomType, status, availableOnly } = req.query as any;
  const rooms = await roomService.listRooms({
    blockId,
    hostelId,
    roomType,
    status,
    availableOnly,
  });
  res.json({ success: true, data: rooms });
}

export async function getRoom(req: Request, res: Response) {
  const room = await roomService.getRoomById(req.params.id);
  res.json({ success: true, data: room });
}

export async function updateRoom(req: Request, res: Response) {
  const room = await roomService.updateRoom(req.params.id, req.body);
  res.json({ success: true, data: room });
}

export async function deleteRoom(req: Request, res: Response) {
  await roomService.deleteRoom(req.params.id);
  res.json({ success: true, message: 'Room deleted successfully.' });
}
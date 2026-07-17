import { Request, Response } from 'express';
import * as hostelService from './hostel.service';

export async function createHostel(req: Request, res: Response) {
  const hostel = await hostelService.createHostel(req.body);
  res.status(201).json({ success: true, data: hostel });
}

export async function listHostels(req: Request, res: Response) {
  const hostels = await hostelService.listHostels();
  res.json({ success: true, data: hostels });
}

export async function getHostel(req: Request, res: Response) {
  const hostel = await hostelService.getHostelById(req.params.id);
  res.json({ success: true, data: hostel });
}

export async function updateHostel(req: Request, res: Response) {
  const hostel = await hostelService.updateHostel(req.params.id, req.body);
  res.json({ success: true, data: hostel });
}

export async function deleteHostel(req: Request, res: Response) {
  await hostelService.deleteHostel(req.params.id);
  res.json({ success: true, message: 'Hostel deleted successfully.' });
}
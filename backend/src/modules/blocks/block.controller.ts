import { Request, Response } from 'express';
import * as blockService from './block.service';

export async function createBlock(req: Request, res: Response) {
  const block = await blockService.createBlock(req.body);
  res.status(201).json({ success: true, data: block });
}

export async function listBlocks(req: Request, res: Response) {
  const { hostelId } = req.query as { hostelId?: string };
  const blocks = await blockService.listBlocks(hostelId);
  res.json({ success: true, data: blocks });
}

export async function getBlock(req: Request, res: Response) {
  const block = await blockService.getBlockById(req.params.id);
  res.json({ success: true, data: block });
}

export async function updateBlock(req: Request, res: Response) {
  const block = await blockService.updateBlock(req.params.id, req.body);
  res.json({ success: true, data: block });
}

export async function deleteBlock(req: Request, res: Response) {
  await blockService.deleteBlock(req.params.id);
  res.json({ success: true, message: 'Block deleted successfully.' });
}
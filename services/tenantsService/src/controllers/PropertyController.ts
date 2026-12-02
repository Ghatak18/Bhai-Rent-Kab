import type { Request, Response } from 'express';
import * as rooms from '../domain/Rooms.ts';
import { NotFoundError } from '../domain/Errors.ts';
import * as propertyRepository from '../repositories/PropertyRepository.ts';
import * as roomRepository from '../repositories/RoomRepository.ts';
import { parse } from '../http/Validation.ts';
import { capacityBody, createRoomBody, intParam, rentBody } from '../http/Schemas.ts';

async function requireProperty(id: number) {
  const property = await propertyRepository.findById(id);
  if (!property) throw new NotFoundError('Property', id);
  return property;
}

export async function list(_req: Request, res: Response) {
  res.json({ properties: await propertyRepository.list() });
}

export async function listRentPlans(req: Request, res: Response) {
  const id = parse(intParam, req.params.id);
  await requireProperty(id);
  res.json({ rentPlans: await propertyRepository.listRentPlans(id) });
}

export async function setRentPlan(req: Request, res: Response) {
  const id = parse(intParam, req.params.id);
  const sharing = parse(intParam, req.params.sharing);
  const { monthlyRent } = parse(rentBody, req.body);
  res.json({ rentPlan: await rooms.setRentPlan(id, sharing, monthlyRent) });
}

export async function listRooms(req: Request, res: Response) {
  const id = parse(intParam, req.params.id);
  await requireProperty(id);
  res.json({ rooms: await roomRepository.listOccupancyByProperty(id) });
}

export async function createRoom(req: Request, res: Response) {
  const propertyId = parse(intParam, req.params.id);
  const { roomNo, capacity } = parse(createRoomBody, req.body);
  res.status(201).json({ room: await rooms.createRoom({ propertyId, roomNo, capacity }) });
}

export async function changeCapacity(req: Request, res: Response) {
  const id = parse(intParam, req.params.id);
  const { capacity } = parse(capacityBody, req.body);
  res.json({ room: await rooms.changeRoomCapacity(id, capacity) });
}
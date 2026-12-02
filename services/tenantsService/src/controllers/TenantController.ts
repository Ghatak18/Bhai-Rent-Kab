import type { Request, Response } from 'express';
import * as residency from '../domain/Residency.ts';
import { NotFoundError } from '../domain/Errors.ts';
import * as tenantRepository from '../repositories/TenantReposiroty.ts';
import * as stayRepository from '../repositories/StayRepository.ts';
import { parse } from '../http/Validation.ts';
import {
  listQuery, moveOutBody, noticeBody, registerCoupleBody, registerTenantBody, uuidParam,
} from '../http/Schemas.ts';

export async function register(req: Request, res: Response) {
  const { roomId, joinedOn, ...tenant } = parse(registerTenantBody, req.body);
  const result = await residency.registerTenant({ tenant, roomId, joinedOn });
  res.status(201).json(result);
}

export async function registerCouple(req: Request, res: Response) {
  const { partners, roomId, joinedOn } = parse(registerCoupleBody, req.body);
  const residents = await residency.registerCouple({ partners, roomId, joinedOn });
  res.status(201).json({ residents });
}

export async function list(req: Request, res: Response) {
  const { limit, offset } = parse(listQuery, req.query);
  res.json({ tenants: await tenantRepository.list({ limit, offset }) });
}

export async function getOne(req: Request, res: Response) {
  const id = parse(uuidParam, req.params.id);
  const tenant = await tenantRepository.findById(id);
  if (!tenant) throw new NotFoundError('Tenant', id);
  const currentStay = await stayRepository.findActiveByTenant(id);
  res.json({ tenant, currentStay });
}

export async function roommates(req: Request, res: Response) {
  const id = parse(uuidParam, req.params.id);
  if (!(await tenantRepository.findById(id))) throw new NotFoundError('Tenant', id);
  res.json({ roommates: await tenantRepository.findRoommates(id) });
}

export async function giveNotice(req: Request, res: Response) {
  const id = parse(uuidParam, req.params.id);
  const { date } = parse(noticeBody, req.body);
  res.json({ stay: await residency.giveNotice(id, date) });
}

export async function moveOut(req: Request, res: Response) {
  const id = parse(uuidParam, req.params.id);
  const { leftOn } = parse(moveOutBody, req.body);
  res.json(await residency.moveOut(id, leftOn));
}
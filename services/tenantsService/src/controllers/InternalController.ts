import type { Request, Response } from 'express';
import { NotFoundError } from '../domain/Errors.ts';
import * as tenantRepository from '../repositories/TenantReposiroty.ts';
import { parse } from '../http/Validation.ts';
import { uuidParam } from '../http/Schemas.ts';

/** For other services (finance-service). Current monthly rent of a tenant's active stay. */
export async function getTenantRent(req: Request, res: Response) {
  const id = parse(uuidParam, req.params.id);
  const rent = await tenantRepository.getMonthlyRent(id);
  if (!rent) throw new NotFoundError('Active stay for tenant', id);
  res.json(rent);
}
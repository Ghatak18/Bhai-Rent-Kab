import type { Request, Response } from 'express';
import { NotFoundError } from '../domain/errors';
import * as tenantRepository from '../repositories/tenantReposiroty';
import { parse } from '../http/validation';
import { uuidParam } from '../http/schemas';

/** For other services (finance-service). Current monthly rent of a tenant's active stay. */
export async function getTenantRent(req: Request, res: Response) {
  const id = parse(uuidParam, req.params.id);
  const rent = await tenantRepository.getMonthlyRent(id);
  if (!rent) throw new NotFoundError('Active stay for tenant', id);
  res.json(rent);
}
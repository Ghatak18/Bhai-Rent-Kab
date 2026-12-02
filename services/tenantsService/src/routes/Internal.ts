import { Router } from 'express';
import * as internal from '../controllers/InternalController.ts';

/** Service-to-service endpoints. Never expose these through a public gateway. */
export const internalRouter = Router();

internalRouter.get('/tenants/:id/rent', internal.getTenantRent);
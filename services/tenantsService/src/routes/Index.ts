import {Router} from 'express';
import * as tenants from '../controllers/TenantController.ts';
import * as properties from '../controllers/PropertyController.ts';

export const apiRouter = Router();


apiRouter.post('/tenants',tenants.register);
apiRouter.post('/tenants/couples', tenants.registerCouple);
apiRouter.get('/tenants', tenants.list);
apiRouter.get('/tenants/:id',tenants.getOne);
apiRouter.get('/tenants/:id/roommates',tenants.roommates);
apiRouter.post('/tenants/:id/notice', tenants.giveNotice);
apiRouter.post('/tenants/:id/move-out', tenants.moveOut);

apiRouter.get('/properties', properties.list);
apiRouter.get('/properties/:id/rent-plans', properties.listRentPlans);
apiRouter.put('/properties/:id/rent-plans/:sharing', properties.setRentPlan);
apiRouter.get('/properties/:id/rooms', properties.listRooms);
apiRouter.post('/properties/:id/rooms', properties.createRoom);
apiRouter.patch('/rooms/:id', properties.changeCapacity);




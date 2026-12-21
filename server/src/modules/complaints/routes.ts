import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { csrf } from '../../middleware/csrf.js';
import { validate } from '../../middleware/validate.js';
import { createSchema, idSchema, listSchema, communityListSchema, prioritySchema, statusSchema } from './schemas.js';
import * as controller from './controller.js';

export const complaintRoutes = Router();

complaintRoutes.use(authenticate);
complaintRoutes.get('/summary', controller.summary);
complaintRoutes.get('/community', authorize('RESIDENT'), validate(communityListSchema, 'query'), controller.community);
complaintRoutes.get('/', validate(listSchema, 'query'), controller.list);
complaintRoutes.post('/', authorize('RESIDENT'), csrf, validate(createSchema), controller.create);
complaintRoutes.get('/:id', validate(idSchema, 'params'), controller.detail);
complaintRoutes.patch('/:id/priority', authorize('CARETAKER'), csrf, validate(idSchema, 'params'), validate(prioritySchema), controller.setPriority);
complaintRoutes.patch('/:id/status', authorize('CARETAKER'), csrf, validate(idSchema, 'params'), validate(statusSchema), controller.setStatus);

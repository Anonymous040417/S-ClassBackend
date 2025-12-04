import { Hono } from 'hono';
import {
  createVehicleSpec,
  getAllVehicleSpecs,
  getVehicleSpecById,
  updateVehicleSpec,
  deleteVehicleSpec
} from './vehicleSpecs.controller.ts';

const vehicleSpecsRouter = new Hono();

// Public routes
vehicleSpecsRouter.get('/', getAllVehicleSpecs);
vehicleSpecsRouter.get('/:id', getVehicleSpecById);

// Admin only routes
vehicleSpecsRouter.post('/vehicle-specs', createVehicleSpec);
vehicleSpecsRouter.put('/:id', updateVehicleSpec);
vehicleSpecsRouter.delete('/:id', deleteVehicleSpec);

export default vehicleSpecsRouter;
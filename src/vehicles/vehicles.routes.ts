import { Hono } from "hono"
import { 
  createNewVehicle, 
  deleteVehicle, 
  getAllVehicles, 
  getVehicleById, 

  updateVehicle 
} from "../vehicles/vehicles.controller.ts"
import { adminRoleAuth, bothRolesAuth } from "src/middlewares/authMiddleware.ts"


const vehicleRoutes = new Hono()

vehicleRoutes.get("vehicles", getAllVehicles)
vehicleRoutes.get('vehicles/:vehicle_id', bothRolesAuth, getVehicleById)
vehicleRoutes.post("vehicles",bothRolesAuth, createNewVehicle)
vehicleRoutes.put('vehicles/:vehicle_id', adminRoleAuth, updateVehicle)
vehicleRoutes.delete('vehicles/:vehicle_id', adminRoleAuth, deleteVehicle)

export default vehicleRoutes
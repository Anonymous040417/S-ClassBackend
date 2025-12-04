import { Hono } from "hono"
import { 
  createNewVehicle, 
  deleteVehicle, 
  getAllVehicles, 
  getVehicleById, 

  updateVehicle 
} from "../vehicles/vehicles.controller.ts"
// import { adminRoleAuth, bothRolesAuth } from "src/middlewares/authMiddleware.ts"


const vehicleRoutes = new Hono()

vehicleRoutes.get("vehicles", getAllVehicles)
vehicleRoutes.get('vehicles/:vehicle_id', getVehicleById)
vehicleRoutes.post("vehicles", createNewVehicle)
vehicleRoutes.put('vehicles/:vehicle_id',  updateVehicle)
vehicleRoutes.delete('vehicles/:vehicle_id',  deleteVehicle)

export default vehicleRoutes
import { Hono } from "hono"
import { 
  createNewUser, 
  deleteUser, 
  getAllUsers, 
  getUserById, 
  updateUser, 
  updateUserRole
} from "../users/users.controller.ts"
//Authorization in development phase 
// import { adminRoleAuth, bothRolesAuth } from "src/middlewares/authMiddleware.ts"


const userRoutes = new Hono()

userRoutes.get("/users",  getAllUsers)
userRoutes.get('/users/:user_id',  getUserById)
userRoutes.post("/users", createNewUser)
userRoutes.put('/users/:user_id',  updateUser)
userRoutes.delete('/users/:user_id',  deleteUser)
userRoutes.patch('/users/:user_id/role',updateUserRole)

export default userRoutes
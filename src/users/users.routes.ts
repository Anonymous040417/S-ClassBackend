import { Hono } from "hono"
import { 
  createNewUser, 
  deleteUser, 
  getAllUsers, 
  getUserById, 
  updateUser 
} from "../users/users.controller.ts"
import { adminRoleAuth, bothRolesAuth } from "src/middlewares/authMiddleware.ts"


const userRoutes = new Hono()

userRoutes.get("/users",adminRoleAuth, getAllUsers)
userRoutes.get('/users/:user_id', bothRolesAuth, getUserById)
userRoutes.post("/users", createNewUser)
userRoutes.put('/users/:user_id', bothRolesAuth, updateUser)
userRoutes.delete('/users/:user_id', adminRoleAuth, deleteUser)

export default userRoutes
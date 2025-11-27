import { Hono } from 'hono'
import * as authControllers from '../auth/auth.controller.ts'
import { bothRolesAuth } from '../middlewares/authMiddleware.ts'

const authRoutes = new Hono()

authRoutes.post('auth/register', authControllers.createUser)
authRoutes.post('auth/login', authControllers.loginUser)


export default authRoutes
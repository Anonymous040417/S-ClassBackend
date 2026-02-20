import { Hono } from 'hono'
import * as authControllers from '../auth/auth.controller.ts'

const authRoutes = new Hono()

authRoutes.post('auth/register', authControllers.createUser)
authRoutes.post('auth/login', authControllers.loginUser)
authRoutes.post('auth/logout', authControllers.logoutUser)
authRoutes.post('auth/forgot-password', authControllers.forgotPassword)
authRoutes.post('auth/reset-password', authControllers.resetPassword)

export default authRoutes

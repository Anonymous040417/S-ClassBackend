import bcrypt from 'bcryptjs'
import { type Context } from 'hono'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { getUserByEmailService } from '../users/users.service.ts'
import * as authServices from '../auth/auth.service.ts'

dotenv.config()

interface CreateUserRequest {
  first_name: string
  last_name: string
  email: string
  contact_phone: string
  address?: string
  password: string
  profile_picture_url?: string
  national_id_url?: string
  role?: 'admin' | 'user'
}

interface LoginRequest {
  email: string
  password: string
}

interface UpdateProfileRequest {
  first_name: string
  last_name: string
  contact_phone: string
  address: string
}

interface ChangePasswordRequest {
  current_password: string
  new_password: string
}

interface ForgotPasswordRequest {
  email: string
}

interface ResetPasswordRequest {
  token: string
  new_password: string
}

interface UserPayload {
  user_id: number
  first_name: string
  last_name: string
  email: string
  role: 'admin' | 'user'
  profile_picture_url?: string
}

const getJwtSecret = () => process.env.JWT_SECRET || 'fallback_secret_key_for_development_only'
const getResetSecret = () => process.env.JWT_RESET_SECRET || `${getJwtSecret()}_reset`

export const createUser = async (c: Context) => {
  const body = await c.req.json() as CreateUserRequest

  try {
    const emailCheck = await getUserByEmailService(body.email)
    if (emailCheck !== null) {
      return c.json({ error: 'Email already exists' }, 400)
    }

    const hashedPassword = bcrypt.hashSync(body.password, bcrypt.genSaltSync(10))

    const requestedRole: 'admin' | 'user' = body.role === 'admin' ? 'admin' : 'user'
    const result = await authServices.createUserService(
      body.first_name,
      body.last_name,
      body.email,
      body.contact_phone || '',
      body.address || '',
      hashedPassword,
      body.profile_picture_url,
      body.national_id_url,
      requestedRole
    )

    if (result.includes('successfully')) {
      return c.json({ message: result }, 201)
    }
    return c.json({ error: result }, 500)
  } catch (error: any) {
    console.error('Error creating user:', error)
    return c.json({ error: error.message }, 500)
  }
}

export const loginUser = async (c: Context) => {
  const body = await c.req.json() as LoginRequest

  try {
    const existingUser = await getUserByEmailService(body.email)
    if (!existingUser) {
      return c.json({ error: 'Invalid email or password' }, 400)
    }

    const isPasswordValid = bcrypt.compareSync(body.password, existingUser.password)
    if (!isPasswordValid) {
      return c.json({ error: 'Invalid email or password' }, 400)
    }

    const userType: UserPayload['role'] = existingUser.role === 'admin' ? 'admin' : 'user'
    const payload: UserPayload = {
      user_id: existingUser.user_id,
      first_name: existingUser.first_name,
      last_name: existingUser.last_name,
      email: existingUser.email,
      role: userType,
      profile_picture_url: existingUser.profile_picture_url
    }

    const token = jwt.sign(payload, getJwtSecret(), { expiresIn: '24h' })

    return c.json({ message: 'Login successful', token, userInfo: payload }, 200)
  } catch (error: any) {
    console.error('Error logging in user:', error)
    return c.json({ error: error.message }, 500)
  }
}

export const getCurrentUser = async (c: Context) => {
  try {
    const user = c.get('user') as UserPayload
    const userData = await authServices.getCurrentUserService(user.user_id)

    if (!userData) {
      return c.json({ error: 'User not found' }, 404)
    }

    return c.json({ message: userData }, 200)
  } catch (error: any) {
    console.error('Error fetching user data:', error)
    return c.json({ error: error.message }, 500)
  }
}

export const updateProfile = async (c: Context) => {
  try {
    const user = c.get('user') as UserPayload
    const body = await c.req.json() as UpdateProfileRequest

    const result = await authServices.updateProfileService(
      user.user_id,
      body.first_name,
      body.last_name,
      body.contact_phone,
      body.address
    )

    if (result.includes('successfully')) {
      return c.json({ message: result }, 200)
    }
    return c.json({ error: result }, 400)
  } catch (error: any) {
    console.error('Error updating profile:', error)
    return c.json({ error: error.message }, 500)
  }
}

export const changePassword = async (c: Context) => {
  try {
    const user = c.get('user') as UserPayload
    const body = await c.req.json() as ChangePasswordRequest

    const currentUser = await authServices.getCurrentUserService(user.user_id)
    if (!currentUser) {
      return c.json({ error: 'User not found' }, 404)
    }

    const isCurrentPasswordValid = bcrypt.compareSync(body.current_password, currentUser.password)
    if (!isCurrentPasswordValid) {
      return c.json({ error: 'Current password is incorrect' }, 400)
    }

    const hashedNewPassword = bcrypt.hashSync(body.new_password, bcrypt.genSaltSync(10))
    const result = await authServices.changePasswordService(user.user_id, hashedNewPassword)

    if (result.includes('successfully')) {
      return c.json({ message: result }, 200)
    }
    return c.json({ error: result }, 400)
  } catch (error: any) {
    console.error('Error changing password:', error)
    return c.json({ error: error.message }, 500)
  }
}

export const forgotPassword = async (c: Context) => {
  try {
    const body = await c.req.json() as ForgotPasswordRequest
    const user = await getUserByEmailService(body.email)

    if (!user) {
      return c.json({ message: 'If this email exists, reset instructions have been generated.' }, 200)
    }

    const token = jwt.sign({ email: user.email, purpose: 'password_reset' }, getResetSecret(), { expiresIn: '15m' })
    const reset_url = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`

    return c.json({ message: 'Password reset token generated.', reset_url, reset_token: token }, 200)
  } catch (error: any) {
    console.error('Error in forgot password:', error)
    return c.json({ error: error.message }, 500)
  }
}

export const resetPassword = async (c: Context) => {
  try {
    const body = await c.req.json() as ResetPasswordRequest
    const decoded = jwt.verify(body.token, getResetSecret()) as { email: string; purpose: string }

    if (decoded.purpose !== 'password_reset') {
      return c.json({ error: 'Invalid reset token' }, 400)
    }

    const hashed = bcrypt.hashSync(body.new_password, bcrypt.genSaltSync(10))
    const result = await authServices.changePasswordByEmailService(decoded.email, hashed)

    if (!result.includes('successfully')) {
      return c.json({ error: result }, 400)
    }

    return c.json({ message: 'Password reset successful' }, 200)
  } catch (error: any) {
    console.error('Error resetting password:', error)
    return c.json({ error: 'Invalid or expired reset token' }, 400)
  }
}

export const logoutUser = async (c: Context) => {
  return c.json({ message: 'Logout successful' }, 200)
}

export const verifyToken = async (c: Context) => {
  try {
    const token = c.req.header('Authorization')?.split(' ')[1]
    if (!token) {
      return c.json({ error: 'No token provided' }, 401)
    }

    const decoded = jwt.verify(token, getJwtSecret()) as UserPayload
    return c.json({ message: 'Token is valid', user: decoded }, 200)
  } catch {
    return c.json({ error: 'Invalid token' }, 401)
  }
}

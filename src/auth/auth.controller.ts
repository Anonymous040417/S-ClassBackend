import bcrypt from "bcryptjs"
import { type Context } from "hono"
import { getUserByEmailService } from "../users/users.service.ts"
import * as authServices from "../auth/auth.service.ts"
import jwt from "jsonwebtoken"
import dotenv from 'dotenv'
dotenv.config()

// Type definitions
interface CreateUserRequest {
  first_name: string
  last_name: string
  email: string
  contact_phone: string
  address: string
  password: string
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

interface UserPayload {
  user_id: number
  first_name: string
  last_name: string
  email: string
  role: 'admin' | 'user'
}

// Register new user
export const createUser = async (c: Context) => {
  const body = await c.req.json() as CreateUserRequest

  try {
    // Check if user email exists
    const emailCheck = await getUserByEmailService(body.email)
    if (emailCheck !== null) {
      return c.json({ error: 'Email already exists 😟' }, 400)
    }

    // Hash password
    const saltRounds = bcrypt.genSaltSync(10)
    const hashedPassword = bcrypt.hashSync(body.password, saltRounds)
    body.password = hashedPassword

    // Insert user with hashed password to DB
    const result = await authServices.createUserService(
      body.first_name,
      body.last_name,
      body.email,
      body.contact_phone,
      body.address,
      body.password
    )
    
    if (result === "User Registered successfully 🎊") {
      return c.json({ message: result }, 201)
    }
    return c.json({ error: result }, 500)
  } catch (error: any) {
    console.error('Error creating user:', error)
    return c.json({ error: error.message }, 500)
  }
}

// Login user
export const loginUser = async (c: Context) => {
  const body = await c.req.json() as LoginRequest
  
  try {
    // Check if user email exists
    const existingUser = await getUserByEmailService(body.email)
    if (existingUser === null) {
      return c.json({ error: 'Invalid email or password 😟' }, 400)
    }

    // Check if password is correct
    const isPasswordValid = bcrypt.compareSync(body.password, existingUser.password)
    if (!isPasswordValid) {
      return c.json({ error: 'Invalid email or password 😟' }, 400)
    }

    // Generate payload
    const userType: UserPayload["role"] = existingUser.role === 'admin' ? 'admin' : 'user'
    const payload: UserPayload = {
      user_id: existingUser.user_id,
      first_name: existingUser.first_name,
      last_name: existingUser.last_name,
      email: existingUser.email,
      role: userType
    }

    // Load our secret key
   const secretKey = process.env.JWT_SECRET || 'fallback_secret_key_for_development_only'
    console.log(secretKey)
    // if (!secretKey) {
    //   throw new Error('JWT_SECRET is not defined')
    // }

    // Generate token
    const token = jwt.sign(payload, secretKey, { expiresIn: '24h' })

    // Prepare user info to return
    const userInfo: UserPayload = {
      user_id: existingUser.user_id,
      first_name: existingUser.first_name,
      last_name: existingUser.last_name,
      email: existingUser.email,
      role: userType
    }

    // Return token and user info
    return c.json({ 
      message: 'Login successful 🎉', 
      token: token, 
      userInfo: userInfo 
    }, 200)

  } catch (error: any) {
    console.error('Error logging in user:', error)
    return c.json({ error: error.message }, 500)
  }
}

// Get current user
export const getCurrentUser = async (c: Context) => {
  try {
    const user = c.get('user') as UserPayload
    const userData = await authServices.getCurrentUserService(user.user_id)
    
    if (userData === null) {
      return c.json({ error: 'User not found 😟' }, 404)
    }
    
    return c.json({ message: userData }, 200)
  } catch (error: any) {
    console.error('Error fetching user data:', error)
    return c.json({ error: error.message }, 500)
  }
}

// Update profile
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
    
    if (result === "Profile updated successfully ✅") {
      return c.json({ message: result }, 200)
    }
    return c.json({ error: result }, 400)
  } catch (error: any) {
    console.error('Error updating profile:', error)
    return c.json({ error: error.message }, 500)
  }
}

// Change password
export const changePassword = async (c: Context) => {
  try {
    const user = c.get('user') as UserPayload
    const body = await c.req.json() as ChangePasswordRequest

    // Get current user to verify current password
    const currentUser = await authServices.getCurrentUserService(user.user_id)
    if (!currentUser) {
      return c.json({ error: 'User not found 😟' }, 404)
    }

    // Verify current password
    const isCurrentPasswordValid = bcrypt.compareSync(body.current_password, currentUser.password)
    if (!isCurrentPasswordValid) {
      return c.json({ error: 'Current password is incorrect 😟' }, 400)
    }

    // Hash new password
    const saltRounds = bcrypt.genSaltSync(10)
    const hashedNewPassword = bcrypt.hashSync(body.new_password, saltRounds)

    // Update password
    const result = await authServices.changePasswordService(user.user_id, hashedNewPassword)
    
    if (result === "Password changed successfully ✅") {
      return c.json({ message: result }, 200)
    }
    return c.json({ error: result }, 400)
  } catch (error: any) {
    console.error('Error changing password:', error)
    return c.json({ error: error.message }, 500)
  }
}

// Logout user
export const logoutUser = async (c: Context) => {
  // In JWT, logout is handled client-side by removing the token
  // We can also implement token blacklisting if needed
  return c.json({ message: 'Logout successful 👋' }, 200)
}

// Verify token
export const verifyToken = async (c: Context) => {
  try {
    const token = c.req.header('Authorization')?.split(' ')[1]
    if (!token) {
      return c.json({ error: 'No token provided' }, 401)
    }

    const secretKey = process.env.JWT_SECRET as string
    if (!secretKey) {
      throw new Error('JWT_SECRET is not defined')
    }

    const decoded = jwt.verify(token, secretKey) as UserPayload
    return c.json({ 
      message: 'Token is valid ✅',
      user: decoded 
    }, 200)
  } catch (error: any) {
    return c.json({ error: 'Invalid token 😟' }, 401)
  }
}
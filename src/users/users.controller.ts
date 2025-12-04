import { type Context } from 'hono'
import { 
  createNewUserService, 
  deleteUserService, 
  getAllUsersService, 
  getUserByIdService, 
  updateUserRoleService, 
  updateUserService 
} from '../users/users.service.ts'

export const getAllUsers = async (c: Context) => {
  try {
    const users = await getAllUsersService()
    if (users.length === 0) {
      return c.json({ error: 'Users Not Found' }, 404)
    }
    return c.json( users , 200)
  } catch (error) {
    console.log({ error: 'Error Fetching Users' })
    return c.json({ error: "Couldn't Fetch Users" }, 500)
  }
}

export const getUserById = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  try {
    const user = await getUserByIdService(user_id)
    if (user === null) {
      return c.json({ error: 'Invalid user ID' }, 404)
    }
    return c.json({ message: user }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not fetch user' }, 500)
  }
}

export const createNewUser = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      first_name: string,
      last_name: string,
      email: string,
      password: string,
      contact_phone: string,
      address: string,
      role?: string
    }
    const user = await createNewUserService(
      body.first_name,
      body.last_name,
      body.email,
      body.password,
      body.contact_phone,
      body.address,
      body.role
    )
    if (user === "Failed to Create") {
      return c.json({ error: "Failed to Create User" }, 400)
    }
    return c.json({ message: 'Successfully Created the User' }, 201)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't Create user" }, 500)
  }
}

export const updateUser = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  try {
    const body = await c.req.json() as {
      first_name: string,
      last_name: string,
      contact_phone: string,
      address: string
    }
    const user = await updateUserService(
      user_id,
      body.first_name,
      body.last_name,
      body.contact_phone,
      body.address
    )
    if (user === "Failed to Update") {
      return c.json({ error: 'Failed to update user' }, 400)
    }
    return c.json({ message: 'User updated successfully' }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not update user' }, 500)
  }
}

export const deleteUser = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  try {
    const check = await getUserByIdService(user_id)
    if (check === null) {
      return c.json({ error: 'User not found' }, 404)
    }
    const user = await deleteUserService(user_id)
    if (user === "Failed to delete user") {
      return c.json({ error: 'Failed to delete user' }, 400)
    }
    return c.json({ message: 'User deleted successfully' }, 200)
  } catch (error) {
    console.error('Error deleting user:', error)
    return c.json({ error: 'Failed to delete user' }, 500)
  }
}

export const updateUserRole = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  
  try {
    const body = await c.req.json() as {
      role: string
    }
    
    // Validate role
    if (!body.role || !['user', 'admin'].includes(body.role.toLowerCase())) {
      return c.json({ 
        error: 'Invalid role. Role must be either "user" or "admin"' 
      }, 400)
    }
    
    // Check if user exists
    const existingUser = await getUserByIdService(user_id)
    if (existingUser === null) {
      return c.json({ error: 'User not found' }, 404)
    }
    
    // Update role
    const result = await updateUserRoleService(user_id, body.role.toLowerCase())
    
    if (result === "Failed to update role") {
      return c.json({ error: 'Failed to update user role' }, 400)
    }
    
    return c.json({ 
      message: 'User role updated successfully',
      user_id,
      new_role: body.role.toLowerCase()
    }, 200)
    
  } catch (error) {
    console.error('Error updating user role:', error)
    return c.json({ error: 'Could not update user role' }, 500)
  }
}
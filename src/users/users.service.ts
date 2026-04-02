import { getDbPool } from "../database/db.config.ts"

export interface User {
  user_id: number
  first_name: string
  last_name: string
  email: string
  password: string
  contact_phone: string
  address: string
  profile_picture_url?: string
  national_id_url?: string
  role: string
  created_at: Date
  updated_at: Date
}

// Get All Users
export const getAllUsersService = async (): Promise<User[]> => {
  const db = getDbPool()
  const users = await db.request()
    .query('SELECT * FROM Users')
  return users.recordset
}

// Get User by ID
export const getUserByIdService = async (user_id: number): Promise<User | null> => {
  const db = getDbPool()
  const user = await db.request()
    .input('user_id', user_id)
    .query('SELECT * FROM Users WHERE user_id = @user_id')
  return user.recordset[0] || null
}

// Get User by Email
export const getUserByEmailService = async (email: string): Promise<User | null> => {
  const db = getDbPool()
  const user = await db.request()
    .input('email', email)
    .query('SELECT * FROM Users WHERE email = @email')
  return user.recordset[0] || null
}

// Create New User
export const createNewUserService = async (
  first_name: string,
  last_name: string,
  email: string,
  password: string,
  contact_phone: string,
  address: string,
  role: string = 'user'
): Promise<string> => {
  const db = getDbPool()
  const user = await db.request()
    .input('first_name', first_name)
    .input('last_name', last_name)
    .input('email', email)
    .input('password', password)
    .input('contact_phone', contact_phone)
    .input('address', address)
    .input('role', role)
    .query('INSERT INTO Users (first_name, last_name, email, password, contact_phone, address, role) VALUES (@first_name, @last_name, @email, @password, @contact_phone, @address, @role)')
  return user.rowsAffected[0] === 1 ? 'Successfully Created' : 'Failed to Create'
}

// Update User
export const updateUserService = async (
  user_id: number,
  first_name: string,
  last_name: string,
  contact_phone: string,
  address: string
): Promise<string> => {
  const db = getDbPool()
  const user = await db.request()
    .input('user_id', user_id)
    .input('first_name', first_name)
    .input('last_name', last_name)
    .input('contact_phone', contact_phone)
    .input('address', address)
    .query('UPDATE Users SET first_name = @first_name, last_name = @last_name, contact_phone = @contact_phone, address = @address, updated_at = GETDATE() WHERE user_id = @user_id')
  return user.rowsAffected[0] === 1 ? 'Successfully Updated' : 'Failed to Update'
}

// Delete User
export const deleteUserService = async (user_id: number): Promise<string> => {
  const db = getDbPool()
  const user = await db.request()
    .input('user_id', user_id)
    .query('DELETE FROM Users WHERE user_id = @user_id')
  return user.rowsAffected[0] === 1 ? 'User deleted successfully' : 'Failed to delete user'
}
export const updateUserRoleService = async (
  user_id: number,
  role: string
): Promise<string> => {
  const db = getDbPool()
  
  try {
    const result = await db.request()
      .input('user_id', user_id)
      .input('role', role)
      .query(`
        UPDATE Users 
        SET role = @role, 
            updated_at = GETDATE() 
        WHERE user_id = @user_id
      `)
    
    return result.rowsAffected[0] === 1 
      ? 'Successfully Updated Role' 
      : 'Failed to update role'
      
  } catch (error) {
    console.error('Error in updateUserRoleService:', error)
    return 'Failed to update role'
  }
}

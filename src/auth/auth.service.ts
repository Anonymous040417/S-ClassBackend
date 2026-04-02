import { getDbPool } from '../database/db.config.ts'

export const createUserService = async (
  first_name: string,
  last_name: string,
  email: string,
  contact_phone: string,
  address: string,
  password: string,
  profile_picture_url?: string,
  national_id_url?: string,
  role: 'user' | 'admin' = 'user'
): Promise<string> => {
  const db = getDbPool()
  const user = await db.request()
    .input('first_name', first_name)
    .input('last_name', last_name)
    .input('email', email)
    .input('contact_phone', contact_phone)
    .input('address', address)
    .input('password', password)
    .input('profile_picture_url', profile_picture_url || null)
    .input('national_id_url', national_id_url || null)
    .input('role', role)
    .query('INSERT INTO Users (first_name, last_name, email, contact_phone, address, password, profile_picture_url, national_id_url, role) VALUES (@first_name, @last_name, @email, @contact_phone, @address, @password, @profile_picture_url, @national_id_url, @role)')
  return user.rowsAffected[0] === 1 ? 'User Registered successfully' : 'Failed to register user'
}

export const getCurrentUserService = async (user_id: number): Promise<any | null> => {
  const db = getDbPool()
  const user = await db.request()
    .input('user_id', user_id)
    .query('SELECT user_id, first_name, last_name, email, contact_phone, address, profile_picture_url, national_id_url, role, created_at FROM Users WHERE user_id = @user_id')
  return user.recordset[0] || null
}

export const updateProfileService = async (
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
  return user.rowsAffected[0] === 1 ? 'Profile updated successfully' : 'Failed to update profile'
}

export const changePasswordService = async (
  user_id: number,
  new_password: string
): Promise<string> => {
  const db = getDbPool()
  const update = await db.request()
    .input('user_id', user_id)
    .input('new_password', new_password)
    .query('UPDATE Users SET password = @new_password, updated_at = GETDATE() WHERE user_id = @user_id')
  return update.rowsAffected[0] === 1 ? 'Password changed successfully' : 'Failed to change password'
}

export const changePasswordByEmailService = async (
  email: string,
  new_password: string
): Promise<string> => {
  const db = getDbPool()
  const update = await db.request()
    .input('email', email)
    .input('new_password', new_password)
    .query('UPDATE Users SET password = @new_password, updated_at = GETDATE() WHERE email = @email')
  return update.rowsAffected[0] === 1 ? 'Password changed successfully' : 'Failed to change password'
}

import { getDbPool } from "../database/db.config.ts"

// Dashboard Statistics
export const getDashboardStatsService = async (): Promise<any> => {
  const db = getDbPool()
  
  const [
    totalUsers,
    totalVehicles,
    totalBookings,
    totalRevenue,
    activeBookings,
    availableVehicles
  ] = await Promise.all([
    db.request().query('SELECT COUNT(*) as count FROM Users WHERE role = \'user\''),
    db.request().query('SELECT COALESCE(SUM(stock), 0) as count FROM Vehicles'),
    db.request().query('SELECT COUNT(*) as count FROM Bookings'),
    db.request().query('SELECT COALESCE(SUM(total_amount), 0) as revenue FROM Bookings WHERE booking_status = \'completed\''),
    db.request().query('SELECT COUNT(*) as count FROM Bookings WHERE booking_status IN (\'confirmed\', \'active\')'),
    db.request().query('SELECT COALESCE(SUM(stock), 0) as count FROM Vehicles WHERE availability = 1')
  ])

  return {
    total_users: totalUsers.recordset[0].count,
    total_vehicles: totalVehicles.recordset[0].count,
    total_bookings: totalBookings.recordset[0].count,
    total_revenue: totalRevenue.recordset[0].revenue,
    active_bookings: activeBookings.recordset[0].count,
    available_vehicles: availableVehicles.recordset[0].count
  }
}

// Analytics Data
export const getAnalyticsService = async (): Promise<any> => {
  const db = getDbPool()
  
  const [
    monthlyRevenue,
    popularVehicles,
    userRegistrations
  ] = await Promise.all([
    db.request().query(`
      SELECT 
        FORMAT(booking_date, 'yyyy-MM') as month,
        SUM(total_amount) as revenue
      FROM Bookings 
      WHERE booking_status = 'completed'
      GROUP BY FORMAT(booking_date, 'yyyy-MM')
      ORDER BY month DESC
    `),
    db.request().query(`
      SELECT TOP 5 
        vs.manufacturer,
        vs.model,
        COUNT(b.booking_id) as bookings_count
      FROM Bookings b
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      GROUP BY vs.manufacturer, vs.model
      ORDER BY bookings_count DESC
    `),
    db.request().query(`
      SELECT 
        FORMAT(created_at, 'yyyy-MM') as month,
        COUNT(*) as registrations
      FROM Users 
      WHERE role = 'user'
      GROUP BY FORMAT(created_at, 'yyyy-MM')
      ORDER BY month DESC
    `)
  ])

  return {
    monthly_revenue: monthlyRevenue.recordset,
    popular_vehicles: popularVehicles.recordset,
    user_registrations: userRegistrations.recordset
  }
}

// Get All Users for Admin
export const getAllUsersAdminService = async (): Promise<any[]> => {
  const db = getDbPool()
  const users = await db.request()
    .query('SELECT user_id, first_name, last_name, email, contact_phone, address, role, created_at FROM Users ORDER BY created_at DESC')
  return users.recordset
}

// Update User Role
export const updateUserRoleService = async (user_id: number, role: string): Promise<string> => {
  const db = getDbPool()
  const user = await db.request()
    .input('user_id', user_id)
    .input('role', role)
    .query('UPDATE Users SET role = @role, updated_at = GETDATE() WHERE user_id = @user_id')
  return user.rowsAffected[0] === 1 ? 'Successfully Updated' : 'Failed to Update'
}

// Delete User (Admin)
export const deleteUserAdminService = async (user_id: number): Promise<string> => {
  const db = getDbPool()
  const user = await db.request()
    .input('user_id', user_id)
    .query('DELETE FROM Users WHERE user_id = @user_id')
  return user.rowsAffected[0] === 1 ? 'User deleted successfully' : 'Failed to delete user'
}

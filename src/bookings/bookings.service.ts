import { getDbPool } from "../database/db.config.ts"

export interface Booking {
  booking_id: number
  user_id: number
  vehicle_id: number
  booking_date: Date
  return_date: Date
  total_amount: number
  booking_status: string
  created_at: Date
  updated_at: Date
}

// Get All Bookings
export const getAllBookingsService = async (): Promise<any[]> => {
  const db = getDbPool()
  const bookings = await db.request()
    .query(`
      SELECT b.*, u.first_name, u.last_name, u.email, 
             v.vehicle_id, vs.manufacturer, vs.model, vs.color
      FROM Bookings b
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
    `)
  return bookings.recordset
}

// Get Booking by ID
export const getBookingByIdService = async (booking_id: number): Promise<any | null> => {
  const db = getDbPool()
  const booking = await db.request()
    .input('booking_id', booking_id)
    .query(`
      SELECT b.*, u.first_name, u.last_name, u.email, 
             v.vehicle_id, vs.manufacturer, vs.model, vs.color
      FROM Bookings b
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      WHERE b.booking_id = @booking_id
    `)
  return booking.recordset[0] || null
}

// Get User Bookings
export const getUserBookingsService = async (user_id: number): Promise<any[]> => {
  const db = getDbPool()
  const bookings = await db.request()
    .input('user_id', user_id)
    .query(`
      SELECT b.*, v.vehicle_id, vs.manufacturer, vs.model, vs.color, v.rental_rate
      FROM Bookings b
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      WHERE b.user_id = @user_id
      ORDER BY b.created_at DESC
    `)
  return bookings.recordset
}

// Create New Booking
export const createNewBookingService = async (
  user_id: number,
  vehicle_id: number,
  booking_date: Date,
  return_date: Date,
  total_amount: number
): Promise<string> => {
  const db = getDbPool()
  const booking = await db.request()
    .input('user_id', user_id)
    .input('vehicle_id', vehicle_id)
    .input('booking_date', booking_date)
    .input('return_date', return_date)
    .input('total_amount', total_amount)
    .query('INSERT INTO Bookings (user_id, vehicle_id, booking_date, return_date, total_amount) VALUES (@user_id, @vehicle_id, @booking_date, @return_date, @total_amount)')
  return booking.rowsAffected[0] === 1 ? 'Successfully Created' : 'Failed to Create'
}

// Update Booking Status
export const updateBookingStatusService = async (
  booking_id: number,
  booking_status: string
): Promise<string> => {
  const db = getDbPool()
  const booking = await db.request()
    .input('booking_id', booking_id)
    .input('booking_status', booking_status)
    .query('UPDATE Bookings SET booking_status = @booking_status, updated_at = GETDATE() WHERE booking_id = @booking_id')
  return booking.rowsAffected[0] === 1 ? 'Successfully Updated' : 'Failed to Update'
}

// Cancel Booking
export const cancelBookingService = async (booking_id: number): Promise<string> => {
  const db = getDbPool()
  const booking = await db.request()
    .input('booking_id', booking_id)
    .query('UPDATE Bookings SET booking_status = \'cancelled\', updated_at = GETDATE() WHERE booking_id = @booking_id')
  return booking.rowsAffected[0] === 1 ? 'Successfully Cancelled' : 'Failed to Cancel'
}
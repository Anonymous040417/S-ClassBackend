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
): Promise<{ success: boolean; message: string; booking_id?: number }> => {
  const db = getDbPool()
  const transaction = db.transaction()
  try {
    await transaction.begin()
    const txReq = transaction.request()

    const vehicleRes = await txReq
      .input('vehicle_id', vehicle_id)
      .query('SELECT stock FROM Vehicles WHERE vehicle_id = @vehicle_id')

    if (vehicleRes.recordset.length === 0) {
      await transaction.rollback()
      return { success: false, message: 'Vehicle not found' }
    }

    const currentStock = Number(vehicleRes.recordset[0]?.stock) || 0
    if (currentStock <= 0) {
      await transaction.rollback()
      return { success: false, message: 'Vehicle out of stock' }
    }

    const insertRes = await txReq
      .input('user_id', user_id)
      .input('vehicle_id', vehicle_id)
      .input('booking_date', booking_date)
      .input('return_date', return_date)
      .input('total_amount', total_amount)
      .query(`
        INSERT INTO Bookings (user_id, vehicle_id, booking_date, return_date, total_amount)
        OUTPUT INSERTED.booking_id
        VALUES (@user_id, @vehicle_id, @booking_date, @return_date, @total_amount)
      `)

    if (insertRes.recordset.length === 0) {
      await transaction.rollback()
      return { success: false, message: 'Failed to create booking' }
    }

    const booking_id = insertRes.recordset[0].booking_id

    await txReq
      .input('vehicle_id', vehicle_id)
      .query(`
        UPDATE Vehicles
        SET stock = stock - 1,
            availability = CASE WHEN stock - 1 > 0 THEN 1 ELSE 0 END,
            updated_at = GETDATE()
        WHERE vehicle_id = @vehicle_id
      `)

    await transaction.commit()
    return { success: true, message: 'Successfully Created', booking_id }
  } catch (error: any) {
    try { await transaction.rollback() } catch (e) {}
    console.error('Create booking error:', error)
    return { success: false, message: error.message || 'Failed to Create' }
  }
}

// Update Booking Status
export const updateBookingStatusService = async (
  booking_id: number,
  booking_status: string
): Promise<{ success: boolean; message: string }> => {
  const db = getDbPool()
  const transaction = db.transaction()
  try {
    await transaction.begin()
    const txReq = transaction.request()

    const bookingRes = await txReq
      .input('booking_id', booking_id)
      .query('SELECT booking_id, vehicle_id, booking_status FROM Bookings WHERE booking_id = @booking_id')

    if (bookingRes.recordset.length === 0) {
      await transaction.rollback()
      return { success: false, message: 'Booking not found' }
    }

    const vehicle_id = bookingRes.recordset[0].vehicle_id
    const prevStatus = bookingRes.recordset[0].booking_status

    const updateRes = await txReq
      .input('booking_id', booking_id)
      .input('booking_status', booking_status)
      .query('UPDATE Bookings SET booking_status = @booking_status, updated_at = GETDATE() WHERE booking_id = @booking_id')

    if (updateRes.rowsAffected[0] !== 1) {
      await transaction.rollback()
      return { success: false, message: 'Failed to update booking' }
    }

    const shouldReturnStock = ['completed', 'cancelled', 'returned']
    if (shouldReturnStock.includes(booking_status) && prevStatus !== booking_status) {
      await txReq
        .input('vehicle_id', vehicle_id)
        .query(`
          UPDATE Vehicles
          SET stock = stock + 1,
              availability = CASE WHEN stock + 1 > 0 THEN 1 ELSE 0 END,
              updated_at = GETDATE()
          WHERE vehicle_id = @vehicle_id
        `)
    }

    await transaction.commit()
    return { success: true, message: 'Successfully Updated' }
  } catch (error: any) {
    try { await transaction.rollback() } catch (e) {}
    console.error('Update booking status error:', error)
    return { success: false, message: error.message || 'Failed to Update' }
  }
}

// Cancel Booking
export const cancelBookingService = async (booking_id: number): Promise<{ success: boolean; message: string }> => {
  return await updateBookingStatusService(booking_id, 'cancelled')
}

export const getMonthlyReportService = async (year: number, month: number) => {
  const db = getDbPool()
  try {
    const report = await db.request()
      .input('year', year)
      .input('month', month)
      .query(`
        SELECT 
          COUNT(*) as total_bookings,
          SUM(total_amount) as total_revenue
        FROM Bookings
        WHERE YEAR(created_at) = @year AND MONTH(created_at) = @month
      `)

    const payments = await db.request()
      .input('year', year)
      .input('month', month)
      .query(`
        SELECT SUM(amount) as payments_total
        FROM Payments
        WHERE YEAR(payment_date) = @year AND MONTH(payment_date) = @month AND payment_status = 'completed'
      `)

    return {
      year,
      month,
      total_bookings: Number(report.recordset[0]?.total_bookings) || 0,
      total_revenue: Number(report.recordset[0]?.total_revenue) || 0,
      payments_total: Number(payments.recordset[0]?.payments_total) || 0
    }
  } catch (error) {
    console.error('Monthly report error:', error)
    return { year, month, total_bookings: 0, total_revenue: 0, payments_total: 0 }
  }
}

export const getReceiptByBookingService = async (booking_id: number) => {
  const db = getDbPool()
  try {
    const receipt = await db.request()
      .input('booking_id', booking_id)
      .query(`
        SELECT b.*, u.first_name, u.last_name, u.email, u.contact_phone,
               v.vehicle_id, v.rental_rate, v.location, v.vehicle_image, vs.manufacturer, vs.model
        FROM Bookings b
        INNER JOIN Users u ON b.user_id = u.user_id
        INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
        INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
        WHERE b.booking_id = @booking_id
      `)

    const payments = await db.request()
      .input('booking_id', booking_id)
      .query('SELECT * FROM Payments WHERE booking_id = @booking_id ORDER BY payment_date DESC')

    return {
      booking: receipt.recordset[0] || null,
      payments: payments.recordset || []
    }
  } catch (error) {
    console.error('Get receipt error:', error)
    return { booking: null, payments: [] }
  }
}
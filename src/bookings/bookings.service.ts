import { getDbPool } from '../database/db.config.ts'
import { sendEmail } from '../notifications/email.service.ts'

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

type BookingNotificationRow = {
  booking_id: number
  return_date: Date
  booking_status: string
  customer_email: string
  customer_name: string
  manufacturer: string
  model: string
}

const formatDate = (value: Date) =>
  new Date(value).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })

const getBookingNotificationDetails = async (booking_id: number): Promise<BookingNotificationRow | null> => {
  const db = getDbPool()
  const result = await db.request()
    .input('booking_id', booking_id)
    .query(`
      SELECT TOP 1
        b.booking_id,
        b.return_date,
        b.booking_status,
        u.email as customer_email,
        CONCAT(u.first_name, ' ', u.last_name) as customer_name,
        vs.manufacturer,
        vs.model
      FROM Bookings b
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      WHERE b.booking_id = @booking_id
    `)
  return result.recordset[0] || null
}

const sendReturnDateConfirmationEmail = async (booking_id: number) => {
  const row = await getBookingNotificationDetails(booking_id)
  if (!row?.customer_email) return
  await sendEmail({
    to: row.customer_email,
    subject: `Booking Confirmed: Return Date for #${row.booking_id}`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
        <h2 style="margin:0 0 12px;">Your booking is confirmed</h2>
        <p>Hi ${row.customer_name},</p>
        <p>Your booking <strong>#${row.booking_id}</strong> has been confirmed.</p>
        <p><strong>Vehicle:</strong> ${row.manufacturer} ${row.model}</p>
        <p><strong>Return Date:</strong> ${formatDate(row.return_date)}</p>
        <p>Please keep this date in mind. You will receive reminder emails before due date.</p>
      </div>
    `
  })
}

const sendReturnedConfirmationEmail = async (booking_id: number) => {
  const row = await getBookingNotificationDetails(booking_id)
  if (!row?.customer_email) return
  await sendEmail({
    to: row.customer_email,
    subject: `Return Received: Booking #${row.booking_id}`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
        <h2 style="margin:0 0 12px;">Vehicle return confirmed</h2>
        <p>Hi ${row.customer_name},</p>
        <p>We have confirmed return of your vehicle for booking <strong>#${row.booking_id}</strong>.</p>
        <p><strong>Vehicle:</strong> ${row.manufacturer} ${row.model}</p>
        <p>Thank you for choosing S-Class.</p>
      </div>
    `
  })
}

type BookingReportRow = {
  booking_id: number
  booking_date: Date
  return_date: Date
  booking_status: string
  total_amount: number
  user_id: number
  customer_name: string
  customer_email: string
  vehicle_id: number
  manufacturer: string
  model: string
  rental_rate: number
}

export const getAllBookingsService = async (): Promise<any[]> => {
  const db = getDbPool()
  const bookings = await db.request().query(`
      SELECT b.*, u.first_name, u.last_name, u.email,
             v.vehicle_id, vs.manufacturer, vs.model, vs.color
      FROM Bookings b
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
    `)
  return bookings.recordset
}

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
    const vehicleRes = await transaction.request()
      .input('vehicle_id_check', vehicle_id)
      .query('SELECT stock FROM Vehicles WHERE vehicle_id = @vehicle_id_check')

    if (vehicleRes.recordset.length === 0) {
      await transaction.rollback()
      return { success: false, message: 'Vehicle not found' }
    }

    const currentStock = Number(vehicleRes.recordset[0]?.stock) || 0
    if (currentStock <= 0) {
      await transaction.rollback()
      return { success: false, message: 'Vehicle out of stock' }
    }

    const insertRes = await transaction.request()
      .input('user_id', user_id)
      .input('vehicle_id_insert', vehicle_id)
      .input('booking_date', booking_date)
      .input('return_date', return_date)
      .input('total_amount', total_amount)
      .query(`
        INSERT INTO Bookings (user_id, vehicle_id, booking_date, return_date, total_amount)
        OUTPUT INSERTED.booking_id
        VALUES (@user_id, @vehicle_id_insert, @booking_date, @return_date, @total_amount)
      `)

    if (insertRes.recordset.length === 0) {
      await transaction.rollback()
      return { success: false, message: 'Failed to create booking' }
    }

    const booking_id = insertRes.recordset[0].booking_id

    const decrementRes = await transaction.request()
      .input('vehicle_id_update', vehicle_id)
      .query(`
        UPDATE Vehicles
        SET stock = stock - 1,
            availability = CASE WHEN stock - 1 > 0 THEN 1 ELSE 0 END,
            updated_at = GETDATE()
        WHERE vehicle_id = @vehicle_id_update
          AND stock > 0
      `)

    if (decrementRes.rowsAffected[0] !== 1) {
      await transaction.rollback()
      return { success: false, message: 'Vehicle out of stock' }
    }

    await transaction.commit()
    return { success: true, message: 'Successfully Created', booking_id }
  } catch (error: any) {
    try { await transaction.rollback() } catch {}
    console.error('Create booking error:', error)
    return { success: false, message: error.message || 'Failed to Create' }
  }
}

export const updateBookingStatusService = async (
  booking_id: number,
  booking_status: string
): Promise<{ success: boolean; message: string }> => {
  const db = getDbPool()
  const transaction = db.transaction()
  try {
    await transaction.begin()
    const bookingRes = await transaction.request()
      .input('booking_id', booking_id)
      .query('SELECT booking_id, vehicle_id, booking_status FROM Bookings WHERE booking_id = @booking_id')

    if (bookingRes.recordset.length === 0) {
      await transaction.rollback()
      return { success: false, message: 'Booking not found' }
    }

    const vehicle_id = bookingRes.recordset[0].vehicle_id
    const prevStatus = String(bookingRes.recordset[0].booking_status || '').toLowerCase()
    const nextStatus = String(booking_status || '').toLowerCase()

    const updateRes = await transaction.request()
      .input('booking_id', booking_id)
      .input('booking_status', nextStatus)
      .query('UPDATE Bookings SET booking_status = @booking_status, updated_at = GETDATE() WHERE booking_id = @booking_id')

    if (updateRes.rowsAffected[0] !== 1) {
      await transaction.rollback()
      return { success: false, message: 'Failed to update booking' }
    }

    const releaseStatuses = new Set(['completed', 'cancelled', 'returned'])
    const wasReleased = releaseStatuses.has(prevStatus)
    const isReleased = releaseStatuses.has(nextStatus)

    if (!wasReleased && isReleased) {
      await transaction.request()
        .input('vehicle_id', vehicle_id)
        .query(`
          UPDATE Vehicles
          SET stock = stock + 1,
              availability = CASE WHEN stock + 1 > 0 THEN 1 ELSE 0 END,
              updated_at = GETDATE()
          WHERE vehicle_id = @vehicle_id
        `)
    }

    if (wasReleased && !isReleased) {
      const vehicleRes = await transaction.request()
        .input('vehicle_id', vehicle_id)
        .query('SELECT stock FROM Vehicles WHERE vehicle_id = @vehicle_id')

      const currentStock = Number(vehicleRes.recordset[0]?.stock) || 0
      if (currentStock <= 0) {
        await transaction.rollback()
        return { success: false, message: 'Vehicle out of stock for this status change' }
      }

      const decrementRes = await transaction.request()
        .input('vehicle_id', vehicle_id)
        .query(`
          UPDATE Vehicles
          SET stock = stock - 1,
              availability = CASE WHEN stock - 1 > 0 THEN 1 ELSE 0 END,
              updated_at = GETDATE()
          WHERE vehicle_id = @vehicle_id
            AND stock > 0
        `)

      if (decrementRes.rowsAffected[0] !== 1) {
        await transaction.rollback()
        return { success: false, message: 'Vehicle out of stock for this status change' }
      }
    }

    await transaction.commit()

    if (nextStatus === 'confirmed') {
      try {
        await sendReturnDateConfirmationEmail(booking_id)
      } catch (error) {
        console.error('Failed to send confirmation email:', error)
      }
    }

    if (nextStatus === 'returned') {
      try {
        await sendReturnedConfirmationEmail(booking_id)
      } catch (error) {
        console.error('Failed to send returned email:', error)
      }
    }

    return { success: true, message: 'Successfully Updated' }
  } catch (error: any) {
    try { await transaction.rollback() } catch {}
    console.error('Update booking status error:', error)
    return { success: false, message: error.message || 'Failed to Update' }
  }
}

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

export const getDailyReportService = async (date: string) => {
  const db = getDbPool()
  try {
    const bookingsSummary = await db.request()
      .input('report_date', date)
      .query(`
        SELECT
          COUNT(*) as total_bookings,
          COALESCE(SUM(total_amount), 0) as total_revenue,
          SUM(CASE WHEN booking_status = 'completed' THEN 1 ELSE 0 END) as completed_bookings,
          SUM(CASE WHEN booking_status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_bookings
        FROM Bookings
        WHERE CAST(booking_date AS DATE) = CAST(@report_date AS DATE)
      `)

    const paymentsSummary = await db.request()
      .input('report_date', date)
      .query(`
        SELECT COALESCE(SUM(amount), 0) as payments_total
        FROM Payments
        WHERE CAST(payment_date AS DATE) = CAST(@report_date AS DATE) AND payment_status = 'completed'
      `)

    return {
      date,
      total_bookings: Number(bookingsSummary.recordset[0]?.total_bookings) || 0,
      total_revenue: Number(bookingsSummary.recordset[0]?.total_revenue) || 0,
      completed_bookings: Number(bookingsSummary.recordset[0]?.completed_bookings) || 0,
      cancelled_bookings: Number(bookingsSummary.recordset[0]?.cancelled_bookings) || 0,
      payments_total: Number(paymentsSummary.recordset[0]?.payments_total) || 0
    }
  } catch (error) {
    console.error('Daily report error:', error)
    return {
      date,
      total_bookings: 0,
      total_revenue: 0,
      completed_bookings: 0,
      cancelled_bookings: 0,
      payments_total: 0
    }
  }
}

export const getMonthlyReportDetailsService = async (year: number, month: number): Promise<BookingReportRow[]> => {
  const db = getDbPool()
  const result = await db.request()
    .input('year', year)
    .input('month', month)
    .query(`
      SELECT
        b.booking_id,
        b.booking_date,
        b.return_date,
        b.booking_status,
        b.total_amount,
        b.user_id,
        CONCAT(u.first_name, ' ', u.last_name) as customer_name,
        u.email as customer_email,
        b.vehicle_id,
        vs.manufacturer,
        vs.model,
        v.rental_rate
      FROM Bookings b
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      WHERE YEAR(b.booking_date) = @year AND MONTH(b.booking_date) = @month
      ORDER BY b.booking_date DESC
    `)

  return result.recordset as BookingReportRow[]
}

export const getDailyReportDetailsService = async (date: string): Promise<BookingReportRow[]> => {
  const db = getDbPool()
  const result = await db.request()
    .input('report_date', date)
    .query(`
      SELECT
        b.booking_id,
        b.booking_date,
        b.return_date,
        b.booking_status,
        b.total_amount,
        b.user_id,
        CONCAT(u.first_name, ' ', u.last_name) as customer_name,
        u.email as customer_email,
        b.vehicle_id,
        vs.manufacturer,
        vs.model,
        v.rental_rate
      FROM Bookings b
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      WHERE CAST(b.booking_date AS DATE) = CAST(@report_date AS DATE)
      ORDER BY b.booking_date DESC
    `)

  return result.recordset as BookingReportRow[]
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

    const booking = receipt.recordset[0] || null
    const paymentRows = payments.recordset || []
    const totalPaid = paymentRows
      .filter((p: any) => p.payment_status === 'completed' || p.payment_status === 'paid')
      .reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)

    return {
      booking,
      payments: paymentRows,
      summary: {
        total_amount: Number(booking?.total_amount) || 0,
        total_paid: totalPaid,
        balance: (Number(booking?.total_amount) || 0) - totalPaid
      }
    }
  } catch (error) {
    console.error('Get receipt error:', error)
    return { booking: null, payments: [], summary: { total_amount: 0, total_paid: 0, balance: 0 } }
  }
}

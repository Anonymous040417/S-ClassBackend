import { type Context } from 'hono'
import {
  cancelBookingService,
  createNewBookingService,
  getDailyReportDetailsService,
  getDailyReportService,
  getAllBookingsService,
  getBookingByIdService,
  getMonthlyReportDetailsService,
  getUserBookingsService,
  updateBookingStatusService,
  getMonthlyReportService,
  getReceiptByBookingService
} from '../bookings/bookings.service.ts'
import { sendDueReturnRemindersService } from './returnReminder.service.ts'

export const getAllBookings = async (c: Context) => {
  try {
    const bookings = await getAllBookingsService()
    if (bookings.length === 0) {
      return c.json({ error: 'Bookings Not Found' }, 404)
    }
    return c.json(bookings, 200)
  } catch {
    return c.json({ error: "Couldn't Fetch Bookings" }, 500)
  }
}

export const getBookingById = async (c: Context) => {
  const booking_id = parseInt(c.req.param('booking_id'))
  try {
    const booking = await getBookingByIdService(booking_id)
    if (booking === null) {
      return c.json({ error: 'Invalid booking ID' }, 404)
    }
    return c.json(booking)
  } catch {
    return c.json({ error: 'Could not fetch booking' }, 500)
  }
}

export const getUserBookings = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  try {
    const bookings = await getUserBookingsService(user_id)
    if (bookings.length === 0) {
      return c.json({ error: 'No bookings found for this user' }, 404)
    }
    return c.json(bookings, 200)
  } catch {
    return c.json({ error: 'Could not fetch user bookings' }, 500)
  }
}

export const createNewBooking = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      user_id: number
      vehicle_id: number
      booking_date: string
      return_date: string
      total_amount: number
    }
    const result = await createNewBookingService(
      body.user_id,
      body.vehicle_id,
      new Date(body.booking_date),
      new Date(body.return_date),
      body.total_amount
    )

    if (!result.success) {
      return c.json({ error: result.message }, 400)
    }

    return c.json({ message: result.message, booking_id: result.booking_id }, 201)
  } catch {
    return c.json({ error: "Couldn't Create booking" }, 500)
  }
}

export const updateBookingStatus = async (c: Context) => {
  const booking_id = parseInt(c.req.param('booking_id'))
  try {
    const body = await c.req.json() as { booking_status: string }
    const result = await updateBookingStatusService(booking_id, body.booking_status)
    if (!result.success) {
      return c.json({ error: result.message }, 400)
    }
    return c.json({ message: result.message }, 200)
  } catch {
    return c.json({ error: 'Could not update booking status' }, 500)
  }
}

export const cancelBooking = async (c: Context) => {
  const booking_id = parseInt(c.req.param('booking_id'))
  try {
    const result = await cancelBookingService(booking_id)
    if (!result.success) {
      return c.json({ error: result.message }, 400)
    }
    return c.json({ message: result.message }, 200)
  } catch {
    return c.json({ error: 'Could not cancel booking' }, 500)
  }
}

export const getMonthlyReport = async (c: Context) => {
  try {
    const year = parseInt(c.req.param('year'))
    const month = parseInt(c.req.param('month'))
    const report = await getMonthlyReportService(year, month)
    return c.json(report, 200)
  } catch {
    return c.json({ error: 'Could not fetch monthly report' }, 500)
  }
}

export const getDailyReport = async (c: Context) => {
  try {
    const date = c.req.param('date')
    const report = await getDailyReportService(date)
    return c.json(report, 200)
  } catch {
    return c.json({ error: 'Could not fetch daily report' }, 500)
  }
}

const toCsv = (headers: string[], rows: Array<Array<string | number | Date>>) => {
  const esc = (value: string | number | Date) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const csvRows = [headers.map(esc).join(',')]
  for (const row of rows) csvRows.push(row.map(esc).join(','))
  return csvRows.join('\n')
}

export const downloadMonthlyReport = async (c: Context) => {
  try {
    const year = parseInt(c.req.param('year'))
    const month = parseInt(c.req.param('month'))
    const rows = await getMonthlyReportDetailsService(year, month)
    const csv = toCsv(
      ['booking_id', 'booking_date', 'return_date', 'booking_status', 'total_amount', 'customer_name', 'customer_email', 'vehicle_id', 'vehicle', 'rental_rate'],
      rows.map((r) => [
        r.booking_id,
        r.booking_date,
        r.return_date,
        r.booking_status,
        r.total_amount,
        r.customer_name,
        r.customer_email,
        r.vehicle_id,
        `${r.manufacturer} ${r.model}`,
        r.rental_rate
      ])
    )

    c.header('Content-Type', 'text/csv; charset=utf-8')
    c.header('Content-Disposition', `attachment; filename="monthly-report-${year}-${month}.csv"`)
    return c.body(csv, 200)
  } catch {
    return c.json({ error: 'Could not download monthly report' }, 500)
  }
}

export const downloadDailyReport = async (c: Context) => {
  try {
    const date = c.req.param('date')
    const rows = await getDailyReportDetailsService(date)
    const csv = toCsv(
      ['booking_id', 'booking_date', 'return_date', 'booking_status', 'total_amount', 'customer_name', 'customer_email', 'vehicle_id', 'vehicle', 'rental_rate'],
      rows.map((r) => [
        r.booking_id,
        r.booking_date,
        r.return_date,
        r.booking_status,
        r.total_amount,
        r.customer_name,
        r.customer_email,
        r.vehicle_id,
        `${r.manufacturer} ${r.model}`,
        r.rental_rate
      ])
    )

    c.header('Content-Type', 'text/csv; charset=utf-8')
    c.header('Content-Disposition', `attachment; filename="daily-report-${date}.csv"`)
    return c.body(csv, 200)
  } catch {
    return c.json({ error: 'Could not download daily report' }, 500)
  }
}

export const getReceiptByBooking = async (c: Context) => {
  try {
    const booking_id = parseInt(c.req.param('booking_id'))
    const receipt = await getReceiptByBookingService(booking_id)
    if (!receipt.booking) {
      return c.json({ error: 'Booking not found' }, 404)
    }
    return c.json(receipt, 200)
  } catch {
    return c.json({ error: 'Could not fetch receipt' }, 500)
  }
}

export const getReturnProcedure = async (c: Context) => {
  return c.json({
    title: 'Vehicle Return Procedure',
    steps: [
      'Open your booking and confirm your return date.',
      'Return the vehicle on or before due date at the selected location.',
      'Admin inspects fuel level, mileage, and damages.',
      'Admin updates booking status to returned.',
      'System sends return confirmation email and updates vehicle availability.'
    ]
  }, 200)
}

export const sendReturnReminders = async (c: Context) => {
  try {
    const body = await c.req.json().catch(() => ({})) as { days_ahead?: number }
    const summary = await sendDueReturnRemindersService(Number(body.days_ahead || 2))
    return c.json({ message: 'Return reminders processed', summary }, 200)
  } catch (error) {
    console.error('sendReturnReminders error:', error)
    return c.json({ error: 'Could not send return reminders' }, 500)
  }
}

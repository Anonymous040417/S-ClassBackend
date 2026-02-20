import { type Context } from 'hono'
import { 
  cancelBookingService, 
  createNewBookingService, 
  getAllBookingsService, 
  getBookingByIdService, 
  getUserBookingsService, 
  updateBookingStatusService,
  getMonthlyReportService,
  getReceiptByBookingService
} from '../bookings/bookings.service.ts'

export const getAllBookings = async (c: Context) => {
  try {
    const bookings = await getAllBookingsService()
    if (bookings.length === 0) {
      return c.json({ error: 'Bookings Not Found' }, 404)
    }
    return c.json( bookings, 200)
  } catch (error) {
    console.log({ error: 'Error Fetching Bookings' })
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
  } catch (error) {
    console.error('Error:', error)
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
    return c.json(bookings , 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not fetch user bookings' }, 500)
  }
}

export const createNewBooking = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      user_id: number,
      vehicle_id: number,
      booking_date: string,
      return_date: string,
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
  } catch (error) {
    console.error('Error:', error)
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
  } catch (error) {
    console.error('Error:', error)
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
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not cancel booking' }, 500)
  }
}

export const getMonthlyReport = async (c: Context) => {
  try {
    const year = parseInt(c.req.param('year'))
    const month = parseInt(c.req.param('month'))
    const report = await getMonthlyReportService(year, month)
    return c.json(report, 200)
  } catch (error) {
    console.error('Error getting monthly report:', error)
    return c.json({ error: 'Could not fetch monthly report' }, 500)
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
  } catch (error) {
    console.error('Error getting receipt:', error)
    return c.json({ error: 'Could not fetch receipt' }, 500)
  }
}
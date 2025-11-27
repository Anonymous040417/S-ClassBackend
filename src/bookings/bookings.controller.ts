import { type Context } from 'hono'
import { 
  cancelBookingService, 
  createNewBookingService, 
  getAllBookingsService, 
  getBookingByIdService, 
  getUserBookingsService, 
  updateBookingStatusService 
} from '../bookings/bookings.service.ts'

export const getAllBookings = async (c: Context) => {
  try {
    const bookings = await getAllBookingsService()
    if (bookings.length === 0) {
      return c.json({ error: 'Bookings Not Found' }, 404)
    }
    return c.json({ message: bookings }, 200)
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
    return c.json({ message: booking }, 200)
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
    return c.json({ message: bookings }, 200)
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
    const booking = await createNewBookingService(
      body.user_id,
      body.vehicle_id,
      new Date(body.booking_date),
      new Date(body.return_date),
      body.total_amount
    )
    if (booking === "Failed to Create") {
      return c.json({ error: "Failed to Create Booking" }, 400)
    }
    return c.json({ message: 'Successfully Created the Booking' }, 201)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't Create booking" }, 500)
  }
}

export const updateBookingStatus = async (c: Context) => {
  const booking_id = parseInt(c.req.param('booking_id'))
  try {
    const body = await c.req.json() as { booking_status: string }
    const booking = await updateBookingStatusService(booking_id, body.booking_status)
    if (booking === "Failed to Update") {
      return c.json({ error: 'Failed to update booking status' }, 400)
    }
    return c.json({ message: 'Booking status updated successfully' }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not update booking status' }, 500)
  }
}

export const cancelBooking = async (c: Context) => {
  const booking_id = parseInt(c.req.param('booking_id'))
  try {
    const booking = await cancelBookingService(booking_id)
    if (booking === "Failed to Cancel") {
      return c.json({ error: 'Failed to cancel booking' }, 400)
    }
    return c.json({ message: 'Booking cancelled successfully' }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not cancel booking' }, 500)
  }
}
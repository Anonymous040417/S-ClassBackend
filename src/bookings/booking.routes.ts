import { Hono } from "hono"
import { 
  cancelBooking, 
  createNewBooking, 
  getAllBookings, 
  getBookingById, 
  getUserBookings, 
  updateBookingStatus 
} from "../bookings/bookings.controller.ts"

const bookingRoutes = new Hono()

bookingRoutes.get("/bookings", getAllBookings)
bookingRoutes.get('/bookings/:booking_id', getBookingById)
bookingRoutes.get('/bookings/user/:user_id', getUserBookings)
bookingRoutes.post("/bookings", createNewBooking)
bookingRoutes.put('/bookings/:booking_id/status', updateBookingStatus)
bookingRoutes.put('/bookings/:booking_id/cancel', cancelBooking)

export default bookingRoutes
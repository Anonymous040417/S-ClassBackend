import { Hono } from "hono"
import { 
  cancelBooking, 
  createNewBooking, 
  getAllBookings, 
  getBookingById, 
  getUserBookings, 
  updateBookingStatus 
  , getMonthlyReport, getReceiptByBooking
} from "../bookings/bookings.controller.ts"

const bookingRoutes = new Hono()

bookingRoutes.get("/bookings", getAllBookings)
bookingRoutes.get('/bookings/:booking_id', getBookingById)
bookingRoutes.get('/bookings/user/:user_id', getUserBookings)
bookingRoutes.post("/bookings", createNewBooking)
bookingRoutes.put('/bookings/:booking_id/status', updateBookingStatus)
bookingRoutes.put('/bookings/:booking_id/cancel', cancelBooking)
// Reports and receipts
bookingRoutes.get('/reports/bookings/monthly/:year/:month', getMonthlyReport)
bookingRoutes.get('/bookings/:booking_id/receipt', getReceiptByBooking)

export default bookingRoutes
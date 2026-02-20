import { Hono } from 'hono'
import {
  cancelBooking,
  createNewBooking,
  downloadDailyReport,
  downloadMonthlyReport,
  getDailyReport,
  getAllBookings,
  getBookingById,
  getMonthlyReport,
  getReceiptByBooking,
  getReturnProcedure,
  sendReturnReminders,
  getUserBookings,
  updateBookingStatus
} from '../bookings/bookings.controller.ts'

const bookingRoutes = new Hono()

bookingRoutes.get('/bookings', getAllBookings)
bookingRoutes.get('/bookings/return-procedure', getReturnProcedure)
bookingRoutes.get('/bookings/:booking_id', getBookingById)
bookingRoutes.get('/bookings/user/:user_id', getUserBookings)
bookingRoutes.post('/bookings', createNewBooking)
bookingRoutes.put('/bookings/:booking_id/status', updateBookingStatus)
bookingRoutes.put('/bookings/:booking_id/cancel', cancelBooking)

bookingRoutes.get('/reports/bookings/monthly/:year/:month', getMonthlyReport)
bookingRoutes.get('/reports/bookings/daily/:date', getDailyReport)
bookingRoutes.get('/reports/bookings/monthly/:year/:month/download', downloadMonthlyReport)
bookingRoutes.get('/reports/bookings/daily/:date/download', downloadDailyReport)
bookingRoutes.get('/bookings/:booking_id/receipt', getReceiptByBooking)
bookingRoutes.post('/bookings/return-reminders/send', sendReturnReminders)

export default bookingRoutes

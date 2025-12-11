// src/routes/paymentRoutes.ts
import { Hono } from "hono"
import { 
  createNewPayment, 
  getAllPayments, 
  getPaymentById, 
  getPaymentsByBookingId, 
  getPaymentsByUserId, 
  processMpesaPayment, 
  updatePaymentStatus 
} from '../payment/payments.controller.ts'
// import { adminRoleAuth, bothRolesAuth, userRoleAuth } from "../middlewares/authMiddleware.ts"

const paymentRoutes = new Hono()

// Apply authentication middleware based on route requirements
paymentRoutes.get("payments",  getAllPayments)
paymentRoutes.get('payments/:payment_id', getPaymentById)
paymentRoutes.get('payments/booking/:booking_id', getPaymentsByBookingId)
paymentRoutes.get('payments/user/:user_id', getPaymentsByUserId)
paymentRoutes.post("payments",  createNewPayment)
paymentRoutes.post("payments/mpesa",  processMpesaPayment)
paymentRoutes.put('payments/:payment_id/status', updatePaymentStatus)

export default paymentRoutes
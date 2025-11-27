import { Hono } from "hono"
import { 
  createNewPayment, 
  getAllPayments, 
  getPaymentById, 
  getPaymentsByBookingId, 
  processMpesaPayment, 
  updatePaymentStatus 
} from "../payment/payments.controller.ts"
import { adminRoleAuth, bothRolesAuth } from "src/middlewares/authMiddleware.ts"


const paymentRoutes = new Hono()

paymentRoutes.get("payments",  getAllPayments)
paymentRoutes.get('payments/:payment_id', bothRolesAuth, getPaymentById)
paymentRoutes.get('payments/booking/:booking_id', bothRolesAuth, getPaymentsByBookingId)
paymentRoutes.post("payments", bothRolesAuth, createNewPayment)
paymentRoutes.post("payments/mpesa", bothRolesAuth, processMpesaPayment)
paymentRoutes.put('payments/:payment_id/status', adminRoleAuth, updatePaymentStatus)

export default paymentRoutes
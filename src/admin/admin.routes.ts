import { Hono } from "hono"
import { 
  getAllBookingsAdmin, 
  getAllSupportTicketsAdmin, 
  getAllUsersAdmin, 
  getAllVehiclesAdmin, 
  getAnalytics, 
  getDashboardStats, 
  updateBookingStatusAdmin, 
  updateSupportTicketStatus, 
  updateUserRole,
  deleteUserAdmin,
  deleteVehicleAdmin
} from "../admin/admin.controller.ts"
import {adminRoleAuth } from "../middlewares/authMiddleware.ts"

const adminRoutes = new Hono()

// All admin routes require authentication and admin role
adminRoutes.use('*',  adminRoleAuth)

// Dashboard
adminRoutes.get("/dashboard/stats", getDashboardStats)
adminRoutes.get("/dashboard/analytics", getAnalytics)

// User Management
adminRoutes.get("/users", getAllUsersAdmin)
adminRoutes.put("/users/:user_id/role", updateUserRole)
adminRoutes.delete("/users/:user_id", deleteUserAdmin)

// Vehicle Management
adminRoutes.get("/vehicles", getAllVehiclesAdmin)
adminRoutes.delete("/vehicles/:vehicle_id", deleteVehicleAdmin)

// Booking Management
adminRoutes.get("/bookings", getAllBookingsAdmin)
adminRoutes.put("/bookings/:booking_id/status", updateBookingStatusAdmin)

// Support Management
adminRoutes.get("/support/tickets", getAllSupportTicketsAdmin)
adminRoutes.put("/support/tickets/:ticket_id/status", updateSupportTicketStatus)

export default adminRoutes
import { type Context } from 'hono'
import { 
  getAllUsersAdminService, 
  getAnalyticsService, 
  getDashboardStatsService, 
  updateUserRoleService,
  deleteUserAdminService
} from '../admin/admin.service.ts'
import { getAllVehiclesService, deleteVehicleService } from '../vehicles/vehicle.service.ts'
import { getAllBookingsService, updateBookingStatusService } from '../bookings/bookings.service.ts'
import { getAllSupportTicketsService, updateSupportTicketStatusService } from '../support/support.service.ts'
import { sendDueReturnRemindersService } from '../bookings/returnReminder.service.ts'
export const getDashboardStats = async (c: Context) => {
  try {
    const stats = await getDashboardStatsService()
    return c.json({ message: stats }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't fetch dashboard stats" }, 500)
  }
}

export const getAnalytics = async (c: Context) => {
  try {
    const analytics = await getAnalyticsService()
    return c.json({ message: analytics }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't fetch analytics" }, 500)
  }
}

export const getAllUsersAdmin = async (c: Context) => {
  try {
    const users = await getAllUsersAdminService()
    if (users.length === 0) {
      return c.json({ error: 'Users Not Found' }, 404)
    }
    return c.json({ message: users }, 200)
  } catch (error) {
    console.log({ error: 'Error Fetching Users' })
    return c.json({ error: "Couldn't Fetch Users" }, 500)
  }
}

export const updateUserRole = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  try {
    const body = await c.req.json() as { role: string }
    const result = await updateUserRoleService(user_id, body.role)
    if (result === "Failed to Update") {
      return c.json({ error: 'Failed to update user role' }, 400)
    }
    return c.json({ message: 'User role updated successfully' }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not update user role' }, 500)
  }
}

export const deleteUserAdmin = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  try {
    const user = await deleteUserAdminService(user_id)
    if (user === "Failed to delete user") {
      return c.json({ error: 'Failed to delete user' }, 400)
    }
    return c.json({ message: 'User deleted successfully' }, 200)
  } catch (error) {
    console.error('Error deleting user:', error)
    return c.json({ error: 'Failed to delete user' }, 500)
  }
}

export const getAllVehiclesAdmin = async (c: Context) => {
  try {
    const vehicles = await getAllVehiclesService()
    if (vehicles.length === 0) {
      return c.json({ error: 'Vehicles Not Found' }, 404)
    }
    return c.json({ message: vehicles }, 200)
  } catch (error) {
    console.log({ error: 'Error Fetching Vehicles' })
    return c.json({ error: "Couldn't Fetch Vehicles" }, 500)
  }
}

export const deleteVehicleAdmin = async (c: Context) => {
  const vehicle_id = parseInt(c.req.param('vehicle_id'))
  try {
    const vehicle = await deleteVehicleService(vehicle_id)
    if (vehicle === "Failed to delete vehicle") {
      return c.json({ error: 'Failed to delete vehicle' }, 400)
    }
    return c.json({ message: 'Vehicle deleted successfully' }, 200)
  } catch (error) {
    console.error('Error deleting vehicle:', error)
    return c.json({ error: 'Failed to delete vehicle' }, 500)
  }
}

export const getAllBookingsAdmin = async (c: Context) => {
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

export const updateBookingStatusAdmin = async (c: Context) => {
  const booking_id = parseInt(c.req.param('booking_id'))
  try {
    const body = await c.req.json() as { booking_status: string }
    const result = await updateBookingStatusService(booking_id, body.booking_status)
    if (!result.success) {
      return c.json({ error: result.message }, 400)
    }
    return c.json({ message: 'Booking status updated successfully' }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not update booking status' }, 500)
  }
}

export const getAllSupportTicketsAdmin = async (c: Context) => {
  try {
    const tickets = await getAllSupportTicketsService()
    if (tickets.length === 0) {
      return c.json({ error: 'Support Tickets Not Found' }, 404)
    }
    return c.json({ message: tickets }, 200)
  } catch (error) {
    console.log({ error: 'Error Fetching Support Tickets' })
    return c.json({ error: "Couldn't Fetch Support Tickets" }, 500)
  }
}

export const updateSupportTicketStatus = async (c: Context) => {
  const ticket_id = parseInt(c.req.param('ticket_id'))
  try {
    const body = await c.req.json() as { status: string }
    const ticket = await updateSupportTicketStatusService(ticket_id, body.status)
    if (ticket === "Failed to Update") {
      return c.json({ error: 'Failed to update support ticket status' }, 400)
    }
    return c.json({ message: 'Support ticket status updated successfully' }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not update support ticket status' }, 500)
  }
}

export const sendReturnRemindersAdmin = async (c: Context) => {
  try {
    const body = await c.req.json().catch(() => ({})) as { days_ahead?: number }
    const summary = await sendDueReturnRemindersService(Number(body.days_ahead || 2))
    return c.json({ message: 'Return reminders sent', summary }, 200)
  } catch (error) {
    console.error('Error sending return reminders:', error)
    return c.json({ error: 'Could not send return reminders' }, 500)
  }
}

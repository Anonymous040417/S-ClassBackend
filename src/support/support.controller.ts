import { type Context } from 'hono'
import { 
  createNewSupportTicketService, 
  deleteSupportTicketService, 
  getAllSupportTicketsService, 
  getSupportTicketByIdService, 
  getUserSupportTicketsService, 
  updateSupportTicketStatusService 
} from '../support/support.service.ts'

export const getAllSupportTickets = async (c: Context) => {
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

export const getSupportTicketById = async (c: Context) => {
  const ticket_id = parseInt(c.req.param('ticket_id'))
  try {
    const ticket = await getSupportTicketByIdService(ticket_id)
    if (ticket === null) {
      return c.json({ error: 'Invalid ticket ID' }, 404)
    }
    return c.json({ message: ticket }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not fetch support ticket' }, 500)
  }
}

export const getUserSupportTickets = async (c: Context) => {
  const user_id = parseInt(c.req.param('user_id'))
  try {
    const tickets = await getUserSupportTicketsService(user_id)
    if (tickets.length === 0) {
      return c.json({ error: 'No support tickets found for this user' }, 404)
    }
    return c.json({ message: tickets }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not fetch user support tickets' }, 500)
  }
}

export const createNewSupportTicket = async (c: Context) => {
  try {
    const user = c.get('user')
    const body = await c.req.json() as {
      subject: string,
      description: string
    }
    const ticket = await createNewSupportTicketService(
      user.user_id,
      body.subject,
      body.description
    )
    if (ticket === "Failed to Create") {
      return c.json({ error: "Failed to Create Support Ticket" }, 400)
    }
    return c.json({ message: 'Successfully Created the Support Ticket' }, 201)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't Create support ticket" }, 500)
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

export const deleteSupportTicket = async (c: Context) => {
  const ticket_id = parseInt(c.req.param('ticket_id'))
  try {
    const check = await getSupportTicketByIdService(ticket_id)
    if (check === null) {
      return c.json({ error: 'Support ticket not found' }, 404)
    }
    const ticket = await deleteSupportTicketService(ticket_id)
    if (ticket === "Failed to delete support ticket") {
      return c.json({ error: 'Failed to delete support ticket' }, 400)
    }
    return c.json({ message: 'Support ticket deleted successfully' }, 200)
  } catch (error) {
    console.error('Error deleting support ticket:', error)
    return c.json({ error: 'Failed to delete support ticket' }, 500)
  }
}
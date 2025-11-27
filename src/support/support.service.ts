import { getDbPool } from "../database/db.config.ts"

export interface SupportTicket {
  ticket_id: number
  user_id: number
  subject: string
  description: string
  status: string
  created_at: Date
  updated_at: Date
}

// Get All Support Tickets
export const getAllSupportTicketsService = async (): Promise<any[]> => {
  const db = getDbPool()
  const tickets = await db.request()
    .query(`
      SELECT st.*, u.first_name, u.last_name, u.email 
      FROM SupportTickets st
      INNER JOIN Users u ON st.user_id = u.user_id
      ORDER BY st.created_at DESC
    `)
  return tickets.recordset
}

// Get Support Ticket by ID
export const getSupportTicketByIdService = async (ticket_id: number): Promise<any | null> => {
  const db = getDbPool()
  const ticket = await db.request()
    .input('ticket_id', ticket_id)
    .query(`
      SELECT st.*, u.first_name, u.last_name, u.email 
      FROM SupportTickets st
      INNER JOIN Users u ON st.user_id = u.user_id
      WHERE st.ticket_id = @ticket_id
    `)
  return ticket.recordset[0] || null
}

// Get User Support Tickets
export const getUserSupportTicketsService = async (user_id: number): Promise<any[]> => {
  const db = getDbPool()
  const tickets = await db.request()
    .input('user_id', user_id)
    .query('SELECT * FROM SupportTickets WHERE user_id = @user_id ORDER BY created_at DESC')
  return tickets.recordset
}

// Create New Support Ticket
export const createNewSupportTicketService = async (
  user_id: number,
  subject: string,
  description: string
): Promise<string> => {
  const db = getDbPool()
  const ticket = await db.request()
    .input('user_id', user_id)
    .input('subject', subject)
    .input('description', description)
    .query('INSERT INTO SupportTickets (user_id, subject, description) VALUES (@user_id, @subject, @description)')
  return ticket.rowsAffected[0] === 1 ? 'Successfully Created' : 'Failed to Create'
}

// Update Support Ticket Status
export const updateSupportTicketStatusService = async (
  ticket_id: number,
  status: string
): Promise<string> => {
  const db = getDbPool()
  const ticket = await db.request()
    .input('ticket_id', ticket_id)
    .input('status', status)
    .query('UPDATE SupportTickets SET status = @status, updated_at = GETDATE() WHERE ticket_id = @ticket_id')
  return ticket.rowsAffected[0] === 1 ? 'Successfully Updated' : 'Failed to Update'
}

// Delete Support Ticket
export const deleteSupportTicketService = async (ticket_id: number): Promise<string> => {
  const db = getDbPool()
  const ticket = await db.request()
    .input('ticket_id', ticket_id)
    .query('DELETE FROM SupportTickets WHERE ticket_id = @ticket_id')
  return ticket.rowsAffected[0] === 1 ? 'Support ticket deleted successfully' : 'Failed to delete support ticket'
}
import { Hono } from "hono"
import { 
  createNewSupportTicket, 
  deleteSupportTicket, 
  getAllSupportTickets, 
  getSupportTicketById, 
  getUserSupportTickets, 
  updateSupportTicketStatus 
} from "../support/support.controller.ts"


const supportRoutes = new Hono()

supportRoutes.post("/tickets", createNewSupportTicket)
supportRoutes.get("/tickets/user/:user_id",getUserSupportTickets)
supportRoutes.get("/tickets/:ticket_id", getSupportTicketById)
supportRoutes.get("/tickets",  getAllSupportTickets)
supportRoutes.put("/tickets/:ticket_id/status", updateSupportTicketStatus)
supportRoutes.delete("/tickets/:ticket_id",  deleteSupportTicket)

export default supportRoutes

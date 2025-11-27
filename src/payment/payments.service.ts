import { getDbPool } from "../database/db.config.ts"

export interface Payment {
  payment_id: number
  booking_id: number
  amount: number
  payment_status: string
  payment_date: Date
  payment_method: string
  transaction_id: string
  created_at: Date
  updated_at: Date
}

// Get All Payments
export const getAllPaymentsService = async (): Promise<Payment[]> => {
  const db = getDbPool()
  const payments = await db.request()
    .query('SELECT * FROM Payments')
  return payments.recordset
}

// Get Payment by ID
export const getPaymentByIdService = async (payment_id: number): Promise<Payment | null> => {
  const db = getDbPool()
  const payment = await db.request()
    .input('payment_id', payment_id)
    .query('SELECT * FROM Payments WHERE payment_id = @payment_id')
  return payment.recordset[0] || null
}

// Get Payments by Booking ID
export const getPaymentsByBookingIdService = async (booking_id: number): Promise<Payment[]> => {
  const db = getDbPool()
  const payments = await db.request()
    .input('booking_id', booking_id)
    .query('SELECT * FROM Payments WHERE booking_id = @booking_id')
  return payments.recordset
}

// Create New Payment
export const createNewPaymentService = async (
  booking_id: number,
  amount: number,
  payment_method: string,
  transaction_id: string
): Promise<string> => {
  const db = getDbPool()
  const payment = await db.request()
    .input('booking_id', booking_id)
    .input('amount', amount)
    .input('payment_method', payment_method)
    .input('transaction_id', transaction_id)
    .query('INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_date) VALUES (@booking_id, @amount, @payment_method, @transaction_id, GETDATE())')
  return payment.rowsAffected[0] === 1 ? 'Successfully Created' : 'Failed to Create'
}

// Update Payment Status
export const updatePaymentStatusService = async (
  payment_id: number,
  payment_status: string
): Promise<string> => {
  const db = getDbPool()
  const payment = await db.request()
    .input('payment_id', payment_id)
    .input('payment_status', payment_status)
    .query('UPDATE Payments SET payment_status = @payment_status, updated_at = GETDATE() WHERE payment_id = @payment_id')
  return payment.rowsAffected[0] === 1 ? 'Successfully Updated' : 'Failed to Update'
}

// Process M-Pesa Payment
export const processMpesaPaymentService = async (
  booking_id: number,
  amount: number,
  phone_number: string
): Promise<string> => {
  const db = getDbPool()
  
  // Simulate M-Pesa payment processing
  const transaction_id = `MPE${Date.now()}${Math.random().toString(36).substr(2, 9)}`
  
  const payment = await db.request()
    .input('booking_id', booking_id)
    .input('amount', amount)
    .input('payment_method', 'mpesa')
    .input('transaction_id', transaction_id)
    .query('INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status, payment_date) VALUES (@booking_id, @amount, @payment_method, @transaction_id, \'completed\', GETDATE())')
  
  return payment.rowsAffected[0] === 1 ? transaction_id : 'Failed to process payment'
}
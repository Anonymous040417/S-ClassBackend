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
): Promise<{ success: boolean; message: string; payment_id?: number }> => {
  const db = getDbPool()
  try {
    const result = await db.request()
      .input('booking_id', booking_id)
      .input('amount', amount)
      .input('payment_method', payment_method)
      .input('transaction_id', transaction_id)
      .input('payment_status', 'pending')
      .query(`
        INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_date, payment_status)
        OUTPUT INSERTED.payment_id
        VALUES (@booking_id, @amount, @payment_method, @transaction_id, GETDATE(), @payment_status)
      `)

    if (result.recordset.length > 0) {
      try {
        await db.request()
          .input('booking_id', booking_id)
          .query("UPDATE Bookings SET booking_status = 'confirmed', updated_at = GETDATE() WHERE booking_id = @booking_id")
      } catch (err) {
        console.error('Error updating booking status after payment:', err)
      }

      return { success: true, message: 'Successfully Created', payment_id: result.recordset[0].payment_id }
    }

    return { success: false, message: 'Failed to Create' }
  } catch (error: any) {
    console.error('Create payment error:', error)
    return { success: false, message: error.message || 'Failed to Create' }
  }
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
  
  try {
    const result = await db.request()
      .input('booking_id', booking_id)
      .input('amount', amount)
      .input('payment_method', 'mpesa')
      .input('transaction_id', transaction_id)
      .input('payment_status', 'completed')
      .query(`
        INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status, payment_date)
        OUTPUT INSERTED.payment_id
        VALUES (@booking_id, @amount, @payment_method, @transaction_id, @payment_status, GETDATE())
      `)

    if (result.recordset.length > 0) {
      try {
        await db.request()
          .input('booking_id', booking_id)
          .query("UPDATE Bookings SET booking_status = 'confirmed', updated_at = GETDATE() WHERE booking_id = @booking_id")
      } catch (err) {
        console.error('Error updating booking status after mpesa payment:', err)
      }
      return transaction_id
    }

    return 'Failed to process payment'
  } catch (error: any) {
    console.error('M-Pesa payment error:', error)
    return 'Failed to process payment'
  }
}
// Get Payments by User ID
export const getPaymentsByUserIdService = async (user_id: number): Promise<any[]> => {
  const db = getDbPool()
  
  try {
    // Join Payments with Bookings and Users to get payments by user_id
    const payments = await db.request()
      .input('user_id', user_id)
      .query(`
        SELECT 
          p.payment_id,
          p.booking_id,
          p.amount,
          p.payment_status,
          p.payment_date,
          p.payment_method,
          p.transaction_id,
          p.created_at,
          p.updated_at,
          b.user_id,
          u.first_name,
          u.last_name,
          u.email
        FROM Payments p
        INNER JOIN Bookings b ON p.booking_id = b.booking_id
        INNER JOIN Users u ON b.user_id = u.user_id
        LEFT JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
        WHERE b.user_id = @user_id
        ORDER BY p.payment_date DESC, p.created_at DESC
      `)
    
    return payments.recordset
    
  } catch (error) {
    console.error('Error fetching payments by user ID:', error)
    throw new Error('Failed to fetch payments for user')
  }
}


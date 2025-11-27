import { type Context } from 'hono'
import { 
  createNewPaymentService, 
  getAllPaymentsService, 
  getPaymentByIdService, 
  getPaymentsByBookingIdService, 
  processMpesaPaymentService, 
  updatePaymentStatusService 
} from '../payment/payments.service.ts'

export const getAllPayments = async (c: Context) => {
  try {
    const payments = await getAllPaymentsService()
    if (payments.length === 0) {
      return c.json({ error: 'Payments Not Found' }, 404)
    }
    return c.json({ message: payments }, 200)
  } catch (error) {
    console.log({ error: 'Error Fetching Payments' })
    return c.json({ error: "Couldn't Fetch Payments" }, 500)
  }
}

export const getPaymentById = async (c: Context) => {
  const payment_id = parseInt(c.req.param('payment_id'))
  try {
    const payment = await getPaymentByIdService(payment_id)
    if (payment === null) {
      return c.json({ error: 'Invalid payment ID' }, 404)
    }
    return c.json({ message: payment }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not fetch payment' }, 500)
  }
}

export const getPaymentsByBookingId = async (c: Context) => {
  const booking_id = parseInt(c.req.param('booking_id'))
  try {
    const payments = await getPaymentsByBookingIdService(booking_id)
    if (payments.length === 0) {
      return c.json({ error: 'No payments found for this booking' }, 404)
    }
    return c.json({ message: payments }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not fetch payments' }, 500)
  }
}

export const createNewPayment = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      booking_id: number,
      amount: number,
      payment_method: string,
      transaction_id: string
    }
    const payment = await createNewPaymentService(
      body.booking_id,
      body.amount,
      body.payment_method,
      body.transaction_id
    )
    if (payment === "Failed to Create") {
      return c.json({ error: "Failed to Create Payment" }, 400)
    }
    return c.json({ message: 'Successfully Created the Payment' }, 201)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't Create payment" }, 500)
  }
}

export const updatePaymentStatus = async (c: Context) => {
  const payment_id = parseInt(c.req.param('payment_id'))
  try {
    const body = await c.req.json() as { payment_status: string }
    const payment = await updatePaymentStatusService(payment_id, body.payment_status)
    if (payment === "Failed to Update") {
      return c.json({ error: 'Failed to update payment status' }, 400)
    }
    return c.json({ message: 'Payment status updated successfully' }, 200)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: 'Could not update payment status' }, 500)
  }
}

export const processMpesaPayment = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      booking_id: number,
      amount: number,
      phone_number: string
    }
    const transaction_id = await processMpesaPaymentService(
      body.booking_id,
      body.amount,
      body.phone_number
    )
    if (transaction_id === "Failed to process payment") {
      return c.json({ error: "Failed to process M-Pesa payment" }, 400)
    }
    return c.json({ 
      message: 'M-Pesa payment processed successfully',
      transaction_id 
    }, 201)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't process M-Pesa payment" }, 500)
  }
}
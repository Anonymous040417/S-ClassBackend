import { type Context } from 'hono'
import {
  createNewPaymentService,
  getAllPaymentsService,
  getPaymentByIdService,
  getPaymentsByBookingIdService,
  processMpesaPaymentService,
  processMpesaCallbackService,
  updatePaymentStatusService,
  getPaymentsByUserIdService,
  initializePaystackPaymentService,
  verifyPaystackPaymentService

} from '../payment/payments.service.ts'

export const getAllPayments = async (c: Context) => {
  try {
    const payments = await getAllPaymentsService()
    if (payments.length === 0) {
      return c.json({ error: 'Payments Not Found' }, 404)
    }
    return c.json(payments, 200)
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
    return c.json(payment, 200)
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
    return c.json(payments, 200)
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
      transaction_id?: string,
      transaction_reference?: string,
      payment_status?: string
    }
    const transactionId = body.transaction_id || body.transaction_reference || `PAY-${Date.now()}`
    const result = await createNewPaymentService(
      body.booking_id,
      body.amount,
      body.payment_method,
      transactionId,
      body.payment_status || 'pending'
    )
    if (!result.success) {
      return c.json({ error: result.message }, 400)
    }
    return c.json({ message: result.message, payment_id: result.payment_id, booking_id: body.booking_id, transaction_id: transactionId }, 201)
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
    if (payment === 'Failed to Update') {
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
    const mpesaResult = await processMpesaPaymentService(
      body.booking_id,
      body.amount,
      body.phone_number
    )
    if (!mpesaResult.success) {
      return c.json({ error: mpesaResult.message || 'Failed to process M-Pesa payment' }, 400)
    }
    return c.json({
      message: mpesaResult.message,
      transaction_id: mpesaResult.transaction_id,
      checkout_request_id: mpesaResult.checkout_request_id,
      merchant_request_id: mpesaResult.merchant_request_id,
      booking_id: body.booking_id,
      status: 'pending'
    }, 201)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't process M-Pesa payment" }, 500)
  }
}

export const mpesaCallback = async (c: Context) => {
  try {
    const body = await c.req.json()
    const result = await processMpesaCallbackService(body)
    return c.json({ success: result.success, message: result.message }, 200)
  } catch (error) {
    console.error('M-Pesa callback error:', error)
    return c.json({ success: false, message: 'Failed to process M-Pesa callback' }, 200)
  }
}

export const initializePaystackPayment = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      email: string
      amount: number
      booking_id: number
      currency?: string
      callback_url?: string
      reference?: string
      metadata?: Record<string, unknown>
    }

    const result = await initializePaystackPaymentService(body)
    if (!result.success) {
      return c.json({ error: result.message }, 400)
    }

    return c.json(result, 200)
  } catch (error) {
    console.error('Error initializing Paystack payment:', error)
    return c.json({ error: 'Could not initialize Paystack payment' }, 500)
  }
}

export const verifyPaystackPayment = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      reference: string
      booking_id?: number
    }

    const result = await verifyPaystackPaymentService(body.reference, body.booking_id)
    if (!result.success) {
      return c.json({ error: result.message, status: result.status, reference: result.reference }, 400)
    }

    return c.json(result, 200)
  } catch (error) {
    console.error('Error verifying Paystack payment:', error)
    return c.json({ error: 'Could not verify Paystack payment' }, 500)
  }
}

// src/controllers/payment.controller.ts

// Get payments by user ID
export const getPaymentsByUserId = async (c: Context) => {
  try {
    const user_id = parseInt(c.req.param('user_id'))
    const userId = user_id
    if (isNaN(userId) || userId <= 0) {
      return c.json({
        success: false,
        error: 'Invalid user ID',
        message: 'Please provide a valid user ID'
      }, 400)
    }

    // Get payments for the user
    const payments = await getPaymentsByUserIdService(userId)

    // Return success response
    return c.json({
      success: true,
      message: payments.length === 0 ? 'No payments found for this user' : 'Payments retrieved successfully',
      data: payments,
      count: payments.length,
      timestamp: new Date().toISOString()
    }, 200)
  } catch (error: any) {
    console.error('Error fetching payments by user ID:', error)
    return c.json({ success: false, error: 'Internal server error' }, 500)
  }

}

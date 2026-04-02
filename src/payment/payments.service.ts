import { getDbPool } from "../database/db.config.ts"
import { updateBookingStatusService } from '../bookings/bookings.service.ts'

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

type MpesaPushResult = {
  success: boolean
  message: string
  transaction_id?: string
  checkout_request_id?: string
  merchant_request_id?: string
}

type PaystackInitializePayload = {
  email: string
  amount: number
  booking_id: number
  currency?: string
  reference?: string
  callback_url?: string
  metadata?: Record<string, unknown>
}

type PaystackInitializeResult = {
  success: boolean
  message: string
  access_code?: string
  reference?: string
  public_key?: string
}

type PaystackVerifyResult = {
  success: boolean
  message: string
  reference?: string
  payment_id?: number
  status?: string
}

const getPaystackSecretKey = () => process.env.PAYSTACK_SECRET_KEY || ''
const getPaystackPublicKey = () => process.env.PAYSTACK_PUBLIC_KEY || ''
const isPlaceholderKey = (key: string) =>
  key.includes('replace_with_your_real') || key.includes('your_real_secret_key')

const normalizeMethod = (method: string): 'mpesa' | 'card' | 'cash' => {
  const value = (method || '').toLowerCase()
  if (value.includes('mobile') || value.includes('mpesa')) return 'mpesa'
  if (value.includes('card') || value.includes('bank')) return 'card'
  return 'cash'
}

const markBookingAsConfirmed = async (booking_id: number) => {
  await updateBookingStatusService(booking_id, 'confirmed')
}

const findPaymentByReference = async (reference: string): Promise<Payment | null> => {
  const db = getDbPool()
  const result = await db.request()
    .input('transaction_id', reference)
    .query('SELECT TOP 1 * FROM Payments WHERE transaction_id = @transaction_id ORDER BY payment_id DESC')
  return result.recordset[0] || null
}

const getMpesaBaseUrl = () => {
  const env = (process.env.MPESA_ENV || 'sandbox').toLowerCase()
  return env === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke'
}

const normalizeKenyanPhone = (phone: string) => {
  let cleaned = String(phone || '').replace(/\D/g, '')
  if (cleaned.startsWith('0')) cleaned = `254${cleaned.slice(1)}`
  if (cleaned.length === 9) cleaned = `254${cleaned}`
  return cleaned
}

const generateMpesaTimestamp = () => {
  const date = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

const getMpesaAccessToken = async () => {
  const consumerKey = process.env.MPESA_CONSUMER_KEY || ''
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET || ''
  const baseUrl = getMpesaBaseUrl()

  if (!consumerKey || !consumerSecret) {
    throw new Error('MPESA_CONSUMER_KEY/MPESA_CONSUMER_SECRET not configured')
  }

  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64')
  const tokenRes = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${auth}`
    }
  })

  const tokenJson: any = await tokenRes.json()
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error(tokenJson?.errorMessage || tokenJson?.error_description || 'Failed to get M-Pesa access token')
  }

  return tokenJson.access_token as string
}

// Get All Payments
export const getAllPaymentsService = async (): Promise<Payment[]> => {
  const db = getDbPool()
  const payments = await db.request().query('SELECT * FROM Payments ORDER BY created_at DESC')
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
    .query('SELECT * FROM Payments WHERE booking_id = @booking_id ORDER BY created_at DESC')
  return payments.recordset
}

// Create New Payment
export const createNewPaymentService = async (
  booking_id: number,
  amount: number,
  payment_method: string,
  transaction_id: string,
  payment_status: string = 'pending'
): Promise<{ success: boolean; message: string; payment_id?: number }> => {
  const db = getDbPool()
  try {
    const normalizedStatus = String(payment_status || 'pending').toLowerCase()
    const result = await db.request()
      .input('booking_id', booking_id)
      .input('amount', amount)
      .input('payment_method', payment_method)
      .input('transaction_id', transaction_id)
      .input('payment_status', normalizedStatus)
      .query(`
        INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_date, payment_status)
        OUTPUT INSERTED.payment_id
        VALUES (@booking_id, @amount, @payment_method, @transaction_id, GETDATE(), @payment_status)
      `)

    if (result.recordset.length > 0) {
      if (normalizedStatus === 'completed' || normalizedStatus === 'paid') {
        try {
          await markBookingAsConfirmed(booking_id)
        } catch (err) {
          console.error('Error updating booking status after payment:', err)
        }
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
): Promise<MpesaPushResult> => {
  const db = getDbPool()
  const shortcode = process.env.MPESA_SHORTCODE || ''
  const passkey = process.env.MPESA_PASSKEY || ''
  const callbackUrl = process.env.MPESA_CALLBACK_URL || ''
  const normalizedPhone = normalizeKenyanPhone(phone_number)
  const numericAmount = Math.round(Number(amount || 0))

  try {
    if (!shortcode || !passkey || !callbackUrl) {
      return {
        success: false,
        message: 'M-Pesa STK is not configured. Set MPESA_SHORTCODE, MPESA_PASSKEY and MPESA_CALLBACK_URL.'
      }
    }

    if (!/^254[17]\d{8}$/.test(normalizedPhone)) {
      return { success: false, message: 'Invalid Kenyan phone number format' }
    }

    if (!booking_id || numericAmount <= 0) {
      return { success: false, message: 'Invalid payment request data' }
    }

    const timestamp = generateMpesaTimestamp()
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64')
    const accessToken = await getMpesaAccessToken()
    const baseUrl = getMpesaBaseUrl()

    const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: numericAmount,
        PartyA: normalizedPhone,
        PartyB: shortcode,
        PhoneNumber: normalizedPhone,
        CallBackURL: callbackUrl,
        AccountReference: `BOOKING-${booking_id}`,
        TransactionDesc: `S-Class Booking ${booking_id}`
      })
    })

    const stkJson: any = await stkRes.json()
    if (!stkRes.ok || stkJson?.ResponseCode !== '0' || !stkJson?.CheckoutRequestID) {
      return {
        success: false,
        message: stkJson?.errorMessage || stkJson?.ResponseDescription || 'Failed to initiate STK push'
      }
    }

    const checkoutRequestId = stkJson.CheckoutRequestID as string
    const merchantRequestId = stkJson.MerchantRequestID as string

    const result = await db.request()
      .input('booking_id', booking_id)
      .input('amount', numericAmount)
      .input('payment_method', 'mpesa')
      .input('transaction_id', checkoutRequestId)
      .input('payment_status', 'pending')
      .query(`
        INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status, payment_date)
        OUTPUT INSERTED.payment_id
        VALUES (@booking_id, @amount, @payment_method, @transaction_id, @payment_status, GETDATE())
      `)

    if (result.recordset.length > 0) {
      return {
        success: true,
        message: stkJson?.CustomerMessage || 'STK push sent. Please complete payment on your phone.',
        transaction_id: checkoutRequestId,
        checkout_request_id: checkoutRequestId,
        merchant_request_id: merchantRequestId
      }
    }

    return { success: false, message: 'Failed to create pending payment record' }
  } catch (error: any) {
    console.error('M-Pesa payment error:', error)
    return { success: false, message: error?.message || 'Failed to process M-Pesa payment' }
  }
}

export const processMpesaCallbackService = async (payload: any): Promise<{ success: boolean; message: string }> => {
  const callback = payload?.Body?.stkCallback
  if (!callback?.CheckoutRequestID) {
    return { success: false, message: 'Invalid callback payload' }
  }

  const checkoutRequestId = String(callback.CheckoutRequestID)
  const resultCode = Number(callback.ResultCode)
  const items = Array.isArray(callback?.CallbackMetadata?.Item) ? callback.CallbackMetadata.Item : []

  const pickItem = (name: string) => items.find((x: any) => x?.Name === name)?.Value
  const receipt = pickItem('MpesaReceiptNumber')
  const amount = Number(pickItem('Amount') || 0)

  const db = getDbPool()
  const existing = await findPaymentByReference(checkoutRequestId)
  if (!existing) {
    return { success: false, message: 'Payment record not found for callback' }
  }

  if (resultCode === 0) {
    await db.request()
      .input('payment_id', existing.payment_id)
      .input('amount', amount > 0 ? amount : existing.amount)
      .input('receipt', String(receipt || existing.transaction_id))
      .query(`
        UPDATE Payments
        SET payment_status = 'completed',
            amount = @amount,
            transaction_id = @receipt,
            updated_at = GETDATE(),
            payment_date = GETDATE()
        WHERE payment_id = @payment_id
      `)

    try {
      await markBookingAsConfirmed(existing.booking_id)
    } catch (err) {
      console.error('Failed to confirm booking after M-Pesa callback:', err)
    }

    return { success: true, message: 'M-Pesa payment confirmed' }
  }

  await db.request()
    .input('payment_id', existing.payment_id)
    .query(`
      UPDATE Payments
      SET payment_status = 'failed',
          updated_at = GETDATE()
      WHERE payment_id = @payment_id
    `)

  return { success: false, message: callback?.ResultDesc || 'M-Pesa payment failed' }
}

export const initializePaystackPaymentService = async (
  payload: PaystackInitializePayload
): Promise<PaystackInitializeResult> => {
  const secretKey = getPaystackSecretKey()
  if (!secretKey || isPlaceholderKey(secretKey)) {
    return { success: false, message: 'PAYSTACK_SECRET_KEY is not configured on the server' }
  }

  const reference = payload.reference || `PSTK-${payload.booking_id}-${Date.now()}`
  const normalizedAmount = Number(payload.amount || 0)

  const bookingId = Number(payload.booking_id)
  if (!payload.email || !bookingId || normalizedAmount <= 0) {
    return { success: false, message: 'Missing required payment details' }
  }

  const db = getDbPool()

  try {
    const existing = await findPaymentByReference(reference)
    if (!existing) {
      await db.request()
        .input('booking_id', bookingId)
        .input('amount', normalizedAmount)
        .input('payment_method', 'card')
        .input('transaction_id', reference)
        .input('payment_status', 'pending')
        .query(`
          INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status, payment_date)
          VALUES (@booking_id, @amount, @payment_method, @transaction_id, @payment_status, GETDATE())
        `)
    }

    const initResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: payload.email,
        amount: Math.round(normalizedAmount * 100),
        currency: payload.currency || 'KES',
        reference,
        callback_url: payload.callback_url,
        metadata: {
          booking_id: bookingId,
          ...(payload.metadata || {})
        }
      })
    })

    const initJson: any = await initResponse.json()

    if (!initResponse.ok || !initJson?.status) {
      console.error('Paystack initialize failed:', {
        httpStatus: initResponse.status,
        response: initJson
      })
      return {
        success: false,
        message: initJson?.message || `Failed to initialize Paystack transaction (HTTP ${initResponse.status})`
      }
    }

    return {
      success: true,
      message: 'Paystack transaction initialized',
      access_code: initJson.data?.access_code,
      reference: initJson.data?.reference,
      public_key: getPaystackPublicKey()
    }
  } catch (error: any) {
    console.error('Paystack initialize error:', error)
    return { success: false, message: error?.message || 'Failed to initialize Paystack payment' }
  }
}

export const verifyPaystackPaymentService = async (
  reference: string,
  booking_id?: number
): Promise<PaystackVerifyResult> => {
  const secretKey = getPaystackSecretKey()
  if (!secretKey) {
    return { success: false, message: 'PAYSTACK_SECRET_KEY is not configured on the server' }
  }

  if (!reference) {
    return { success: false, message: 'Payment reference is required' }
  }

  const db = getDbPool()

  try {
    const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`
      }
    })

    const verifyJson: any = await verifyResponse.json()

    if (!verifyResponse.ok || !verifyJson?.status) {
      return {
        success: false,
        message: verifyJson?.message || 'Failed to verify Paystack transaction'
      }
    }

    const trx = verifyJson.data
    const status = (trx?.status || '').toLowerCase()
    const resolvedBookingId = booking_id || Number(trx?.metadata?.booking_id || 0)
    const amountKes = Number(trx?.amount || 0) / 100
    const method = normalizeMethod(trx?.channel || 'card')

    if (!resolvedBookingId) {
      return { success: false, message: 'Missing booking_id for this transaction' }
    }

    const existing = await findPaymentByReference(reference)

    if (status === 'success') {
      if (existing) {
        await db.request()
          .input('payment_id', existing.payment_id)
          .input('amount', amountKes)
          .input('payment_method', method)
          .query(`
            UPDATE Payments
            SET payment_status = 'completed', amount = @amount, payment_method = @payment_method, payment_date = GETDATE(), updated_at = GETDATE()
            WHERE payment_id = @payment_id
          `)
      } else {
        const insertResult = await db.request()
          .input('booking_id', resolvedBookingId)
          .input('amount', amountKes)
          .input('payment_method', method)
          .input('transaction_id', reference)
          .query(`
            INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status, payment_date)
            OUTPUT INSERTED.payment_id
            VALUES (@booking_id, @amount, @payment_method, @transaction_id, 'completed', GETDATE())
          `)

        if (!insertResult.recordset.length) {
          return { success: false, message: 'Failed to store verified payment' }
        }
      }

      try {
        await markBookingAsConfirmed(resolvedBookingId)
      } catch (err) {
        console.error('Failed to update booking status after Paystack verification:', err)
      }

      return {
        success: true,
        message: 'Payment verified and synced successfully',
        reference,
        status: 'completed',
        payment_id: existing?.payment_id
      }
    }

    if (existing) {
      await db.request()
        .input('payment_id', existing.payment_id)
        .query("UPDATE Payments SET payment_status = 'failed', updated_at = GETDATE() WHERE payment_id = @payment_id")
    }

    return {
      success: false,
      message: `Transaction status is ${status || 'unknown'}`,
      reference,
      status: status || 'failed'
    }
  } catch (error: any) {
    console.error('Paystack verify error:', error)
    return { success: false, message: error?.message || 'Failed to verify Paystack payment' }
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

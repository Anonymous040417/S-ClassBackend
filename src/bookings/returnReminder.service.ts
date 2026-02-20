import { getDbPool } from '../database/db.config.ts'
import { sendEmail } from '../notifications/email.service.ts'

type ReturnReminderRow = {
  booking_id: number
  return_date: Date
  booking_status: string
  customer_email: string
  customer_name: string
  manufacturer: string
  model: string
  days_remaining: number
}

const formatDate = (value: Date) =>
  new Date(value).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })

const buildReminderHtml = (row: ReturnReminderRow) => {
  const headline =
    row.days_remaining < 0
      ? `Your vehicle return is overdue by ${Math.abs(row.days_remaining)} day(s)`
      : row.days_remaining === 0
      ? 'Your vehicle is due for return today'
      : `Your vehicle is due in ${row.days_remaining} day(s)`

  return `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
      <h2 style="margin:0 0 12px;">S-Class Return Reminder</h2>
      <p>Hi ${row.customer_name},</p>
      <p>${headline}.</p>
      <p><strong>Booking:</strong> #${row.booking_id}</p>
      <p><strong>Vehicle:</strong> ${row.manufacturer} ${row.model}</p>
      <p><strong>Return Date:</strong> ${formatDate(row.return_date)}</p>
      <p>Please return the car on time to avoid late penalties.</p>
    </div>
  `
}

export const sendDueReturnRemindersService = async (daysAhead = 2) => {
  const db = getDbPool()
  const result = await db.request()
    .input('days_ahead', daysAhead)
    .query(`
      SELECT
        b.booking_id,
        b.return_date,
        b.booking_status,
        u.email as customer_email,
        CONCAT(u.first_name, ' ', u.last_name) as customer_name,
        vs.manufacturer,
        vs.model,
        DATEDIFF(DAY, CAST(GETDATE() AS DATE), CAST(b.return_date AS DATE)) as days_remaining
      FROM Bookings b
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      WHERE b.booking_status IN ('confirmed', 'active')
        AND DATEDIFF(DAY, CAST(GETDATE() AS DATE), CAST(b.return_date AS DATE)) BETWEEN -1 AND @days_ahead
    `)

  const rows = result.recordset as ReturnReminderRow[]
  let sent = 0
  let failed = 0

  for (const row of rows) {
    if (!row.customer_email) continue
    const ok = await sendEmail({
      to: row.customer_email,
      subject: `Return Reminder: Booking #${row.booking_id}`,
      html: buildReminderHtml(row)
    })
    if (ok) sent += 1
    else failed += 1
  }

  return {
    scanned: rows.length,
    sent,
    failed
  }
}

export const startReturnReminderScheduler = () => {
  const minutes = Number(process.env.RETURN_REMINDER_INTERVAL_MINUTES || 720)
  const intervalMs = Math.max(5, minutes) * 60 * 1000

  const run = async () => {
    try {
      const summary = await sendDueReturnRemindersService(Number(process.env.RETURN_REMINDER_DAYS_AHEAD || 2))
      console.log('[return-reminders] run complete:', summary)
    } catch (error) {
      console.error('[return-reminders] run failed:', error)
    }
  }

  setTimeout(() => {
    void run()
  }, 15000)

  setInterval(() => {
    void run()
  }, intervalMs)
}


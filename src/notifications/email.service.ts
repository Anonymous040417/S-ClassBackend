type MailOptions = {
  to: string
  subject: string
  html: string
}

const getSmtpConfig = () => {
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT || 587)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  const from = process.env.EMAIL_FROM || user

  if (!host || !user || !pass || !from) return null
  return { host, port, user, pass, from }
}

export const sendEmail = async ({ to, subject, html }: MailOptions): Promise<boolean> => {
  const smtp = getSmtpConfig()
  if (!smtp) {
    console.warn('[email] SMTP not configured. Skipping email send.', { to, subject })
    return false
  }

  try {
    const { default: nodemailer } = await import('nodemailer')
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: {
        user: smtp.user,
        pass: smtp.pass
      }
    })

    await transporter.sendMail({
      from: smtp.from,
      to,
      subject,
      html
    })

    return true
  } catch (error) {
    console.error('[email] failed to send email (or nodemailer missing):', error)
    return false
  }
}

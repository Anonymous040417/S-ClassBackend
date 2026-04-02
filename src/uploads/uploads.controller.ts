import { type Context } from 'hono'
import { createHash } from 'node:crypto'

type SignatureBody = {
  folder?: string
}

export const getUploadSignature = async (c: Context) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    return c.json({ error: 'Cloudinary configuration is missing on server' }, 500)
  }

  let body: SignatureBody = {}
  try {
    body = await c.req.json<SignatureBody>()
  } catch {
    body = {}
  }

  const folder = body.folder || 'sclass'
  const timestamp = Math.floor(Date.now() / 1000)

  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`
  const signature = createHash('sha1').update(paramsToSign).digest('hex')

  return c.json({
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature
  }, 200)
}


import { Hono } from 'hono'
import { getUploadSignature } from './uploads.controller.ts'

const uploadRoutes = new Hono()

uploadRoutes.post('/uploads/signature', getUploadSignature)

export default uploadRoutes


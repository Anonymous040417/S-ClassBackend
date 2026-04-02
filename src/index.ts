import 'dotenv/config'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import initDatabaseConnection  from './database/db.config.ts'
import authRoutes from './auth/auth.routes.ts'
import userRoutes from './users/users.routes.ts'
import vehicleRoutes from './vehicles/vehicles.routes.ts'
import bookingRoutes from './bookings/booking.routes.ts'
import paymentRoutes from './payment/payments.routes.ts'
import adminRoutes from './admin/admin.routes.ts'
import supportRoutes from './support/support.routes.ts'
import {cors} from 'hono/cors'
import { logger } from 'hono/logger'
import vehicleSpecsRouter from './VehicleSpecs/vehicleSpecs.routes.ts'
import { startReturnReminderScheduler } from './bookings/returnReminder.service.ts'
import uploadRoutes from './uploads/uploads.routes.ts'

const app = new Hono()
const port = 4000
app.use('*',logger());

app.use(cors())

app.get('/', (c) => {
  return c.json({ 
    message: '🚗 S-Class API is running!',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  })
})

app.route('/', authRoutes)
app.route('/', userRoutes)
app.route('/', vehicleRoutes)
app.route('/', bookingRoutes)
app.route('/', paymentRoutes)
app.route('/', adminRoutes)
app.route('/', supportRoutes)
app.route("/",vehicleSpecsRouter)
app.route('/', uploadRoutes)

app.notFound((c) => {
  return c.json({ error: 'Endpoint not found 😟' }, 404)
})

app.onError((err, c) => {
  console.error('Global error handler:', err)
  return c.json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  }, 500)
})


initDatabaseConnection()
  .then(() => {
    startReturnReminderScheduler()
    // Start the server only after DB connection is established
    serve({
      fetch: app.fetch,
      port
    }, (info) => {
      console.log(`🚀 Server is running on http://localhost:${info.port}`);
    })
  }).catch((error) => {
    console.error('Failed to initialize database connection:', error);
  });
  export default app;

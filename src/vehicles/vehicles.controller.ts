import { type Context } from 'hono'
import {
  createNewVehicleService,
  deleteVehicleService,
  getAllVehiclesService,
  getVehicleByIdService,
  updateVehicleService
} from '../vehicles/vehicle.service.ts'

export const getAllVehicles = async (c: Context) => {
  try {
    const vehicles = await getAllVehiclesService()
    if (vehicles.length === 0) {
      return c.json({ error: 'Vehicles Not Found' }, 404)
    }
    return c.json(vehicles, 200)
  } catch {
    return c.json({ error: "Couldn't Fetch Vehicles" }, 500)
  }
}

export const getVehicleById = async (c: Context) => {
  const vehicle_id = parseInt(c.req.param('vehicle_id'))
  try {
    const vehicle = await getVehicleByIdService(vehicle_id)
    if (vehicle === null) {
      return c.json({ error: 'Invalid vehicle ID' }, 404)
    }
    return c.json({ message: vehicle }, 200)
  } catch {
    return c.json({ error: 'Could not fetch vehicle' }, 500)
  }
}

export const createNewVehicle = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      vehicle_spec_id: number
      rental_rate: number
      availability: boolean
      location: string
      price?: number
      license_plate?: string
      vehicle_image?: string
    }

    const result = await createNewVehicleService(
      body.vehicle_spec_id,
      body.rental_rate,
      body.availability,
      body.location,
      Number(body.price) || 1,
      body.license_plate,
      body.vehicle_image
    )

    if (result === 'Failed to Create') {
      return c.json({ error: 'Failed to Create Vehicle' }, 400)
    }

    return c.json({ message: 'Successfully Created the Vehicle' }, 201)
  } catch (error) {
    console.error('Error:', error)
    return c.json({ error: "Couldn't Create vehicle" }, 500)
  }
}

export const updateVehicle = async (c: Context) => {
  const vehicle_id = parseInt(c.req.param('vehicle_id'))
  try {
    const body = await c.req.json() as {
      rental_rate: number
      availability: boolean
      location: string
      price?: number
      license_plate?: string
      vehicle_image?: string
    }

    const vehicle = await updateVehicleService(
      vehicle_id,
      body.rental_rate,
      body.availability,
      body.location,
      Number(body.price) || 1,
      body.license_plate,
      body.vehicle_image
    )

    if (vehicle === 'Failed to Update') {
      return c.json({ error: 'Failed to update vehicle' }, 400)
    }
    return c.json({ message: 'Vehicle updated successfully' }, 200)
  } catch {
    return c.json({ error: 'Could not update vehicle' }, 500)
  }
}

export const deleteVehicle = async (c: Context) => {
  const vehicle_id = parseInt(c.req.param('vehicle_id'))
  try {
    const check = await getVehicleByIdService(vehicle_id)
    if (check === null) {
      return c.json({ error: 'Vehicle not found' }, 404)
    }
    const vehicle = await deleteVehicleService(vehicle_id)
    if (vehicle === 'Failed to delete vehicle') {
      return c.json({ error: 'Failed to delete vehicle' }, 400)
    }
    return c.json({ message: 'Vehicle deleted successfully' }, 200)
  } catch {
    return c.json({ error: 'Failed to delete vehicle' }, 500)
  }
}

import { getDbPool } from '../database/db.config.ts'

export interface VehicleSpecification {
  vehicle_spec_id: number
  manufacturer: string
  model: string
  year: number
  fuel_type: string
  engine_capacity: number
  transmission: string
  seating_capacity: number
  color: string
  features: string
  created_at: Date
  updated_at: Date
}

export interface Vehicle {
  vehicle_id: number
  vehicle_spec_id: number
  rental_rate: number
  stock: number
  availability: boolean
  location: string
  created_at: Date
  updated_at: Date
}

export const getAllVehiclesService = async (): Promise<any[]> => {
  const db = getDbPool()
  const vehicles = await db.request().query(`
      SELECT v.*, vs.*
      FROM Vehicles v
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
    `)
  return vehicles.recordset
}

export const getVehicleByIdService = async (vehicle_id: number): Promise<any | null> => {
  const db = getDbPool()
  const vehicle = await db.request()
    .input('vehicle_id', vehicle_id)
    .query(`
      SELECT v.*, vs.*
      FROM Vehicles v
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      WHERE v.vehicle_id = @vehicle_id
    `)
  return vehicle.recordset[0] || null
}

export const createNewVehicleService = async (
  vehicle_spec_id: number,
  rental_rate: number,
  availability: boolean,
  location: string,
  price: number,
  license_plate?: string,
  vehicle_image?: string
): Promise<string> => {
  const db = getDbPool()
  const safePrice = Math.min(10000, Math.max(1, Number(price) || 1))

  const vehicle = await db.request()
    .input('vehicle_spec_id', vehicle_spec_id)
    .input('rental_rate', rental_rate)
    .input('availability', availability)
    .input('stock', 10)
    .input('location', location)
    .input('price', safePrice)
    .input('currency', 'KES')
    .input('license_plate', license_plate || null)
    .input('vehicle_image', vehicle_image || null)
    .query(`
      INSERT INTO Vehicles (vehicle_spec_id, rental_rate, availability, stock, location, price, currency, license_plate, vehicle_image)
      VALUES (@vehicle_spec_id, @rental_rate, @availability, @stock, @location, @price, @currency, @license_plate, @vehicle_image)
    `)

  return vehicle.rowsAffected[0] === 1 ? 'Successfully Created' : 'Failed to Create'
}

export const updateVehicleService = async (
  vehicle_id: number,
  rental_rate: number,
  availability: boolean,
  location: string,
  price: number,
  license_plate?: string,
  vehicle_image?: string
): Promise<string> => {
  const db = getDbPool()
  const safePrice = Math.min(10000, Math.max(1, Number(price) || 1))

  const vehicle = await db.request()
    .input('vehicle_id', vehicle_id)
    .input('rental_rate', rental_rate)
    .input('availability', availability)
    .input('location', location)
    .input('price', safePrice)
    .input('currency', 'KES')
    .input('license_plate', license_plate || null)
    .input('vehicle_image', vehicle_image || null)
    .query(`
      UPDATE Vehicles
      SET rental_rate = @rental_rate,
          availability = @availability,
          location = @location,
          price = @price,
          currency = @currency,
          license_plate = @license_plate,
          vehicle_image = @vehicle_image,
          updated_at = GETDATE()
      WHERE vehicle_id = @vehicle_id
    `)

  return vehicle.rowsAffected[0] === 1 ? 'Successfully Updated' : 'Failed to Update'
}

export const deleteVehicleService = async (vehicle_id: number): Promise<string> => {
  const db = getDbPool()
  const vehicle = await db.request()
    .input('vehicle_id', vehicle_id)
    .query('DELETE FROM Vehicles WHERE vehicle_id = @vehicle_id')
  return vehicle.rowsAffected[0] === 1 ? 'Vehicle deleted successfully' : 'Failed to delete vehicle'
}

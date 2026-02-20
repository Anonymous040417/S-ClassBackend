import { getDbPool } from "../database/db.config.ts"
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

// Get All Vehicles with Specifications
export const getAllVehiclesService = async (): Promise<any[]> => {
  const db = getDbPool()
  const vehicles = await db.request()
    .query(`
      SELECT v.*, vs.* 
      FROM Vehicles v 
      INNER JOIN VehicleSpecifications vs ON v.vehicle_spec_id = vs.vehicle_spec_id
    `)
  return vehicles.recordset
}

// Get Vehicle by ID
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



// Create New Vehicle
export const createNewVehicleService = async (
  vehicle_spec_id: number,
  rental_rate: number,
  availability: boolean,
  location: string
): Promise<string> => {
  const db = getDbPool()
  const vehicle = await db.request()
    .input('vehicle_spec_id', vehicle_spec_id)
    .input('rental_rate', rental_rate)
    .input('availability', availability)
    .input('location', location)
    .query('INSERT INTO Vehicles (vehicle_spec_id, rental_rate, availability, location) VALUES (@vehicle_spec_id, @rental_rate, @availability, @location)')
  return vehicle.rowsAffected[0] === 1 ? 'Successfully Created' : 'Failed to Create'
}

// Update Vehicle
export const updateVehicleService = async (
  vehicle_id: number,
  rental_rate: number,
  availability: boolean,
  location: string
): Promise<string> => {
  const db = getDbPool()
  const vehicle = await db.request()
    .input('vehicle_id', vehicle_id)
    .input('rental_rate', rental_rate)
    .input('availability', availability)
    .input('location', location)
    .query('UPDATE Vehicles SET rental_rate = @rental_rate, availability = @availability, location = @location, updated_at = GETDATE() WHERE vehicle_id = @vehicle_id')
  return vehicle.rowsAffected[0] === 1 ? 'Successfully Updated' : 'Failed to Update'
}

// Delete Vehicle
export const deleteVehicleService = async (vehicle_id: number): Promise<string> => {
  const db = getDbPool()
  const vehicle = await db.request()
    .input('vehicle_id', vehicle_id)
    .query('DELETE FROM Vehicles WHERE vehicle_id = @vehicle_id')
  return vehicle.rowsAffected[0] === 1 ? 'Vehicle deleted successfully' : 'Failed to delete vehicle'
}
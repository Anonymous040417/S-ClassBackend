import { getDbPool } from "../database/db.config.ts";

export interface VehicleSpec {
  vehicle_spec_id: number;
  manufacturer: string;
  model: string;
  model_year: number;
  fuel_type: string;
  engine_capacity: number;
  transmission: 'manual' | 'automatic' | 'PDK';
  seating_capacity: number;
  color: string;
  category: 'SUV' | 'Sedan' | 'Sports' | 'Luxury' | 'Electric' | 'Coupe';
  features: string;
  horse_power: number;
  drive_type: string;
  created_at: Date;
  updated_at: Date;
}

// Create New Vehicle Specification - Returns created object or error string
export const createVehicleSpecService = async (
  manufacturer: string,
  model: string,
  model_year: number,
  fuel_type: string,
  seating_capacity: number,
  engine_capacity?: number,
  transmission: 'manual' | 'automatic' | 'PDK' = 'automatic',
  color?: string,
  category?: 'SUV' | 'Sedan' | 'Sports' | 'Luxury' | 'Electric' | 'Coupe',
  features?: string,
  horse_power?: number,
  drive_type?: string
): Promise<VehicleSpec | string> => {
  const db = getDbPool();
  
  try {
    const result = await db.request()
      .input('manufacturer', manufacturer)
      .input('model', model)
      .input('model_year', model_year)
      .input('fuel_type', fuel_type)
      .input('seating_capacity', seating_capacity)
      .input('engine_capacity', engine_capacity || null)
      .input('transmission', transmission)
      .input('color', color || null)
      .input('category', category || null)
      .input('features', features || '[]')
      .input('horse_power', horse_power || null)
      .input('drive_type', drive_type || null)
      .query(`
        INSERT INTO VehicleSpecifications 
          (manufacturer, model, model_year, fuel_type, seating_capacity, 
           engine_capacity, transmission, color, category, features, 
           horse_power, drive_type)
        OUTPUT INSERTED.*
        VALUES 
          (@manufacturer, @model, @model_year, @fuel_type, @seating_capacity,
           @engine_capacity, @transmission, @color, @category, @features,
           @horse_power, @drive_type)
      `);
    
    return result.recordset[0] as VehicleSpec;
      
  } catch (error: any) {
    if (error.number === 2627) {
      return 'A vehicle specification with this manufacturer, model, and year already exists';
    }
    return 'Failed to create vehicle specification';
  }
}

// Get All Vehicle Specifications
export const getAllVehicleSpecsService = async (): Promise<VehicleSpec[]> => {
  const db = getDbPool();
  const specs = await db.request()
    .query('SELECT * FROM VehicleSpecifications ORDER BY manufacturer, model, model_year DESC');
  return specs.recordset;
}

// Get Vehicle Specification by ID
export const getVehicleSpecByIdService = async (vehicle_spec_id: number): Promise<VehicleSpec | null> => {
  const db = getDbPool();
  const spec = await db.request()
    .input('vehicle_spec_id', vehicle_spec_id)
    .query('SELECT * FROM VehicleSpecifications WHERE vehicle_spec_id = @vehicle_spec_id');
  return spec.recordset[0] || null;
}

// Update Vehicle Specification - Returns updated object or error string
export const updateVehicleSpecService = async (
  vehicle_spec_id: number,
  manufacturer?: string,
  model?: string,
  model_year?: number,
  fuel_type?: string,
  seating_capacity?: number,
  engine_capacity?: number,
  transmission?: 'manual' | 'automatic' | 'PDK',
  color?: string,
  category?: 'SUV' | 'Sedan' | 'Sports' | 'Luxury' | 'Electric' | 'Coupe',
  features?: string,
  horse_power?: number,
  drive_type?: string
): Promise<VehicleSpec | string> => {
  const db = getDbPool();
  
  try {
    // Build dynamic update query
    const updates: string[] = [];
    const request = db.request()
      .input('vehicle_spec_id', vehicle_spec_id);
    
    if (manufacturer) {
      updates.push('manufacturer = @manufacturer');
      request.input('manufacturer', manufacturer);
    }
    
    if (model) {
      updates.push('model = @model');
      request.input('model', model);
    }
    
    if (model_year) {
      updates.push('model_year = @model_year');
      request.input('model_year', model_year);
    }
    
    if (fuel_type) {
      updates.push('fuel_type = @fuel_type');
      request.input('fuel_type', fuel_type);
    }
    
    if (seating_capacity) {
      updates.push('seating_capacity = @seating_capacity');
      request.input('seating_capacity', seating_capacity);
    }
    
    if (engine_capacity !== undefined) {
      updates.push('engine_capacity = @engine_capacity');
      request.input('engine_capacity', engine_capacity);
    }
    
    if (transmission) {
      updates.push('transmission = @transmission');
      request.input('transmission', transmission);
    }
    
    if (color !== undefined) {
      updates.push('color = @color');
      request.input('color', color);
    }
    
    if (category !== undefined) {
      updates.push('category = @category');
      request.input('category', category);
    }
    
    if (features !== undefined) {
      updates.push('features = @features');
      request.input('features', features);
    }
    
    if (horse_power !== undefined) {
      updates.push('horse_power = @horse_power');
      request.input('horse_power', horse_power);
    }
    
    if (drive_type !== undefined) {
      updates.push('drive_type = @drive_type');
      request.input('drive_type', drive_type);
    }
    
    if (updates.length === 0) {
      return 'No fields to update';
    }
    
    // Always update the updated_at timestamp
    updates.push('updated_at = GETDATE()');
    
    const query = `
      UPDATE VehicleSpecifications 
      SET ${updates.join(', ')}
      OUTPUT INSERTED.*
      WHERE vehicle_spec_id = @vehicle_spec_id
    `;
    
    const result = await request.query(query);
    
    if (result.recordset.length === 0) {
      return 'Vehicle specification not found';
    }
    
    return result.recordset[0] as VehicleSpec;
      
  } catch (error: any) {
    if (error.number === 2627) {
      return 'Cannot update: A vehicle specification with this manufacturer, model, and year already exists';
    }
    return 'Failed to update vehicle specification';
  }
}

// Delete Vehicle Specification
export const deleteVehicleSpecService = async (vehicle_spec_id: number): Promise<string> => {
  const db = getDbPool();
  
  try {
    // Check if there are any vehicles referencing this spec
    const checkResult = await db.request()
      .input('vehicle_spec_id', vehicle_spec_id)
      .query('SELECT COUNT(*) as vehicle_count FROM Vehicles WHERE vehicle_spec_id = @vehicle_spec_id');
    
    if (checkResult.recordset[0].vehicle_count > 0) {
      return 'Cannot delete: There are vehicles referencing this specification';
    }
    
    const result = await db.request()
      .input('vehicle_spec_id', vehicle_spec_id)
      .query('DELETE FROM VehicleSpecifications WHERE vehicle_spec_id = @vehicle_spec_id');
    
    return result.rowsAffected[0] === 1 
      ? 'Vehicle specification deleted successfully' 
      : 'Vehicle specification not found';
      
  } catch (error) {
    return 'Failed to delete vehicle specification';
  }
}

// Other service functions remain the same...
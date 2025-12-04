import { type Context } from 'hono'
import { 
  createVehicleSpecService, 
  deleteVehicleSpecService, 
  getAllVehicleSpecsService, 
  getVehicleSpecByIdService, 
  updateVehicleSpecService,
  VehicleSpec
} from './vehicleSpecs.service.ts'

// Create new vehicle specification
export const createVehicleSpec = async (c: Context) => {
  try {
    const body = await c.req.json() as {
      manufacturer: string,
      model: string,
      model_year: number,
      fuel_type: string,
      seating_capacity: number,
      engine_capacity?: number,
      transmission?: 'manual' | 'automatic' | 'PDK',
      color?: string,
      category?: 'SUV' | 'Sedan' | 'Sports' | 'Luxury' | 'Electric' | 'Coupe',
      features?: string,
      horse_power?: number,
      drive_type?: string
    };
    
    // Validate required fields
    if (!body.manufacturer || !body.model || !body.model_year || !body.fuel_type || body.seating_capacity === undefined) {
      return c.json({ error: 'Missing required fields' }, 400);
    }
    
    // Validate transmission if provided
    if (body.transmission && !['manual', 'automatic', 'PDK'].includes(body.transmission)) {
      return c.json({ error: 'Invalid transmission type' }, 400);
    }
    
    // Validate category if provided
    if (body.category && !['SUV', 'Sedan', 'Sports', 'Luxury', 'Electric', 'Coupe'].includes(body.category)) {
      return c.json({ error: 'Invalid category' }, 400);
    }
    
    const result = await createVehicleSpecService(
      body.manufacturer,
      body.model,
      body.model_year,
      body.fuel_type,
      body.seating_capacity,
      body.engine_capacity,
      body.transmission,
      body.color,
      body.category,
      body.features,
      body.horse_power,
      body.drive_type
    );
    
    // Check if result is an error string
    if (typeof result === 'string') {
      if (result.includes('Failed') || result.includes('already exists')) {
        return c.json({ error: result }, 400);
      }
    }
    
    // If result is a VehicleSpec object
    return c.json({ 
      message: 'Successfully Created Vehicle Specification',
      data: result 
    }, 201);
  } catch (error) {
    console.error('Error:', error);
    return c.json({ error: "Couldn't Create Vehicle Specification" }, 500);
  }
};

// Get all vehicle specifications
export const getAllVehicleSpecs = async (c: Context) => {
  try {
    const specs = await getAllVehicleSpecsService();
    
    if (specs.length === 0) {
      return c.json({ error: 'Vehicle Specifications Not Found' }, 404);
    }
    
    return c.json(specs, 200);
  } catch (error) {
    console.log({ error: 'Error Fetching Vehicle Specifications' });
    return c.json({ error: "Couldn't Fetch Vehicle Specifications" }, 500);
  }
};

// Get vehicle specification by ID
export const getVehicleSpecById = async (c: Context) => {
  const vehicle_spec_id = parseInt(c.req.param('id'));
  
  try {
    const spec = await getVehicleSpecByIdService(vehicle_spec_id);
    
    if (spec === null) {
      return c.json({ error: 'Invalid Vehicle Specification ID' }, 404);
    }
    
    return c.json({ message: spec }, 200);
  } catch (error) {
    console.error('Error:', error);
    return c.json({ error: 'Could not fetch vehicle specification' }, 500);
  }
};

// Update vehicle specification
export const updateVehicleSpec = async (c: Context) => {
  const vehicle_spec_id = parseInt(c.req.param('id'));
  
  try {
    const body = await c.req.json() as {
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
    };
    
    // Validate transmission if provided
    if (body.transmission && !['manual', 'automatic', 'PDK'].includes(body.transmission)) {
      return c.json({ error: 'Invalid transmission type' }, 400);
    }
    
    // Validate category if provided
    if (body.category && !['SUV', 'Sedan', 'Sports', 'Luxury', 'Electric', 'Coupe'].includes(body.category)) {
      return c.json({ error: 'Invalid category' }, 400);
    }
    
    const result = await updateVehicleSpecService(
      vehicle_spec_id,
      body.manufacturer,
      body.model,
      body.model_year,
      body.fuel_type,
      body.seating_capacity,
      body.engine_capacity,
      body.transmission,
      body.color,
      body.category,
      body.features,
      body.horse_power,
      body.drive_type
    );
    
    // Check if result is an error string
    if (typeof result === 'string') {
      if (result.includes('Failed') || result.includes('No fields') || result.includes('not found') || result.includes('Cannot update')) {
        return c.json({ error: result }, 400);
      }
    }
    
    return c.json({ 
      message: 'Vehicle Specification updated successfully',
      data: result 
    }, 200);
  } catch (error) {
    console.error('Error:', error);
    return c.json({ error: 'Could not update vehicle specification' }, 500);
  }
};

// Delete vehicle specification
export const deleteVehicleSpec = async (c: Context) => {
  const vehicle_spec_id = parseInt(c.req.param('id'));
  
  try {
    // Check if spec exists
    const existingSpec = await getVehicleSpecByIdService(vehicle_spec_id);
    if (existingSpec === null) {
      return c.json({ error: 'Vehicle Specification not found' }, 404);
    }
    
    const result = await deleteVehicleSpecService(vehicle_spec_id);
    
    if (result.includes('Failed') || result.includes('not found') || result.includes('Cannot delete')) {
      return c.json({ error: result }, 400);
    }
    
    return c.json({ message: 'Vehicle Specification deleted successfully' }, 200);
  } catch (error) {
    console.error('Error deleting vehicle specification:', error);
    return c.json({ error: 'Failed to delete vehicle specification' }, 500);
  }
};
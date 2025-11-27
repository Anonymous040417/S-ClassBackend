-- Users Table
CREATE TABLE Users (
    user_id INT IDENTITY(1,1) PRIMARY KEY,
    first_name NVARCHAR(100) NOT NULL,
    last_name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) UNIQUE NOT NULL,
    password NVARCHAR(255) NOT NULL,
    contact_phone NVARCHAR(20),
    address NVARCHAR(500),
    role NVARCHAR(20) CHECK (role IN ('user', 'admin')) DEFAULT 'user',
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- Vehicle Specification Table
-- Enhanced Vehicle Specification Table
CREATE TABLE VehicleSpecifications (
    vehicle_spec_id INT IDENTITY(1,1) PRIMARY KEY,
    manufacturer NVARCHAR(100) NOT NULL,
    model NVARCHAR(100) NOT NULL,
    model_year INT NOT NULL,
    fuel_type NVARCHAR(50) NOT NULL,
    engine_capacity DECIMAL(5,2),
    transmission NVARCHAR(50) CHECK (transmission IN ('manual', 'automatic', 'PDK')) DEFAULT 'automatic',
    seating_capacity INT NOT NULL,
    color NVARCHAR(50),
    category NVARCHAR(50) CHECK (category IN ('SUV', 'Sedan', 'Sports', 'Luxury', 'Electric', 'Coupe')),
    features NVARCHAR(MAX), -- JSON string for multiple features
    horse_power INT,
    drive_type NVARCHAR(50),
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    
    CONSTRAINT UQ_Manufacturer_Model_Year UNIQUE (manufacturer, model, model_year)
);

-- Enhanced Vehicles Table
CREATE TABLE Vehicles (
    vehicle_id INT IDENTITY(1,1) PRIMARY KEY,
    vehicle_spec_id INT NOT NULL,
    rental_rate DECIMAL(10,2) NOT NULL CHECK (rental_rate > 0),
    availability BIT DEFAULT 1,
    location NVARCHAR(255) NOT NULL,
    vehicle_image NVARCHAR(500),
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    review_count INT DEFAULT 0,
    license_plate NVARCHAR(20) ,
    vin_number NVARCHAR(50) ,
    mileage INT,
    insurance_provider NVARCHAR(100),
    insurance_expiry DATE,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    
    FOREIGN KEY (vehicle_spec_id) REFERENCES VehicleSpecifications(vehicle_spec_id) ON DELETE CASCADE
);




-- Bookings Table
CREATE TABLE Bookings (
    booking_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    booking_date DATETIME2 NOT NULL,
    return_date DATETIME2 NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    booking_status NVARCHAR(20) CHECK (booking_status IN ('pending', 'confirmed', 'active', 'completed', 'cancelled')) DEFAULT 'pending',
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (vehicle_id) REFERENCES Vehicles(vehicle_id)
);

-- Payments Table
CREATE TABLE Payments (
    payment_id INT IDENTITY(1,1) PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_status NVARCHAR(20) CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')) DEFAULT 'pending',
    payment_date DATETIME2,
    payment_method NVARCHAR(50),
    transaction_id NVARCHAR(255),
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id)
);

-- Customer Support Tickets Table
CREATE TABLE SupportTickets (
    ticket_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    subject NVARCHAR(255) NOT NULL,
    description NVARCHAR(MAX) NOT NULL,
    status NVARCHAR(20) CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')) DEFAULT 'open',
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
);

-- Insert Vehicle Specifications
INSERT INTO VehicleSpecifications (
    manufacturer, model, model_year, fuel_type, transmission, 
    seating_capacity, color, category, features, horse_power
) VALUES 
('Land Rover', 'Range Rover Autobiography', 2025, 'Hybrid', 'Automatic', 5, 'Black', 'SUV', '["Panoramic Roof", "Massage Seats", "4-Zone Climate"]', 523),
('Mercedes', 'S-Class', 2024, 'Gasoline', 'Automatic', 5, 'Silver', 'Sedan', '["MBUX System", "Air Suspension", "Burmester Audio"]', 496),
('Porsche', '911 Turbo S', 2021, 'Gasoline', 'PDK', 4, 'White', 'Sports', '["Sport Chrono", "Carbon Ceramics", "Active Aero"]', 640),
('Rolls-Royce', 'Ghost', 2020, 'Gasoline', 'Automatic', 5, 'Midnight Blue', 'Luxury', '["V12 Engine", "Starlight Headliner", "Suicide Doors"]', 563),
('Audi', 'RS e-tron GT', 2012, 'Electric', 'Automatic', 4, 'Gray', 'Electric', '["All-Electric", "637 HP", "800V Charging"]', 637),
('BMW', 'M8 Competition', 2004, 'Gasoline', 'Automatic', 4, 'Blue', 'Coupe', '["617 HP", "Carbon Roof", "M xDrive"]', 617),
('Bentley', 'Bentayga', 2023, 'Gasoline', 'Automatic', 5, 'Green', 'SUV', '["W12 Engine", "Mulliner Trim", "All-Terrain"]', 626),
('Lamborghini', 'Urus', 2022, 'Gasoline', 'Automatic', 5, 'Yellow', 'SUV', '["641 HP", "Super SUV", "Carbon Ceramics"]', 641);

-- Insert Vehicles
INSERT INTO Vehicles (
    vehicle_spec_id, rental_rate, availability, location, vehicle_image, rating, review_count
) VALUES 
(1, 450.00, 1, 'Downtown Showroom', 'https://images.unsplash.com/photo-1563720223480-1872c94d42c9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 4.8, 124),
(2, 400.00, 1, 'Airport Branch', 'https://images.unsplash.com/photo-1555215695-3004980ad54e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 4.9, 89),
(3, 600.00, 1, 'Downtown Showroom', 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 4.9, 67),
(4, 800.00, 1, 'Executive Center', 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 5.0, 45),
(5, 350.00, 0, 'Downtown Showroom', 'https://images.unsplash.com/photo-1592198084033-aade902d1aae?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 4.7, 78),
(6, 500.00, 1, 'Airport Branch', 'https://images.unsplash.com/photo-1555215695-3004980ad54e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 4.8, 56),
(7, 550.00, 1, 'Executive Center', 'https://images.unsplash.com/photo-1555215695-3004980ad54e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 4.9, 34),
(8, 700.00, 1, 'Downtown Showroom', 'https://images.unsplash.com/photo-1555215695-3004980ad54e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', 4.8, 91);
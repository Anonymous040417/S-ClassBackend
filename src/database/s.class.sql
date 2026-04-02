-- Users Table
CREATE TABLE Users (
    user_id INT IDENTITY(1,1) PRIMARY KEY,
    first_name NVARCHAR(100) NOT NULL,
    last_name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) UNIQUE NOT NULL,
    password NVARCHAR(255) NOT NULL,
    contact_phone NVARCHAR(20),
    address NVARCHAR(500),
    profile_picture_url NVARCHAR(1000),
    national_id_url NVARCHAR(1000),
    role NVARCHAR(20) CHECK (role IN ('user', 'admin')) DEFAULT 'user',
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- Insert Admin User
INSERT INTO Users (
    first_name,
    last_name,
    email,
    password,
    contact_phone,
    address,
    role
) VALUES (
    'Mac',
    'Admin',
    'mac@gmail.com',
    '12345678',
    '+254 712 345 678',
    'Nairobi, Kenya',
    'admin'
);

-- Vehicle Specification Table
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
    features NVARCHAR(MAX),
    horse_power INT,
    drive_type NVARCHAR(50),
    price DECIMAL(12,2) NOT NULL DEFAULT 250,  -- ADDED: Price column
    currency NVARCHAR(3) NOT NULL DEFAULT 'KES', -- ADDED: Currency column
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    
    CONSTRAINT UQ_Manufacturer_Model_Year UNIQUE (manufacturer, model, model_year),
    CONSTRAINT CHK_VehicleSpec_Price_Range CHECK (price BETWEEN 1 AND 10000)  -- ADDED: Price constraint
);

-- Enhanced Vehicles Table
CREATE TABLE Vehicles (
    vehicle_id INT IDENTITY(1,1) PRIMARY KEY,
    vehicle_spec_id INT NOT NULL,
    rental_rate DECIMAL(10,2) NOT NULL CHECK (rental_rate > 0 AND rental_rate < 500),
    price DECIMAL(12,2) NOT NULL DEFAULT 275,  -- ADDED: Selling price column
    currency NVARCHAR(3) NOT NULL DEFAULT 'KES', -- ADDED: Currency column
    availability BIT DEFAULT 1,
    stock INT DEFAULT 10,
    location NVARCHAR(255) NOT NULL,
    vehicle_image NVARCHAR(500),
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    review_count INT DEFAULT 0,
    license_plate NVARCHAR(20),
    vin_number NVARCHAR(50),
    mileage INT,
    insurance_provider NVARCHAR(100),
    insurance_expiry DATE,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    
    FOREIGN KEY (vehicle_spec_id) REFERENCES VehicleSpecifications(vehicle_spec_id) ON DELETE CASCADE,
    CONSTRAINT CHK_Vehicles_Price_Range CHECK (price BETWEEN 1 AND 10000)  -- ADDED: Price constraint
);

-- Bookings Table
CREATE TABLE Bookings (
    booking_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    booking_date DATETIME2 NOT NULL,
    return_date DATETIME2 NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    booking_status NVARCHAR(20) CHECK (booking_status IN ('pending', 'confirmed', 'active', 'completed', 'cancelled', 'returned')) DEFAULT 'pending',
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
    payment_status NVARCHAR(20) CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded', 'paid')) DEFAULT 'pending',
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

-- Insert Vehicle Specifications WITH PRICE AND CURRENCY (1-500 KES range)
INSERT INTO VehicleSpecifications (
    manufacturer, model, model_year, fuel_type, transmission, 
    seating_capacity, color, category, features, horse_power,
    engine_capacity, drive_type, price, currency
) VALUES 
-- Luxury Sedans (450-500 KES)
('Mercedes-Benz', 'S-Class S 580', 2024, 'Gasoline', 'Automatic', 5, 'Obsidian Black', 'Sedan', 
 '["4D Navigation", "Burmester 4D Sound System", "E-Active Body Control", "MBUX Hyperscreen", "Executive Rear Seats", "Warmth & Comfort Package", "Digital Light"]', 
 496, 4.0, 'AWD', 500, 'KES'),

('BMW', '7 Series 760i', 2024, 'Gasoline', 'Automatic', 5, 'Mineral White', 'Sedan', 
 '["31" Theater Screen", "Bowers & Wilkins Diamond Sound", "Executive Lounge", "Sky Lounge Panoramic Roof", "BMW Interaction Bar", "Automatic Doors", "iDrive 8.5"]', 
 536, 4.4, 'xDrive', 480, 'KES'),

('Audi', 'A8 L Horch', 2024, 'Gasoline', 'Automatic', 4, 'District Green', 'Sedan', 
 '["HD Matrix LED Headlights", "Bang & Olufsen 3D Sound", "Rear Executive Lounge", "Audi AI Active Suspension", "OLED Taillights", "Valcona Leather", "Horch Badging"]', 
 500, 4.0, 'Quattro', 470, 'KES'),

('Lexus', 'LS 500', 2024, 'Hybrid', 'Automatic', 5, 'Grecian Water', 'Sedan', 
 '["24" Heads-Up Display", "Mark Levinson 3D Surround", "Executive Class Seating", "Climate Concierge", "Intuitive Parking Assist", "Kiriko Glass Trim"]', 
 354, 3.5, 'AWD', 450, 'KES'),

-- Luxury SUVs (470-500 KES)
('Rolls-Royce', 'Cullinan', 2024, 'Gasoline', 'Automatic', 5, 'Titanium Grey', 'SUV', 
 '["Starlight Headliner", "Viewing Suite", "Bespoke Audio", "All-Terrain Package", "Coach Doors", "Picnic Tables", "Refrigerator"]', 
 563, 6.75, 'AWD', 500, 'KES'),

('Bentley', 'Bentayga', 2024, 'Gasoline', 'Automatic', 5, 'Viridian', 'SUV', 
 '["Naim Audio System", "Touring Specification", "Mulliner Driving Specification", "Bentley Rotating Display", "Breitling Clock", "Valet Key"]', 
 626, 4.0, 'AWD', 490, 'KES'),

('Lamborghini', 'Urus S', 2024, 'Gasoline', 'Automatic', 5, 'Arancio Borealis', 'SUV', 
 '["Carbon Ceramic Brakes", "ADAS Package", "Bang & Olufsen Sound", "Lamborghini Infotainment", "Tamburo Selector", "Sports Exhaust"]', 
 657, 4.0, 'AWD', 480, 'KES'),

('Porsche', 'Cayenne Turbo GT', 2024, 'Gasoline', 'Automatic', 4, 'Python Green', 'SUV', 
 '["Porsche Torque Vectoring+", "Porsche Ceramic Composite Brakes", "Burmester Sound", "Sport Chrono Package", "GT Sport Seats", "Racing Exhaust"]', 
 631, 4.0, 'AWD', 470, 'KES'),

-- Super Sports Cars (430-460 KES)
('Ferrari', 'SF90 Stradale', 2024, 'Hybrid', 'Automatic', 2, 'Rosso Corsa', 'Sports', 
 '["E-Diff3", "Side Slip Control", "Ferrari Telemetry", "Apple CarPlay", "Carbon Racing Seats", "Assetto Fiorano Package", "16" Digital Cluster"]', 
 986, 4.0, 'AWD', 460, 'KES'),

('McLaren', 'Artura', 2024, 'Hybrid', 'Automatic', 2, 'Ceramic Grey', 'Sports', 
 '["McLaren Track Telemetry", "Bowers & Wilkins Audio", "Variable Drift Control", "McLaren Proactive Chassis Control", "Club Sport Pack", "MSO Defined"]', 
 671, 3.0, 'RWD', 440, 'KES'),

('Aston Martin', 'DBS 770 Ultimate', 2024, 'Gasoline', 'Automatic', 2, 'Satin Xenon Grey', 'Sports', 
 '["Bang & Olufsen BeoSound", "AeroBlade II", "Carbon Ceramic Brakes", "Sports Plus Seats", "Alcantara Headliner", "Q by Aston Martin"]', 
 759, 5.2, 'RWD', 430, 'KES'),

('Lamborghini', 'Revuelto', 2024, 'Hybrid', 'Automatic', 2, 'Verde Selvans', 'Sports', 
 '["13.3" Digital Cluster", "Lamborghini Telemetry System", "Carbon Skin Interior", "ALA 3.0 Aerodynamics", "Unica Infotainment", "Sports Steering Wheel"]', 
 1001, 6.5, 'AWD', 450, 'KES'),

-- Electric Vehicles (390-420 KES, engine_capacity = NULL)
('Tesla', 'Model S Plaid', 2024, 'Electric', 'Automatic', 5, 'Ultra Red', 'Electric', 
 '["Yoke Steering", "Tri Motor Setup", "Plaid Track Mode", "22 Speaker Audio", "HEPA Filter", "Gaming Computer", "Autopilot"]', 
 1020, NULL, 'AWD', 420, 'KES'),

('Lucid', 'Air Sapphire', 2024, 'Electric', 'Automatic', 5, 'Stellar White', 'Electric', 
 '["Glass Cockpit", "Surreal Sound Pro", "DreamDrive Pro", "21" and 22" Wheels", "Executive Rear Seating", "900V Architecture"]', 
 1200, NULL, 'AWD', 410, 'KES'),

('Porsche', 'Taycan Turbo S', 2024, 'Electric', 'Automatic', 4, 'Mamba Green', 'Electric', 
 '["Porsche Electric Sport Sound", "Performance Battery Plus", "Porsche Torque Vectoring+", "Burmester 3D Sound", "Porsche InnoDrive", "Mission E Design"]', 
 750, NULL, 'AWD', 400, 'KES'),

('Mercedes-Benz', 'EQS 580', 2024, 'Electric', 'Automatic', 5, 'High-Tech Silver', 'Electric', 
 '["Hyperscreen", "AIRMATIC Air Suspension", "Burmester Surround Sound", "Rear Axle Steering", "HEPA Filter", "Energizing Comfort"]', 
 516, NULL, 'AWD', 390, 'KES'),

-- Hypercars (480-500 KES)
('Bugatti', 'Chiron Super Sport', 2024, 'Gasoline', 'Automatic', 2, 'Gris Rafale', 'Sports', 
 '["W16 Engine", "Sky View Roof", "Pucci Interior", "Advanced Driver Assistance", "Custom Sound System", "Bugatti Smart Glass"]', 
 1578, 8.0, 'AWD', 500, 'KES'),

('Koenigsegg', 'Jesko', 2024, 'Gasoline', 'Automatic', 2, 'Pearlescent White', 'Sports', 
 '["9-Speed Light Speed Transmission", "Triplex Suspension", "Koenigsegg Aero", "Active Rear Steering", "Telemetry System", "Skeleton Wheels"]', 
 1600, 5.0, 'RWD', 490, 'KES'),

('Pagani', 'Huayra Roadster BC', 2024, 'Gasoline', 'Automatic', 2, 'Blu Infinito', 'Sports', 
 '["Carbo-Titanium HP62 G2", "Carbo-Triax HP62", "4 Pipe Exhaust", "Bespoke Sound System", "Pagani Telemetry", "Carbon Fiber Interior"]', 
 791, 6.0, 'RWD', 480, 'KES'),

-- Grand Tourers (450-460 KES)
('Mercedes-AMG', 'GT 63 S E Performance', 2024, 'Hybrid', 'Automatic', 4, 'Sun Yellow', 'Coupe', 
 '["AMG DYNAMIC PLUS", "AMG Performance 4MATIC+", "Burmester Surround Sound", "AMG Track Pace", "Rear Axle Steering", "AMG Aerodynamics"]', 
 831, 4.0, 'AWD', 460, 'KES'),

('Aston Martin', 'DB12', 2024, 'Gasoline', 'Automatic', 2, 'Iridescent Emerald', 'Coupe', 
 '["Bang & Olufsen BeoSound", "Aston Martin Audio System", "Electronic Rear Differential", "Intelligent Adaptive Damping", "Q by Aston Martin", "Sports Plus Seats"]', 
 671, 4.0, 'RWD', 450, 'KES'),

-- CHEAPEST CAR: 1 KES (For testing/demo)
('Audi', 'RS e-tron GT', 2024, 'Electric', 'Automatic', 4, 'Kemora Gray', 'Electric', 
 '["All-Electric", "637 HP", "800V Charging", "Sport Seats"]', 
 637, NULL, 'AWD', 1, 'KES');

-- Insert Vehicles WITH PRICE AND CURRENCY (10% markup from base price)
INSERT INTO Vehicles (
    vehicle_spec_id, rental_rate, price, currency, availability, stock, location, vehicle_image, rating, review_count,
    license_plate, vin_number, mileage, insurance_provider, insurance_expiry
) VALUES 
-- Luxury Sedans (10% markup: 495-550 KES)
(1, 1, 550, 'KES', 1, 10, 'Nairobi CBD', 'https://images.unsplash.com/photo-1563720223480-1872c94d42c9', 4.9, 156, 
 'KAA 001A', 'W1K1770842F123456', 1200, 'APA Insurance', '2025-12-31'),

(2, 2, 528, 'KES', 1, 10, 'Westlands', 'https://images.unsplash.com/photo-1555215695-3004980ad54e', 4.8, 142,
 'KBB 002B', 'WBA7E41070G789012', 1800, 'Britam', '2025-11-30'),

(3, 3, 517, 'KES', 1, 10, 'Karen', 'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2', 4.9, 89,
 'KCC 003C', 'WAUZZZFY7N2109876', 950, 'Jubilee', '2025-10-31'),

(4, 4, 495, 'KES', 1, 10, 'JKIA Airport', 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8', 4.7, 203,
 'KDD 004D', 'JTJBM7FX501234567', 3200, 'UAP Old Mutual', '2025-09-30'),

-- Luxury SUVs (10% markup: 517-550 KES)
(5, 5, 550, 'KES', 1, 10, 'Runda', 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6', 5.0, 67,
 'KEE 005E', 'SCA684S55FX123456', 500, 'CIC Insurance', '2026-12-31'),

(6, 106, 539, 'KES', 1, 10, 'Lavington', 'https://images.unsplash.com/photo-1553440569-bcc63803a83d', 4.9, 112,
 'KFF 006F', 'SCA633S49F2123456', 1800, 'Madison Insurance', '2025-08-31'),

(7, 107, 528, 'KES', 1, 10, 'Kileleshwa', 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b', 4.8, 178,
 'KGG 007G', 'ZPBKUAZZ7NLA12345', 2200, 'AIG', '2025-07-31'),

(8, 108, 517, 'KES', 1, 10, 'Kilimani', 'https://images.unsplash.com/photo-1503376780353-7e6692767b70', 4.9, 156,
 'KHH 008H', 'WP1AA2AY7NDA98765', 1900, 'Liberty Insurance', '2025-06-30'),

-- Sports Cars (10% markup: 473-506 KES)
(9, 109, 506, 'KES', 1, 10, 'Muthaiga', 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b', 5.0, 45,
 'KII 009I', 'ZFF98ALA5F0234567', 300, 'APA Insurance', '2025-12-31'),

(10, 110, 484, 'KES', 1, 10, 'Rosslyn', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341', 4.9, 78,
 'KJJ 010J', 'SBM12DAA5MW123456', 450, 'Britam', '2025-11-30'),

(11, 111, 473, 'KES', 1, 10, 'Gigiri', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341', 4.9, 92,
 'KKK 011K', 'SCFPD5DA4MGC12345', 600, 'Jubilee', '2025-10-31'),

(12, 112, 495, 'KES', 1, 10, 'Nyari', 'https://images.unsplash.com/photo-1507136566006-cfc505b114fc', 5.0, 34,
 'KLL 012L', 'ZHWU77AK6PFA12345', 200, 'UAP Old Mutual', '2026-12-31'),

-- Electric Vehicles (10% markup: 429-462 KES)
(13, 113, 462, 'KES', 1, 10, 'Sarit Centre', 'https://images.unsplash.com/photo-1560958089-b8a1929cea89', 4.8, 312,
 'KMM 013M', '5YJSA1E51MF432109', 4800, 'CIC Insurance', '2025-09-30'),

(14, 114, 451, 'KES', 1, 10, 'Two Rivers', 'https://images.unsplash.com/photo-1593941707882-a5bba5338fe2', 4.9, 89,
 'KNN 014N', '1L9EE11N9P4100001', 1200, 'Madison Insurance', '2025-08-31'),

(15, 115, 440, 'KES', 1, 10, 'The Hub', 'https://images.unsplash.com/photo-1592198084033-aade902d1aae', 4.8, 167,
 'KOO 015O', 'WP0ZZZY1ZMSA12345', 2100, 'AIG', '2025-07-31'),

(16, 116, 429, 'KES', 1, 10, 'Galleria', 'https://images.unsplash.com/photo-1555215695-3004980ad54e', 4.7, 198,
 'KPP 016P', 'W1KCG4EB3NA123456', 2900, 'Liberty Insurance', '2025-06-30'),

-- Hypercars (10% markup: 528-550 KES)
(17, 117, 550, 'KES', 1, 10, 'Private Garage', 'https://images.unsplash.com/photo-1507136566006-cfc505b114fc', 5.0, 23,
 'KQQ 017Q', 'VF9SG3C16M7950001', 150, 'APA Insurance', '2026-12-31'),

(18, 118, 539, 'KES', 1, 10, 'Track Facility', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341', 5.0, 18,
 'KRR 018R', 'YV4582AA5M1234567', 100, 'Britam', '2026-12-31'),

(19, 119, 528, 'KES', 1, 10, 'Showroom', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341', 5.0, 29,
 'KSS 019S', 'ZAR93400000765432', 250, 'Jubilee', '2026-12-31'),

-- Grand Tourers (10% markup: 495-506 KES)
(20, 120, 506, 'KES', 1, 10, 'Sports Club', 'https://images.unsplash.com/photo-1503376780353-7e6692767b70', 4.9, 134,
 'KTT 020T', 'W1K3J5EB7RA123456', 1700, 'UAP Old Mutual', '2025-12-31'),

(21, 121, 495, 'KES', 1, 10, 'Beach Resort', 'https://images.unsplash.com/photo-1593941707882-a5bba5338fe2', 4.8, 67,
 'KUU 021U', 'SCFJ4DDA8PGL12345', 800, 'CIC Insurance', '2025-11-30'),

-- CHEAPEST CAR (1 KES base price, 100% markup: 2 KES selling price)
(22, 122, 2, 'KES', 1, 10, 'Downtown', 'https://images.unsplash.com/photo-1592198084033-aade902d1aae', 4.5, 120,
 'KVV 022V', 'WAUZZZFY2N2100001', 5000, 'Madison Insurance', '2025-12-31'),

-- Unavailable vehicles
(1, 1, 550, 'KES', 0, 10, 'With Customer', 'https://images.unsplash.com/photo-1563720223480-1872c94d42c9', 4.9, 45,
 'KXX 023X', 'W1K1770842F654321', 4500, NULL, NULL),

(7, 107, 528, 'KES', 0, 10, 'Service Center', 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b', 4.8, 89,
 'KYY 024Y', 'ZPBKUAZZ7NLA54321', 7800, NULL, NULL);





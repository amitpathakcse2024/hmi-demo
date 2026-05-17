-- EV HMI Database Schema
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'operator', 'viewer')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Guns table (3 charging guns)
CREATE TABLE guns (
    id SERIAL PRIMARY KEY,
    gun_number INTEGER UNIQUE NOT NULL CHECK (gun_number BETWEEN 1 AND 3),
    name VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'charging', 'error', 'offline')),
    current_amps DECIMAL(10, 2) DEFAULT 0,
    voltage_volts DECIMAL(10, 2) DEFAULT 0,
    power_kw DECIMAL(10, 2) DEFAULT 0,
    energy_kwh DECIMAL(10, 2) DEFAULT 0,
    soc_percent INTEGER DEFAULT 0,
    temperature_celsius DECIMAL(5, 2),
    connector_type VARCHAR(20),
    max_power_kw DECIMAL(10, 2) DEFAULT 50,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Energy Meters table
CREATE TABLE meters (
    id SERIAL PRIMARY KEY,
    meter_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    modbus_address INTEGER NOT NULL,
    location VARCHAR(100),
    meter_type VARCHAR(20) DEFAULT 'energy',
    is_active BOOLEAN DEFAULT TRUE,
    last_read TIMESTAMP
);

-- Charging Sessions table
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    gun_id INTEGER REFERENCES guns(id),
    user_id UUID REFERENCES users(id),
    start_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP,
    start_soc INTEGER,
    end_soc INTEGER,
    energy_consumed_kwh DECIMAL(10, 3),
    peak_power_kw DECIMAL(10, 2),
    average_power_kw DECIMAL(10, 2),
    cost_amount DECIMAL(10, 2),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'aborted', 'error')),
    stop_reason VARCHAR(100)
);

-- Events/Alarms table
CREATE TABLE events (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('alarm', 'warning', 'info', 'error')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
    source VARCHAR(50) NOT NULL,
    gun_id INTEGER REFERENCES guns(id),
    meter_id INTEGER REFERENCES meters(id),
    message TEXT NOT NULL,
    details JSONB,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by UUID REFERENCES users(id),
    acknowledged_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- Energy Data table (historical data)
CREATE TABLE energy_data (
    id SERIAL PRIMARY KEY,
    meter_id INTEGER REFERENCES meters(id),
    gun_id INTEGER REFERENCES guns(id),
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    voltage_v DECIMAL(10, 2),
    current_a DECIMAL(10, 2),
    power_kw DECIMAL(10, 3),
    energy_kwh DECIMAL(10, 3),
    power_factor DECIMAL(5, 3),
    frequency_hz DECIMAL(5, 2),
    temperature_c DECIMAL(5, 2)
);

-- Create indexes for performance
CREATE INDEX idx_sessions_gun_id ON sessions(gun_id);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_start_time ON sessions(start_time);
CREATE INDEX idx_events_created_at ON events(created_at);
CREATE INDEX idx_events_acknowledged ON events(acknowledged);
CREATE INDEX idx_energy_data_timestamp ON energy_data(timestamp);
CREATE INDEX idx_energy_data_meter_id ON energy_data(meter_id);

-- Insert default admin user (password: admin123)
INSERT INTO users (username, email, password_hash, role) VALUES 
('admin', 'admin@evhmi.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqYw5T5W8u', 'admin'),
('operator', 'operator@evhmi.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqYw5T5W8u', 'operator'),
('viewer', 'viewer@evhmi.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqYw5T5W8u', 'viewer');

-- Insert 3 guns
INSERT INTO guns (gun_number, name, connector_type, max_power_kw) VALUES 
(1, 'Gun 1 - CCS', 'CCS', 50),
(2, 'Gun 2 - CCS', 'CCS', 50),
(3, 'Gun 3 - CCS', 'CCS', 50);

-- Insert sample meters
INSERT INTO meters (meter_id, name, modbus_address, location) VALUES 
('MTR001', 'Main Meter', 1, 'Main Panel'),
('MTR002', 'Gun 1 Meter', 2, 'Gun 1'),
('MTR003', 'Gun 2 Meter', 3, 'Gun 2'),
('MTR004', 'Gun 3 Meter', 4, 'Gun 3');

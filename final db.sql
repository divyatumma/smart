-- CLEAN SMART HOME DATABASE (FULLY MATCHED)
CREATE DATABASE IF NOT EXISTS SmartHomeDB;
USE SmartHomeDB;

-- USERS TABLE
CREATE TABLE IF NOT EXISTS `User` (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    role ENUM('admin','owner','guest') NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(15),
    password VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- HOME
CREATE TABLE IF NOT EXISTS Home (
    home_id INT PRIMARY KEY AUTO_INCREMENT,
    address VARCHAR(200) NOT NULL,
    owner_id INT,
    FOREIGN KEY (owner_id) REFERENCES `User`(user_id)
        ON DELETE CASCADE
);

-- ROOMS
CREATE TABLE IF NOT EXISTS Room (
    room_id INT PRIMARY KEY AUTO_INCREMENT,
    home_id INT NOT NULL,
    name VARCHAR(50),
    FOREIGN KEY (home_id) REFERENCES Home(home_id)
        ON DELETE CASCADE
);

-- DEVICES
CREATE TABLE IF NOT EXISTS Device (
    device_id INT PRIMARY KEY AUTO_INCREMENT,
    room_id INT NOT NULL,
    type VARCHAR(30),
    brand VARCHAR(30),
    power_rating DECIMAL(7,2),
    status ENUM('ON','OFF') DEFAULT 'OFF',
    FOREIGN KEY (room_id) REFERENCES Room(room_id)
        ON DELETE CASCADE
);

-- SENSOR
CREATE TABLE IF NOT EXISTS Sensor (
    sensor_id INT PRIMARY KEY AUTO_INCREMENT,
    device_id INT NOT NULL,
    type VARCHAR(30),
    last_reading DECIMAL(10,2),
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES Device(device_id)
);

-- ALERTS
CREATE TABLE IF NOT EXISTS Alert (
    alert_id INT PRIMARY KEY AUTO_INCREMENT,
    sensor_id INT NOT NULL,
    alert_type VARCHAR(100),
    severity ENUM('Low','Medium','High'),
    resolved BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sensor_id) REFERENCES Sensor(sensor_id)
);

-- EVENT LOG
CREATE TABLE IF NOT EXISTS EventLog (
    event_id INT PRIMARY KEY AUTO_INCREMENT,
    device_id INT,
    event_type VARCHAR(100),
    value DECIMAL(10,2),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ENERGY USAGE
CREATE TABLE IF NOT EXISTS EnergyUsage (
    usage_id INT PRIMARY KEY AUTO_INCREMENT,
    device_id INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    energy_consumed DECIMAL(10,2),
    cost DECIMAL(10,2),
    FOREIGN KEY (device_id) REFERENCES Device(device_id)
);

-- MAINTENANCE LOG
CREATE TABLE IF NOT EXISTS MaintenanceLog (
    maintenance_id INT PRIMARY KEY AUTO_INCREMENT,
    device_id INT,
    description VARCHAR(255),
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ======================
-- STORED PROCEDURES
-- ======================

DELIMITER //

-- AUTH
CREATE PROCEDURE GetUserByEmail(IN p_email VARCHAR(100))
BEGIN
    SELECT user_id, name, role, email, phone, password
    FROM `User`
    WHERE email = p_email;
END //

CREATE PROCEDURE RegisterUser(IN p_name VARCHAR(50), IN p_role VARCHAR(20), IN p_email VARCHAR(100), IN p_phone VARCHAR(15), IN p_password VARCHAR(255))
BEGIN
    INSERT INTO `User` (name, role, email, phone, password)
    VALUES (p_name, p_role, p_email, p_phone, p_password);
END //

CREATE PROCEDURE ResetUserPassword(IN p_user_id INT, IN p_password VARCHAR(255))
BEGIN
    UPDATE User SET password = p_password WHERE user_id = p_user_id;
END //

-- OWNER HOMES
CREATE PROCEDURE GetHomesByOwner(IN p_owner_id INT)
BEGIN
    SELECT h.home_id, h.address,
        COUNT(DISTINCT r.room_id) AS rooms,
        COUNT(DISTINCT d.device_id) AS devices
    FROM Home h
    LEFT JOIN Room r ON h.home_id = r.home_id
    LEFT JOIN Device d ON r.room_id = d.room_id
    WHERE h.owner_id = p_owner_id
    GROUP BY h.home_id;
END //

CREATE PROCEDURE AddHomeToUserProc(IN p_owner_id INT, IN p_address VARCHAR(200))
BEGIN
    INSERT INTO Home(owner_id, address) VALUES(p_owner_id, p_address);
END //

CREATE PROCEDURE UpdateHomeAddressProc(IN p_home_id INT, IN p_address VARCHAR(200))
BEGIN
    UPDATE Home SET address = p_address WHERE home_id = p_home_id;
END //

CREATE PROCEDURE DeleteHomeProc(IN p_home_id INT)
BEGIN
    DELETE FROM Home WHERE home_id = p_home_id;
END //

-- ROOMS
CREATE PROCEDURE GetRoomsByHome(IN p_home_id INT)
BEGIN
    SELECT room_id, name
    FROM Room
    WHERE home_id = p_home_id;
END //

CREATE PROCEDURE AddRoomToHomeProc(IN p_home_id INT, IN p_name VARCHAR(50))
BEGIN
    INSERT INTO Room(home_id, name) VALUES(p_home_id, p_name);
END //

CREATE PROCEDURE UpdateRoomNameProc(IN p_room_id INT, IN p_name VARCHAR(50))
BEGIN
    UPDATE Room SET name = p_name WHERE room_id = p_room_id;
END //

CREATE PROCEDURE DeleteRoomProc(IN p_room_id INT)
BEGIN
    DELETE FROM Room WHERE room_id = p_room_id;
END //

-- DEVICES
CREATE PROCEDURE GetDevicesByRoom(IN p_room_id INT)
BEGIN
    SELECT * FROM Device WHERE room_id = p_room_id;
END //

CREATE PROCEDURE AddDeviceToRoomProc(IN p_room_id INT, IN p_type VARCHAR(30), IN p_brand VARCHAR(30), IN p_power DECIMAL(7,2), IN p_status VARCHAR(10))
BEGIN
    INSERT INTO Device(room_id, type, brand, power_rating, status)
    VALUES (p_room_id, p_type, p_brand, p_power, p_status);
END //

CREATE PROCEDURE UpdateDeviceProc(IN p_device_id INT, IN p_type VARCHAR(30), IN p_brand VARCHAR(30), IN p_power DECIMAL(7,2), IN p_status VARCHAR(10))
BEGIN
    UPDATE Device SET type = p_type, brand = p_brand, power_rating = p_power, status = p_status
    WHERE device_id = p_device_id;
END //

CREATE PROCEDURE DeleteDeviceProc(IN p_device_id INT)
BEGIN
    DELETE FROM Device WHERE device_id = p_device_id;
END //

CREATE PROCEDURE LogDeviceEventProc(IN p_device_id INT, IN p_event_type VARCHAR(100), IN p_value DECIMAL(10,2))
BEGIN
    INSERT INTO EventLog(device_id, event_type, value)
    VALUES(p_device_id, p_event_type, p_value);
END //

-- SENSORS
CREATE PROCEDURE AddSensorToDeviceProc(IN p_device_id INT, IN p_type VARCHAR(30), IN p_last DECIMAL(10,2))
BEGIN
    INSERT INTO Sensor(device_id, type, last_reading)
    VALUES(p_device_id, p_type, p_last);
END //

CREATE PROCEDURE GetSensorsByDevice(IN p_device_id INT)
BEGIN
    SELECT * FROM Sensor WHERE device_id = p_device_id;
END //

CREATE PROCEDURE UpdateSensorReadingProc(IN p_sensor_id INT, IN p_value DECIMAL(10,2))
BEGIN
    UPDATE Sensor SET last_reading = p_value WHERE sensor_id = p_sensor_id;
END //

-- AUTOMATION RULES
CREATE PROCEDURE GetAutomationRulesByOwner(IN p_owner_id INT)
BEGIN
    SELECT * FROM AutomationRule WHERE created_by = p_owner_id;
END //

CREATE PROCEDURE AddAutomationRuleProc(IN p_home INT, IN p_user INT, IN p_trigger VARCHAR(200), IN p_action VARCHAR(200), IN p_priority INT)
BEGIN
    INSERT INTO AutomationRule(home_id, created_by, trigger_condition, action, priority)
    VALUES(p_home, p_user, p_trigger, p_action, p_priority);
END //

CREATE PROCEDURE UpdateAutomationRuleProc(IN p_rule INT, IN p_trigger VARCHAR(200), IN p_action VARCHAR(200), IN p_priority INT)
BEGIN
    UPDATE AutomationRule SET trigger_condition = p_trigger, action = p_action, priority = p_priority
    WHERE rule_id = p_rule;
END //

CREATE PROCEDURE DeleteAutomationRuleProc(IN p_rule INT)
BEGIN
    DELETE FROM AutomationRule WHERE rule_id = p_rule;
END //

-- ALERTS BY OWNER
CREATE PROCEDURE GetAlertsByOwnerProc(IN p_owner_id INT)
BEGIN
    SELECT a.*, s.type AS sensor_type, r.name AS room_name, h.address
    FROM Alert a
    JOIN Sensor s ON a.sensor_id = s.sensor_id
    JOIN Device d ON s.device_id = d.device_id
    JOIN Room r ON d.room_id = r.room_id
    JOIN Home h ON r.home_id = h.home_id
    WHERE h.owner_id = p_owner_id;
END //

-- ENERGY USAGE BY OWNER
CREATE PROCEDURE GetEnergyUsageByOwnerProc(IN p_owner_id INT)
BEGIN
    SELECT h.home_id, r.room_id, e.energy_consumed, e.cost
    FROM EnergyUsage e
    JOIN Device d ON e.device_id = d.device_id
    JOIN Room r ON d.room_id = r.room_id
    JOIN Home h ON r.home_id = h.home_id
    WHERE h.owner_id = p_owner_id;
END //

-- GUEST PROCEDURES
CREATE PROCEDURE GetAllHomesForGuest()
BEGIN
    SELECT h.home_id, h.address, u.name AS owner
    FROM Home h
    JOIN `User` u ON h.owner_id = u.user_id;
END //

CREATE PROCEDURE GetAllDevicesForGuest()
BEGIN
    SELECT d.device_id, d.type, d.brand, r.name AS room
    FROM Device d
    JOIN Room r ON d.room_id = r.room_id;
END //

-- ADMIN
CREATE PROCEDURE GetAllUsers()
BEGIN
    SELECT user_id, name, role, email, phone FROM `User`;
END //

CREATE PROCEDURE UpdateUserProc(IN p_user INT, IN p_name VARCHAR(50), IN p_email VARCHAR(100), IN p_phone VARCHAR(15), IN p_role VARCHAR(20))
BEGIN
    UPDATE `User` 
    SET name=p_name, email=p_email, phone=p_phone, role=p_role
    WHERE user_id = p_user;
END //

CREATE PROCEDURE DeleteUserProc(IN p_user INT)
BEGIN
    DELETE FROM `User` WHERE user_id = p_user;
END //

DELIMITER ;

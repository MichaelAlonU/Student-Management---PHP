-- =====================================================
-- STUDENT MANAGEMENT SYSTEM DATABASE
-- =====================================================

CREATE DATABASE IF NOT EXISTS student_management;
USE student_management;

-- Students table
CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    
    -- Personal info
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20),
    date_of_birth DATE,
    
    -- Academic info
    course VARCHAR(100) NOT NULL,
    enrollment_date DATE NOT NULL,
    grade DECIMAL(3,2) CHECK (grade >= 0 AND grade <= 4),
    status ENUM('active', 'inactive', 'graduated') DEFAULT 'active',
    
    -- Photo
    photo LONGTEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes
    INDEX idx_name (first_name, last_name),
    INDEX idx_email (email),
    INDEX idx_course (course),
    INDEX idx_status (status),
    INDEX idx_grade (grade)
    
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample data
INSERT INTO students (first_name, last_name, email, phone, date_of_birth, course, enrollment_date, grade, status) VALUES
('John', 'Doe', 'john.doe@example.com', '555-0101', '2000-05-15', 'Computer Science', '2020-09-01', 3.75, 'active'),
('Jane', 'Smith', 'jane.smith@example.com', '555-0102', '1999-08-22', 'Mathematics', '2019-09-01', 3.90, 'active'),
('Bob', 'Johnson', 'bob.j@example.com', '555-0103', '2001-03-10', 'Physics', '2021-09-01', 3.50, 'active'),
('Alice', 'Williams', 'alice.w@example.com', '555-0104', '2000-11-30', 'Computer Science', '2020-09-01', 3.85, 'active'),
('Charlie', 'Brown', 'charlie.b@example.com', '555-0105', '1998-07-18', 'Engineering', '2018-09-01', 3.95, 'graduated');

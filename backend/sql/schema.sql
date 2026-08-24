-- ============================================================
-- EliteCare Health Portal — MySQL Schema
-- Run this after creating/selecting the elitecare_db database.
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------
-- 1. USERS  (core auth table for all roles)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(150)  NOT NULL,
  email         VARCHAR(150)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  phone         VARCHAR(30)   NULL,
  role          ENUM('patient','doctor','admin') NOT NULL DEFAULT 'patient',
  status        ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 2. PATIENT PROFILES (1:1 with users where role='patient')
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_profiles (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  user_id                 INT NOT NULL UNIQUE,
  date_of_birth           DATE NULL,
  gender                  ENUM('Male','Female','Other') NULL,
  blood_group             VARCHAR(5) NULL,
  address                 VARCHAR(255) NULL,
  has_diabetes            TINYINT(1) DEFAULT 0,
  has_hypertension        TINYINT(1) DEFAULT 0,
  has_asthma              TINYINT(1) DEFAULT 0,
  has_thyroid             TINYINT(1) DEFAULT 0,
  has_heart_issue         TINYINT(1) DEFAULT 0,
  other_conditions        TEXT NULL,
  emergency_contact_name  VARCHAR(150) NULL,
  emergency_contact_phone VARCHAR(30)  NULL,
  CONSTRAINT fk_patient_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 3. DOCTOR PROFILES (1:1 with users where role='doctor')
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doctor_profiles (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL UNIQUE,
  specialization  VARCHAR(100) NOT NULL DEFAULT 'General Practitioner',
  experience      VARCHAR(50)  NULL,
  rating          DECIMAL(2,1) DEFAULT 4.5,
  location        VARCHAR(150) NULL,
  bio             TEXT NULL,
  consultation_fee DECIMAL(10,2) DEFAULT 90.00,
  image_url       VARCHAR(255) NULL,
  is_available    TINYINT(1) DEFAULT 1,
  CONSTRAINT fk_doctor_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 4. DOCTOR AVAILABILITY SLOTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doctor_slots (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  doctor_id   INT NOT NULL,
  slot_date   DATE NOT NULL,
  slot_time   VARCHAR(20) NOT NULL,
  is_booked   TINYINT(1) DEFAULT 0,
  CONSTRAINT fk_slot_doctor FOREIGN KEY (doctor_id) REFERENCES doctor_profiles(id) ON DELETE CASCADE,
  UNIQUE KEY uq_doctor_slot (doctor_id, slot_date, slot_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 5. HOSPITALS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS hospitals (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(150) NOT NULL,
  type            VARCHAR(100) NULL,
  address         VARCHAR(255) NULL,
  phone           VARCHAR(30)  NULL,
  rating          DECIMAL(2,1) DEFAULT 4.0,
  beds_available  INT DEFAULT 0,
  is_emergency    TINYINT(1) DEFAULT 0,
  latitude        DECIMAL(10,6) NULL,
  longitude       DECIMAL(10,6) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 6. APPOINTMENTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  patient_id      INT NOT NULL,
  doctor_id       INT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time VARCHAR(20) NOT NULL,
  reason          VARCHAR(255) NULL,
  fee             DECIMAL(10,2) DEFAULT 0,
  status          ENUM('Scheduled','Completed','Cancelled') NOT NULL DEFAULT 'Scheduled',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_appt_patient FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_appt_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 7. MEDICAL HISTORY / RECORDS  (Patient Medical History feature)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medical_records (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  patient_id      INT NOT NULL,
  doctor_id       INT NULL,
  appointment_id  INT NULL,
  record_date     DATE NOT NULL,
  record_type     VARCHAR(100) NOT NULL,   -- e.g. Consultation, Lab Report, Surgery, Diagnosis
  diagnosis       VARCHAR(255) NULL,
  notes           TEXT NULL,
  attachment_name VARCHAR(255) NULL,
  attachment_url  VARCHAR(255) NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_record_patient FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_record_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor_profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_record_appt    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 8. PRESCRIPTIONS  (Patient Prescription History feature)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prescriptions (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  patient_id      INT NOT NULL,
  doctor_id       INT NOT NULL,
  appointment_id  INT NULL,
  prescription_date DATE NOT NULL,
  diagnosis       VARCHAR(255) NULL,
  notes           TEXT NULL,
  status          ENUM('Active','Completed','Expired') NOT NULL DEFAULT 'Active',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_presc_patient FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_presc_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_presc_appt    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Individual medicines within a prescription (one prescription -> many medicines)
CREATE TABLE IF NOT EXISTS prescription_items (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  prescription_id INT NOT NULL,
  medicine_name   VARCHAR(150) NOT NULL,
  dosage          VARCHAR(100) NULL,        -- e.g. "500mg"
  frequency       VARCHAR(100) NULL,        -- e.g. "Twice a day, after food"
  duration        VARCHAR(100) NULL,        -- e.g. "7 days"
  instructions    VARCHAR(255) NULL,
  CONSTRAINT fk_item_prescription FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 9. NOTIFICATIONS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  title       VARCHAR(150) NOT NULL,
  message     VARCHAR(255) NULL,
  is_read     TINYINT(1) DEFAULT 0,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 10. AUDIT LOG (Admin Dashboard)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  actor_id    INT NULL,
  action      VARCHAR(150) NOT NULL,
  details     VARCHAR(255) NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

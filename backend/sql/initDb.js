/**
 * One-shot DB bootstrap script.
 * 1) Runs schema.sql (creates all tables if they don't exist)
 * 2) Seeds demo accounts + sample doctors/hospitals so the app is usable immediately
 *
 * Usage:  npm run db:init      (from the backend/ folder)
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "elitecare_db",
    multipleStatements: true,
  });

  console.log("▶ Connected to MySQL. Running schema.sql ...");
  const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await connection.query(schemaSql);
  console.log("✅ Schema created / verified.");

  // ---------- Seed demo users ----------
  const demoUsers = [
    { name: "John Doe", email: "john.doe@example.com", password: "patient123", role: "patient", phone: "+1 555 010 1111" },
    { name: "Dr. Sarah Johnson", email: "doctor@elitecare.com", password: "doctor123", role: "doctor", phone: "+1 555 010 2222" },
    { name: "System Administrator", email: "admin@elitecare.com", password: "admin123", role: "admin", phone: "+1 555 010 3333" },
  ];

  const userIds = {};
  for (const u of demoUsers) {
    const [existing] = await connection.query("SELECT id FROM users WHERE email = ?", [u.email]);
    if (existing.length) {
      userIds[u.email] = existing[0].id;
      continue;
    }
    const hash = await bcrypt.hash(u.password, 10);
    const [result] = await connection.query(
      "INSERT INTO users (full_name, email, password_hash, phone, role) VALUES (?,?,?,?,?)",
      [u.name, u.email, hash, u.phone, u.role]
    );
    userIds[u.email] = result.insertId;
  }
  console.log("✅ Demo users ready:", Object.keys(userIds));

  // Patient profile
  await connection.query(
    `INSERT INTO patient_profiles (user_id, blood_group, address, emergency_contact_name, emergency_contact_phone)
     VALUES (?,?,?,?,?)
     ON DUPLICATE KEY UPDATE blood_group = VALUES(blood_group)`,
    [userIds["john.doe@example.com"], "O+", "221B Baker Street, Springfield", "Jane Doe", "+1 555 010 9999"]
  );

  // Doctor profile
  const [existingDoctor] = await connection.query(
    "SELECT id FROM doctor_profiles WHERE user_id = ?",
    [userIds["doctor@elitecare.com"]]
  );
  let doctorProfileId;
  if (existingDoctor.length) {
    doctorProfileId = existingDoctor[0].id;
  } else {
    const [docRes] = await connection.query(
      `INSERT INTO doctor_profiles (user_id, specialization, experience, rating, location, bio, consultation_fee, is_available)
       VALUES (?,?,?,?,?,?,?,1)`,
      [userIds["doctor@elitecare.com"], "Cardiologist", "12 years", 4.8, "EliteCare Main Campus",
       "Senior cardiologist specializing in preventive heart care.", 120.0]
    );
    doctorProfileId = docRes.insertId;
  }

  // A few extra sample doctors (for Find-a-Doctor / Admin lists), all under one shared password for demo
  const extraDoctors = [
    { name: "Dr. Alan Fischer", email: "alan.fischer@elitecare.com", spec: "Neurologist", fee: 115 },
    { name: "Dr. Meera Nair", email: "meera.nair@elitecare.com", spec: "Dermatologist", fee: 95 },
    { name: "Dr. Wei Chen", email: "wei.chen@elitecare.com", spec: "Pediatrician", fee: 85 },
  ];
  for (const d of extraDoctors) {
    const [ex] = await connection.query("SELECT id FROM users WHERE email = ?", [d.email]);
    let uid;
    if (ex.length) {
      uid = ex[0].id;
    } else {
      const hash = await bcrypt.hash("doctor123", 10);
      const [r] = await connection.query(
        "INSERT INTO users (full_name, email, password_hash, role) VALUES (?,?,?,'doctor')",
        [d.name, d.email, hash]
      );
      uid = r.insertId;
    }
    const [exProfile] = await connection.query("SELECT id FROM doctor_profiles WHERE user_id = ?", [uid]);
    if (!exProfile.length) {
      await connection.query(
        `INSERT INTO doctor_profiles (user_id, specialization, experience, rating, location, bio, consultation_fee, is_available)
         VALUES (?,?,?,?,?,?,?,1)`,
        [uid, d.spec, "8 years", 4.6, "EliteCare Main Campus", `Experienced ${d.spec}.`, d.fee]
      );
    }
  }
  console.log("✅ Doctor profiles ready.");

  // Sample hospital
  const [hospCheck] = await connection.query("SELECT id FROM hospitals LIMIT 1");
  if (!hospCheck.length) {
    await connection.query(
      `INSERT INTO hospitals (name, type, address, phone, rating, beds_available, is_emergency, latitude, longitude)
       VALUES ('EliteCare General Hospital','Multi-Specialty','100 Wellness Ave, Springfield','+1 555 900 4000',4.7,42,1,40.7128,-74.0060)`
    );
  }

  // Sample appointment (patient <-> doctor)
  const [apptCheck] = await connection.query("SELECT id FROM appointments LIMIT 1");
  let appointmentId;
  if (!apptCheck.length) {
    const [apptRes] = await connection.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason, fee, status)
       VALUES (?,?,CURDATE(),'10:30 AM','Routine heart checkup',120.00,'Completed')`,
      [userIds["john.doe@example.com"], doctorProfileId]
    );
    appointmentId = apptRes.insertId;
  }

  // Sample medical record (Medical History feature)
  const [recCheck] = await connection.query("SELECT id FROM medical_records LIMIT 1");
  if (!recCheck.length) {
    await connection.query(
      `INSERT INTO medical_records (patient_id, doctor_id, appointment_id, record_date, record_type, diagnosis, notes)
       VALUES (?,?,?,CURDATE(),'Consultation','Mild Hypertension','Advised to reduce salt intake and monitor BP weekly.')`,
      [userIds["john.doe@example.com"], doctorProfileId, appointmentId || null]
    );
  }

  // Sample prescription + items (Prescription History feature)
  const [presCheck] = await connection.query("SELECT id FROM prescriptions LIMIT 1");
  if (!presCheck.length) {
    const [presRes] = await connection.query(
      `INSERT INTO prescriptions (patient_id, doctor_id, appointment_id, prescription_date, diagnosis, notes, status)
       VALUES (?,?,?,CURDATE(),'Mild Hypertension','Follow up in 2 weeks','Active')`,
      [userIds["john.doe@example.com"], doctorProfileId, appointmentId || null]
    );
    await connection.query(
      `INSERT INTO prescription_items (prescription_id, medicine_name, dosage, frequency, duration, instructions)
       VALUES (?,?,?,?,?,?)`,
      [presRes.insertId, "Amlodipine", "5mg", "Once daily", "30 days", "Take in the morning, with or without food"]
    );
    await connection.query(
      `INSERT INTO prescription_items (prescription_id, medicine_name, dosage, frequency, duration, instructions)
       VALUES (?,?,?,?,?,?)`,
      [presRes.insertId, "Aspirin", "75mg", "Once daily", "30 days", "Take after food"]
    );
  }

  console.log("🎉 Database seed complete. Demo logins:");
  console.log("   Patient -> john.doe@example.com / patient123");
  console.log("   Doctor  -> doctor@elitecare.com / doctor123");
  console.log("   Admin   -> admin@elitecare.com / admin123");

  await connection.end();
}

run().catch((err) => {
  console.error("❌ DB init failed:", err);
  process.exit(1);
});

const { pool } = require("../config/db");

// ============================================================
// Helper
// ============================================================

function resolvePatientId(req) {
  if (req.user.role === "patient") return req.user.id;

  const paramId = req.params.patientId || req.query.patientId;

  return paramId ? Number(paramId) : null;
}


// ============================================================
// PROFILE
// ============================================================

async function getProfile(req, res, next) {
  try {
    const patientId = resolvePatientId(req);

    if (!patientId) {
      return res.status(400).json({
        error: "patientId is required."
      });
    }

    const [rows] = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.phone,
        p.date_of_birth,
        p.gender,
        p.blood_group,
        p.address,
        p.has_diabetes,
        p.has_hypertension,
        p.has_asthma,
        p.has_thyroid,
        p.has_heart_issue,
        p.other_conditions,
        p.emergency_contact_name,
        p.emergency_contact_phone
       FROM users u
       LEFT JOIN patient_profiles p
         ON p.user_id = u.id
       WHERE u.id = ?
       AND u.role = 'patient'`,
      [patientId]
    );

    if (!rows.length) {
      return res.status(404).json({
        error: "Patient not found."
      });
    }

    res.json({
      profile: rows[0]
    });

  } catch (err) {
    next(err);
  }
}


// ============================================================
// UPDATE PROFILE
// ============================================================

async function updateProfile(req, res, next) {
  try {
    const patientId = req.user.id;

    const {
      fullName,
      phone,
      dateOfBirth,
      gender,
      bloodGroup,
      address,
      hasDiabetes,
      hasHypertension,
      hasAsthma,
      hasThyroid,
      hasHeartIssue,
      otherConditions,
      emergencyContactName,
      emergencyContactPhone
    } = req.body;

    if (fullName || phone) {
      await pool.query(
        `UPDATE users
         SET
           full_name = COALESCE(?, full_name),
           phone = COALESCE(?, phone)
         WHERE id = ?`,
        [
          fullName || null,
          phone || null,
          patientId
        ]
      );
    }

    await pool.query(
      `INSERT INTO patient_profiles
       (
         user_id,
         date_of_birth,
         gender,
         blood_group,
         address,
         has_diabetes,
         has_hypertension,
         has_asthma,
         has_thyroid,
         has_heart_issue,
         other_conditions,
         emergency_contact_name,
         emergency_contact_phone
       )
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)

       ON DUPLICATE KEY UPDATE
         date_of_birth = VALUES(date_of_birth),
         gender = VALUES(gender),
         blood_group = VALUES(blood_group),
         address = VALUES(address),
         has_diabetes = VALUES(has_diabetes),
         has_hypertension = VALUES(has_hypertension),
         has_asthma = VALUES(has_asthma),
         has_thyroid = VALUES(has_thyroid),
         has_heart_issue = VALUES(has_heart_issue),
         other_conditions = VALUES(other_conditions),
         emergency_contact_name = VALUES(emergency_contact_name),
         emergency_contact_phone = VALUES(emergency_contact_phone)`,
      [
        patientId,
        dateOfBirth || null,
        gender || null,
        bloodGroup || null,
        address || null,
        !!hasDiabetes,
        !!hasHypertension,
        !!hasAsthma,
        !!hasThyroid,
        !!hasHeartIssue,
        otherConditions || null,
        emergencyContactName || null,
        emergencyContactPhone || null
      ]
    );

    res.json({
      message: "Profile updated successfully."
    });

  } catch (err) {
    next(err);
  }
}


// ============================================================
// APPOINTMENTS
// ============================================================

async function getAppointments(req, res, next) {
  try {
    const patientId = resolvePatientId(req);

    if (!patientId) {
      return res.status(400).json({
        error: "patientId is required."
      });
    }

    const [rows] = await pool.query(
      `SELECT
        a.id,
        a.appointment_date,
        a.appointment_time,
        a.reason,
        a.fee,
        a.status,
        du.full_name AS doctor_name,
        dp.specialization
       FROM appointments a
       JOIN doctor_profiles dp
         ON dp.id = a.doctor_id
       JOIN users du
         ON du.id = dp.user_id
       WHERE a.patient_id = ?
       ORDER BY
         a.appointment_date DESC,
         a.id DESC`,
      [patientId]
    );

    res.json({
      appointments: rows
    });

  } catch (err) {
    next(err);
  }
}


async function bookAppointment(req, res, next) {
  try {
    const patientId = req.user.id;

    const {
      doctorId,
      date,
      time,
      reason,
      fee
    } = req.body;

    if (!doctorId || !date || !time) {
      return res.status(400).json({
        error: "doctorId, date and time are required."
      });
    }

    const [result] = await pool.query(
      `INSERT INTO appointments
       (
         patient_id,
         doctor_id,
         appointment_date,
         appointment_time,
         reason,
         fee,
         status
       )
       VALUES (?,?,?,?,?,?, 'Scheduled')`,
      [
        patientId,
        doctorId,
        date,
        time,
        reason || null,
        fee || 0
      ]
    );

    res.status(201).json({
      message: "Appointment booked.",
      appointmentId: result.insertId
    });

  } catch (err) {
    next(err);
  }
}


async function cancelAppointment(req, res, next) {
  try {
    const patientId = req.user.id;
    const { id } = req.params;

    const [result] = await pool.query(
      `UPDATE appointments
       SET status = 'Cancelled'
       WHERE id = ?
       AND patient_id = ?`,
      [
        id,
        patientId
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        error: "Appointment not found."
      });
    }

    res.json({
      message: "Appointment cancelled."
    });

  } catch (err) {
    next(err);
  }
}


// ============================================================
// MEDICAL HISTORY
// ============================================================

async function getMedicalHistory(req, res, next) {
  try {
    const patientId = resolvePatientId(req);

    if (!patientId) {
      return res.status(400).json({
        error: "patientId is required."
      });
    }

    const [rows] = await pool.query(
      `SELECT
        mr.id,
        mr.record_date,
        mr.record_type,
        mr.diagnosis,
        mr.notes,
        mr.attachment_name,
        mr.attachment_url,
        du.full_name AS doctor_name
       FROM medical_records mr
       LEFT JOIN doctor_profiles dp
         ON dp.id = mr.doctor_id
       LEFT JOIN users du
         ON du.id = dp.user_id
       WHERE mr.patient_id = ?
       ORDER BY
         mr.record_date DESC,
         mr.id DESC`,
      [patientId]
    );

    res.json({
      records: rows
    });

  } catch (err) {
    next(err);
  }
}


async function addMedicalHistory(req, res, next) {
  try {
    const {
      patientId,
      recordDate,
      recordType,
      diagnosis,
      notes,
      attachmentName,
      attachmentUrl,
      appointmentId
    } = req.body;

    if (!patientId || !recordDate || !recordType) {
      return res.status(400).json({
        error:
          "patientId, recordDate and recordType are required."
      });
    }

    let doctorProfileId = null;

    if (req.user.role === "doctor") {
      const [dp] = await pool.query(
        `SELECT id
         FROM doctor_profiles
         WHERE user_id = ?`,
        [req.user.id]
      );

      doctorProfileId =
        dp.length ? dp[0].id : null;
    }

    const [result] = await pool.query(
      `INSERT INTO medical_records
       (
         patient_id,
         doctor_id,
         appointment_id,
         record_date,
         record_type,
         diagnosis,
         notes,
         attachment_name,
         attachment_url
       )
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        patientId,
        doctorProfileId,
        appointmentId || null,
        recordDate,
        recordType,
        diagnosis || null,
        notes || null,
        attachmentName || null,
        attachmentUrl || null
      ]
    );

    res.status(201).json({
      message: "Medical record added.",
      recordId: result.insertId
    });

  } catch (err) {
    next(err);
  }
}
// ---------------- Daily Calories ----------------

// GET /api/patients/calories
async function getCalories(req, res, next) {
  try {
    const patientId = req.user.id;

    // Daily calorie target
    // Abhi default 2000 rakha hai.
    const targetCalories = 2000;

    // Today's meals
    const [meals] = await pool.query(
      `SELECT
          id,
          meal_title AS mealTitle,
          calories,
          meal_type AS type,
          DATE_FORMAT(meal_time, '%h:%i %p') AS time
       FROM calorie_meals
       WHERE patient_id = ?
         AND DATE(meal_time) = CURDATE()
       ORDER BY meal_time ASC`,
      [patientId]
    );

    const currentCalories = meals.reduce(
      (total, meal) => total + Number(meal.calories),
      0
    );

    const remainingCalories = Math.max(
      targetCalories - currentCalories,
      0
    );

    const percentage = Math.min(
      Math.round((currentCalories / targetCalories) * 100),
      100
    );

    res.json({
      targetCalories,
      currentCalories,
      remainingCalories,
      percentage,
      meals,
    });
  } catch (err) {
    next(err);
  }
}


// GET /api/patients/calories/meals
async function getCalorieMeals(req, res, next) {
  try {
    const patientId = req.user.id;

    const [meals] = await pool.query(
      `SELECT
          id,
          meal_title AS mealTitle,
          calories,
          meal_type AS type,
          DATE_FORMAT(meal_time, '%h:%i %p') AS time,
          meal_time AS mealTime
       FROM calorie_meals
       WHERE patient_id = ?
         AND DATE(meal_time) = CURDATE()
       ORDER BY meal_time ASC`,
      [patientId]
    );

    res.json({
      meals,
      totalCalories: meals.reduce(
        (total, meal) => total + Number(meal.calories),
        0
      ),
    });
  } catch (err) {
    next(err);
  }
}


// POST /api/patients/calories/meals
async function addCalorieMeal(req, res, next) {
  try {
    const patientId = req.user.id;

    const {
      mealTitle,
      calories,
      type,
      mealTime,
    } = req.body;

    // Validation
    if (!mealTitle || calories === undefined || !type) {
      return res.status(400).json({
        error: "mealTitle, calories and type are required.",
      });
    }

    if (Number(calories) <= 0) {
      return res.status(400).json({
        error: "Calories must be greater than 0.",
      });
    }

    const validTypes = [
      "Breakfast",
      "Lunch",
      "Dinner",
      "Snack",
    ];

    if (!validTypes.includes(type)) {
      return res.status(400).json({
        error: "Invalid meal type.",
        allowedTypes: validTypes,
      });
    }

    const [result] = await pool.query(
      `INSERT INTO calorie_meals
        (patient_id, meal_title, calories, meal_type, meal_time)
       VALUES (?, ?, ?, ?, COALESCE(?, NOW()))`,
      [
        patientId,
        mealTitle,
        Number(calories),
        type,
        mealTime || null,
      ]
    );

    res.status(201).json({
      message: "Meal logged successfully.",
      mealId: result.insertId,
      xpEarned: 20,
    });
  } catch (err) {
    next(err);
  }
}


// DELETE /api/patients/calories/meals/:id
async function deleteCalorieMeal(req, res, next) {
  try {
    const patientId = req.user.id;
    const { id } = req.params;

    const [result] = await pool.query(
      `DELETE FROM calorie_meals
       WHERE id = ? AND patient_id = ?`,
      [id, patientId]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        error: "Meal not found.",
      });
    }

    res.json({
      message: "Meal deleted successfully.",
    });
  } catch (err) {
    next(err);
  }
}


// ============================================================
// PRESCRIPTIONS
// ============================================================

async function getPrescriptions(req, res, next) {
  try {
    const patientId = resolvePatientId(req);

    if (!patientId) {
      return res.status(400).json({
        error: "patientId is required."
      });
    }

    const [prescriptions] = await pool.query(
      `SELECT
        pr.id,
        pr.prescription_date,
        pr.diagnosis,
        pr.notes,
        pr.status,
        du.full_name AS doctor_name,
        dp.specialization
       FROM prescriptions pr
       JOIN doctor_profiles dp
         ON dp.id = pr.doctor_id
       JOIN users du
         ON du.id = dp.user_id
       WHERE pr.patient_id = ?
       ORDER BY
         pr.prescription_date DESC,
         pr.id DESC`,
      [patientId]
    );

    if (!prescriptions.length) {
      return res.json({
        prescriptions: []
      });
    }

    const ids = prescriptions.map(
      (p) => p.id
    );

    const [items] = await pool.query(
      `SELECT *
       FROM prescription_items
       WHERE prescription_id IN (?)`,
      [ids]
    );

    const grouped =
      prescriptions.map((p) => ({
        ...p,
        medicines: items.filter(
          (i) =>
            i.prescription_id === p.id
        )
      }));

    res.json({
      prescriptions: grouped
    });

  } catch (err) {
    next(err);
  }
}


async function addPrescription(req, res, next) {
  try {
    const {
      patientId,
      prescriptionDate,
      diagnosis,
      notes,
      appointmentId,
      medicines
    } = req.body;

    if (
      !patientId ||
      !prescriptionDate ||
      !Array.isArray(medicines) ||
      !medicines.length
    ) {
      return res.status(400).json({
        error:
          "patientId, prescriptionDate and at least one medicine are required."
      });
    }

    const [dp] = await pool.query(
      `SELECT id
       FROM doctor_profiles
       WHERE user_id = ?`,
      [req.user.id]
    );

    if (!dp.length) {
      return res.status(400).json({
        error:
          "Doctor profile not found for the current user."
      });
    }

    const doctorProfileId = dp[0].id;

    const [result] = await pool.query(
      `INSERT INTO prescriptions
       (
         patient_id,
         doctor_id,
         appointment_id,
         prescription_date,
         diagnosis,
         notes,
         status
       )
       VALUES (?,?,?,?,?,?, 'Active')`,
      [
        patientId,
        doctorProfileId,
        appointmentId || null,
        prescriptionDate,
        diagnosis || null,
        notes || null
      ]
    );

    for (const m of medicines) {
      await pool.query(
        `INSERT INTO prescription_items
         (
           prescription_id,
           medicine_name,
           dosage,
           frequency,
           duration,
           instructions
         )
         VALUES (?,?,?,?,?,?)`,
        [
          result.insertId,
          m.name,
          m.dosage || null,
          m.frequency || null,
          m.duration || null,
          m.instructions || null
        ]
      );
    }

    res.status(201).json({
      message: "Prescription created.",
      prescriptionId: result.insertId
    });

  } catch (err) {
    next(err);
  }
}


// ============================================================
// WELLNESS - HYDRATION
// ============================================================

async function getHydration(req, res, next) {
  try {
    const patientId = req.user.id;

    const [rows] = await pool.query(
      `SELECT
        glasses,
        goal_glasses,
        xp_earned,
        hydration_date
       FROM wellness_hydration
       WHERE patient_id = ?
       AND hydration_date = CURDATE()
       LIMIT 1`,
      [patientId]
    );

    if (!rows.length) {
      return res.json({
        glasses: 0,
        goalGlasses: 8,
        xpEarned: 0,
        remainingGlasses: 8
      });
    }

    const data = rows[0];

    res.json({
      glasses: data.glasses,
      goalGlasses: data.goal_glasses,
      xpEarned: data.xp_earned,
      remainingGlasses: Math.max(
        data.goal_glasses - data.glasses,
        0
      )
    });

  } catch (err) {
    next(err);
  }
}


async function addHydration(req, res, next) {
  try {
    const patientId = req.user.id;

    const glassesToAdd = Number(
      req.body.glasses || 1
    );

    if (
      !Number.isInteger(glassesToAdd) ||
      glassesToAdd < 1
    ) {
      return res.status(400).json({
        error:
          "glasses must be a positive integer."
      });
    }

    const [existing] = await pool.query(
      `SELECT
        glasses,
        goal_glasses
       FROM wellness_hydration
       WHERE patient_id = ?
       AND hydration_date = CURDATE()
       LIMIT 1`,
      [patientId]
    );

    if (!existing.length) {
      const glasses = Math.min(
        glassesToAdd,
        8
      );

      const xp = glasses * 5;

      await pool.query(
        `INSERT INTO wellness_hydration
         (
           patient_id,
           hydration_date,
           glasses,
           goal_glasses,
           xp_earned
         )
         VALUES (?, CURDATE(), ?, 8, ?)`,
        [
          patientId,
          glasses,
          xp
        ]
      );

      return res.status(201).json({
        message:
          "Water intake added.",
        glasses,
        goalGlasses: 8,
        xpEarned: xp
      });
    }

    const current = existing[0];

    const newGlasses = Math.min(
      current.glasses +
        glassesToAdd,
      current.goal_glasses
    );

    const addedGlasses =
      newGlasses -
      current.glasses;

    const newXP =
      addedGlasses * 5;

    await pool.query(
      `UPDATE wellness_hydration
       SET
         glasses = ?,
         xp_earned = xp_earned + ?
       WHERE patient_id = ?
       AND hydration_date = CURDATE()`,
      [
        newGlasses,
        newXP,
        patientId
      ]
    );

    res.json({
      message:
        "Water intake added.",
      glasses: newGlasses,
      goalGlasses:
        current.goal_glasses,
      xpAdded: newXP
    });

  } catch (err) {
    next(err);
  }
}


// ============================================================
// WELLNESS - MEALS / CALORIES
// ============================================================

async function getTodayMeals(req, res, next) {
  try {
    const patientId = req.user.id;

    const [meals] = await pool.query(
      `SELECT
        id,
        meal_title,
        energy_kcal,
        meal_type,
        meal_date,
        created_at
       FROM wellness_meals
       WHERE patient_id = ?
       AND meal_date = CURDATE()
       ORDER BY created_at DESC`,
      [patientId]
    );

    const currentCalories =
      meals.reduce(
        (total, meal) =>
          total +
          Number(
            meal.energy_kcal || 0
          ),
        0
      );

    res.json({
      targetCalories: 2000,
      currentCalories,
      remainingCalories:
        Math.max(
          2000 -
            currentCalories,
          0
        ),
      meals
    });

  } catch (err) {
    next(err);
  }
}


async function addMeal(req, res, next) {
  try {
    const patientId = req.user.id;

    const {
      mealTitle,
      energyKcal,
      mealType
    } = req.body;

    if (
      !mealTitle ||
      energyKcal === undefined ||
      !mealType
    ) {
      return res.status(400).json({
        error:
          "mealTitle, energyKcal and mealType are required."
      });
    }

    const calories =
      Number(energyKcal);

    if (
      !Number.isFinite(calories) ||
      calories < 0
    ) {
      return res.status(400).json({
        error:
          "energyKcal must be a valid number."
      });
    }

    const allowedTypes = [
      "Breakfast",
      "Lunch",
      "Dinner",
      "Snack"
    ];

    if (
      !allowedTypes.includes(
        mealType
      )
    ) {
      return res.status(400).json({
        error:
          "Invalid mealType."
      });
    }

    const [result] = await pool.query(
      `INSERT INTO wellness_meals
       (
         patient_id,
         meal_title,
         energy_kcal,
         meal_type,
         meal_date
       )
       VALUES (?, ?, ?, ?, CURDATE())`,
      [
        patientId,
        mealTitle,
        calories,
        mealType
      ]
    );

    res.status(201).json({
      message:
        "Meal added successfully.",
      mealId:
        result.insertId
    });

  } catch (err) {
    next(err);
  }
}


async function deleteMeal(req, res, next) {
  try {
    const patientId = req.user.id;
    const mealId = req.params.id;

    const [result] = await pool.query(
      `DELETE FROM wellness_meals
       WHERE id = ?
       AND patient_id = ?`,
      [
        mealId,
        patientId
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        error: "Meal not found."
      });
    }

    res.json({
      message:
        "Meal deleted successfully."
    });

  } catch (err) {
    next(err);
  }
}

// ============================================================
// WORKOUT QUESTS
// ============================================================

async function getQuests(req, res, next) {
  try {
    const quests = [
      {
        id: 1,
        level: "BEGINNER",
        title: "Core Restoration & Cardio",
        description:
          "Breathe-controlled core activation designed to trigger safe blood flow.",
        duration: "10 mins",
        xp: 50,
        coins: 15
      },
      {
        id: 2,
        level: "MODERATE",
        title: "Cardiac Stamina Booster",
        description:
          "Safe interval spikes in target heart thresholds tailored for oxygenation.",
        duration: "15 mins",
        xp: 80,
        coins: 25
      },
      {
        id: 3,
        level: "ADVANCED",
        title: "High-Tension Calisthenics",
        description:
          "Isometric bodyweight postures for muscular recovery and fitness.",
        duration: "25 mins",
        xp: 120,
        coins: 40
      }
    ];

    res.json({
      quests,
      levelRequirement: "Level 3 Req",

      user: {
        age: 22,
        fitnessGoal: "weight loss",
        activityLevel: "Beginner",
        daysPerWeek: 5,
        equipment: "Dumbbells",
        workoutDuration: "30 minutes"
      },

      warning:
        "This is a simulated general fitness plan and not a medical treatment.",

      isMock: true
    });

  } catch (err) {
    next(err);
  }
}
// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  getProfile,
  updateProfile,

  getAppointments,
  bookAppointment,
  cancelAppointment,

  getMedicalHistory,
  addMedicalHistory,

  getPrescriptions,
  addPrescription,

  // Wellness - Hydration
  getHydration,
  addHydration,

  // Wellness - Meals
  getTodayMeals,
  addMeal,
  deleteMeal,

  // Wellness - Calories
  getCalories,
  getCalorieMeals,
  addCalorieMeal,
  deleteCalorieMeal,

  // Workout Quests
  getQuests
};
const router = require("express").Router();

const { requireAuth, requireRole } = require("../middleware/auth");

const ctrl = require("../controllers/patientController");

// ============================================================
// PROFILE
// ============================================================

router.get(
  "/profile",
  requireAuth,
  ctrl.getProfile
);

router.put(
  "/profile",
  requireAuth,
  requireRole("patient"),
  ctrl.updateProfile
);


// ============================================================
// APPOINTMENTS
// ============================================================

router.get(
  "/appointments",
  requireAuth,
  ctrl.getAppointments
);

router.post(
  "/appointments",
  requireAuth,
  requireRole("patient"),
  ctrl.bookAppointment
);

router.put(
  "/appointments/:id/cancel",
  requireAuth,
  requireRole("patient"),
  ctrl.cancelAppointment
);
// ============================================================
// DAILY CALORIES
// ============================================================

router.get(
  "/calories",
  requireAuth,
  requireRole("patient"),
  ctrl.getCalories
);

router.get(
  "/calories/meals",
  requireAuth,
  requireRole("patient"),
  ctrl.getCalorieMeals
);

router.post(
  "/calories/meals",
  requireAuth,
  requireRole("patient"),
  ctrl.addCalorieMeal
);

router.delete(
  "/calories/meals/:id",
  requireAuth,
  requireRole("patient"),
  ctrl.deleteCalorieMeal
);


// ============================================================
// MEDICAL HISTORY
// ============================================================

router.get(
  "/medical-history",
  requireAuth,
  ctrl.getMedicalHistory
);

router.post(
  "/medical-history",
  requireAuth,
  requireRole("doctor", "admin"),
  ctrl.addMedicalHistory
);


// ============================================================
// PRESCRIPTION HISTORY
// ============================================================

router.get(
  "/prescriptions",
  requireAuth,
  ctrl.getPrescriptions
);

router.post(
  "/prescriptions",
  requireAuth,
  requireRole("doctor"),
  ctrl.addPrescription
);


// ============================================================
// WELLNESS - HYDRATION
// ============================================================

router.get(
  "/wellness/hydration",
  requireAuth,
  ctrl.getHydration
);

router.post(
  "/wellness/hydration",
  requireAuth,
  requireRole("patient"),
  ctrl.addHydration
);


// ============================================================
// WELLNESS - MEALS
// ============================================================

router.get(
  "/wellness/meals/today",
  requireAuth,
  ctrl.getTodayMeals
);

router.post(
  "/wellness/meals",
  requireAuth,
  requireRole("patient"),
  ctrl.addMeal
);

router.delete(
  "/wellness/meals/:id",
  requireAuth,
  requireRole("patient"),
  ctrl.deleteMeal
);


// ============================================================
// EXPORT
// ============================================================

module.exports = router;
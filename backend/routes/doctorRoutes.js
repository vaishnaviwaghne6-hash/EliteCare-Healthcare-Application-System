const router = require("express").Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/doctorController");

// Public — used by "Find a Doctor" page
router.get("/", ctrl.listDoctors);
router.get("/:id", ctrl.getDoctor);

// Logged-in doctor's own dashboard data
router.get("/me/profile", requireAuth, requireRole("doctor"), ctrl.getMyProfile);
router.put("/me/profile", requireAuth, requireRole("doctor"), ctrl.updateMyProfile);
router.get("/me/appointments", requireAuth, requireRole("doctor"), ctrl.getMyAppointments);
router.put("/me/appointments/:id", requireAuth, requireRole("doctor"), ctrl.updateAppointmentStatus);
router.get("/me/patients", requireAuth, requireRole("doctor"), ctrl.getMyPatients);

module.exports = router;

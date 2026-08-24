const router = require("express").Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const ctrl = require("../controllers/adminController");

router.use(requireAuth, requireRole("admin"));

router.get("/stats", ctrl.getStats);

router.get("/users", ctrl.listUsers);
router.post("/users", ctrl.createUser);
router.put("/users/:id", ctrl.updateUser);
router.delete("/users/:id", ctrl.deleteUser);

router.get("/appointments", ctrl.listAllAppointments);

router.get("/hospitals", ctrl.listHospitals);
router.post("/hospitals", ctrl.createHospital);

module.exports = router;

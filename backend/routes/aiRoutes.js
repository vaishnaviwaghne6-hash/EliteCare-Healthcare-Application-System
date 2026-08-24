const express = require("express");
const router = express.Router();

const {
  symptomChecker,
  medicineScanner,
  chatAssistant,
  healthRecommendations,
  dietPlan,
  workoutPlan,
} = require("../controllers/aiController");

// AI Symptom Checker
router.post("/symptoms", symptomChecker);

// Medicine Scanner
router.post("/scan-med", medicineScanner);

// AI Chat
router.post("/chat", chatAssistant);

// Health Recommendations
router.post("/health-recommendations", healthRecommendations);

// AI Diet Plan
router.post("/diet-plan", dietPlan);

// AI Workout Plan
router.post("/workout-plan", workoutPlan);

module.exports = router;
const express = require("express");
const router = express.Router();

router.get("/calories", async (req, res) => {
  try {
    res.json({
      targetCalories: 2000,
      currentCalories: 0,
      remainingCalories: 2000,
      meals: []
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get calorie data"
    });
  }
});

module.exports = router;
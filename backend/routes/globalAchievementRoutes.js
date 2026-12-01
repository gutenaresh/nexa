const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  getMyGlobalAchievement
} = require("../controllers/globalAchievementController");

// Get logged-in user's Global Achievement progress
router.get(
  "/my-progress",
  authMiddleware,
  getMyGlobalAchievement
);

module.exports = router;
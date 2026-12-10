
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  manualPromoTopup
} = require("../controllers/promoTopupController");

// Manual Promo TopUp
// Fixed amount: 31
// Creates DummyUser + DummyTransaction
// Adds the user to Global Placement
router.post(
  "/activate",
  authMiddleware,
  manualPromoTopup
);

module.exports = router;

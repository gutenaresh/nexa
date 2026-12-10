const express = require("express");
const router = express.Router();

// ==========================================
// SETTINGS
// ==========================================

router.use("/setting", require("./setting"));

// ==========================================
// AUTH
// ==========================================

router.use("/auth", require("./auth"));

// ==========================================
// USER
// ==========================================

router.use("/user", require("./user"));

// ==========================================
// ADMIN AUTH
// ==========================================

router.use("/admin", require("./adminAuth"));

// ==========================================
// ADMIN MANUAL TRANSACTION
// ==========================================

router.use("/admin", require("./adminManualTransaction"));

// ==========================================
// ADMIN PROMO VIDEO
// ==========================================

router.use("/admin/video", require("./adminPromoVideo"));

// ==========================================
// ADMIN REPORTS
// ==========================================

router.use("/admin", require("./adminReports"));

// ==========================================
// ADMIN NOTIFICATIONS
// ==========================================

router.use(
    "/admin/notifications",
    require("./adminNotification")
);

// ==========================================
// OTHER MODULES
// ==========================================

router.use("/referral", require("./referral"));
router.use("/transaction", require("./transaction"));
router.use("/wallet", require("./wallet"));
router.use("/income", require("./incomeRoutes"));
router.use("/deposit", require("./depositRoutes"));
router.use("/package", require("./package"));
router.use("/support", require("./support"));
router.use("/dashboard", require("./dashboard"));
router.use("/community", require("./community"));
router.use("/promo", require("./promoRoutes"));

router.use("/promo-topup", require("./promoTopup"));

 // ==========================================
// GLOBAL TEAM & DAILY USER STATISTICS
// ==========================================

router.use("/global-stats", require("./globalStats"));

// ==========================================
// GLOBAL ACHIEVEMENT
// ==========================================

router.use(
    "/global-achievement",
    require("./globalAchievementRoutes")
);

// ==========================================
// GENERIC ADMIN ROUTES - LAST
// ==========================================

router.use("/admin", require("./admin"));

// ==========================================
// ROOT TEST
// ==========================================

router.get("/", (req, res) => {
    res.send("NEXA GLobal API is running");
});

module.exports = router;
const express = require("express");
const router = express.Router();

const GlobalDailyStats =
    require("../models/GlobalDailyStats");

router.get("/daily-users", async (req, res) => {
    try {
        const date = req.query.date ||
            new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Kolkata",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).format(new Date());

        const stats = await GlobalDailyStats.findOne({
            date
        }).lean();

        res.json({
            success: true,
            date,
            realUsers: stats?.realUsers || 0,
            dummyUsers: stats?.dummyUsers || 0,
            totalUsers: stats?.totalUsers || 0
        });

    } catch (error) {
        console.error("Daily Global Stats Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch daily user count"
        });
    }
});

module.exports = router;
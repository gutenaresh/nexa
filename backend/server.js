require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

// ==========================================
// 1. ROUTES
// ==========================================

const allRoutes = require("./routes");

// ==========================================
// 2. EXISTING CRON JOBS
// ==========================================

// Salary Cron remains enabled.
// ROI Cron and Auto Compound V2 Cron removed.
require("./cron/salaryCron");

// Global Achievement Daily Cron
const {
    startGlobalAchievementDailyCron
} = require("./cron/globalAchievementDailyCron");

const {
    startGlobalAchievementSyncCron
} = require("./cron/globalAchievementSyncCron");

// Dummy User automation cron
const startDemoTopupCron = require("./cron/demoTopupCron");

console.log("[SERVER] Required cron modules loaded");

// ==========================================
// 3. EXPRESS APP
// ==========================================

const app = express();

app.set("trust proxy", true);

// ==========================================
// 4. CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://pure.localhost:3000",

    "http://localhost:5000",
    "http://127.0.0.1:5000",

    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://pure.localhost:5173",

    "https://nexaglobal.net",
"https://www.nexaglobal.net",
"https://pure.nexaglobal.net",
"http://nexaglobal.net",
"http://www.nexaglobal.net",
"http://pure.nexaglobal.net"
];

app.use(
    cors({
        origin: function (origin, callback) {
            if (!origin) {
                return callback(null, true);
            }

            const cleanOrigin = origin.replace(/\/+$/, "");

            if (allowedOrigins.includes(cleanOrigin)) {
                return callback(null, true);
            }

            console.log("[CORS] Blocked origin:", origin);

            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true
    })
);

// ==========================================
// 5. BODY PARSERS
// ==========================================

app.use(express.json({ limit: "2mb" }));

app.use(
    express.urlencoded({
        extended: true,
        limit: "2mb"
    })
);

// ==========================================
// 6. API ROUTES
// ==========================================

app.use("/api", allRoutes);

// ==========================================
// 7. HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "NEXA GLobal API is running",
        database:
            mongoose.connection.readyState === 1
                ? "connected"
                : "disconnected",
        timestamp: new Date()
    });
});

// ==========================================
// 8. API 404 HANDLER
// ==========================================

app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API Route Not Found!"
    });
});

// ==========================================
// 9. FRONTEND SERVING
// ==========================================

if (process.env.NODE_ENV === "production") {
    const frontendPath = path.join(
        __dirname,
        "../frontend/dist"
    );

    app.use(express.static(frontendPath));

    app.get(/.*/, (req, res) => {
        res.sendFile(
            path.join(frontendPath, "index.html")
        );
    });
} else {
    app.get("/", (req, res) => {
        res.send("NEXA GLobal API is running locally...");
    });
}

// ==========================================
// 10. DATABASE & SERVER START
// ==========================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error(
                "MONGO_URI is missing in backend .env"
            );
        }

        await mongoose.connect(process.env.MONGO_URI, {
            maxPoolSize: 100,
            serverSelectionTimeoutMS: 15000
        });

        console.log(
            "[DATABASE] MongoDB connected successfully"
        );

        // ==========================================
        // START DUMMY USER AUTOMATION
        // ==========================================

        startDemoTopupCron();

        // ==========================================
        // START GLOBAL ACHIEVEMENT DAILY CRON
        // ==========================================

        startGlobalAchievementDailyCron();

        startGlobalAchievementSyncCron();


// if (process.env.NODE_APP_INSTANCE === "0") {
//     startGlobalAchievementSyncCron();

//     console.log(
//         "[GLOBAL SYNC] Started on PM2 worker 0 only."
//     );
// } else {
//     console.log(
//         `[GLOBAL SYNC] Skipped on PM2 worker ${process.env.NODE_APP_INSTANCE}`
//     );
// }

        // ==========================================
        // START HTTP SERVER
        // ==========================================

        const server = app.listen(PORT, () => {
            console.log(
                `[SERVER] Running on port ${PORT}`
            );

            console.log(
                `[SERVER] Environment: ${
                    process.env.NODE_ENV || "development"
                }`
            );

            console.log(
                "[SERVER] Dummy User scheduler initialized"
            );

            console.log(
                "[SERVER] Global Achievement scheduler initialized"
            );
        });

        // ==========================================
        // GRACEFUL SHUTDOWN
        // ==========================================

        const shutdown = async (signal) => {
            console.log(
                `[SERVER] ${signal} received. Shutting down...`
            );

            server.close(async () => {
                try {
                    await mongoose.connection.close();

                    console.log(
                        "[SERVER] MongoDB connection closed"
                    );

                    process.exit(0);
                } catch (error) {
                    console.error(
                        "[SERVER] Shutdown error:",
                        error
                    );

                    process.exit(1);
                }
            });
        };

        process.once("SIGINT", () => shutdown("SIGINT"));
        process.once("SIGTERM", () => shutdown("SIGTERM"));

    } catch (error) {
        console.error(
            "[SERVER] Startup failed:",
            error
        );

        process.exit(1);
    }
};

startServer();
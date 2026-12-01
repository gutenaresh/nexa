
require("dotenv").config();

const mongoose = require("mongoose");

const User = require("../models/User");
const DummyUser = require("../models/DummyUser");
const GlobalPlacementCounter =
    require("../models/GlobalPlacementCounter");

async function initializeGlobalPlacement() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI missing in .env");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("[FIFO MIGRATION] MongoDB connected");

        const [realMax, dummyMax, existingCounter] =
            await Promise.all([
                User.findOne({
                    globalPlacementSequence: { $type: "number" }
                })
                    .sort({ globalPlacementSequence: -1 })
                    .select("globalPlacementSequence")
                    .lean(),

                DummyUser.findOne({
                    globalPlacementSequence: { $type: "number" }
                })
                    .sort({ globalPlacementSequence: -1 })
                    .select("globalPlacementSequence")
                    .lean(),

                GlobalPlacementCounter.findOne({
                    key: "GLOBAL_SINGLE_LEG"
                }).lean()
            ]);

        const realSequence =
            Number(realMax?.globalPlacementSequence || 0);

        const dummySequence =
            Number(dummyMax?.globalPlacementSequence || 0);

        const existingSequence =
            Number(existingCounter?.lastSequence || 0);

        const maxSequence = Math.max(
            realSequence,
            dummySequence,
            existingSequence
        );

        const counter =
            await GlobalPlacementCounter.findOneAndUpdate(
                { key: "GLOBAL_SINGLE_LEG" },
                {
                    $max: {
                        lastSequence: maxSequence
                    },
                    $set: {
                        initialized: true
                    },
                    $setOnInsert: {
                        key: "GLOBAL_SINGLE_LEG"
                    }
                },
                {
                    upsert: true,
                    returnDocument: "after",
                    setDefaultsOnInsert: true
                }
            );

        console.log("--------------------------------");
        console.log("[FIFO MIGRATION] Successful");
        console.log("Real User max:", realSequence);
        console.log("Dummy User max:", dummySequence);
        console.log("Previous counter:", existingSequence);
        console.log("Final counter:", counter.lastSequence);
        console.log("Initialized:", counter.initialized);
        console.log("--------------------------------");

    } catch (error) {
        console.error("[FIFO MIGRATION ERROR]", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

initializeGlobalPlacement();

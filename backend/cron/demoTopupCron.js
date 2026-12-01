
// const cron = require("node-cron");
// const mongoose = require("mongoose");
// const crypto = require("crypto");

// const User = require("../models/User");
// const DummyUser = require("../models/DummyUser");
// const DemoTopupSettings = require("../models/DemoTopupSettings");

// const {
//     generateUniqueDummyId,
//     generateName
// } = require("../utils/dummyGenerator");

// const {
//     withGlobalPlacementLock,
//     getNextGlobalPlacementSequence,
//     rollbackGlobalPlacementSequence,
//     getPreviousGlobalPlacementUser
// } = require("../utils/globalPlacement");

// const updateGlobalDailyStats =
//     require("../utils/updateGlobalDailyStats");

// const CRON_RUNNER_INSTANCE = "2";
// const CRON_LOCK_ID = "dummy_user_generation_scheduler";
// const CRON_LOCK_COLLECTION = "cron_locks";
// const LOCK_TTL_MS = 30 * 60 * 1000;

// const LOCK_OWNER =
//     `${process.env.NODE_APP_INSTANCE ?? "local"}-${process.pid}-${crypto.randomUUID()}`;

// let schedulerStarted = false;
// let isRunning = false;

// const getIndiaDayRange = () => {
//     const date = new Intl.DateTimeFormat("en-CA", {
//         timeZone: "Asia/Kolkata",
//         year: "numeric",
//         month: "2-digit",
//         day: "2-digit"
//     }).format(new Date());

//     const start = new Date(`${date}T00:00:00+05:30`);
//     const end = new Date(start.getTime() + 86400000);

//     return { date, start, end };
// };

// const acquireCronLock = async () => {
//     if (mongoose.connection.readyState !== 1) {
//         throw new Error("MongoDB is not connected");
//     }

//     const collection =
//         mongoose.connection.collection(CRON_LOCK_COLLECTION);

//     const now = new Date();

//     try {
//         const result = await collection.updateOne(
//             {
//                 _id: CRON_LOCK_ID,
//                 $or: [
//                     { expiresAt: { $lte: now } },
//                     { owner: LOCK_OWNER }
//                 ]
//             },
//             {
//                 $set: {
//                     owner: LOCK_OWNER,
//                     expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
//                     updatedAt: now
//                 },
//                 $setOnInsert: {
//                     createdAt: now
//                 }
//             },
//             { upsert: true }
//         );

//         return (
//             result.matchedCount === 1 ||
//             result.upsertedCount === 1
//         );
//     } catch (error) {
//         if (error?.code === 11000) return false;
//         throw error;
//     }
// };

// const releaseCronLock = async () => {
//     await mongoose.connection
//         .collection(CRON_LOCK_COLLECTION)
//         .deleteOne({
//             _id: CRON_LOCK_ID,
//             owner: LOCK_OWNER
//         });
// };

// const getTodayDummyCount = async (start, end) => {
//     return DummyUser.countDocuments({
//         isDummy: true,
//         createdAt: {
//             $gte: start,
//             $lt: end
//         }
//     });
// };

// const createOneDummyUser = async () => {
//     return withGlobalPlacementLock(async () => {
//         const userId = await generateUniqueDummyId();
//         const name = generateName();

//         let sequence = null;
//         let saved = false;

//         try {
//             sequence = await getNextGlobalPlacementSequence();

//             const previousUser =
//                 await getPreviousGlobalPlacementUser(sequence);

//             const parentUserId =
//                 previousUser ? previousUser.userId : null;

//            const dummyUser = new DummyUser({
//     userId,
//     name,
//     country: "India",
//     countryCode: "IN",
//     isDummy: true,

//     // Dummy ID ko active mark karega
//     isToppedUp: true,

//     globalPlacementSequence: sequence,
//     globalPlacementParentId: parentUserId
// });

//             await dummyUser.save();
//             saved = true;

//             try {
//                 await updateGlobalDailyStats("dummy");
//             } catch (statsError) {
//                 console.error(
//                     "[DUMMY USER STATS ERROR]",
//                     statsError.message
//                 );
//             }

//             console.log(
//                 `[DUMMY USER CREATED] ${userId} | ${name} | FIFO: ${sequence} | Parent: ${parentUserId || "ROOT"}`
//             );

//             return {
//                 userId,
//                 name,
//                 sequence,
//                 parentUserId
//             };
//         } catch (error) {
//             if (sequence !== null && !saved) {
//                 try {
//                     await rollbackGlobalPlacementSequence(sequence);
//                 } catch (rollbackError) {
//                     console.error(
//                         "[DUMMY SEQUENCE ROLLBACK ERROR]",
//                         rollbackError
//                     );
//                 }
//             }

//             throw error;
//         }
//     });
// };

// const runDummyUserScheduler = async () => {
//     if (isRunning) {
//         console.log("[DUMMY USER] Previous run is still active.");
//         return;
//     }

//     isRunning = true;
//     let lockAcquired = false;

//     try {
//         lockAcquired = await acquireCronLock();

//         if (!lockAcquired) {
//             console.log("[DUMMY USER] Another process owns the lock.");
//             return;
//         }

//         const settings = await DemoTopupSettings.findOne({
//             key: "DEMO_TOPUP_SETTINGS"
//         });

//         if (!settings) {
//             console.log("[DUMMY USER] Settings not found. Skipping.");
//             return;
//         }

//         if (!settings.automationEnabled) {
//             console.log("[DUMMY USER] Automation is OFF.");
//             return;
//         }

//         const { start, end, date } = getIndiaDayRange();

//         const currentCount =
//             await getTodayDummyCount(start, end);

//         const dailyTarget =
//             Math.max(0, Number(settings.dailyDummyTarget || 0));

//         const remaining =
//             Math.max(0, dailyTarget - currentCount);

//         if (remaining <= 0) {
//             console.log(
//                 `[DUMMY USER] Daily target reached | ${date} | ${currentCount}/${dailyTarget}`
//             );
//             return;
//         }

//         const now = Date.now();

//         const lastRun = settings.lastRunAt
//             ? new Date(settings.lastRunAt).getTime()
//             : 0;

//         const intervalMs =
//             Math.max(1, Number(settings.intervalMinutes || 10)) *
//             60 * 1000;

//         if (lastRun && now - lastRun < intervalMs) {
//             console.log("[DUMMY USER] Waiting for configured interval.");
//             return;
//         }

//         const configuredBatch = Math.max(
//             1,
//             Number(settings.idsPerInterval || 1)
//         );

//         const batchCount = Math.min(
//             configuredBatch,
//             remaining
//         );

//         console.log(
//             `[DUMMY USER] Starting batch | Date: ${date} | Current: ${currentCount} | Target: ${dailyTarget} | Batch: ${batchCount}`
//         );

//         let createdCount = 0;

//         for (let i = 0; i < batchCount; i++) {
//             const latestCount =
//                 await getTodayDummyCount(start, end);

//             if (latestCount >= dailyTarget) break;

//             await createOneDummyUser();
//             createdCount++;
//         }

//         if (createdCount > 0) {
//             await DemoTopupSettings.updateOne(
//                 { key: "DEMO_TOPUP_SETTINGS" },
//                 {
//                     $set: {
//                         lastRunAt: new Date()
//                     }
//                 }
//             );
//         }

//         const finalCount =
//             await getTodayDummyCount(start, end);

//         console.log(
//             `[DUMMY USER] Batch completed | Created: ${createdCount} | Today: ${finalCount}/${dailyTarget} | Remaining: ${Math.max(0, dailyTarget - finalCount)}`
//         );
//     } catch (error) {
//         console.error("[DUMMY USER CRON ERROR]", error);
//     } finally {
//         if (lockAcquired) {
//             await releaseCronLock().catch(error => {
//                 console.error(
//                     "[DUMMY USER LOCK RELEASE ERROR]",
//                     error
//                 );
//             });
//         }

//         isRunning = false;
//     }
// };

// const startDemoTopupCron = () => {
//     const instance = process.env.NODE_APP_INSTANCE;

//     if (
//         instance !== undefined &&
//         String(instance) !== CRON_RUNNER_INSTANCE
//     ) {
//         console.log(
//             `[DUMMY USER] Cron disabled on PM2 instance ${instance}. Only instance ${CRON_RUNNER_INSTANCE} can run.`
//         );
//         return;
//     }

//     if (schedulerStarted) return;

//     schedulerStarted = true;

//     cron.schedule(
//         "* * * * *",
//         async () => {
//             await runDummyUserScheduler();
//         },
//         {
//             timezone: "Asia/Kolkata"
//         }
//     );

//     console.log(
//         `[DUMMY USER] Scheduler active | Instance: ${instance ?? "local"} | Checking every minute | Admin controls generation interval`
//     );
// };

// module.exports = startDemoTopupCron;














const cron = require("node-cron");
const mongoose = require("mongoose");
const crypto = require("crypto");

const User = require("../models/User");
const DummyUser = require("../models/DummyUser");
const DemoTopupSettings = require("../models/DemoTopupSettings");

const {
    generateUniqueDummyId,
    generateName
} = require("../utils/dummyGenerator");

const {
    withGlobalPlacementLock,
    getNextGlobalPlacementSequence,
    rollbackGlobalPlacementSequence,
    getPreviousGlobalPlacementUser
} = require("../utils/globalPlacement");

const updateGlobalDailyStats =
    require("../utils/updateGlobalDailyStats");

const CRON_RUNNER_INSTANCE = "2";
const CRON_LOCK_ID = "dummy_user_generation_scheduler";
const CRON_LOCK_COLLECTION = "cron_locks";
const LOCK_TTL_MS = 30 * 60 * 1000;

const LOCK_OWNER =
    `${process.env.NODE_APP_INSTANCE ?? "local"}-${process.pid}-${crypto.randomUUID()}`;

let schedulerStarted = false;
let isRunning = false;

const getIndiaDayRange = () => {
    const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

    const start = new Date(`${date}T00:00:00+05:30`);
    const end = new Date(start.getTime() + 86400000);

    return { date, start, end };
};

const acquireCronLock = async () => {
    if (mongoose.connection.readyState !== 1) {
        throw new Error("MongoDB is not connected");
    }

    const collection =
        mongoose.connection.collection(CRON_LOCK_COLLECTION);

    const now = new Date();

    try {
        const result = await collection.updateOne(
            {
                _id: CRON_LOCK_ID,
                $or: [
                    { expiresAt: { $lte: now } },
                    { owner: LOCK_OWNER }
                ]
            },
            {
                $set: {
                    owner: LOCK_OWNER,
                    expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
                    updatedAt: now
                },
                $setOnInsert: {
                    createdAt: now
                }
            },
            { upsert: true }
        );

        return (
            result.matchedCount === 1 ||
            result.upsertedCount === 1
        );
    } catch (error) {
        if (error?.code === 11000) return false;
        throw error;
    }
};

const releaseCronLock = async () => {
    await mongoose.connection
        .collection(CRON_LOCK_COLLECTION)
        .deleteOne({
            _id: CRON_LOCK_ID,
            owner: LOCK_OWNER
        });
};

const getTodayDummyCount = async (start, end) => {
    return DummyUser.countDocuments({
        isDummy: true,
        createdAt: {
            $gte: start,
            $lt: end
        }
    });
};

const createOneDummyUser = async () => {
    return withGlobalPlacementLock(async () => {
        const userId = await generateUniqueDummyId();
        const name = generateName();

        let sequence = null;
        let saved = false;

        try {
            sequence = await getNextGlobalPlacementSequence();

            const previousUser =
                await getPreviousGlobalPlacementUser(sequence);

            const parentUserId =
                previousUser ? previousUser.userId : null;

           const placementTime = new Date();

const dummyUser = new DummyUser({
    userId,
    name,
    country: "India",
    countryCode: "IN",
    isDummy: true,
    isToppedUp: true,

    package: 31,

    globalPlacementSequence: sequence,
    globalPlacementParentId: parentUserId,
    globalPlacementAt: placementTime
});

            await dummyUser.save();
            saved = true;

            try {
                await updateGlobalDailyStats("dummy");
            } catch (statsError) {
                console.error(
                    "[DUMMY USER STATS ERROR]",
                    statsError.message
                );
            }

            console.log(
                `[DUMMY USER CREATED] ${userId} | ${name} | Package: 31 | FIFO: ${sequence} | Parent: ${parentUserId || "ROOT"}`
            );

            return {
                userId,
                name,
                sequence,
                parentUserId
            };
        } catch (error) {
            if (sequence !== null && !saved) {
                try {
                    await rollbackGlobalPlacementSequence(sequence);
                } catch (rollbackError) {
                    console.error(
                        "[DUMMY SEQUENCE ROLLBACK ERROR]",
                        rollbackError
                    );
                }
            }

            throw error;
        }
    });
};

const runDummyUserScheduler = async () => {
    if (isRunning) {
        console.log("[DUMMY USER] Previous run is still active.");
        return;
    }

    isRunning = true;
    let lockAcquired = false;

    try {
        lockAcquired = await acquireCronLock();

        if (!lockAcquired) {
            console.log("[DUMMY USER] Another process owns the lock.");
            return;
        }

        const settings = await DemoTopupSettings.findOne({
            key: "DEMO_TOPUP_SETTINGS"
        });

        if (!settings) {
            console.log("[DUMMY USER] Settings not found. Skipping.");
            return;
        }

        if (!settings.automationEnabled) {
            console.log("[DUMMY USER] Automation is OFF.");
            return;
        }

        const { start, end, date } = getIndiaDayRange();

        const currentCount =
            await getTodayDummyCount(start, end);

        const dailyTarget =
            Math.max(0, Number(settings.dailyDummyTarget || 0));

        const remaining =
            Math.max(0, dailyTarget - currentCount);

        if (remaining <= 0) {
            console.log(
                `[DUMMY USER] Daily target reached | ${date} | ${currentCount}/${dailyTarget}`
            );
            return;
        }

        const now = Date.now();

        const lastRun = settings.lastRunAt
            ? new Date(settings.lastRunAt).getTime()
            : 0;

        const intervalMs =
            Math.max(1, Number(settings.intervalMinutes || 10)) *
            60 * 1000;

        if (lastRun && now - lastRun < intervalMs) {
            console.log("[DUMMY USER] Waiting for configured interval.");
            return;
        }

        const configuredBatch = Math.max(
            1,
            Number(settings.idsPerInterval || 1)
        );

        const batchCount = Math.min(
            configuredBatch,
            remaining
        );

        console.log(
            `[DUMMY USER] Starting batch | Date: ${date} | Current: ${currentCount} | Target: ${dailyTarget} | Batch: ${batchCount}`
        );

        let createdCount = 0;

        for (let i = 0; i < batchCount; i++) {
            const latestCount =
                await getTodayDummyCount(start, end);

            if (latestCount >= dailyTarget) break;

            await createOneDummyUser();
            createdCount++;
        }

        if (createdCount > 0) {
            await DemoTopupSettings.updateOne(
                { key: "DEMO_TOPUP_SETTINGS" },
                {
                    $set: {
                        lastRunAt: new Date()
                    }
                }
            );
        }

        const finalCount =
            await getTodayDummyCount(start, end);

        console.log(
            `[DUMMY USER] Batch completed | Created: ${createdCount} | Today: ${finalCount}/${dailyTarget} | Remaining: ${Math.max(0, dailyTarget - finalCount)}`
        );
    } catch (error) {
        console.error("[DUMMY USER CRON ERROR]", error);
    } finally {
        if (lockAcquired) {
            await releaseCronLock().catch(error => {
                console.error(
                    "[DUMMY USER LOCK RELEASE ERROR]",
                    error
                );
            });
        }

        isRunning = false;
    }
};

const startDemoTopupCron = () => {
    const instance = process.env.NODE_APP_INSTANCE;

    if (
        instance !== undefined &&
        String(instance) !== CRON_RUNNER_INSTANCE
    ) {
        console.log(
            `[DUMMY USER] Cron disabled on PM2 instance ${instance}. Only instance ${CRON_RUNNER_INSTANCE} can run.`
        );
        return;
    }

    if (schedulerStarted) return;

    schedulerStarted = true;

    cron.schedule(
        "* * * * *",
        async () => {
            await runDummyUserScheduler();
        },
        {
            timezone: "Asia/Kolkata"
        }
    );

    console.log(
        `[DUMMY USER] Scheduler active | Instance: ${instance ?? "local"} | Checking every minute | Admin controls generation interval`
    );
};

module.exports = startDemoTopupCron;

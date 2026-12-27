const cron = require("node-cron");
const mongoose = require("mongoose");

const GlobalAchievement = require("../models/GlobalAchievement");

const TIMEZONE = "Asia/Kolkata";

// =====================================================
// GLOBAL ACHIEVEMENT ROI BATCHES
// =====================================================
const ROI_BATCHES = [
    { batch: 1, levels: [1, 2, 3, 4, 5, 6] },
    { batch: 2, levels: [7, 8, 9] },
    { batch: 3, levels: [10, 11, 12] },
    { batch: 4, levels: [13, 14, 15] },
    { batch: 5, levels: [16, 17, 18] },
    { batch: 6, levels: [19, 20] }
];

// =====================================================
// ROI BATCH HELPERS
// =====================================================

const getBatchNumber = (levelNumber) => {
    const batch = ROI_BATCHES.find((item) =>
        item.levels.includes(Number(levelNumber))
    );

    return batch ? batch.batch : null;
};

const isBatchCompleted = (achievement, batchNumber) => {
    const batch = ROI_BATCHES.find(
        (item) => item.batch === batchNumber
    );

    if (!batch) return false;

    return batch.levels.every((levelNumber) => {
        const level = achievement.levels.find(
            (item) => Number(item.level) === levelNumber
        );

        return level?.completed === true;
    });
};

const getGrandfatheredBatches = (levels = []) => {
    const batches = new Set();

    for (const level of levels) {
        const installmentsPaid =
            Number(level.installmentsPaid || 0);

        const totalCredited =
            Number(level.totalCredited || 0);

        if (installmentsPaid > 0 || totalCredited > 0) {
            const batchNumber = getBatchNumber(level.level);

            if (batchNumber) {
                batches.add(batchNumber);
            }
        }
    }

    return [...batches].sort((a, b) => a - b);
};

// =====================================================
// DATE HELPERS
// =====================================================
const getISTDateKey = (date = new Date()) => {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(date);
};

const getLastCreditedDateKey = (value) => {
    if (!value) return null;

    // Already stored as YYYY-MM-DD string.
    if (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return value;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return getISTDateKey(date);
};

// =====================================================
// CHECK LEVEL ELIGIBILITY
// =====================================================
const getLevelSkipReason = (level, today, now,batchAllowed
) => {
    if (!batchAllowed) {
        return "Previous ROI batch not completed";
    }
    if (!level.payoutStartAt) {
        return "payoutStartAt missing";
    }

    if (!level.teamQualified) {
        return "Team not qualified";
    }

    if (!level.directQualified) {
        return "Direct not qualified";
    }

    if (level.completed) {
        return "Level already completed";
    }

    const payoutDays = Number(level.payoutDays);
    const installmentsPaid = Number(level.installmentsPaid || 0);
    const dailyAmount = Number(level.dailyAmount);

    if (!Number.isFinite(payoutDays) || payoutDays <= 0) {
        return "Invalid payoutDays";
    }

    if (installmentsPaid >= payoutDays) {
        return "All installments already paid";
    }

    if (!Number.isFinite(dailyAmount) || dailyAmount <= 0) {
        return "Invalid dailyAmount";
    }

    const startDate = new Date(level.payoutStartAt);

    if (Number.isNaN(startDate.getTime())) {
        return "Invalid payoutStartAt";
    }

    // Do not pay before the actual timer start.
    if (now < startDate) {
        return "Payout timer has not started yet";
    }

    const startDateKey = getISTDateKey(startDate);

    if (today < startDateKey) {
        return "Payout start date has not arrived";
    }

    // Handle both Date and YYYY-MM-DD string storage.
    const lastCreditedDateKey = getLastCreditedDateKey(
        level.lastCreditedDate
    );

    if (lastCreditedDateKey === today) {
        return "Today's installment already credited";
    }

    return null;
};

// =====================================================
// CREDIT ONE INSTALLMENT
//
// IMPORTANT:
// This credits ONLY GlobalAchievement.
// It does NOT modify User.walletBalance.
// =====================================================
const creditLevelInstallment = async (level, today, now,batchAllowed) => {
    const skipReason = getLevelSkipReason(level, today, now, batchAllowed);

    if (skipReason) {
        return {
            credited: false,
            reason: skipReason
        };
    }

    const dailyAmount = Number(level.dailyAmount);
    const totalReward = Number(level.totalReward);
    const alreadyCredited = Number(level.totalCredited || 0);

    const remainingReward = Math.max(
        0,
        totalReward - alreadyCredited
    );

    const creditAmount = Math.min(
        dailyAmount,
        remainingReward
    );

  if (creditAmount <= 0) {
    level.completed = true;
    level.completedAt = now;

    return {
        credited: false,
        changed: true,
        reason: "No remaining reward"
    };
}
    level.creditedBalance =
        Number(level.creditedBalance || 0) + creditAmount;

    level.totalCredited =
        alreadyCredited + creditAmount;

    level.installmentsPaid =
        Number(level.installmentsPaid || 0) + 1;

    level.lastCreditedDate = today;

    if (
        level.installmentsPaid >= Number(level.payoutDays) ||
        level.totalCredited >= totalReward
    ) {
        level.completed = true;
        level.completedAt = now;
    }

    return {
        credited: true,
        amount: creditAmount
    };
};

// =====================================================
// PROCESS DAILY GLOBAL ACHIEVEMENT PAYOUTS
// =====================================================
const processGlobalAchievementDailyPayouts = async () => {
    if (mongoose.connection.readyState !== 1) {
        console.error(
            "[Global Achievement Cron] MongoDB is not connected."
        );
        return;
    }

    const now = new Date();
    const today = getISTDateKey(now);

    console.log(
        `[Global Achievement Cron] Starting payout | Date: ${today} | Time: ${now.toISOString()}`
    );

    let processedUsers = 0;
    let creditedLevels = 0;
    let failedUsers = 0;
    let scannedUsers = 0;

    // Find records having at least one potentially eligible level.
    const cursor = GlobalAchievement.find({
        levels: {
            $elemMatch: {
                payoutStartAt: { $ne: null },
                teamQualified: true,
                directQualified: true,
                completed: { $ne: true }
            }
        }
    }).cursor();

    for await (const achievement of cursor) {
        scannedUsers++;

        try {
           let userChanged = false;

// Existing users whose migration has not yet been saved
// are identified using actual credited ROI history.
const grandfatheredBatches =
    achievement.roiBatchMigrationCompleted === true
        ? (achievement.grandfatheredBatches || [])
        : getGrandfatheredBatches(achievement.levels);

for (const level of achievement.levels) {
                // Only diagnose qualified levels with a start date.
                if (
                    level.payoutStartAt &&
                    level.teamQualified &&
                    level.directQualified &&
                    !level.completed
                ) {
                   const batchNumber = getBatchNumber(level.level);

const batchAllowed =
    grandfatheredBatches.includes(batchNumber) ||
    batchNumber === 1 ||
    isBatchCompleted(achievement, batchNumber - 1);

const result = await creditLevelInstallment(
    level,
    today,
    now,
    batchAllowed
);

                  if (result.credited || result.changed) {
    userChanged = true;

    if (result.credited) {
        creditedLevels++;

        console.log(
            `[GLOBAL ACHIEVEMENT PAID] User: ${achievement.userId} | ` +
            `Level: ${level.level} | ` +
            `Amount: $${result.amount} | ` +
            `Installment: ${level.installmentsPaid}/${level.payoutDays} | ` +
            `Date: ${today}`
        );
    }
} else {
                        console.log(
                            `[GLOBAL ACHIEVEMENT SKIPPED] User: ${achievement.userId} | ` +
                            `Level: ${level.level} | Reason: ${result.reason}`
                        );
                    }
                }
            }

            if (userChanged) {
                achievement.totalCreditedBalance =
                    achievement.levels.reduce(
                        (total, level) =>
                            total + Number(level.creditedBalance || 0),
                        0
                    );

                achievement.markModified("levels");

                await achievement.save();

                processedUsers++;

                console.log(
                    `[GLOBAL ACHIEVEMENT SAVED] User: ${achievement.userId} | ` +
                    `Total credited: $${achievement.totalCreditedBalance}`
                );
            }

        } catch (error) {
            failedUsers++;

            console.error(
                `[Global Achievement Cron] User ${achievement.userId} failed:`,
                error
            );
        }
    }

    console.log(
        "[Global Achievement Cron] Completed:",
        {
            date: today,
            scannedUsers,
            processedUsers,
            creditedLevels,
            failedUsers
        }
    );
};

// =====================================================
// START DAILY CRON
// 12:10 AM IST
// =====================================================
let cronStarted = false;

const startGlobalAchievementDailyCron = () => {
    if (cronStarted) {
        console.log(
            "[Global Achievement Cron] Already started in this process."
        );
        return;
    }

    cronStarted = true;

    cron.schedule(
        "06 22 * * *",
        async () => {
            try {
                console.log(
                    "[Global Achievement Cron] Scheduled job triggered."
                );

                await processGlobalAchievementDailyPayouts();

            } catch (error) {
                console.error(
                    "[Global Achievement Cron] Scheduled execution failed:",
                    error
                );
            }
        },
        {
            timezone: TIMEZONE
        }
    );

    console.log(
        "[Global Achievement Cron] Scheduled at 12:10 AM IST daily."
    );
};

module.exports = {
    startGlobalAchievementDailyCron,
    processGlobalAchievementDailyPayouts
};
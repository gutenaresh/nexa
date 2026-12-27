
const cron = require("node-cron");
const mongoose = require("mongoose");

const User = require("../models/User");
const DummyUser = require("../models/DummyUser");
const PackageActivation = require("../models/PackageActivation");
const GlobalAchievement = require("../models/GlobalAchievement");

const {
    syncGlobalAchievementProgress
} = require("../services/globalAchievementService");

const ACTIVE_PACKAGE_AMOUNT = 31;
const RESET_TEAM_COUNT = 630;

let isRunning = false;

// =====================================================
// GLOBAL ACHIEVEMENT BACKGROUND SYNC
// Every eligible user is processed automatically.
// Direct count is NOT a condition for team growth.
// =====================================================

async function processGlobalAchievementSync() {
    if (isRunning) {
        console.log("[GLOBAL SYNC] Previous sync running. Skipping.");
        return;
    }

    if (mongoose.connection.readyState !== 1) {
        console.log("[GLOBAL SYNC] MongoDB not connected.");
        return;
    }

    isRunning = true;

    let processed = 0;
    let baselined = 0;
    let resetTo630 = 0;
    let skipped = 0;
    let failed = 0;

    console.log("[GLOBAL SYNC] Started.");

    try {
        const usersCursor = User.find({
            isToppedUp: true,
            topUpAmount: {
                $in: [ACTIVE_PACKAGE_AMOUNT, String(ACTIVE_PACKAGE_AMOUNT)]
            },
            globalPlacementSequence: {
                $gte: 1
            }
        })
            .select("userId globalPlacementSequence globalTeamCount")
            .lean()
            .cursor();

        for await (const user of usersCursor) {
            try {
                const userId = String(user.userId || "").trim();
                const sequence = Number(user.globalPlacementSequence);

                if (
                    !userId ||
                    !Number.isSafeInteger(sequence) ||
                    sequence < 1
                ) {
                    skipped++;
                    continue;
                }

                // ==========================================
                // OWNER ACTIVE PACKAGE CHECK
                // ==========================================

                const ownPackageActivation =
                    await PackageActivation.exists({
                        userId,
                        packageAmount: ACTIVE_PACKAGE_AMOUNT,
                        status: "active"
                    });

                if (!ownPackageActivation) {
                    skipped++;
                    continue;
                }

                // ==========================================
                // FIND QUALIFYING DIRECTS
                // ==========================================

                const directCandidates = await User.find({
                    sponsorId: userId,
                    isToppedUp: true,
                    topUpAmount: {
                        $in: [ACTIVE_PACKAGE_AMOUNT, String(ACTIVE_PACKAGE_AMOUNT)]
                    }
                })
                    .select("userId")
                    .lean();

                const directCandidateIds = [
                    ...new Set(
                        directCandidates
                            .map(item => String(item.userId || "").trim())
                            .filter(Boolean)
                    )
                ];

                let qualifyingDirectIds = [];

                if (directCandidateIds.length > 0) {
                    const activeDirectPackages =
                        await PackageActivation.find({
                            userId: {
                                $in: directCandidateIds
                            },
                            packageAmount: ACTIVE_PACKAGE_AMOUNT,
                            status: "active"
                        })
                            .select("userId")
                            .lean();

                    qualifyingDirectIds = [
                        ...new Set(
                            activeDirectPackages
                                .map(item => String(item.userId || "").trim())
                                .filter(Boolean)
                        )
                    ];
                }

                const qualifyingDirectCount =
                    qualifyingDirectIds.length;

                // ==========================================
                // COUNT REAL GLOBAL TEAM
                // ==========================================

                const realTeamCount = await User.countDocuments({
                    isToppedUp: true,
                    topUpAmount: {
                        $in: [ACTIVE_PACKAGE_AMOUNT, String(ACTIVE_PACKAGE_AMOUNT)]
                    },
                    globalPlacementSequence: {
                        $gt: sequence
                    }
                });

                // ==========================================
                // COUNT DUMMY GLOBAL TEAM
                // ==========================================

                const dummyTeamCount = await DummyUser.countDocuments({
                    isDummy: true,
                    isToppedUp: true,
                    package: {
                        $in: [ACTIVE_PACKAGE_AMOUNT, String(ACTIVE_PACKAGE_AMOUNT)]
                    },
                    globalPlacementSequence: {
                        $gt: sequence
                    }
                });

                const rawGlobalTeamCount =
                    realTeamCount + dummyTeamCount;

                // ==========================================
                // GET EXISTING ACHIEVEMENT
                // ==========================================

                let achievement = await GlobalAchievement.findOne({
                    userId
                }).lean();

                // ==========================================
                // INITIALIZE MISSING ACHIEVEMENT
                // ==========================================

                if (!achievement) {
                    // Initialize using 630, NOT the full raw count.
                    await syncGlobalAchievementProgress({
                        userId,
                        globalTeamCount: RESET_TEAM_COUNT,
                        qualifyingDirectCount,
                        qualifyingDirectIds
                    });

                    achievement = await GlobalAchievement.findOne({
                        userId
                    }).lean();

                    if (!achievement) {
                        throw new Error(
                            "GlobalAchievement initialization failed."
                        );
                    }
                }

                // ==========================================
                // ONE-TIME BASELINE
                //
                // Directs = 0:
                // Saved count starts at 630.
                //
                // Directs > 0:
                // Preserve the existing saved count.
                //
                // Both cases:
                // Save current raw count as baseline.
                // Do not add historical members again.
                // ==========================================

                if (!achievement.backgroundSyncBaselineAt) {
                    const existingSavedCount =
                        Number(achievement.globalTeamCount);

                    const startingCount =
                        qualifyingDirectCount === 0
                            ? RESET_TEAM_COUNT
                            : (
                                Number.isFinite(existingSavedCount) &&
                                existingSavedCount >= 0
                                    ? existingSavedCount
                                    : Number(user.globalTeamCount || RESET_TEAM_COUNT)
                            );

                    const baselineUpdate =
                        await GlobalAchievement.findOneAndUpdate(
                            {
                                userId,
                                $or: [
                                    {
                                        backgroundSyncBaselineAt: {
                                            $exists: false
                                        }
                                    },
                                    {
                                        backgroundSyncBaselineAt: null
                                    }
                                ]
                            },
                            {
                                $set: {
                                    globalTeamCount: startingCount,
                                    lastRawGlobalTeamCount: rawGlobalTeamCount,
                                    globalTeamCountFrozen: false,
                                    qualifyingDirectCount,
                                    qualifyingDirectIds,
                                    backgroundSyncBaselineAt: new Date()
                                }
                            },
                            {
                                new: true
                            }
                        );

                    // Another worker may already have initialized it.
                    if (baselineUpdate) {
                        await User.updateOne(
                            { userId },
                            {
                                $set: {
                                    globalTeamCount: startingCount
                                }
                            }
                        );

                        baselined++;

                        if (qualifyingDirectCount === 0) {
                            resetTo630++;
                        }

                        console.log(
                            `[GLOBAL SYNC] ${userId} | ` +
                            `BASELINE SET | ` +
                            `Saved: ${startingCount} | ` +
                            `Raw: ${rawGlobalTeamCount} | ` +
                            `Directs: ${qualifyingDirectCount}`
                        );

                        // Do not add old members in this same run.
                        continue;
                    }

                    // Refresh record after concurrent baseline initialization.
                    achievement = await GlobalAchievement.findOne({
                        userId
                    }).lean();

                    if (!achievement) {
                        throw new Error(
                            "Achievement missing after baseline initialization."
                        );
                    }
                }

                // ==========================================
                // NORMAL INCREMENTAL SYNC
                //
                // Directs 0 or more:
                // Both continue growing.
                //
                // Existing service calculates:
                // New raw count - previous raw count.
                // ==========================================

                const result =
                    await syncGlobalAchievementProgress({
                        userId,
                        globalTeamCount: rawGlobalTeamCount,
                        qualifyingDirectCount,
                        qualifyingDirectIds
                    });

                const savedCount = Number(
                    result?.globalTeamCount ??
                    achievement.globalTeamCount ??
                    RESET_TEAM_COUNT
                );

                // Update User collection.
                await User.updateOne(
                    { userId },
                    {
                        $set: {
                            globalTeamCount: savedCount
                        }
                    }
                );

                processed++;

                console.log(
                    `[GLOBAL SYNC] ${userId} | ` +
                    `Real: ${realTeamCount} | ` +
                    `Dummy: ${dummyTeamCount} | ` +
                    `Raw: ${rawGlobalTeamCount} | ` +
                    `Saved: ${savedCount} | ` +
                    `Directs: ${qualifyingDirectCount}`
                );

            } catch (userError) {
                failed++;

                console.error(
                    `[GLOBAL SYNC] User failed: ${user.userId}`,
                    userError
                );
            }
        }

        console.log(
            `[GLOBAL SYNC] Completed | ` +
            `Processed: ${processed} | ` +
            `Baselined: ${baselined} | ` +
            `Reset to 630: ${resetTo630} | ` +
            `Skipped: ${skipped} | ` +
            `Failed: ${failed}`
        );

    } catch (error) {
        console.error(
            "[GLOBAL SYNC] Background error:",
            error
        );

    } finally {
        isRunning = false;
    }
}

// =====================================================
// START CRON
// Every 5 minutes
// =====================================================

function startGlobalAchievementSyncCron() {
    console.log(
        "[GLOBAL SYNC] Scheduler initialized. Every 5 minutes."
    );

    // Initial sync.
    processGlobalAchievementSync().catch(error => {
        console.error(
            "[GLOBAL SYNC] Initial sync error:",
            error
        );
    });

    // Repeat every 5 minutes.
    cron.schedule(
        "*/5 * * * *",
        () => {
            processGlobalAchievementSync().catch(error => {
                console.error(
                    "[GLOBAL SYNC] Scheduled sync error:",
                    error
                );
            });
        },
        {
            timezone: "Asia/Kolkata"
        }
    );
}

module.exports = {
    startGlobalAchievementSyncCron,
    processGlobalAchievementSync
};

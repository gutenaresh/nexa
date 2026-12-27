
const cron = require("node-cron");
const mongoose = require("mongoose");

const User = require("../models/User");
const DummyUser = require("../models/DummyUser");
const PackageActivation = require("../models/PackageActivation");

const {
    syncGlobalAchievementProgress
} = require("../services/globalAchievementService");

const ACTIVE_PACKAGE_AMOUNT = 31;

let isRunning = false;

// =====================================================
// GLOBAL ACHIEVEMENT BACKGROUND SYNC
// No login or profile opening required
// =====================================================

async function processGlobalAchievementSync() {
    if (isRunning) {
        console.log("[GLOBAL SYNC] Previous sync still running. Skipping.");
        return;
    }

    if (mongoose.connection.readyState !== 1) {
        console.log("[GLOBAL SYNC] MongoDB is not connected.");
        return;
    }

    isRunning = true;

    let processed = 0;
    let skipped = 0;
    let failed = 0;

    console.log("[GLOBAL SYNC] Background sync started.");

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
            .select("userId globalPlacementSequence")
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

                // Check owner's own active $31 package.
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

                // Find qualifying direct candidates.
                const directCandidates = await User.find({
                    sponsorId: userId,
                    isToppedUp: true,
                    topUpAmount: {
                        $in: [
                            ACTIVE_PACKAGE_AMOUNT,
                            String(ACTIVE_PACKAGE_AMOUNT)
                        ]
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

                // Verify active $31 PackageActivation for directs.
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
                            activeDirectPackages.map(item =>
                                String(item.userId)
                            )
                        )
                    ];
                }

                // Count real Global Team members.
                const realTeamCount = await User.countDocuments({
                    isToppedUp: true,
                    topUpAmount: {
                        $in: [
                            ACTIVE_PACKAGE_AMOUNT,
                            String(ACTIVE_PACKAGE_AMOUNT)
                        ]
                    },
                    globalPlacementSequence: {
                        $gt: sequence
                    }
                });

                // Count dummy Global Team members.
                const dummyTeamCount = await DummyUser.countDocuments({
                    isDummy: true,
                    isToppedUp: true,
                    package: {
                        $in: [
                            ACTIVE_PACKAGE_AMOUNT,
                            String(ACTIVE_PACKAGE_AMOUNT)
                        ]
                    },
                    globalPlacementSequence: {
                        $gt: sequence
                    }
                });

                const rawGlobalTeamCount =
                    realTeamCount + dummyTeamCount;

                // Run the existing Global Achievement service.
                const achievement =
                    await syncGlobalAchievementProgress({
                        userId,
                        globalTeamCount: rawGlobalTeamCount,
                        qualifyingDirectCount: qualifyingDirectIds.length,
                        qualifyingDirectIds
                    });

                // Save effective count in User collection.
                await User.updateOne(
                    { userId },
                    {
                        $set: {
                            globalTeamCount: Number(
                                achievement.globalTeamCount || 0
                            )
                        }
                    }
                );

                processed++;

                console.log(
                    `[GLOBAL SYNC] ${userId} | ` +
                    `Real: ${realTeamCount} | ` +
                    `Dummy: ${dummyTeamCount} | ` +
                    `Saved Team: ${achievement.globalTeamCount} | ` +
                    `Directs: ${qualifyingDirectIds.length}`
                );

            } catch (userError) {
                failed++;

                console.error(
                    `[GLOBAL SYNC] User processing failed: ${user.userId}`,
                    userError
                );
            }
        }

        console.log(
            `[GLOBAL SYNC] Completed | ` +
            `Processed: ${processed} | ` +
            `Skipped: ${skipped} | ` +
            `Failed: ${failed}`
        );

    } catch (error) {
        console.error("[GLOBAL SYNC] Background error:", error);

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
        "[GLOBAL SYNC] Scheduler initialized. Runs every 5 minutes."
    );

    // Initial sync after MongoDB connection.
    processGlobalAchievementSync().catch(error => {
        console.error("[GLOBAL SYNC] Initial sync error:", error);
    });

    // Repeat automatically every 5 minutes.
    cron.schedule(
        "*/5 * * * *",
        () => {
            processGlobalAchievementSync().catch(error => {
                console.error("[GLOBAL SYNC] Scheduled sync error:", error);
            });
        },
        {
            timezone: "Asia/Kolkata"
        }
    );
}

module.exports = {
    startGlobalAchievementSyncCron
};

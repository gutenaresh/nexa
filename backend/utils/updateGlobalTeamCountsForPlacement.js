const mongoose = require("mongoose");

const User = require("../models/User");
const DummyUser = require("../models/DummyUser");
const PackageActivation = require("../models/PackageActivation");
const GlobalTeamCountEvent = require("../models/GlobalTeamCountEvent");
const GlobalAchievement = require("../models/GlobalAchievement");

const {
    syncGlobalAchievementProgress
} = require("../services/globalAchievementService");

const ACTIVE_PACKAGE_AMOUNT = 31;
const SYNC_BATCH_SIZE = 50;

// =====================================================
// INDIA DATE
// =====================================================
const getIndiaDate = () => {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
};

// =====================================================
// SYNC GLOBAL ACHIEVEMENT FOR AFFECTED USERS
//
// Own user:
// - Active $31 topup
// - Active $31 PackageActivation
//
// Direct:
// - Real user only
// - Active $31 PackageActivation required
//
// Team:
// - Active $31 real + dummy placements
// - Sequence greater than the user's sequence
//
// Important:
// Live Team count is saved into User.globalTeamCount
// before syncing GlobalAchievement.
// =====================================================
const syncAchievementsForUsers = async (userIds) => {
    const uniqueUserIds = [
        ...new Set(
            userIds
                .map(id => String(id))
                .filter(Boolean)
        )
    ];

    let successCount = 0;
    const failedUsers = [];

    for (
        let offset = 0;
        offset < uniqueUserIds.length;
        offset += SYNC_BATCH_SIZE
    ) {
        const batchIds = uniqueUserIds.slice(
            offset,
            offset + SYNC_BATCH_SIZE
        );

        // Get active $31 real users and their active $31 Direct candidates.
        const [users, directCandidates] = await Promise.all([
            User.find({
                userId: {
                    $in: batchIds
                },
                isToppedUp: true,
                topUpAmount: {
                    $in: [
                        ACTIVE_PACKAGE_AMOUNT,
                        String(ACTIVE_PACKAGE_AMOUNT)
                    ]
                },
                globalPlacementSequence: {
                    $ne: null
                }
            })
                .select(
                    "userId globalTeamCount globalPlacementSequence"
                )
                .lean(),

            User.find({
                sponsorId: {
                    $in: batchIds
                },
                isToppedUp: true,
                topUpAmount: {
                    $in: [
                        ACTIVE_PACKAGE_AMOUNT,
                        String(ACTIVE_PACKAGE_AMOUNT)
                    ]
                }
            })
                .select("userId sponsorId")
                .lean()
        ]);

        // Confirm active $31 PackageActivation for own users and Directs.
        const ownUserIds = users.map(
            user => String(user.userId)
        );

        const candidateDirectIds = directCandidates.map(
            user => String(user.userId)
        );

        const [activeOwnPackages, activeDirectPackages] =
            await Promise.all([
                ownUserIds.length
                    ? PackageActivation.find({
                        userId: {
                            $in: ownUserIds
                        },
                        packageAmount: ACTIVE_PACKAGE_AMOUNT,
                        status: "active"
                    })
                        .select("userId")
                        .lean()
                    : [],

                candidateDirectIds.length
                    ? PackageActivation.find({
                        userId: {
                            $in: candidateDirectIds
                        },
                        packageAmount: ACTIVE_PACKAGE_AMOUNT,
                        status: "active"
                    })
                        .select("userId")
                        .lean()
                    : []
            ]);

        const activeOwnUserIds = new Set(
            activeOwnPackages.map(
                item => String(item.userId)
            )
        );

        const activeDirectUserIds = new Set(
            activeDirectPackages.map(
                item => String(item.userId)
            )
        );

        // Group qualifying Direct IDs by sponsor.
        const directMap = new Map();

        for (const candidate of directCandidates) {
            const sponsorId = String(candidate.sponsorId);
            const directId = String(candidate.userId);

            if (!activeDirectUserIds.has(directId)) {
                continue;
            }

            if (!directMap.has(sponsorId)) {
                directMap.set(sponsorId, []);
            }

            directMap.get(sponsorId).push(directId);
        }

        // Synchronize each eligible real user.
        for (const user of users) {
            const currentUserId = String(user.userId);

            try {
                // Own active $31 PackageActivation is mandatory.
                if (!activeOwnUserIds.has(currentUserId)) {
                    continue;
                }

                if (
                    user.globalPlacementSequence === null ||
                    user.globalPlacementSequence === undefined
                ) {
                    console.warn(
                        `[GLOBAL ACHIEVEMENT] Missing placement sequence: ${currentUserId}`
                    );
                    continue;
                }

                const sequence = Number(
                    user.globalPlacementSequence
                );

                if (
                    !Number.isSafeInteger(sequence) ||
                    sequence < 1
                ) {
                    console.warn(
                        `[GLOBAL ACHIEVEMENT] Invalid placement sequence: ${currentUserId}`
                    );
                    continue;
                }

                // Calculate live real + dummy Team count.
                const [realTeamCount, dummyTeamCount] =
                    await Promise.all([
                        User.countDocuments({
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
                        }),

                        DummyUser.countDocuments({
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
                        })
                    ]);

                const liveGlobalTeamCount =
                    realTeamCount + dummyTeamCount;

                // Get qualifying active Direct IDs for this sponsor.
                const qualifyingDirectIds = [
                    ...new Set(
                        directMap.get(currentUserId) || []
                    )
                ];

                // Save live Team count in User collection.
             // Sync Team + Direct progress in GlobalAchievement.
const syncedAchievement = await syncGlobalAchievementProgress({
    userId: currentUserId,
    globalTeamCount: liveGlobalTeamCount,
    qualifyingDirectCount: qualifyingDirectIds.length,
    qualifyingDirectIds
});

// Save the effective count after freeze/resume logic.
await User.updateOne(
    {
        userId: currentUserId
    },
    {
        $set: {
            globalTeamCount: Number(
                syncedAchievement?.globalTeamCount || 0
            )
        }
    }
);

                successCount++;

                console.log(
                    `[GLOBAL ACHIEVEMENT] Synced ${currentUserId} | ` +
                    `Real Team: ${realTeamCount} | ` +
                    `Dummy Team: ${dummyTeamCount} | ` +
                    `Total Team: ${liveGlobalTeamCount} | ` +
                    `Qualifying Directs: ${qualifyingDirectIds.length}`
                );

            } catch (error) {
                failedUsers.push({
                    userId: currentUserId,
                    error: error.message
                });

                console.error(
                    `[GLOBAL ACHIEVEMENT] Sync failed for ${currentUserId}:`,
                    error
                );
            }
        }
    }

    return {
        successCount,
        failedCount: failedUsers.length,
        failedUsers
    };
};



// =====================================================
// ONE-TIME MIGRATION FOR EXISTING GLOBAL ACHIEVEMENT USERS
// =====================================================
const migrateExistingGlobalAchievements = async () => {
    console.log("[GLOBAL ACHIEVEMENT MIGRATION] Started");

    const achievements = await GlobalAchievement.find({
        roiBatchMigrationCompleted: { $ne: true }
    })
        .select("userId")
        .lean();

    console.log(
        `[GLOBAL ACHIEVEMENT MIGRATION] Found ${achievements.length} pending users`
    );

    const userIds = achievements.map(item => String(item.userId));

    if (userIds.length === 0) {
        console.log("[GLOBAL ACHIEVEMENT MIGRATION] Nothing to migrate");
        return {
            successCount: 0,
            failedCount: 0
        };
    }

    const result = await syncAchievementsForUsers(userIds);

    console.log("[GLOBAL ACHIEVEMENT MIGRATION] Completed", result);

    return result;
};

// =====================================================
// UPDATE GLOBAL TEAM COUNTS FOR NEW PLACEMENT
//
// One successful active $31 placement counts in every
// previously placed active $31 real user's Team.
//
// Both real and dummy placements count as Team members.
// Only real users receive Global Achievement.
// =====================================================
const updateGlobalTeamCountsForPlacement = async ({
    userId,
    placementSequence,
    userType
}) => {
    if (!userId) {
        throw new Error(
            "Global team: userId is required"
        );
    }

    const sequence = Number(placementSequence);

    if (
        !Number.isSafeInteger(sequence) ||
        sequence < 1
    ) {
        throw new Error(
            "Global team: invalid placementSequence"
        );
    }

    if (!["real", "dummy"].includes(userType)) {
        throw new Error(
            "Global team: userType must be real or dummy"
        );
    }

    if (mongoose.connection.readyState !== 1) {
        throw new Error(
            "Global team: MongoDB is not connected"
        );
    }

    const normalizedUserId = String(userId);
    const today = getIndiaDate();

    const session = await mongoose.startSession();

    let updatedUsers = 0;
    let updatedUserIds = [];
    let alreadyProcessed = false;

    // Only earlier active $31 real users receive Team count.
    const recipientFilter = {
        isToppedUp: true,
        topUpAmount: {
            $in: [
                ACTIVE_PACKAGE_AMOUNT,
                String(ACTIVE_PACKAGE_AMOUNT)
            ]
        },
        globalPlacementSequence: {
            $lt: sequence,
            $ne: null
        }
    };

    try {
        await session.withTransaction(
            async () => {
                // Reset variables if MongoDB retries transaction.
                updatedUsers = 0;
                updatedUserIds = [];
                alreadyProcessed = false;

                // Confirm the new placement exists.
                if (userType === "real") {
                    const realPlacement = await User.findOne({
                        userId: normalizedUserId,
                        globalPlacementSequence: sequence,
                        isToppedUp: true,
                        topUpAmount: {
                            $in: [
                                ACTIVE_PACKAGE_AMOUNT,
                                String(ACTIVE_PACKAGE_AMOUNT)
                            ]
                        }
                    })
                        .session(session)
                        .select("_id");

                    if (!realPlacement) {
                        throw new Error(
                            `Global team: active $31 real placement not found for ${normalizedUserId}`
                        );
                    }
                } else {
                    const dummyPlacement = await DummyUser.findOne({
                        userId: normalizedUserId,
                        globalPlacementSequence: sequence,
                        isDummy: true,
                        isToppedUp: true,
                        package: {
                            $in: [
                                ACTIVE_PACKAGE_AMOUNT,
                                String(ACTIVE_PACKAGE_AMOUNT)
                            ]
                        }
                    })
                        .session(session)
                        .select("_id");

                    if (!dummyPlacement) {
                        throw new Error(
                            `Global team: active $31 dummy placement not found for ${normalizedUserId}`
                        );
                    }
                }

                // One event per placement sequence prevents duplicate count.
                try {
                    await GlobalTeamCountEvent.create(
                        [
                            {
                                placementSequence: sequence,
                                userId: normalizedUserId,
                                userType,
                                processedAt: new Date()
                            }
                        ],
                        {
                            session
                        }
                    );
                } catch (error) {
                    if (error.code === 11000) {
                        alreadyProcessed = true;
                        return;
                    }

                    throw error;
                }

                // Capture affected real users before updating.
                const affectedUsers = await User.find(
                    recipientFilter
                )
                    .session(session)
                    .select("userId")
                    .lean();

                updatedUserIds = affectedUsers.map(
                    user => String(user.userId)
                );

                // Increment Team count for each earlier active $31 real user.
                const result = await User.updateMany(
                    recipientFilter,
                    [
                        {
                            $set: {
                                

                                todayGlobalTeamAdded: {
                                    $cond: [
                                        {
                                            $eq: [
                                                "$lastGlobalTeamAddDate",
                                                today
                                            ]
                                        },
                                        {
                                            $add: [
                                                {
                                                    $ifNull: [
                                                        "$todayGlobalTeamAdded",
                                                        0
                                                    ]
                                                },
                                                1
                                            ]
                                        },
                                        1
                                    ]
                                },

                                lastGlobalTeamAddDate: today
                            }
                        }
                    ],
                    {
                        session
                    }
                );

                updatedUsers = result.modifiedCount || 0;
            },
            {
                readPreference: "primary",
                readConcern: {
                    level: "snapshot"
                },
                writeConcern: {
                    w: "majority"
                }
            }
        );

        // Duplicate event:
        // Do not increment again, but re-sync using live Team count.
        if (alreadyProcessed) {
            console.log(
                `[GLOBAL TEAM] Sequence ${sequence} already processed. ` +
                "Increment skipped; repairing achievement progress."
            );

            const affectedUsers = await User.find(
                recipientFilter
            )
                .select("userId")
                .lean();

            updatedUserIds = affectedUsers.map(
                user => String(user.userId)
            );
        }

        // Sync achievements only after transaction commits.
        let achievementSync = {
            successCount: 0,
            failedCount: 0,
            failedUsers: []
        };

        if (updatedUserIds.length > 0) {
            achievementSync = await syncAchievementsForUsers(
                updatedUserIds
            );
        }

        console.log(
            `[GLOBAL TEAM] ${userType.toUpperCase()} placement ${normalizedUserId} | ` +
            `Sequence: ${sequence} | ` +
            `Real users updated: ${updatedUsers} | ` +
            `Achievement synced: ${achievementSync.successCount} | ` +
            `Sync failed: ${achievementSync.failedCount}`
        );

        return {
            success: true,
            duplicate: alreadyProcessed,
            updatedUsers,
            achievementSync
        };

    } finally {
        await session.endSession();
    }
};

 module.exports = updateGlobalTeamCountsForPlacement;
module.exports.migrateExistingGlobalAchievements =
    migrateExistingGlobalAchievements;
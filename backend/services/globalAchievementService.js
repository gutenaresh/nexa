 


const GlobalAchievement = require("../models/GlobalAchievement");

const GLOBAL_ACHIEVEMENT_LEVELS = require(
  "../config/globalAchievementConfig"
);


// =====================================================
// ROI BATCH CONFIGURATION
// =====================================================
const ROI_BATCHES = [
  { batch: 1, levels: [1, 2, 3, 4, 5, 6] },
  { batch: 2, levels: [7, 8, 9] },
  { batch: 3, levels: [10, 11, 12] },
  { batch: 4, levels: [13, 14, 15] },
  { batch: 5, levels: [16, 17, 18] },
  { batch: 6, levels: [19, 20] }
];

const getBatchNumber = (levelNumber) => {
  const batch = ROI_BATCHES.find((item) =>
    item.levels.includes(Number(levelNumber))
  );

  return batch ? batch.batch : null;
};

const getGrandfatheredBatches = (levels = []) => {
  const batches = new Set();

  for (const level of levels) {
    if (
      Number(level.installmentsPaid || 0) > 0 ||
      Number(level.totalCredited || 0) > 0
    ) {
      const batchNumber = getBatchNumber(level.level);

      if (batchNumber) {
        batches.add(batchNumber);
      }
    }
  }

  return [...batches].sort((a, b) => a - b);
};

const isBatchCompleted = (levels = [], batchNumber) => {
  const batch = ROI_BATCHES.find(
    (item) => item.batch === batchNumber
  );

  if (!batch) return false;

  return batch.levels.every((levelNumber) => {
    const level = levels.find(
      (item) => Number(item.level) === levelNumber
    );

    return level?.completed === true;
  });
};

/**
 * Validate the 20-level configuration.
 *
 * requiredGlobalTeam = cumulative Global Team requirement.
 * requiredDirects = additional Direct requirement per level.
 */
const validateLevelConfig = (levelConfig) => {
  if (!Array.isArray(levelConfig) || levelConfig.length !== 20) {
    throw new Error(
      "Global Achievement configuration must contain exactly 20 levels."
    );
  }

  const sorted = [...levelConfig].sort(
    (a, b) => Number(a.level) - Number(b.level)
  );

  sorted.forEach((item, index) => {
    const expectedLevel = index + 1;

    if (Number(item.level) !== expectedLevel) {
      throw new Error(
        `Invalid Global Achievement level configuration at level ${expectedLevel}.`
      );
    }

    const requiredFields = [
      "requiredGlobalTeam",
      "requiredDirects",
      "dailyAmount",
      "totalReward",
      "payoutDays"
    ];

    requiredFields.forEach((field) => {
      if (
        item[field] === undefined ||
        item[field] === null ||
        !Number.isFinite(Number(item[field])) ||
        Number(item[field]) < 0
      ) {
        throw new Error(
          `Invalid ${field} value for Global Achievement level ${expectedLevel}.`
        );
      }
    });

    if (
      Number(item.requiredGlobalTeam) < 1 ||
      Number(item.payoutDays) < 1
    ) {
      throw new Error(
        `Invalid team requirement or payout days for level ${expectedLevel}.`
      );
    }

    if (
      Number(item.totalReward) <
      Number(item.dailyAmount) * Number(item.payoutDays)
    ) {
      throw new Error(
        `Total reward is less than the scheduled payout for level ${expectedLevel}.`
      );
    }
  });

  return sorted;
};

/**
 * Convert additional Direct requirements into cumulative requirements.
 *
 * Additional: 1,1,1,1,1,2,2...
 * Cumulative:  1,2,3,4,5,7,9...
 *
 * Levels 1-6 retain their original cumulative Direct requirements.
 * From level 7 onward, the gate is the cumulative requirement reached
 * at the previous level (L7=7, L8=9, L9=11, etc.).
 */
const getCumulativeDirectRequirements = (levelConfig) => {
  let cumulativeDirects = 0;

  return levelConfig.map((config) => {
    const additionalDirects = Number(config.requiredDirects);

    cumulativeDirects += additionalDirects;

    return {
      ...config,
      requiredDirects: cumulativeDirects
    };
  });
};

/**
 * Create initial progress for all 20 levels.
 */
const buildInitialLevels = (levelConfig = GLOBAL_ACHIEVEMENT_LEVELS) => {
  const validConfig = validateLevelConfig(levelConfig);
  const cumulativeConfig =
    getCumulativeDirectRequirements(validConfig);

  return cumulativeConfig.map((config) => ({
    level: Number(config.level),
    requiredGlobalTeam: Number(config.requiredGlobalTeam),
    requiredDirects: Number(config.requiredDirects),

    teamProgressUnlocked: Number(config.level) <= 6,
    teamProgressCount: 0,
    teamProgressLastGlobalCount: 0,

    teamQualified: false,
    teamQualifiedAt: null,

    qualifyingDirectCount: 0,
    qualifyingDirectIds: [],

    directQualified: false,
    directQualifiedAt: null,

    payoutStartAt: null,

    dailyAmount: Number(config.dailyAmount),
    totalReward: Number(config.totalReward),
    payoutDays: Number(config.payoutDays),

    installmentsPaid: 0,
    lastCreditedDate: null,

    creditedBalance: 0,
    totalCredited: 0,

    completed: false,
    completedAt: null
  }));
};

/**
 * Get or create the user's Global Achievement record.
 */
const getOrCreateGlobalAchievement = async ({
  userId,
  levelConfig = GLOBAL_ACHIEVEMENT_LEVELS
}) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const normalizedUserId = String(userId);
  const validConfig = validateLevelConfig(levelConfig);

  let achievement = await GlobalAchievement.findOne({
    userId: normalizedUserId
  });

  if (!achievement) {
  achievement = await GlobalAchievement.create({
  userId: normalizedUserId,
  globalTeamCount: 0,
  qualifyingDirectCount: 0,

  grandfatheredBatches: [],
  roiBatchMigrationCompleted: true,

  levels: buildInitialLevels(validConfig),
  totalCreditedBalance: 0
});
  }

  return achievement;
};

/**
 * Synchronize Global Team and qualifying Direct progress.
 *
 * qualifyingDirectCount must be the count of qualifying active $31 directs.
 * qualifyingDirectIds are the IDs of those qualifying Directs.
 *
 * Level 1-6 behavior is retained.
 * For levels 7-20, Team progress is incremental and freezes while the
 * previous level or the current level's Direct gate is incomplete.
 *
 * Existing progress is migrated once when teamProgressLastGlobalCount is
 * null: the current legacy progress is captured and the current global
 * count becomes the baseline. This prevents old growth being counted again.
 *
 * Payout timer starts only after BOTH Team and Direct requirements complete.
 * This function does not credit payouts.
 */
const syncGlobalAchievementProgress = async ({
  userId,
  globalTeamCount,
  qualifyingDirectCount,
  qualifyingDirectIds = [],
  levelConfig = GLOBAL_ACHIEVEMENT_LEVELS
}) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  if (
    !Number.isFinite(Number(globalTeamCount)) ||
    Number(globalTeamCount) < 0
  ) {
    throw new Error("Invalid Global Team count.");
  }

  if (
    !Number.isFinite(Number(qualifyingDirectCount)) ||
    Number(qualifyingDirectCount) < 0
  ) {
    throw new Error("Invalid qualifying Direct count.");
  }

    if (!Array.isArray(qualifyingDirectIds)) {
    throw new Error("Qualifying Direct IDs must be an array.");
  }

  const normalizedUserId = String(userId);
  const validConfig = validateLevelConfig(levelConfig);
  const cumulativeConfig =
    getCumulativeDirectRequirements(validConfig);

  await getOrCreateGlobalAchievement({
    userId: normalizedUserId,
    levelConfig: validConfig
  });

  const now = new Date();
  const rawTeamCount = Number(globalTeamCount);
  const directCount = Number(qualifyingDirectCount);

  const uniqueDirectIds = [
    ...new Set(qualifyingDirectIds.map((id) => String(id)))
  ];

  // Compare-and-swap update: prevents overwriting another concurrent sync.
  // Retry a few times if another request updates this user's record first.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const achievement = await GlobalAchievement.findOne({
      userId: normalizedUserId
    }).lean();

    if (!achievement) {
      throw new Error(
        `Global Achievement record not found for user ${normalizedUserId}.`
      );
    }

    const existingLevels = Array.isArray(achievement.levels)
      ? achievement.levels
      : [];


      // =====================================================
// INITIALIZE ROI BATCH MIGRATION
// =====================================================
const roiBatchMigrationCompleted =
  achievement.roiBatchMigrationCompleted === true;

const grandfatheredBatches =
  roiBatchMigrationCompleted
    ? (achievement.grandfatheredBatches || [])
    : getGrandfatheredBatches(existingLevels);
    // ================================================
    // GLOBAL TEAM COUNT FREEZE / RESUME
    // Level 1-6 remain unaffected.
    // From Level 7 onwards, the next level's Direct gate
    // controls whether new Global Team members are counted.
    // ================================================
    // const nextGate = cumulativeConfig.find((config) => {
    //   const levelNumber = Number(config.level);

    //   if (levelNumber <= 6) return false;

    //   const previousLevel = existingLevels.find(
    //     (item) => Number(item.level) === levelNumber - 1
    //   );

    //   const currentLevel = existingLevels.find(
    //     (item) => Number(item.level) === levelNumber
    //   );

    //   return (
    //     previousLevel?.teamQualified === true &&
    //     currentLevel?.teamQualified !== true
    //   );
    // });

    // const directGateLocked =
    //   Boolean(nextGate) &&
    //   directCount < Number(nextGate.requiredDirects);


    const nextGate = null;
const directGateLocked = false;


// const nextGate = cumulativeConfig.find((config) => {
//   const levelNumber = Number(config.level);

//   if (levelNumber <= 6) return false;

//   const previousLevel = existingLevels.find(
//     (item) => Number(item.level) === levelNumber - 1
//   );

//   const currentLevel = existingLevels.find(
//     (item) => Number(item.level) === levelNumber
//   );

//   return (
//     previousLevel?.teamQualified === true &&
//     currentLevel?.teamQualified !== true
//   );
// });

// // Agle level ki Team counting ke liye
// // pichhle level ke Direct complete hone chahiye.
// const previousGate = nextGate
//   ? cumulativeConfig.find(
//       (config) =>
//         Number(config.level) === Number(nextGate.level) - 1
//     )
//   : null;

// const directGateLocked =
//   Boolean(nextGate) &&
//   directCount < Number(previousGate?.requiredDirects || 0);


    const previousSavedCount = Math.max(
      0,
      Number(achievement.globalTeamCount) || 0
    );

    const previousRawCount = achievement.lastRawGlobalTeamCount;
    const isFirstRawBaseline =
      previousRawCount === null || previousRawCount === undefined;

//     let teamCount;
//     const nextRawBaseline = rawTeamCount;

//     if (isFirstRawBaseline) {
//   // First sync: preserve existing saved count.
//   teamCount = previousSavedCount;
// } else {
//   // Count only new growth after the previous raw baseline.
//   const newTeamGrowth = Math.max(
//     0,
//     rawTeamCount - Number(previousRawCount)
//   );

//   teamCount = previousSavedCount + newTeamGrowth;
// }

let teamCount;
const nextRawBaseline = rawTeamCount;

if (
  achievement.globalTeamCountFrozen === true ||
  isFirstRawBaseline
) {
  // First sync after removing the old freeze:
  // preserve saved Team count and reset raw baseline.
  // Old frozen-period growth will not be added again.
  teamCount = previousSavedCount;
} else {
  // Count only new Team growth after the new baseline.
  const newTeamGrowth = Math.max(
    0,
    rawTeamCount - Number(previousRawCount)
  );

  teamCount = previousSavedCount + newTeamGrowth;
}
 
 



    const updatedLevels = cumulativeConfig.map((config) => {
      const levelNumber = Number(config.level);

      const existingLevel =
        existingLevels.find(
          (item) => Number(item.level) === levelNumber
        ) || {};

      const previousLevel =
        existingLevels.find(
          (item) => Number(item.level) === levelNumber - 1
        ) || {};

      const previousTeamTarget =
        Number(previousLevel.requiredGlobalTeam) || 0;

      const currentTeamTarget =
        Number(config.requiredGlobalTeam);

      const teamProgressTarget = Math.max(
        0,
        currentTeamTarget - previousTeamTarget
      );

      const oldTeamQualified =
        existingLevel.teamQualified === true;

      // const teamProgressUnlockedNow =
      //   levelNumber <= 6 ||
      //   (
      //     previousLevel.teamQualified === true &&
      //     directCount >= Number(config.requiredDirects)
      //   );


const teamProgressUnlockedNow =
  levelNumber === 1 ||
  previousLevel.teamQualified === true;


      const oldLastGlobalCount =
        existingLevel.teamProgressLastGlobalCount;

      const isLegacyProgress =
        oldLastGlobalCount === null ||
        oldLastGlobalCount === undefined;

      // let teamProgressCountNow;

      // if (oldTeamQualified) {
      //   // Never reduce progress for an already-qualified level.
      //   teamProgressCountNow = teamProgressTarget;
      // } else if (isLegacyProgress) {
      //   // One-time migration: preserve the progress the old live-count
      //   // implementation would have displayed at rollout time.
      //   teamProgressCountNow = Math.min(
      //     teamProgressTarget,
      //     Math.max(0, teamCount - previousTeamTarget)
      //   );
      // } else {
      //   const savedProgress = Math.min(
      //     teamProgressTarget,
      //     Math.max(0, Number(existingLevel.teamProgressCount) || 0)
      //   );

      //   // Only count new Team growth if the level was already unlocked
      //   // at the previous sync AND remains unlocked now.
      //   const progressDelta =
      //     existingLevel.teamProgressUnlocked === true &&
      //     teamProgressUnlockedNow
      //       ? Math.max(
      //           0,
      //           teamCount -
      //             Number(oldLastGlobalCount || 0)
      //         )
      //       : 0;

      //   teamProgressCountNow = Math.min(
      //     teamProgressTarget,
      //     savedProgress + progressDelta
      //   );
      // }

      let teamProgressCountNow;

if (levelNumber <= 6) {
  // Level 1-6: existing incremental logic preserve
  if (oldTeamQualified) {
    teamProgressCountNow = teamProgressTarget;
  } else if (isLegacyProgress) {
    teamProgressCountNow = Math.min(
      teamProgressTarget,
      Math.max(0, teamCount - previousTeamTarget)
    );
  } else {
    const savedProgress = Math.min(
      teamProgressTarget,
      Math.max(0, Number(existingLevel.teamProgressCount) || 0)
    );

    const progressDelta =
      existingLevel.teamProgressUnlocked === true &&
      teamProgressUnlockedNow
        ? Math.max(
            0,
            teamCount - Number(oldLastGlobalCount || 0)
          )
        : 0;

    teamProgressCountNow = Math.min(
      teamProgressTarget,
      savedProgress + progressDelta
    );
  }
} else {
  // Level 7-20: direct Global Team Count
  teamProgressCountNow = teamProgressUnlockedNow
    ? Math.min(
        currentTeamTarget,
        Math.max(0, teamCount)
      )
    : 0;
}

      // const teamQualifiedNow =
      //   oldTeamQualified ||
      //   (
      //     teamProgressUnlockedNow &&
      //     teamProgressCountNow >= teamProgressTarget
      //   );
      const teamQualifiedNow =
  oldTeamQualified ||
  (
    teamProgressUnlockedNow &&
    (
      levelNumber <= 6
        ? teamProgressCountNow >= teamProgressTarget
        : teamCount >= currentTeamTarget
    )
  );

      const directQualifiedNow =
        directCount >= Number(config.requiredDirects);

      const directQualifiedAt =
        directQualifiedNow
          ? existingLevel.directQualifiedAt || now
          : null;

      const teamQualifiedAt =
        teamQualifiedNow
          ? existingLevel.teamQualifiedAt || now
          : null;

      // const payoutEligible =
      //   teamQualifiedNow && directQualifiedNow;

      // const payoutStartAt =
      //   payoutEligible
      //     ? existingLevel.payoutStartAt || now
      //     : existingLevel.payoutStartAt || null;

     // =====================================================
// CHECK ROI BATCH PERMISSION
// =====================================================
const batchNumber = getBatchNumber(levelNumber);

const isGrandfathered =
    grandfatheredBatches.includes(batchNumber);

const previousBatchCompleted =
    batchNumber === 1 ||
    isBatchCompleted(
      existingLevels,
      batchNumber - 1
    );

const batchAllowed =
    isGrandfathered || previousBatchCompleted;

// =====================================================
// RESET OLD UNPAID TIMERS DURING FIRST MIGRATION
// =====================================================
const shouldResetOldTimer =
    !roiBatchMigrationCompleted &&
    batchNumber > 1 &&
    !isGrandfathered;

const existingPayoutStartAt =
    shouldResetOldTimer
      ? null
      : existingLevel.payoutStartAt || null;

// =====================================================
// START ROI ONLY WHEN BATCH IS ALLOWED
// =====================================================
const payoutEligible =
    teamQualifiedNow &&
    directQualifiedNow &&
    batchAllowed;

const payoutStartAt =
    payoutEligible
      ? existingPayoutStartAt || now
      : batchAllowed
        ? existingPayoutStartAt
        : null;

      return {
        ...existingLevel,
        level: levelNumber,
        requiredGlobalTeam: currentTeamTarget,
        requiredDirects: Number(config.requiredDirects),

        teamProgressUnlocked: teamProgressUnlockedNow,
        teamProgressCount: teamProgressCountNow,
        teamProgressLastGlobalCount: teamCount,

        teamQualified: teamQualifiedNow,
        teamQualifiedAt,

        qualifyingDirectCount: directCount,
        qualifyingDirectIds: uniqueDirectIds,

        directQualified: directQualifiedNow,
        directQualifiedAt,

        payoutStartAt,

        dailyAmount: Number(config.dailyAmount),
        totalReward: Number(config.totalReward),
        payoutDays: Number(config.payoutDays),

        installmentsPaid:
          Number(existingLevel.installmentsPaid) || 0,

        lastCreditedDate:
          existingLevel.lastCreditedDate || null,

        creditedBalance:
          Number(existingLevel.creditedBalance) || 0,

        totalCredited:
          Number(existingLevel.totalCredited) || 0,

        completed: existingLevel.completed === true,
        completedAt: existingLevel.completedAt || null
      };
    });


    const nextGlobalTeamCountFrozen = false;

// const nextGlobalTeamCountFrozen =
//   directGateLocked ||
//   (
//     level6TargetReached &&
//     directCount < level7RequiredDirects
//   ) ||
//   updatedLevels.some((item) => {
//     const levelNumber = Number(item.level);

//     if (levelNumber < 7) return false;
//     if (item.teamQualified !== true) return false;

//     return (
//       directCount < Number(item.requiredDirects || 0)
//     );
//   });


        const expectedVersion = Number(achievement.__v) || 0;

    const updateResult = await GlobalAchievement.collection.updateOne(
      {
        _id: achievement._id,
        __v: expectedVersion
      },
      {
       $set: {
  globalTeamCount: teamCount,
  lastRawGlobalTeamCount: nextRawBaseline,
  globalTeamCountFrozen: nextGlobalTeamCountFrozen,
  qualifyingDirectCount: directCount,

  grandfatheredBatches,
  roiBatchMigrationCompleted: true,

  levels: updatedLevels,
  updatedAt: now
},
        $inc: {
          __v: 1
        }
      }
    );

    if (updateResult.modifiedCount === 1) {
      return GlobalAchievement.findOne({
        userId: normalizedUserId
      }).lean();
    }
  }

  throw new Error(
    `Could not synchronize Global Achievement for user ${normalizedUserId} after concurrent updates. Please retry.`
  );
};

/**
 * Return the user's Global Achievement progress.
 */
const getGlobalAchievementProgress = async (userId) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  return GlobalAchievement.findOne({
    userId: String(userId)
  }).lean();
};

module.exports = {
  validateLevelConfig,
  getCumulativeDirectRequirements,
  buildInitialLevels,
  getOrCreateGlobalAchievement,
  syncGlobalAchievementProgress,
  getGlobalAchievementProgress
};
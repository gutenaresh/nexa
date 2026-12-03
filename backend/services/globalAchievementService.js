// const GlobalAchievement = require("../models/GlobalAchievement");

// const GLOBAL_ACHIEVEMENT_LEVELS = require(
//   "../config/globalAchievementConfig"
// );

// /**
//  * Validate the 20-level configuration.
//  *
//  * requiredGlobalTeam = cumulative Global Team requirement.
//  * requiredDirects = additional Direct requirement per level.
//  */
// const validateLevelConfig = (levelConfig) => {
//   if (!Array.isArray(levelConfig) || levelConfig.length !== 20) {
//     throw new Error(
//       "Global Achievement configuration must contain exactly 20 levels."
//     );
//   }

//   const sorted = [...levelConfig].sort(
//     (a, b) => Number(a.level) - Number(b.level)
//   );

//   sorted.forEach((item, index) => {
//     const expectedLevel = index + 1;

//     if (Number(item.level) !== expectedLevel) {
//       throw new Error(
//         `Invalid Global Achievement level configuration at level ${expectedLevel}.`
//       );
//     }

//     const requiredFields = [
//       "requiredGlobalTeam",
//       "requiredDirects",
//       "dailyAmount",
//       "totalReward",
//       "payoutDays"
//     ];

//     requiredFields.forEach((field) => {
//       if (
//         item[field] === undefined ||
//         item[field] === null ||
//         !Number.isFinite(Number(item[field])) ||
//         Number(item[field]) < 0
//       ) {
//         throw new Error(
//           `Invalid ${field} value for Global Achievement level ${expectedLevel}.`
//         );
//       }
//     });

//     if (
//       Number(item.requiredGlobalTeam) < 1 ||
//       Number(item.payoutDays) < 1
//     ) {
//       throw new Error(
//         `Invalid team requirement or payout days for level ${expectedLevel}.`
//       );
//     }

//     if (
//       Number(item.totalReward) <
//       Number(item.dailyAmount) * Number(item.payoutDays)
//     ) {
//       throw new Error(
//         `Total reward is less than the scheduled payout for level ${expectedLevel}.`
//       );
//     }
//   });

//   return sorted;
// };

// /**
//  * Convert additional Direct requirements into cumulative requirements.
//  *
//  * Additional: 1,1,1,1,1,2,2...
//  * Cumulative:  1,2,3,4,5,7,9...
//  */

// const getCumulativeDirectRequirements = (levelConfig) => {
//   let cumulativeDirects = 0;

//   return levelConfig.map((config) => {
//     const additionalDirects = Number(config.requiredDirects);

//     cumulativeDirects += additionalDirects;

//     // Levels 1-6 remain unchanged.
//     // Level 7 onward uses the cumulative requirement
//     // reached at the previous level.
//     const requiredDirects =
//       Number(config.level) <= 6
//         ? cumulativeDirects
//         : cumulativeDirects - additionalDirects;

//     return {
//       ...config,
//       requiredDirects
//     };
//   });
// };


// /**
//  * Create initial progress for all 20 levels.
//  */
// const buildInitialLevels = (levelConfig = GLOBAL_ACHIEVEMENT_LEVELS) => {
//   const validConfig = validateLevelConfig(levelConfig);

//   const cumulativeConfig =
//     getCumulativeDirectRequirements(validConfig);

//   return cumulativeConfig.map((config) => ({
//     level: Number(config.level),

//     requiredGlobalTeam: Number(config.requiredGlobalTeam),
//     requiredDirects: Number(config.requiredDirects),

//     // teamQualified: false,
//     // teamQualifiedAt: null,

// teamProgressUnlocked: Number(config.level) <= 6,

// teamProgressCount: 0,
// teamProgressLastGlobalCount: 0,

// teamQualified: false,
// teamQualifiedAt: null,

//     qualifyingDirectCount: 0,
//     qualifyingDirectIds: [],

//     directQualified: false,
//     directQualifiedAt: null,

//     payoutStartAt: null,

//     dailyAmount: Number(config.dailyAmount),
//     totalReward: Number(config.totalReward),
//     payoutDays: Number(config.payoutDays),

//     installmentsPaid: 0,
//     lastCreditedDate: null,

//     creditedBalance: 0,
//     totalCredited: 0,

//     completed: false,
//     completedAt: null
//   }));
// };

// /**
//  * Get or create the user's Global Achievement record.
//  */
// const getOrCreateGlobalAchievement = async ({
//   userId,
//   levelConfig = GLOBAL_ACHIEVEMENT_LEVELS
// }) => {
//   if (!userId) {
//     throw new Error("User ID is required.");
//   }

//   const normalizedUserId = String(userId);

//   const validConfig = validateLevelConfig(levelConfig);

//   let achievement = await GlobalAchievement.findOne({
//     userId: normalizedUserId
//   });

//   if (!achievement) {
//     achievement = await GlobalAchievement.create({
//       userId: normalizedUserId,
//       globalTeamCount: 0,
//       qualifyingDirectCount: 0,
//       levels: buildInitialLevels(validConfig),
//       totalCreditedBalance: 0
//     });
//   }

//   return achievement;
// };

// /**
//  * Synchronize Global Team and qualifying Direct progress.
//  *
//  * qualifyingDirectCount must be the count of qualifying active $31 directs.
//  * qualifyingDirects are cumulative by level.
//  *
//  * Payout timer starts only after BOTH Team and Direct requirements
//  * are completed.
//  *
//  * This function does not credit payouts.
//  */
 



// const syncGlobalAchievementProgress = async ({
//   userId,
//   globalTeamCount,
//   qualifyingDirectCount,
//   qualifyingDirectIds = [],
//   levelConfig = GLOBAL_ACHIEVEMENT_LEVELS
// }) => {
//   if (!userId) {
//     throw new Error("User ID is required.");
//   }

//   if (
//     !Number.isFinite(Number(globalTeamCount)) ||
//     Number(globalTeamCount) < 0
//   ) {
//     throw new Error("Invalid Global Team count.");
//   }

//   if (
//     !Number.isFinite(Number(qualifyingDirectCount)) ||
//     Number(qualifyingDirectCount) < 0
//   ) {
//     throw new Error("Invalid qualifying Direct count.");
//   }

//   if (!Array.isArray(qualifyingDirectIds)) {
//     throw new Error("Qualifying Direct IDs must be an array.");
//   }

//   const normalizedUserId = String(userId);

//   const validConfig = validateLevelConfig(levelConfig);

//   const cumulativeConfig =
//     getCumulativeDirectRequirements(validConfig);

//   await getOrCreateGlobalAchievement({
//     userId: normalizedUserId,
//     levelConfig: validConfig
//   });

//   const now = new Date();

//   const teamCount = Number(globalTeamCount);
//   const directCount = Number(qualifyingDirectCount);

//   const uniqueDirectIds = [
//     ...new Set(
//       qualifyingDirectIds.map((id) => String(id))
//     )
//   ];

//   const pipelineConfig = cumulativeConfig.map((config) => ({
//     level: Number(config.level),
//     requiredGlobalTeam: Number(config.requiredGlobalTeam),
//     requiredDirects: Number(config.requiredDirects),
//     dailyAmount: Number(config.dailyAmount),
//     totalReward: Number(config.totalReward),
//     payoutDays: Number(config.payoutDays)
//   }));

//   const updatePipeline = [
//     {
//       $set: {
//         globalTeamCount: teamCount,
//         qualifyingDirectCount: directCount,

//         levels: {
//           $map: {
//             input: {
//               $ifNull: ["$levels", []]
//             },

//             as: "level",

//             in: {
//               $let: {
//                 vars: {
//                   config: {
//                     $arrayElemAt: [
//                       {
//                         $filter: {
//                           input: {
//                             $literal: pipelineConfig
//                           },
//                           as: "cfg",
//                           cond: {
//                             $eq: [
//                               "$$cfg.level",
//                               "$$level.level"
//                             ]
//                           }
//                         }
//                       },
//                       0
//                     ]
//                   },

//                   previousLevel: {
//                     $arrayElemAt: [
//                       {
//                         $filter: {
//                           input: {
//                             $ifNull: ["$levels", []]
//                           },
//                           as: "previous",
//                           cond: {
//                             $eq: [
//                               "$$previous.level",
//                               {
//                                 $subtract: [
//                                   "$$level.level",
//                                   1
//                                 ]
//                               }
//                             ]
//                           }
//                         }
//                       },
//                       0
//                     ]
//                   }
//                 },

//                 in: {
//                   $cond: [
//                     {
//                       $eq: [
//                         {
//                           $ifNull: ["$$config", null]
//                         },
//                         null
//                       ]
//                     },

//                     "$$level",

//                     {
//                       $let: {
//                         vars: {
                          

// teamProgressUnlockedNow: {
//   $or: [
//     {
//       $lte: ["$$level.level", 6]
//     },
//     {
//       $and: [
//         {
//           $gt: ["$$level.level", 6]
//         },
//         {
//           $eq: [
//             {
//               $ifNull: [
//                 "$$previousLevel.teamQualified",
//                 false
//               ]
//             },
//             true
//           ]
//         },
//         {
//           $gte: [
//             directCount,
//             "$$config.requiredDirects"
//           ]
//         }
//       ]
//     }
//   ]
// },

 

//                          directQualifiedNow: {
//   $cond: [
//     {
//       $lte: ["$$level.level", 6]
//     },
//     {
//       $or: [
//         {
//           $ifNull: [
//             "$$level.directQualified",
//             false
//           ]
//         },
//         {
//           $gte: [
//             directCount,
//             "$$config.requiredDirects"
//           ]
//         }
//       ]
//     },
//     {
//       $gte: [
//         directCount,
//         "$$config.requiredDirects"
//       ]
//     }
//   ]
// }
//                         },

//                         in: {
//                           $let: {
//                             vars: {
//                             teamQualifiedNow: {
//   $and: [
//     "$$teamProgressUnlockedNow",
//     {
//       $or: [
//         {
//           $ifNull: [
//             "$$level.teamQualified",
//             false
//           ]
//         },
//         {
//           $gte: [
//             teamCount,
//             "$$config.requiredGlobalTeam"
//           ]
//         }
//       ]
//     }
//   ]
// }
//                             },

//                             in: {
//                               $mergeObjects: [
//                                 "$$level",
//                                 {
//                                   requiredGlobalTeam:
//                                     "$$config.requiredGlobalTeam",

//                                   requiredDirects:
//                                     "$$config.requiredDirects",

//                                   dailyAmount:
//                                     "$$config.dailyAmount",

//                                   totalReward:
//                                     "$$config.totalReward",

//                                   payoutDays:
//                                     "$$config.payoutDays",

//                                   teamProgressUnlocked:
//                                     "$$teamProgressUnlockedNow",

//                                   teamQualified:
//                                     "$$teamQualifiedNow",

//                                   teamQualifiedAt: {
//                                     $cond: [
//                                       {
//                                         $and: [
//                                           "$$teamQualifiedNow",
//                                           {
//                                             $eq: [
//                                               {
//                                                 $ifNull: [
//                                                   "$$level.teamQualifiedAt",
//                                                   null
//                                                 ]
//                                               },
//                                               null
//                                             ]
//                                           }
//                                         ]
//                                       },
//                                       now,
//                                       "$$level.teamQualifiedAt"
//                                     ]
//                                   },

//                                   qualifyingDirectCount:
//                                     directCount,

//                                   qualifyingDirectIds: {
//                                     $literal: uniqueDirectIds
//                                   },

//                                   directQualified:
//                                     "$$directQualifiedNow",

//                                   directQualifiedAt: {
//                                     $cond: [
//                                       {
//                                         $and: [
//                                           "$$directQualifiedNow",
//                                           {
//                                             $eq: [
//                                               {
//                                                 $ifNull: [
//                                                   "$$level.directQualifiedAt",
//                                                   null
//                                                 ]
//                                               },
//                                               null
//                                             ]
//                                           }
//                                         ]
//                                       },
//                                       now,
//                                       "$$level.directQualifiedAt"
//                                     ]
//                                   },

//                                   payoutStartAt: {
//                                     $cond: [
//                                       {
//                                         $and: [
//                                           "$$teamQualifiedNow",
//                                           "$$directQualifiedNow",
//                                           {
//                                             $eq: [
//                                               {
//                                                 $ifNull: [
//                                                   "$$level.payoutStartAt",
//                                                   null
//                                                 ]
//                                               },
//                                               null
//                                             ]
//                                           }
//                                         ]
//                                       },
//                                       now,
//                                       "$$level.payoutStartAt"
//                                     ]
//                                   }
//                                 }
//                               ]
//                             }
//                           }
//                         }
//                       }
//                     }
//                   ]
//                 }
//               }
//             }
//           }
//         },

//         __v: {
//           $add: [
//             {
//               $ifNull: ["$__v", 0]
//             },
//             1
//           ]
//         },

//         updatedAt: now
//       }
//     }
//   ];

//   const result = await GlobalAchievement.collection.updateOne(
//     {
//       userId: normalizedUserId
//     },
//     updatePipeline
//   );

//   if (result.matchedCount === 0) {
//     throw new Error(
//       `Global Achievement record not found for user ${normalizedUserId}.`
//     );
//   }

//   const updatedAchievement = await GlobalAchievement.findOne({
//     userId: normalizedUserId
//   }).lean();

//   return updatedAchievement;
// };


// /**
//  * Return the user's Global Achievement progress.
//  */
// const getGlobalAchievementProgress = async (userId) => {
//   if (!userId) {
//     throw new Error("User ID is required.");
//   }

//   return GlobalAchievement.findOne({
//     userId: String(userId)
//   }).lean();
// };

// module.exports = {
//   validateLevelConfig,
//   getCumulativeDirectRequirements,
//   buildInitialLevels,
//   getOrCreateGlobalAchievement,
//   syncGlobalAchievementProgress,
//   getGlobalAchievementProgress
// };
 


const GlobalAchievement = require("../models/GlobalAchievement");

const GLOBAL_ACHIEVEMENT_LEVELS = require(
  "../config/globalAchievementConfig"
);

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

    const requiredDirects =
      Number(config.level) <= 6
        ? cumulativeDirects
        : cumulativeDirects - additionalDirects;

    return {
      ...config,
      requiredDirects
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

    // ================================================
    // GLOBAL TEAM COUNT FREEZE / RESUME
    // Level 1-6 remain unaffected.
    // From Level 7 onwards, the next level's Direct gate
    // controls whether new Global Team members are counted.
    // ================================================
    const nextGate = cumulativeConfig.find((config) => {
      const levelNumber = Number(config.level);

      if (levelNumber <= 6) return false;

      const previousLevel = existingLevels.find(
        (item) => Number(item.level) === levelNumber - 1
      );

      const currentLevel = existingLevels.find(
        (item) => Number(item.level) === levelNumber
      );

      return (
        previousLevel?.teamQualified === true &&
        currentLevel?.teamQualified !== true
      );
    });

    const directGateLocked =
      Boolean(nextGate) &&
      directCount < Number(nextGate.requiredDirects);

    const previousSavedCount = Math.max(
      0,
      Number(achievement.globalTeamCount) || 0
    );

    const previousRawCount = achievement.lastRawGlobalTeamCount;
    const isFirstRawBaseline =
      previousRawCount === null || previousRawCount === undefined;

    let teamCount;
    const nextRawBaseline = rawTeamCount;

    if (isFirstRawBaseline) {
      // One-time migration: preserve the saved GlobalAchievement count
      // once Level 7+ gating applies. Do not add historical raw growth.
      teamCount = nextGate ? previousSavedCount : rawTeamCount;
    } else if (directGateLocked) {
      // Direct condition incomplete: freeze the saved count.
      teamCount = previousSavedCount;
    } else if (achievement.globalTeamCountFrozen === true) {
      // Direct condition has just become complete. Resume from the saved
      // count and discard all raw growth accumulated during the lock.
      teamCount = previousSavedCount;
    } else if (
  previousRawCount !== null &&
  previousRawCount !== undefined
) {
  // Always count only NEW raw growth after the saved baseline.
  // Never replace the saved count with the full raw count.
  const newTeamGrowth = Math.max(
    0,
    rawTeamCount - Number(previousRawCount)
  );

  teamCount = previousSavedCount + newTeamGrowth;
} else {
  // First-time baseline when no previous raw count exists.
  teamCount = rawTeamCount;
}

// Level 6 must stop exactly at 630.
// Do not allow Level 7 Direct gate before Level 6 reaches 630.
const level6Config = cumulativeConfig.find(
  (item) => Number(item.level) === 6
);

const level6Existing = existingLevels.find(
  (item) => Number(item.level) === 6
);

const level6Target = Number(level6Config?.requiredGlobalTeam || 630);

if (
  level6Existing?.teamQualified !== true &&
  teamCount > level6Target
) {
  teamCount = level6Target;
}

const level7Config = cumulativeConfig.find(
  (item) => Number(item.level) === 7
);

const level7RequiredDirects = Number(
  level7Config?.requiredDirects || 7
);

const level6TargetReached =
  teamCount >= level6Target;

const nextGlobalTeamCountFrozen =
  directGateLocked ||
  (
    level6TargetReached &&
    directCount < level7RequiredDirects
  );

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

      const teamProgressUnlockedNow =
        levelNumber <= 6 ||
        (
          previousLevel.teamQualified === true &&
          directCount >= Number(config.requiredDirects)
        );

      const oldLastGlobalCount =
        existingLevel.teamProgressLastGlobalCount;

      const isLegacyProgress =
        oldLastGlobalCount === null ||
        oldLastGlobalCount === undefined;

      let teamProgressCountNow;

      if (oldTeamQualified) {
        // Never reduce progress for an already-qualified level.
        teamProgressCountNow = teamProgressTarget;
      } else if (isLegacyProgress) {
        // One-time migration: preserve the progress the old live-count
        // implementation would have displayed at rollout time.
        teamProgressCountNow = Math.min(
          teamProgressTarget,
          Math.max(0, teamCount - previousTeamTarget)
        );
      } else {
        const savedProgress = Math.min(
          teamProgressTarget,
          Math.max(0, Number(existingLevel.teamProgressCount) || 0)
        );

        // Only count new Team growth if the level was already unlocked
        // at the previous sync AND remains unlocked now.
        const progressDelta =
          existingLevel.teamProgressUnlocked === true &&
          teamProgressUnlockedNow
            ? Math.max(
                0,
                teamCount -
                  Number(oldLastGlobalCount || 0)
              )
            : 0;

        teamProgressCountNow = Math.min(
          teamProgressTarget,
          savedProgress + progressDelta
        );
      }

      const teamQualifiedNow =
        oldTeamQualified ||
        (
          teamProgressUnlockedNow &&
          teamProgressCountNow >= teamProgressTarget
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

      const payoutEligible =
        teamQualifiedNow && directQualifiedNow;

      const payoutStartAt =
        payoutEligible
          ? existingLevel.payoutStartAt || now
          : existingLevel.payoutStartAt || null;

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
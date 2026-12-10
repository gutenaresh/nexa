const express = require("express");
const router = express.Router();

const User = require("../models/User");
const DummyUser = require("../models/DummyUser");
const PackageActivation = require("../models/PackageActivation");
const authMiddleware = require("../middleware/authMiddleware");
const GlobalAchievement = require("../models/GlobalAchievement");
const {
  syncGlobalAchievementProgress
} = require("../services/globalAchievementService");

const ACTIVE_PACKAGE_AMOUNT = 31;

// =====================================================
// MY DOWNLINE COUNT
// All real and dummy members placed after logged-in user
// =====================================================
// router.get("/my-downline-count", authMiddleware, async (req, res) => {
//   try {
//     const user = await User.findOne({
//       userId: String(req.user.userId)
//     })
//       .select("userId globalPlacementSequence")
//       .lean();

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found"
//       });
//     }

//     if (
//       user.globalPlacementSequence === null ||
//       user.globalPlacementSequence === undefined
//     ) {
//       return res.json({
//         success: true,
//         downlineCount: 0,
//         count: 0
//       });
//     }

//     const sequence = Number(user.globalPlacementSequence);

//     if (!Number.isSafeInteger(sequence) || sequence < 1) {
//       return res.json({
//         success: true,
//         downlineCount: 0,
//         count: 0
//       });
//     }

//     const sequenceFilter = {
//       globalPlacementSequence: {
//         $gt: sequence
//       }
//     };

//     const [realCount, dummyCount] = await Promise.all([
//       User.countDocuments(sequenceFilter),

//       DummyUser.countDocuments({
//         ...sequenceFilter,
//         isDummy: true
//       })
//     ]);

//     const downlineCount = realCount + dummyCount;

//     return res.json({
//       success: true,
//       downlineCount,
//       count: downlineCount
//     });
//   } catch (error) {
//     console.error("My downline count error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch downline count"
//     });
//   }
// });


// router.get("/my-downline-count", authMiddleware, async (req, res) => {
//   try {
//     const userId = String(req.user.userId);

//     const user = await User.findOne({ userId })
//       .select("userId globalPlacementSequence globalTeamCount")
//       .lean();

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found"
//       });
//     }

//     // Get saved/effective Global Team count
//     const achievement = await GlobalAchievement.findOne({ userId })
//       .select("globalTeamCount globalTeamCountFrozen")
//       .lean();

//     // Fallback to User collection if achievement record is unavailable
//     const downlineCount = Number(
//       achievement?.globalTeamCount ?? user.globalTeamCount ?? 0
//     );

//     return res.json({
//       success: true,
//       downlineCount,
//       count: downlineCount,
//       globalTeamCountFrozen:
//         achievement?.globalTeamCountFrozen === true
//     });

//   } catch (error) {
//     console.error("My downline count error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch downline count"
//     });
//   }
// });

router.get("/my-downline-count", authMiddleware, async (req, res) => {
  try {
    const userId = String(req.user.userId);

    const user = await User.findOne({ userId })
      .select("userId globalPlacementSequence")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (
      user.globalPlacementSequence === null ||
      user.globalPlacementSequence === undefined
    ) {
      return res.json({
        success: true,
        downlineCount: 0,
        count: 0
      });
    }

    const sequence = Number(user.globalPlacementSequence);

    if (!Number.isSafeInteger(sequence) || sequence < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid global placement sequence"
      });
    }

    const sequenceFilter = {
      globalPlacementSequence: {
        $gt: sequence
      }
    };

    const [realCount, dummyCount] = await Promise.all([
      User.countDocuments(sequenceFilter),
      DummyUser.countDocuments({
        ...sequenceFilter,
        isDummy: true
      })
    ]);

    const downlineCount = realCount + dummyCount;

    return res.json({
      success: true,
      downlineCount,
      count: downlineCount,
      realCount,
      dummyCount
    });

  } catch (error) {
    console.error("My downline count error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch downline count"
    });
  }
});

// =====================================================
// GLOBAL COUNTS
// All real and dummy records
// =====================================================
router.get("/global-counts", async (req, res) => {
  try {
    const [totalRealUsers, totalDummyUsers] = await Promise.all([
      User.countDocuments({}),

      DummyUser.countDocuments({
        isDummy: true
      })
    ]);

    const totalUsers = totalRealUsers + totalDummyUsers;

    return res.json({
      success: true,
      totalUsers,
      totalRealUsers,
      totalDummyUsers,
      count: totalUsers
    });
  } catch (error) {
    console.error("Global counts error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch global counts"
    });
  }
});

// =====================================================
// GLOBAL LEVEL PROGRESS
//
// OWN PACKAGE:
// - Active $31 User
// - Active $31 PackageActivation
//
// DIRECT:
// - Real referred user only
// - Active $31 PackageActivation required
//
// GLOBAL TEAM:
// - Active $31 real + dummy members
// - Placement sequence greater than logged-in user
//
// AUTOMATIC SYNC:
// - Save live Team count in User
// - Update GlobalAchievement
// - Start payout timer when both conditions qualify
// =====================================================
router.get("/global-level-progress", authMiddleware, async (req, res) => {
  try {
    const userId = String(req.user.userId);

    // 1. Find logged-in user.
    const user = await User.findOne({
      userId
    })
      .select(
        "userId globalPlacementSequence isToppedUp topUpAmount globalTeamCount"
      )
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // 2. Check own $31 topup.
    const ownTopUpActive =
      user.isToppedUp === true &&
      Number(user.topUpAmount) === ACTIVE_PACKAGE_AMOUNT;

    if (!ownTopUpActive) {
      return res.json({
        success: true,
        directCount: 0,
        qualifyingDirectCount: 0,
        globalTeamCount: 0,
        realTeamCount: 0,
        dummyTeamCount: 0,
        savedGlobalTeamCount: Number(user.globalTeamCount || 0),
        levels: [],
        message: "Your $31 package is not active"
      });
    }

    // 3. Confirm own active PackageActivation.
    const ownPackageActivation = await PackageActivation.exists({
      userId,
      packageAmount: ACTIVE_PACKAGE_AMOUNT,
      status: "active"
    });

    if (!ownPackageActivation) {
      return res.json({
        success: true,
        directCount: 0,
        qualifyingDirectCount: 0,
        globalTeamCount: 0,
        realTeamCount: 0,
        dummyTeamCount: 0,
        savedGlobalTeamCount: Number(user.globalTeamCount || 0),
        levels: [],
        message: "Active $31 PackageActivation not found"
      });
    }

    // 4. Validate placement sequence.
    if (
      user.globalPlacementSequence === null ||
      user.globalPlacementSequence === undefined
    ) {
      return res.json({
        success: true,
        directCount: 0,
        qualifyingDirectCount: 0,
        globalTeamCount: 0,
        realTeamCount: 0,
        dummyTeamCount: 0,
        savedGlobalTeamCount: Number(user.globalTeamCount || 0),
        levels: [],
        message: "Global placement sequence not found"
      });
    }

    const sequence = Number(user.globalPlacementSequence);

    if (!Number.isSafeInteger(sequence) || sequence < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid global placement sequence"
      });
    }

    // 5. Find real $31 Direct candidates.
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
          .map(item => String(item.userId))
          .filter(Boolean)
      )
    ];

    // 6. Verify active PackageActivation for each Direct.
    let qualifyingDirectIds = [];

    if (directCandidateIds.length > 0) {
      const activeDirectPackages = await PackageActivation.find({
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
          activeDirectPackages.map(item => String(item.userId))
        )
      ];
    }

    const directCount = qualifyingDirectIds.length;

    // 7. Count active $31 real Global Team members.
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

    // 8. Count active $31 dummy Global Team members.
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

    // 9. Calculate live raw Global Team count.
    const rawGlobalTeamCount =
      realTeamCount + dummyTeamCount;

    // 10. Synchronize Global Achievement.
    // Service decides whether Global Team count advances or freezes.
    const achievement = await syncGlobalAchievementProgress({
      userId,
      globalTeamCount: rawGlobalTeamCount,
      qualifyingDirectCount: directCount,
      qualifyingDirectIds
    });

    // 11. Get saved/effective Global Team count.
    const globalTeamCount = Number(
      achievement.globalTeamCount || 0
    );

    // 12. Save effective count in User collection.
    const userUpdate = await User.updateOne(
      { userId },
      {
        $set: {
          globalTeamCount
        }
      }
    );

    if (!userUpdate.acknowledged) {
      throw new Error(
        "Failed to save Global Team count in User collection"
      );
    }

    // 12. Prepare level progress response.
 const achievementLevels = achievement.levels || [];

const levels = achievementLevels.map((level) => {
  const previousLevel = achievementLevels.find(
    (item) => Number(item.level) === Number(level.level) - 1
  );

  const teamProgressTarget = Math.max(
    0,
    Number(level.requiredGlobalTeam || 0) -
    Number(previousLevel?.requiredGlobalTeam || 0)
  );

  return {
    level: level.level,

    requiredGlobalTeam: level.requiredGlobalTeam,
    requiredDirects: level.requiredDirects,

    // Per-level saved Team progress
    teamProgressUnlocked: level.teamProgressUnlocked,
    teamProgressCount: Number(level.teamProgressCount || 0),
    teamProgressTarget,

    teamQualified: level.teamQualified,
    teamQualifiedAt: level.teamQualifiedAt,

    qualifyingDirectCount: level.qualifyingDirectCount,
    qualifyingDirectIds: level.qualifyingDirectIds,

    directQualified: level.directQualified,
    directQualifiedAt: level.directQualifiedAt,

    payoutStartAt: level.payoutStartAt,

    dailyAmount: level.dailyAmount,
    totalReward: level.totalReward,
    payoutDays: level.payoutDays,

    installmentsPaid: level.installmentsPaid,
    lastCreditedDate: level.lastCreditedDate,

    creditedBalance: level.creditedBalance,
    totalCredited: level.totalCredited,

    completed: level.completed,
    completedAt: level.completedAt
  };
});

    console.log(
      `[GLOBAL ACHIEVEMENT] ${userId} | ` +
      `Real Team: ${realTeamCount} | ` +
      `Dummy Team: ${dummyTeamCount} | ` +
      `Total Team: ${globalTeamCount} | ` +
      `Direct: ${directCount} | ` +
      `Level 1 Timer: ${levels[0]?.payoutStartAt || "Not started"}`
    );

    return res.json({
      success: true,

      directCount,
      qualifyingDirectCount: directCount,

      globalTeamCount,
      realTeamCount,
      dummyTeamCount,

      savedGlobalTeamCount: globalTeamCount,

      globalPlacementSequence: sequence,

      levels
    });

  } catch (error) {
    console.error(
      "Global level progress error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch and synchronize Global Achievement progress"
    });
  }
});

// =====================================================
// GLOBAL LIST
// ACTIVE REAL + ACTIVE DUMMY USERS
// Combined latest-first sorting and pagination
// =====================================================
router.get("/global-list", async (req, res) => {
  try {
    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

   const limit = Math.min(
  500,
  Math.max(1, parseInt(req.query.limit, 10) || 100)
);

    const skip = (page - 1) * limit;

    // Active real users.
    const activeRealFilter = {
      isToppedUp: true,
      globalPlacementSequence: {
        $ne: null
      }
    };

    // Active dummy users.
    const activeDummyFilter = {
      isDummy: true,
      isToppedUp: true,
      globalPlacementSequence: {
        $ne: null
      }
    };

    const [
      totalRealUsers,
      totalDummyUsers,
      realUsers,
      dummyUsers
    ] = await Promise.all([
      User.countDocuments(activeRealFilter),
      DummyUser.countDocuments(activeDummyFilter),

      User.find(activeRealFilter)
        .select(
          "userId name country topUpDate createdAt topUpAmount updatedAt isToppedUp globalPlacementSequence"
        )
        .lean(),

      DummyUser.find(activeDummyFilter)
        .select(
          "userId name country package packageType createdAt isToppedUp globalPlacementSequence"
        )
        .lean()
    ]);

    // Format real users.
    const formattedRealUsers = realUsers.map(user => {
      const activationDate =
        user.topUpDate ||
        user.createdAt ||
        user.updatedAt ||
        null;

      const rawAmount = user.topUpAmount;

      const amount =
        rawAmount !== null &&
        rawAmount !== undefined &&
        rawAmount !== ""
          ? Number(rawAmount)
          : null;

      return {
        userId: user.userId,
        name: user.name || "",
        country: user.country || "",

        amount:
          amount !== null && Number.isFinite(amount)
            ? amount
            : null,

        topUpAmount:
          amount !== null && Number.isFinite(amount)
            ? amount
            : null,

        date: activationDate,
        topUpDate: user.topUpDate || null,
        createdAt: user.createdAt || null,
        updatedAt: user.updatedAt || null,

        isActive: true,
        isToppedUp: true,

        globalPlacementSequence: user.globalPlacementSequence,
        type: "real"
      };
    });

    // Format dummy users.
    const formattedDummyUsers = dummyUsers.map(user => {
      const activationDate = user.createdAt || null;
      const rawAmount = user.package;

      const amount =
        rawAmount !== null &&
        rawAmount !== undefined &&
        rawAmount !== ""
          ? Number(rawAmount)
          : null;

      return {
        userId: user.userId,
        name: user.name || "",
        country: user.country || "",

        amount:
          amount !== null && Number.isFinite(amount)
            ? amount
            : null,

        topUpAmount:
          amount !== null && Number.isFinite(amount)
            ? amount
            : null,

        date: activationDate,
        topUpDate: null,
        createdAt: user.createdAt || null,
        updatedAt: null,

        isActive: true,
        isToppedUp: true,

        globalPlacementSequence: user.globalPlacementSequence,
        packageType: user.packageType || null,
        type: "dummy"
      };
    });

    // Combine real and dummy users.
    const combinedUsers = [
      ...formattedRealUsers,
      ...formattedDummyUsers
    ];

    // Sort newest first.
    combinedUsers.sort((a, b) => {
      const dateA = a.date
        ? new Date(a.date).getTime()
        : 0;

      const dateB = b.date
        ? new Date(b.date).getTime()
        : 0;

      if (dateB !== dateA) {
        return dateB - dateA;
      }

      return (
        Number(b.globalPlacementSequence || 0) -
        Number(a.globalPlacementSequence || 0)
      );
    });

    // Combined pagination.
    const totalUsers = combinedUsers.length;
    const data = combinedUsers.slice(skip, skip + limit);
    const totalPages = Math.ceil(totalUsers / limit);

    return res.json({
      success: true,

      totalUsers,
      totalRealUsers,
      totalDummyUsers,
      totalPlacedUsers: totalUsers,
      count: data.length,

      page,
      limit,
      totalPages,

      data
    });

  } catch (error) {
    console.error("Global list error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch global list"
    });
  }
});

module.exports = router;

const GlobalAchievement = require("../models/GlobalAchievement");

/**
 * GET /api/global-achievement/my-progress
 *
 * Logged-in user's Global Achievement progress.
 */
const getMyGlobalAchievement = async (req, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User authentication required."
      });
    }

    const achievement = await GlobalAchievement.findOne({
      userId: String(userId)
    }).lean();

    if (!achievement) {
      return res.status(200).json({
        success: true,
        message: "Global Achievement progress not started yet.",
        data: {
          userId: String(userId),
          globalTeamCount: 0,
          qualifyingDirectCount: 0,
          totalCreditedBalance: 0,
          levels: []
        }
      });
    }

    const levels = (achievement.levels || [])
      .map((level) => ({
        level: level.level,

        requiredGlobalTeam: level.requiredGlobalTeam,

        // This is now the cumulative Direct requirement.
        requiredDirects: level.requiredDirects,

        teamQualified: Boolean(level.teamQualified),
        teamQualifiedAt: level.teamQualifiedAt,

        qualifyingDirectCount: level.qualifyingDirectCount,
        directQualified: Boolean(level.directQualified),
        directQualifiedAt: level.directQualifiedAt,

        payoutStartAt: level.payoutStartAt,

        dailyAmount: level.dailyAmount,
        totalReward: level.totalReward,
        payoutDays: level.payoutDays,

        installmentsPaid: level.installmentsPaid,
        creditedBalance: level.creditedBalance,
        totalCredited: level.totalCredited,

        completed: Boolean(level.completed),
        completedAt: level.completedAt
      }))
      .sort((a, b) => Number(a.level) - Number(b.level));

    return res.status(200).json({
      success: true,
      message: "Global Achievement progress fetched successfully.",
      data: {
        userId: achievement.userId,
        globalTeamCount: achievement.globalTeamCount,
        qualifyingDirectCount: achievement.qualifyingDirectCount,
        totalCreditedBalance: achievement.totalCreditedBalance,
        levels
      }
    });
  } catch (error) {
    console.error(
      "Get Global Achievement Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Global Achievement progress.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined
    });
  }
};

module.exports = {
  getMyGlobalAchievement
};

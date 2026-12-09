
const User = require('../models/User');
const PackageActivation = require('../models/PackageActivation');
const Transaction = require('../models/Transaction');

const {
  withGlobalPlacementLock,
  getNextGlobalPlacementSequence,
  rollbackGlobalPlacementSequence,
  getPreviousGlobalPlacementUser
} = require('../utils/globalPlacement');

const updateGlobalDailyStats = require('../utils/updateGlobalDailyStats');

const updateGlobalTeamCountsForPlacement =
  require('../utils/updateGlobalTeamCountsForPlacement');

const {
  syncGlobalAchievementProgress
} = require('../services/globalAchievementService');

const AMOUNT = 31;
const DIRECT_PERCENT = 10;

const LEVEL_PERCENTAGES = [
  4,
  2, 2, 2,
  1, 1, 1, 1, 1, 1, 1,
  0.5, 0.5, 0.5,
  0.5, 0.5, 0.5,
  0.5, 0.5, 0.5
];

const checkIsActive = async (userId) => {
  return Boolean(await PackageActivation.exists({
    userId: String(userId),
    packageAmount: AMOUNT,
    status: 'active'
  }));
};

const syncAchievement = async (userId) => {
  const member = await User.findOne({
    userId: String(userId),
    isToppedUp: true
  })
    .select('userId globalTeamCount')
    .lean();

  if (!member || !(await checkIsActive(userId))) return;

  const directs = await User.find({
    sponsorId: String(userId),
    isToppedUp: true
  }).select('userId').lean();

  const directIds = directs.map(x => String(x.userId));

  const activePackages = directIds.length
    ? await PackageActivation.find({
        userId: { $in: directIds },
        packageAmount: AMOUNT,
        status: 'active'
      }).select('userId').lean()
    : [];

  const qualifyingDirectIds = [
    ...new Set(activePackages.map(x => String(x.userId)))
  ];

  await syncGlobalAchievementProgress({
    userId: String(userId),
    globalTeamCount: Number(member.globalTeamCount || 0),
    qualifyingDirectCount: qualifyingDirectIds.length,
    qualifyingDirectIds
  });
};

// ==========================================
// LEADER FREE DIRECT ACTIVATION
// No transaction password
// No wallet deduction
// No Leader Income
// ==========================================

exports.leaderActivateDirect = async (req, res) => {
  try {
    // Logged-in user ID comes from authentication token.
    const leaderId = String(req.user.userId);
    const memberId = String(req.body.memberId || '');

    if (!memberId) {
      return res.status(400).json({
        success: false,
        message: 'Member ID is required.'
      });
    }

    const leader = await User.findOne({ userId: leaderId });

    if (!leader) {
      return res.status(404).json({
        success: false,
        message: 'Leader account not found.'
      });
    }

    if (String(leader.role).toLowerCase() !== 'leader') {
      return res.status(403).json({
        success: false,
        message: 'Only Leader can activate Direct Team members.'
      });
    }

    const targetUser = await User.findOne({
      userId: memberId
    });

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Direct Team member not found.'
      });
    }

    // Leader can activate only their own direct member.
    if (String(targetUser.sponsorId) !== leaderId) {
      return res.status(403).json({
        success: false,
        message: 'This member is not in your Direct Team.'
      });
    }

    let newPackage = null;
    const startDate = new Date();

    // Lock prevents two simultaneous activation requests
    // from placing/activating the same member twice.
    await withGlobalPlacementLock(async () => {
      const alreadyActivated = await PackageActivation.exists({
        userId: memberId,
        packageAmount: AMOUNT
      });

      const alreadyPlaced = await User.exists({
        userId: memberId,
        globalPlacementSequence: { $ne: null }
      });

      const freshTarget = await User.findOne({
        userId: memberId
      });

      if (
        alreadyActivated ||
        !freshTarget ||
        freshTarget.isToppedUp ||
        alreadyPlaced
      ) {
        const error = new Error(
          'This member has already been activated or placed.'
        );
        error.statusCode = 409;
        throw error;
      }

      let sequence = null;
      let placementSaved = false;

      try {
        sequence = await getNextGlobalPlacementSequence();

        const previousUser =
          await getPreviousGlobalPlacementUser(sequence);

        const previousUserId = previousUser
          ? previousUser.userId
          : 'ROOT';

        // Create the same PackageActivation record as normal activation.
        newPackage = await PackageActivation.create({
          userId: freshTarget.userId,
          memberId: freshTarget.userId,
          purchasedBy: leader.userId,
          packageAmount: AMOUNT,
          startDate,
          status: 'active'
        });

        if (!Array.isArray(freshTarget.packages)) {
          freshTarget.packages = [];
        }

        freshTarget.packages.push({
          plan: 'Investment Package',
          amount: AMOUNT,
          startDate,
          withdrawn: 0
        });

        freshTarget.topUpAmount = AMOUNT;
        freshTarget.updatedAt = startDate;
        freshTarget.isToppedUp = true;
        freshTarget.topUpDate = startDate;

        freshTarget.globalPlacementSequence = sequence;
        freshTarget.globalPlacementParentId = previousUserId;

        await freshTarget.save();
        placementSaved = true;

        targetUser.set(freshTarget.toObject());

        try {
          await updateGlobalTeamCountsForPlacement({
            userId: String(freshTarget.userId),
            placementSequence: sequence,
            userType: 'real'
          });
        } catch (teamError) {
          console.error(
            '[LEADER DIRECT ACTIVATION] Team count error:',
            teamError
          );
        }

        try {
          await updateGlobalDailyStats('real');
        } catch (statsError) {
          console.error(
            '[LEADER DIRECT ACTIVATION] Daily stats error:',
            statsError
          );
        }

      } catch (error) {
        // Roll back sequence only if the member was not saved.
        if (sequence !== null && !placementSaved) {
          try {
            await rollbackGlobalPlacementSequence(sequence);
          } catch (rollbackError) {
            console.error(
              '[LEADER DIRECT ACTIVATION] Sequence rollback error:',
              rollbackError
            );
          }
        }

        throw error;
      }
    });

    // Achievement sync for activated member and its Leader sponsor.
    try {
      await syncAchievement(memberId);
      await syncAchievement(leaderId);
    } catch (achievementError) {
      console.error(
        '[LEADER DIRECT ACTIVATION] Achievement sync error:',
        achievementError
      );
    }

    // Record free activation. No wallet deduction is performed.
    await Transaction.create({
      userId: leaderId,
      type: 'leader_direct_activation',
      amount: AMOUNT,
      fromUserId: leaderId,
      toUserId: memberId,
      description: `Leader free Direct Team activation for ${memberId}`,
      status: 'success',
      date: new Date()
    });

    res.status(200).json({
      success: true,
      message: `Member ${memberId} activated successfully for free.`,
      data: newPackage
    });

    // ==========================================
    // DIRECT + LEVEL INCOME
    // Leader Income intentionally excluded.
    // ==========================================

    (async () => {
      try {
        // Direct Income: same existing active-sponsor rule.
        if (targetUser.sponsorId) {
          const sponsor = await User.findOne({
            userId: String(targetUser.sponsorId)
          });

          if (sponsor && await checkIsActive(sponsor.userId)) {
            const alreadyCounted = await Transaction.exists({
              userId: sponsor.userId,
              type: 'direct_income',
              fromUserId: targetUser.userId
            });

            if (!alreadyCounted) {
              sponsor.directCount =
                Number(sponsor.directCount || 0) + 1;
            }

            const directAmount = Number(
              ((AMOUNT * DIRECT_PERCENT) / 100).toFixed(2)
            );

            sponsor.directIncome =
              Number(sponsor.directIncome || 0) + directAmount;

            sponsor.totalDirectIncome =
              Number(sponsor.totalDirectIncome || 0) + directAmount;

            await Transaction.create({
              userId: sponsor.userId,
              type: 'direct_income',
              source: 'direct',
              amount: directAmount,
              package: AMOUNT,
              fromUserId: targetUser.userId,
              description:
                `Direct Bonus (10%) from ${targetUser.userId}'s Package`,
              status: 'success',
              date: new Date()
            });

            await sponsor.save();
          }
        }

        // // Level Income: existing 1-20 level percentages.
        // let currentUplineId = targetUser.sponsorId;
        // let currentLevel = 1;

        // while (currentUplineId && currentLevel <= 20) {
        //   const upline = await User.findOne({
        //     userId: String(currentUplineId)
        //   }).select('userId sponsorId');

        //   if (!upline) break;

        //   if (await checkIsActive(upline.userId)) {
        //     const percentage =
        //       LEVEL_PERCENTAGES[currentLevel - 1];

        //     const levelAmount = Number(
        //       ((AMOUNT * percentage) / 100).toFixed(2)
        //     );

        //     if (levelAmount > 0) {
        //       await User.updateOne(
        //         { _id: upline._id },
        //         {
        //           $inc: {
        //             levelIncome: levelAmount,
        //             totalLevelIncome: levelAmount
        //           }
        //         }
        //       );

        //       await Transaction.create({
        //         userId: upline.userId,
        //         type: 'level_income',
        //         source: 'level',
        //         amount: levelAmount,
        //         package: AMOUNT,
        //         fromUserId: targetUser.userId,
        //         description:
        //           `Level ${currentLevel} Income (${percentage}%) from $31 Package`,
        //         status: 'success',
        //         date: new Date()
        //       });
        //     }
        //   }

        //   currentUplineId = upline.sponsorId;
        //   currentLevel++;
        // }

        // ==========================================
// LEVEL INCOME
// DIRECT SPONSOR = LEVEL 1 (DIRECT INCOME ONLY)
// LEVEL INCOME STARTS FROM LEVEL 2
// ==========================================

// Skip the direct sponsor because they already
// receive the separate 10% Direct Income.

let currentUplineId = null;

if (targetUser.sponsorId) {
  const directSponsorForLevels = await User.findOne({
    userId: String(targetUser.sponsorId)
  })
    .select('sponsorId')
    .lean();

  currentUplineId = directSponsorForLevels?.sponsorId || null;
}

// Start Level Income from Level 2.
let currentLevel = 2;

while (currentUplineId && currentLevel <= 20) {
  const upline = await User.findOne({
    userId: String(currentUplineId)
  }).select('userId sponsorId');

  if (!upline) break;

  if (await checkIsActive(upline.userId)) {
    const percentage =
      LEVEL_PERCENTAGES[currentLevel - 1];

    const levelAmount = Number(
      ((AMOUNT * percentage) / 100).toFixed(2)
    );

    if (levelAmount > 0) {
      await User.updateOne(
        { _id: upline._id },
        {
          $inc: {
            levelIncome: levelAmount,
            totalLevelIncome: levelAmount
          }
        }
      );

      await Transaction.create({
        userId: upline.userId,
        type: 'level_income',
        source: 'level',
        amount: levelAmount,
        package: AMOUNT,
        fromUserId: targetUser.userId,
        description:
          `Level ${currentLevel} Income (${percentage}%) from $31 Package`,
        status: 'success',
        date: new Date()
      });
    }
  }

  currentUplineId = upline.sponsorId;
  currentLevel++;
}

        // IMPORTANT:
        // No Leader Income code in this free activation controller.

      } catch (incomeError) {
        console.error(
          '[LEADER DIRECT ACTIVATION] Income engine error:',
          incomeError
        );
      }
    })();

  } catch (error) {
    console.error('[LEADER DIRECT ACTIVATION ERROR]', error);

    if (!res.headersSent) {
      res.status(error.statusCode || 500).json({
        success: false,
        message: error.message ||
          'Server error during Leader Direct activation.'
      });
    }
  }
};

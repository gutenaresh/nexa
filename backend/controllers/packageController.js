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

// ==========================================
// PACKAGE SETTINGS
// ==========================================

const VALID_PACKAGES = [31];

const DIRECT_PERCENT = 10;
const LEADER_PERCENT = 10;

// Level 1 = 4%
// Level 2-4 = 2%
// Level 5-11 = 1%
// Level 12-20 = 0.5%

const LEVEL_PERCENTAGES = [
  4,
  2, 2, 2,
  1, 1, 1, 1, 1, 1, 1,
  0.5, 0.5, 0.5,
  0.5, 0.5, 0.5,
  0.5, 0.5, 0.5
];

// ==========================================
// CHECK ACTIVE $31 PACKAGE
// ==========================================

const checkIsActive = async (checkUserId) => {
  const activePackage = await PackageActivation.exists({
    userId: String(checkUserId),
    packageAmount: 31,
    status: 'active'
  });

  return Boolean(activePackage);
};

// ==========================================
// GLOBAL ACHIEVEMENT PROGRESS SYNC
// ==========================================

/**
 * Sync one active real member's Global Achievement progress.
 *
 * Direct count includes only real users who:
 * - have isToppedUp=true
 * - have an active $31 PackageActivation record
 *
 * Dummy users are never included in Direct qualification.
 */
const syncGlobalAchievementForUser = async (checkUserId) => {
  const normalizedUserId = String(checkUserId);

  const [member, memberHasActivePackage] = await Promise.all([
    User.findOne({
      userId: normalizedUserId,
      isToppedUp: true
    })
      .select('userId globalTeamCount')
      .lean(),

    checkIsActive(normalizedUserId)
  ]);

  // Only active real $31 package holders participate.
  if (!member || !memberHasActivePackage) {
    return {
      skipped: true,
      reason: 'User does not have an active $31 package.'
    };
  }

  // Find real Direct referrals.
  const directUsers = await User.find({
    sponsorId: normalizedUserId,
    isToppedUp: true
  })
    .select('userId')
    .lean();

  const candidateDirectIds = [
    ...new Set(
      directUsers.map(user => String(user.userId))
    )
  ];

  // Confirm active $31 PackageActivation records.
  const activeDirectPackages = candidateDirectIds.length > 0
    ? await PackageActivation.find({
        userId: { $in: candidateDirectIds },
        packageAmount: 31,
        status: 'active'
      })
        .select('userId')
        .lean()
    : [];

  const qualifyingDirectIds = [
    ...new Set(
      activeDirectPackages.map(
        item => String(item.userId)
      )
    )
  ];

  // Save Global Achievement progress.
  const achievement = await syncGlobalAchievementProgress({
    userId: normalizedUserId,
    globalTeamCount: Number(member.globalTeamCount || 0),
    qualifyingDirectCount: qualifyingDirectIds.length,
    qualifyingDirectIds
  });

  console.log(
    `[GLOBAL ACHIEVEMENT] Synced ${normalizedUserId} | ` +
    `Directs: ${qualifyingDirectIds.length} | ` +
    `Team: ${Number(member.globalTeamCount || 0)}`
  );

  return {
    skipped: false,
    achievement
  };
};

// ==========================================
// ACTIVATE PACKAGE
// ONE USER = ONE TOP-UP ONLY
// ==========================================

exports.activatePackage = async (req, res) => {
  try {
    const {
      userId,
      memberId,
      packageAmount,
      txnPassword
    } = req.body;

    const amount = Number(packageAmount);

    // Only $31 package is allowed.
    if (!VALID_PACKAGES.includes(amount)) {
      return res.status(403).json({
        success: false,
        message: 'Only the $31 package is available.'
      });
    }

    // ======================================
    // BUYER
    // ======================================

    const currentUser = await User.findOne({
      userId: String(userId)
    });

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'Current user not found'
      });
    }

    // ======================================
    // TARGET MEMBER
    // ======================================

    const targetUser = await User.findOne({
      userId: String(memberId)
    });

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Member ID not found'
      });
    }

    // ======================================
    // ONE-TIME TOP-UP CHECK
    // ======================================

    const previousActivation = await PackageActivation.exists({
      userId: String(targetUser.userId),
      packageAmount: 31
    });

    if (
      previousActivation ||
      targetUser.isToppedUp ||
      targetUser.globalPlacementSequence != null
    ) {
      return res.status(409).json({
        success: false,
        message: 'This user has already completed the one-time package top-up.'
      });
    }

    // ======================================
    // TRANSACTION PASSWORD
    // ======================================

    if (!txnPassword) {
      return res.status(400).json({
        success: false,
        message: 'Transaction password is required'
      });
    }

    if (
      !currentUser.transactionPassword ||
      String(txnPassword).toLowerCase() !==
      String(currentUser.transactionPassword).toLowerCase()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Transaction Password!'
      });
    }

    // ======================================
    // WALLET CHECK
    // ======================================

    if (Number(currentUser.walletBalance || 0) < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient Fund Amount ($)!'
      });
    }

    // ======================================
    // DEDUCT PACKAGE AMOUNT
    // ======================================

    currentUser.walletBalance =
      Number(currentUser.walletBalance || 0) - amount;

    await currentUser.save();

    // If buyer and target are the same user,
    // preserve the updated wallet balance.
    if (
      String(currentUser.userId) ===
      String(targetUser.userId)
    ) {
      targetUser.walletBalance = currentUser.walletBalance;
    }

    // ======================================
    // CREATE PACKAGE
    // ======================================

    const startDate = new Date();

    const newPackage = await PackageActivation.create({
      userId: targetUser.userId,
      memberId: targetUser.userId,
      purchasedBy: currentUser.userId,
      packageAmount: 31,
      startDate,
      status: 'active'
    });

    // ======================================
    // UPDATE TARGET USER
    // ======================================

    if (!Array.isArray(targetUser.packages)) {
      targetUser.packages = [];
    }

    targetUser.packages.push({
      plan: 'Investment Package',
      amount: 31,
      startDate,
      withdrawn: 0
    });

    targetUser.topUpAmount = 31;
    targetUser.updatedAt = startDate;
    targetUser.isToppedUp = true;
    targetUser.topUpDate = startDate;

    // ==========================================
    // GLOBAL SINGLE LEG PLACEMENT
    // ONLY AFTER SUCCESSFUL FIRST TOP-UP
    // ==========================================

    await withGlobalPlacementLock(async () => {
      let sequence = null;
      let placementSaved = false;

      try {
        // Check duplicate placement again inside lock.
        const alreadyPlaced = await User.exists({
          userId: String(targetUser.userId),
          globalPlacementSequence: { $ne: null }
        });

        if (alreadyPlaced) {
          throw new Error(
            `User ${targetUser.userId} is already placed in Global Single Leg`
          );
        }

        // Get next FIFO sequence.
        sequence = await getNextGlobalPlacementSequence();

        // Get previous placed user.
        const previousUser =
          await getPreviousGlobalPlacementUser(sequence);

        const previousUserId = previousUser
          ? previousUser.userId
          : 'ROOT';

        // Assign placement details.
        targetUser.globalPlacementSequence = sequence;
        targetUser.globalPlacementParentId = previousUserId;

        // Save top-up and placement details together.
        await targetUser.save();

        placementSaved = true;

        // ==========================================
        // GLOBAL TEAM ACHIEVEMENT COUNT
        // REAL + DUMMY PLACEMENTS BOTH COUNT
        // ==========================================

        try {
          await updateGlobalTeamCountsForPlacement({
            userId: String(targetUser.userId),
            placementSequence: sequence,
            userType: 'real'
          });
        } catch (teamError) {
          console.error(
            '[PACKAGE TOPUP] Global team count update failed:',
            teamError
          );
        }

        // ======================================
        // UPDATE DAILY PLACEMENT STATS
        // ======================================

        try {
          await updateGlobalDailyStats('real');
        } catch (statsError) {
          console.error(
            '[PACKAGE TOPUP] Global daily stats update failed:',
            statsError.message
          );
        }

        console.log(
          `[GLOBAL SINGLE LEG] User placed after top-up | ${targetUser.userId} | Sequence: ${sequence} | Parent: ${previousUserId}`
        );

      } catch (placementError) {
        if (sequence !== null && !placementSaved) {
          try {
            await rollbackGlobalPlacementSequence(sequence);
          } catch (rollbackError) {
            console.error(
              '[GLOBAL SINGLE LEG] Sequence rollback failed:',
              rollbackError
            );
          }
        }

        throw placementError;
      }
    });

    // ==========================================
    // SYNC TARGET USER + DIRECT SPONSOR
    // ==========================================

    try {
      // Newly activated user's own progress.
      await syncGlobalAchievementForUser(
        targetUser.userId
      );

      // Sponsor's qualifying Direct progress.
      if (targetUser.sponsorId) {
        await syncGlobalAchievementForUser(
          targetUser.sponsorId
        );
      }

    } catch (achievementError) {
      // Do not undo a successful package activation
      // because an achievement refresh failed.
      console.error(
        '[PACKAGE TOPUP] Global Achievement sync failed:',
        achievementError
      );
    }

    // ======================================
    // TRANSACTION HELPER
    // ======================================

    const createTransaction = async (data) => {
      return Transaction.create({
        ...data,
        date: new Date()
      });
    };

    // ======================================
    // PACKAGE ACTIVATION TRANSACTION
    // ======================================

    await createTransaction({
      userId: currentUser.userId,
      type: 'package_activation',
      amount: 31,
      fromUserId: currentUser.userId,
      toUserId: targetUser.userId,
      description: `Activated $31 Package for ${targetUser.userId}`,
      status: 'success'
    });

    // ======================================
    // SEND SUCCESS RESPONSE
    // ======================================

    res.status(200).json({
      success: true,
      message: `$31 Package activated successfully for ${targetUser.userId}!`,
      data: newPackage
    });

    // ==========================================
    // BACKGROUND INCOME ENGINE
    // One-time income on package activation.
    // No daily ROI distribution.
    // ==========================================

   
(async () => {
  try {

    // ======================================
    // DIRECT INCOME - 10%
    // ONLY DIRECT SPONSOR
    // ======================================

    if (targetUser.sponsorId) {
      const sponsor = await User.findOne({
        userId: String(targetUser.sponsorId)
      });

      if (sponsor) {
        const sponsorIsActive = await checkIsActive(
          sponsor.userId
        );

        if (sponsorIsActive) {
          const alreadyCountedDirect =
            await Transaction.exists({
              userId: sponsor.userId,
              type: 'direct_income',
              fromUserId: targetUser.userId
            });

          if (!alreadyCountedDirect) {
            sponsor.directCount =
              Number(sponsor.directCount || 0) + 1;
          }

          const directBonusAmount = Number(
            ((amount * DIRECT_PERCENT) / 100).toFixed(2)
          );

          sponsor.directIncome =
            Number(sponsor.directIncome || 0) +
            directBonusAmount;

          sponsor.totalDirectIncome =
            Number(sponsor.totalDirectIncome || 0) +
            directBonusAmount;

          await createTransaction({
            userId: sponsor.userId,
            type: 'direct_income',
            source: 'direct',
            amount: directBonusAmount,
            package: amount,
            fromUserId: targetUser.userId,
            description:
              `Direct Bonus (10%) from ${targetUser.userId}'s Package`,
            status: 'success'
          });

          await sponsor.save();

          console.log(
            `[DIRECT INCOME] 10%: $${directBonusAmount} credited to ${sponsor.userId}`
          );

        } else {
          console.log(
            `[FLUSHED] Direct income stopped for inactive sponsor ${sponsor.userId}`
          );
        }
      }
    }

    // ======================================
    // LEVEL INCOME - LEVEL 1 TO 20
    // START ABOVE DIRECT SPONSOR
    // ======================================

    let currentUplineId = null;

    // First get direct sponsor
    if (targetUser.sponsorId) {
      const directSponsor = await User.findOne({
        userId: String(targetUser.sponsorId)
      })
        .select('userId sponsorId')
        .lean();

      // Level 1 starts from direct sponsor's sponsor
      currentUplineId = directSponsor?.sponsorId || null;
    }

    let currentLevel = 1;

    while (currentUplineId && currentLevel <= 20) {

      const upline = await User.findOne({
        userId: String(currentUplineId)
      }).select(
        'userId sponsorId directCount levelIncome totalLevelIncome'
      );

      if (!upline) break;

      const uplineIsActive = await checkIsActive(
        upline.userId
      );

      if (!uplineIsActive) {
        console.log(
          `[FLUSHED] Level ${currentLevel} income skipped for inactive user ${upline.userId}`
        );

        // Move to next upline.
        // Level number also advances.
        currentUplineId = upline.sponsorId;
        currentLevel++;
        continue;
      }

      const percentage =
        LEVEL_PERCENTAGES[currentLevel - 1];

      const levelAmount = Number(
        ((amount * percentage) / 100).toFixed(2)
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

        await createTransaction({
          userId: upline.userId,
          type: 'level_income',
          source: 'level',
          amount: levelAmount,
          package: amount,
          fromUserId: targetUser.userId,
          description:
            `Level ${currentLevel} Income (${percentage}%) from $31 Package`,
          status: 'success'
        });

        console.log(
          `[LEVEL INCOME] Level ${currentLevel}: ${percentage}% ($${levelAmount}) credited to ${upline.userId}`
        );
      }

      currentUplineId = upline.sponsorId;
      currentLevel++;
    }

    // ======================================
    // LEADER INCOME - 5%
    // NEAREST ACTIVE LEADER IN UPLINE
    // ======================================

    let leaderUplineId = targetUser.sponsorId;

    while (leaderUplineId) {

      const leader = await User.findOne({
        userId: String(leaderUplineId)
      }).select('userId sponsorId role');

      if (!leader) break;

      if (leader.role === 'leader') {

        const leaderIsActive = await checkIsActive(
          leader.userId
        );

        if (leaderIsActive) {

          const leaderIncome = Number(
            ((amount * LEADER_PERCENT) / 100).toFixed(2)
          );

          if (leaderIncome > 0) {

            await User.updateOne(
              { userId: leader.userId },
              {
                $inc: {
                  walletBalance: leaderIncome
                }
              }
            );

            await createTransaction({
              userId: leader.userId,
              type: 'leader_income',
              source: 'leader',
              amount: leaderIncome,
              package: amount,
              fromUserId: targetUser.userId,
              description:
                `Leader Income (5%) from ${targetUser.userId}'s Package`,
              status: 'success'
            });

            console.log(
              `[LEADER INCOME] 5%: $${leaderIncome} credited to ${leader.userId}`
            );
          }

          // Stop at nearest active leader.
          break;
        }
      }

      leaderUplineId = leader.sponsorId;
    }

  } catch (bgError) {
    console.error(
      'Background MLM Engine Error (Package Activation):',
      bgError
    );
  }
})();


  } catch (error) {
    console.error('Package Activation Error:', error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Server Error during activation'
      });
    }
  }
};

// ==========================================
// GET USER PACKAGES
// ==========================================

exports.getUserPackages = async (req, res) => {
  try {
    const { userId } = req.params;

    const packages = await PackageActivation.find({
      userId: String(userId)
    }).sort({ startDate: -1 });

    res.status(200).json({
      success: true,
      data: packages
    });

  } catch (error) {
    console.error('Error fetching user packages:', error);

    res.status(500).json({
      success: false,
      message: 'Server Error while fetching packages'
    });
  }
};
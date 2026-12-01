/**
 * GLOBAL ACHIEVEMENT CONFIGURATION
 * Total: 20 Levels
 *
 * requiredGlobalTeam = cumulative Global Team requirement
 * requiredDirects = additional Direct requirement per level
 *
 * globalAchievementService.js automatically converts
 * additional Directs into cumulative Direct requirements.
 */

const GLOBAL_ACHIEVEMENT_LEVELS = [
  { level: 1,  requiredGlobalTeam: 10,    requiredDirects: 1, dailyAmount: 1.00, totalReward: 10,   payoutDays: 10 },
  { level: 2,  requiredGlobalTeam: 30,    requiredDirects: 1, dailyAmount: 1.50, totalReward: 15,   payoutDays: 10 },
  { level: 3,  requiredGlobalTeam: 70,    requiredDirects: 1, dailyAmount: 2.50, totalReward: 25,   payoutDays: 10 },
  { level: 4,  requiredGlobalTeam: 150,   requiredDirects: 1, dailyAmount: 2.50, totalReward: 50,   payoutDays: 20 },
  { level: 5,  requiredGlobalTeam: 310,   requiredDirects: 1, dailyAmount: 4.00, totalReward: 80,   payoutDays: 20 },
  { level: 6,  requiredGlobalTeam: 630,   requiredDirects: 2, dailyAmount: 5.00, totalReward: 150,  payoutDays: 30 },
  { level: 7,  requiredGlobalTeam: 1150,  requiredDirects: 2, dailyAmount: 6.66, totalReward: 200,  payoutDays: 30 },
  { level: 8,  requiredGlobalTeam: 1970,  requiredDirects: 2, dailyAmount: 8.75, totalReward: 350,  payoutDays: 40 },
  { level: 9,  requiredGlobalTeam: 3090,  requiredDirects: 2, dailyAmount: 11.00, totalReward: 550,  payoutDays: 50 },
  { level: 10, requiredGlobalTeam: 4510,  requiredDirects: 2, dailyAmount: 16.00, totalReward: 800,  payoutDays: 50 },
  { level: 11, requiredGlobalTeam: 6330,  requiredDirects: 2, dailyAmount: 22.00, totalReward: 1100, payoutDays: 50 },
  { level: 12, requiredGlobalTeam: 8550,  requiredDirects: 2, dailyAmount: 23.33, totalReward: 1400, payoutDays: 60 },
  { level: 13, requiredGlobalTeam: 11170, requiredDirects: 2, dailyAmount: 26.66, totalReward: 1600, payoutDays: 60 },
  { level: 14, requiredGlobalTeam: 14090, requiredDirects: 2, dailyAmount: 31.66, totalReward: 1900, payoutDays: 60 },
  { level: 15, requiredGlobalTeam: 17410, requiredDirects: 2, dailyAmount: 35.00, totalReward: 2100, payoutDays: 60 },
  { level: 16, requiredGlobalTeam: 21230, requiredDirects: 2, dailyAmount: 41.66, totalReward: 2500, payoutDays: 60 },
  { level: 17, requiredGlobalTeam: 25450, requiredDirects: 2, dailyAmount: 46.15, totalReward: 3000, payoutDays: 65 },
  { level: 18, requiredGlobalTeam: 30170, requiredDirects: 2, dailyAmount: 53.84, totalReward: 3500, payoutDays: 65 },
  { level: 19, requiredGlobalTeam: 35490, requiredDirects: 2, dailyAmount: 61.53, totalReward: 4000, payoutDays: 65 },
  { level: 20, requiredGlobalTeam: 41490, requiredDirects: 2, dailyAmount: 71.42, totalReward: 5000, payoutDays: 70 }
];

module.exports = GLOBAL_ACHIEVEMENT_LEVELS;
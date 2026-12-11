// const User = require("../models/User");
// const Transaction = require("../models/Transaction");
// const Withdrawal = require("../models/Withdrawal");
// const PackageActivation = require("../models/PackageActivation");
// const GlobalAchievement = require("../models/GlobalAchievement");

// // ==========================================
// // CONFIGURATION
// // ==========================================

// const MIN_WITHDRAWAL = 2;
// const MIN_CREDIT_TO_WALLET = 1;
// const WITHDRAWAL_FEE_PERCENT = 10;

// const WITHDRAWAL_START_HOUR = 9;
// const WITHDRAWAL_END_HOUR = 12;

// const roundMoney = (value) =>
//     Math.round((Number(value) + Number.EPSILON) * 10000) / 10000;

// // ==========================================
// // IST HELPERS
// // ==========================================

// const getISTParts = () => {
//     const parts = new Intl.DateTimeFormat("en-GB", {
//         timeZone: "Asia/Kolkata",
//         year: "numeric",
//         month: "2-digit",
//         day: "2-digit",
//         hour: "2-digit",
//         minute: "2-digit",
//         hourCycle: "h23"
//     }).formatToParts(new Date());

//     const result = {};

//     for (const part of parts) {
//         result[part.type] = part.value;
//     }

//     return result;
// };

// const getISTStartOfToday = () => {
//     const parts = getISTParts();

//     return new Date(
//         `${parts.year}-${parts.month}-${parts.day}T00:00:00+05:30`
//     );
// };

// const isWithdrawalTimeAllowed = () => {
//     const parts = getISTParts();
//     const hour = Number(parts.hour);

//     return (
//         hour >= WITHDRAWAL_START_HOUR &&
//         hour < WITHDRAWAL_END_HOUR
//     );
// };

// // ==========================================
// // ACTIVE PACKAGE CHECK
// // ==========================================

// const getActivePackageInfo = async (userId) => {
//     const packages = await PackageActivation.find({
//         userId: String(userId),
//         packageAmount: { $gte: 2 },
//         status: "active"
//     })
//         .select("packageAmount status")
//         .lean();

//     const validPackages = packages.filter((pkg) => {
//         const amount = Number(pkg.packageAmount);
//         return Number.isFinite(amount) && amount >= 2;
//     });

//     return {
//         hasActivePackage: validPackages.length > 0,
//         totalActivePackages: validPackages.length
//     };
// };

// // ==========================================
// // VALIDATE INCOME DETAILS
// // DIRECT + LEVEL + GLOBAL ACHIEVEMENT
// // ==========================================

// const getIncomeDetails = (details) => {
//     const direct = Number(details?.direct ?? 0);
//     const level = Number(details?.level ?? 0);

//     if (
//         !Number.isFinite(direct) ||
//         !Number.isFinite(level)
//     ) {
//         return {
//             valid: false,
//             message: "Invalid income amount."
//         };
//     }

//     if (direct < 0 || level < 0) {
//         return {
//             valid: false,
//             message: "Negative amounts are not allowed."
//         };
//     }

//     const globalAchievement = [];
//     const suppliedLevels = details?.globalAchievement || [];

//     if (!Array.isArray(suppliedLevels)) {
//         return {
//             valid: false,
//             message: "Invalid Global Achievement details."
//         };
//     }

//     const seenLevels = new Set();

//     for (const item of suppliedLevels) {
//         const levelNumber = Number(item?.level);
//         const amount = Number(item?.amount);

//         if (
//             !Number.isInteger(levelNumber) ||
//             levelNumber < 1 ||
//             levelNumber > 20 ||
//             !Number.isFinite(amount) ||
//             amount < 0
//         ) {
//             return {
//                 valid: false,
//                 message: "Invalid Global Achievement level amount."
//             };
//         }

//         if (seenLevels.has(levelNumber)) {
//             return {
//                 valid: false,
//                 message: "Duplicate Global Achievement level."
//             };
//         }

//         seenLevels.add(levelNumber);

//         if (amount > 0) {
//             globalAchievement.push({
//                 level: levelNumber,
//                 amount: roundMoney(amount)
//             });
//         }
//     }

//     const globalAchievementTotal = roundMoney(
//         globalAchievement.reduce(
//             (total, item) => total + item.amount,
//             0
//         )
//     );

//     const normalizedDirect = roundMoney(direct);
//     const normalizedLevel = roundMoney(level);

//     const total = roundMoney(
//         normalizedDirect +
//         normalizedLevel +
//         globalAchievementTotal
//     );

//     return {
//         valid: true,
//         direct: normalizedDirect,
//         level: normalizedLevel,
//         globalAchievement,
//         globalAchievementTotal,
//         total
//     };
// };

// // ==========================================
// // DEDUCT DIRECT + LEVEL BALANCES
// // ==========================================

// const deductUserIncomeBalances = async (userId, income) => {
//     return User.findOneAndUpdate(
//         {
//             userId: String(userId),
//             directIncome: { $gte: income.direct },
//             levelIncome: { $gte: income.level }
//         },
//         {
//             $inc: {
//                 directIncome: -income.direct,
//                 levelIncome: -income.level
//             }
//         },
//         {
//             new: true,
//             runValidators: true
//         }
//     );
// };

// // ==========================================
// // REFUND DIRECT + LEVEL BALANCES
// // ==========================================

// const refundUserIncomeBalances = async (userId, income) => {
//     await User.updateOne(
//         { userId: String(userId) },
//         {
//             $inc: {
//                 directIncome: income.direct,
//                 levelIncome: income.level
//             }
//         }
//     );
// };

// // ==========================================
// // DEDUCT GLOBAL ACHIEVEMENT BALANCES
// // ONLY ACTUALLY CREDITED INSTALLMENTS
// // ATOMIC MULTI-LEVEL DEDUCTION
// // ==========================================

// const deductGlobalAchievementBalances = async (
//     userId,
//     income
// ) => {
//     const entries = Array.isArray(income.globalAchievement)
//         ? income.globalAchievement
//         : [];

//     if (entries.length === 0) {
//         return [];
//     }

//     const normalizedEntries = entries.map((item) => ({
//         level: Number(item.level),
//         amount: roundMoney(item.amount)
//     }));

//     const totalAmount = roundMoney(
//         normalizedEntries.reduce(
//             (total, item) => total + item.amount,
//             0
//         )
//     );

//     const levelConditions = normalizedEntries.map((item) => ({
//         levels: {
//             $elemMatch: {
//                 level: item.level,
//                 creditedBalance: { $gte: item.amount }
//             }
//         }
//     }));

//     const increment = {
//         totalCreditedBalance: -totalAmount
//     };

//     const arrayFilters = [];

//     normalizedEntries.forEach((item, index) => {
//         const identifier = `ga${index}`;

//         increment[
//             `levels.$[${identifier}].creditedBalance`
//         ] = -item.amount;

//         arrayFilters.push({
//             [`${identifier}.level`]: item.level,
//             [`${identifier}.creditedBalance`]: {
//                 $gte: item.amount
//             }
//         });
//     });

//     const updated = await GlobalAchievement.updateOne(
//         {
//             userId: String(userId),
//             totalCreditedBalance: { $gte: totalAmount },
//             $and: levelConditions
//         },
//         {
//             $inc: increment
//         },
//         {
//             arrayFilters
//         }
//     );

//     if (updated.modifiedCount !== 1) {
//         throw new Error(
//             "Global Achievement balance changed or is insufficient for one or more selected levels. Please refresh and try again."
//         );
//     }

//     return normalizedEntries;
// };

// // ==========================================
// // REFUND GLOBAL ACHIEVEMENT BALANCES
// // ATOMIC MULTI-LEVEL REFUND
// // ==========================================

// const refundGlobalAchievementBalances = async (
//     userId,
//     deducted
// ) => {
//     if (!Array.isArray(deducted) || deducted.length === 0) {
//         return;
//     }

//     const normalizedEntries = deducted.map((item) => ({
//         level: Number(item.level),
//         amount: roundMoney(item.amount)
//     }));

//     const totalAmount = roundMoney(
//         normalizedEntries.reduce(
//             (total, item) => total + item.amount,
//             0
//         )
//     );

//     const levelConditions = normalizedEntries.map((item) => ({
//         levels: {
//             $elemMatch: {
//                 level: item.level
//             }
//         }
//     }));

//     const increment = {
//         totalCreditedBalance: totalAmount
//     };

//     const arrayFilters = [];

//     normalizedEntries.forEach((item, index) => {
//         const identifier = `ga${index}`;

//         increment[
//             `levels.$[${identifier}].creditedBalance`
//         ] = item.amount;

//         arrayFilters.push({
//             [`${identifier}.level`]: item.level
//         });
//     });

//     const refunded = await GlobalAchievement.updateOne(
//         {
//             userId: String(userId),
//             $and: levelConditions
//         },
//         {
//             $inc: increment
//         },
//         {
//             arrayFilters
//         }
//     );

//     if (refunded.modifiedCount !== 1) {
//         throw new Error(
//             "Unable to refund all Global Achievement levels. Manual balance verification is required."
//         );
//     }
// };

// // ==========================================
// // CHECK INCOME BALANCES
// // ==========================================

// const checkIncomeBalances = async (userId, income, user) => {
//     if (
//         income.direct > Number(user.directIncome || 0) ||
//         income.level > Number(user.levelIncome || 0)
//     ) {
//         return {
//             valid: false,
//             message: "Insufficient balance in Direct or Level Income."
//         };
//     }

//     if (income.globalAchievement.length > 0) {
//         const achievement = await GlobalAchievement.findOne({
//             userId: String(userId)
//         }).lean();

//         if (!achievement) {
//             return {
//                 valid: false,
//                 message: "Global Achievement balance not found."
//             };
//         }

//         for (const item of income.globalAchievement) {
//             const level = (achievement.levels || []).find(
//                 (entry) =>
//                     Number(entry.level) === Number(item.level)
//             );

//             if (
//                 !level ||
//                 item.amount > Number(level.creditedBalance || 0)
//             ) {
//                 return {
//                     valid: false,
//                     message:
//                         `Insufficient credited balance in Global Achievement Level ${item.level}.`
//                 };
//             }
//         }
//     }

//     return { valid: true };
// };

// // ==========================================
// // TRANSACTION PASSWORD CHECK
// // ==========================================

// const isTransactionPasswordValid = (
//     transactionPassword,
//     user
// ) => {
//     return (
//         typeof transactionPassword === "string" &&
//         transactionPassword.trim() &&
//         user.transactionPassword &&
//         transactionPassword.toLowerCase() ===
//             String(user.transactionPassword).toLowerCase()
//     );
// };

// // ==========================================
// // WITHDRAW FUNDS
// // ==========================================

// exports.withdrawFunds = async (req, res) => {
//     let userId = null;
//     let deductedIncome = null;
//     let deductedGlobalLevels = [];
//     let userIncomeDeducted = false;
//     let withdrawalRecordsCreated = false;
//     let createdTransactionId = null;

//     try {
//         userId = String(req.user?.userId || "").trim();

//         const {
//             amount,
//             transactionPassword,
//             details
//         } = req.body;

//         if (!userId) {
//             return res.status(401).json({
//                 success: false,
//                 message: "Authentication required."
//             });
//         }

//         const reqAmount = Number(amount);

//         if (
//             !Number.isFinite(reqAmount) ||
//             reqAmount < MIN_WITHDRAWAL
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Minimum withdrawal is $2."
//             });
//         }

//         if (!isWithdrawalTimeAllowed()) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "Withdrawal time is only between 09:00 AM and 12:00 PM IST."
//             });
//         }

//         const user = await User.findOne({ userId });

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: "User not found."
//             });
//         }

//         const packageInfo = await getActivePackageInfo(userId);

//         if (!packageInfo.hasActivePackage) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "You do not have any active package. Please activate a package to withdraw."
//             });
//         }

//         if (
//             !user.walletAddress ||
//             !String(user.walletAddress).trim()
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "Please update your USDT BEP20 wallet address."
//             });
//         }

//         if (
//             !isTransactionPasswordValid(
//                 transactionPassword,
//                 user
//             )
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid Transaction Password."
//             });
//         }

//         const income = getIncomeDetails(details);

//         if (!income.valid) {
//             return res.status(400).json({
//                 success: false,
//                 message: income.message
//             });
//         }

//         if (Math.abs(income.total - reqAmount) > 0.00005) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Amount distribution mismatch."
//             });
//         }

//         const balanceCheck = await checkIncomeBalances(
//             userId,
//             income,
//             user
//         );

//         if (!balanceCheck.valid) {
//             return res.status(400).json({
//                 success: false,
//                 message: balanceCheck.message
//             });
//         }

//         // One withdrawal request per IST day.
//         const startOfToday = getISTStartOfToday();

//         const alreadyWithdrawn = await Transaction.exists({
//             userId,
//             type: "withdrawal",
//             date: { $gte: startOfToday }
//         });

//         if (alreadyWithdrawn) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "You can apply for withdrawal only once a day."
//             });
//         }

//         // Deduct Direct and Level balances.
//         const updatedUser = await deductUserIncomeBalances(
//             userId,
//             income
//         );

//         if (!updatedUser) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "Income balance changed or is insufficient. Please refresh and try again."
//             });
//         }

//         userIncomeDeducted = true;
//         deductedIncome = income;

//         // Deduct already credited Global Achievement balance.
//         deductedGlobalLevels =
//             await deductGlobalAchievementBalances(
//                 userId,
//                 income
//             );

//         const feeAmount = roundMoney(
//             (reqAmount * WITHDRAWAL_FEE_PERCENT) / 100
//         );

//         const netAmount = roundMoney(
//             reqAmount - feeAmount
//         );

//         const expectedCreditDate = new Date();

//         const formattedCreditDate =
//             expectedCreditDate.toLocaleDateString("en-GB", {
//                 timeZone: "Asia/Kolkata",
//                 day: "2-digit",
//                 month: "short",
//                 year: "numeric"
//             });

//         const sources = [];

//         if (income.direct > 0) {
//             sources.push("Direct");
//         }

//         if (income.level > 0) {
//             sources.push("Level");
//         }

//         if (income.globalAchievementTotal > 0) {
//             sources.push("Global Achievement");
//         }

//         const globalDescription =
//             income.globalAchievement
//                 .map(
//                     (item) =>
//                         `GA Level ${item.level} $${item.amount}`
//                 )
//                 .join(", ");

//         const transaction = await Transaction.create({
//             userId,
//             type: "withdrawal",
//             amount: reqAmount,
//             status: "pending",
//             description:
//                 `Withdrawal Req: Direct $${income.direct}, Level $${income.level}, ${globalDescription}. Expected Credit: ${formattedCreditDate}`,
//             date: new Date()
//         });

//         createdTransactionId = transaction._id;

//         await Withdrawal.create({
//             userId,
//             name: user.name || user.username || "-",
//             source: sources.join(", "),
//             grossAmount: reqAmount,
//             fee: feeAmount,
//             netAmount,
//             incomeUsed: reqAmount,
//             walletAddress: user.walletAddress,
//             status: "pending"
//         });

//         withdrawalRecordsCreated = true;

//         return res.status(200).json({
//             success: true,
//             message: `Withdrawal of $${reqAmount} submitted successfully.`,
//             data: {
//                 amount: reqAmount,
//                 feePercent: WITHDRAWAL_FEE_PERCENT,
//                 fee: feeAmount,
//                 netAmount,
//                 direct: income.direct,
//                 level: income.level,
//                 globalAchievement: income.globalAchievement,
//                 expectedCreditDate: formattedCreditDate,
//                 userId: user.userId,
//                 name: user.name || user.username || "-"
//             }
//         });

//     } catch (error) {
//         console.error("Withdrawal Error:", error);

//         if (createdTransactionId && !withdrawalRecordsCreated) {
//             try {
//                 await Transaction.deleteOne({
//                     _id: createdTransactionId,
//                     userId
//                 });
//             } catch (deleteError) {
//                 console.error(
//                     "Failed to remove incomplete withdrawal transaction:",
//                     deleteError
//                 );
//             }
//         }

//         // Refund Global Achievement balances.
//         if (userId && deductedGlobalLevels.length > 0) {
//             try {
//                 await refundGlobalAchievementBalances(
//                     userId,
//                     deductedGlobalLevels
//                 );
//             } catch (refundError) {
//                 console.error(
//                     "CRITICAL: Global Achievement refund failed:",
//                     refundError
//                 );
//             }
//         }

//         // Refund Direct + Level balances.
//         if (
//             userId &&
//             deductedIncome &&
//             userIncomeDeducted &&
//             !withdrawalRecordsCreated
//         ) {
//             try {
//                 await refundUserIncomeBalances(
//                     userId,
//                     deductedIncome
//                 );
//             } catch (refundError) {
//                 console.error(
//                     "CRITICAL: Income refund failed:",
//                     refundError
//                 );
//             }
//         }

//         return res.status(500).json({
//             success: false,
//             message: "Server error during withdrawal."
//         });
//     }
// };

// // ==========================================
// // CREDIT TO FUND WALLET
// // DIRECT + LEVEL ONLY
// // ==========================================

// exports.creditToWallet = async (req, res) => {
//     let userId = null;
//     let deductedIncome = null;
//     let walletCredited = false;

//     try {
//         userId = String(req.user?.userId || "").trim();

//         const {
//             amount,
//             transactionPassword,
//             details
//         } = req.body;

//         if (!userId) {
//             return res.status(401).json({
//                 success: false,
//                 message: "Authentication required."
//             });
//         }

//         const reqAmount = Number(amount);

//         if (
//             !Number.isFinite(reqAmount) ||
//             reqAmount < MIN_CREDIT_TO_WALLET
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Minimum credit amount is $1."
//             });
//         }

//         const user = await User.findOne({ userId });

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: "User not found."
//             });
//         }

//         const packageInfo = await getActivePackageInfo(userId);

//         if (!packageInfo.hasActivePackage) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "An active package is required to use this feature."
//             });
//         }

//         if (
//             !isTransactionPasswordValid(
//                 transactionPassword,
//                 user
//             )
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid Transaction Password."
//             });
//         }

//         const income = getIncomeDetails({
//             direct: details?.direct,
//             level: details?.level,
//             globalAchievement: []
//         });

//         if (!income.valid) {
//             return res.status(400).json({
//                 success: false,
//                 message: income.message
//             });
//         }

//         if (Math.abs(income.total - reqAmount) > 0.00005) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Amount distribution mismatch."
//             });
//         }

//         if (
//             income.direct > Number(user.directIncome || 0) ||
//             income.level > Number(user.levelIncome || 0)
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "Insufficient balance in Direct or Level Income."
//             });
//         }

//         const updatedUser = await deductUserIncomeBalances(
//             userId,
//             income
//         );

//         if (!updatedUser) {
//             return res.status(400).json({
//                 success: false,
//                 message:
//                     "Income balance changed or is insufficient. Please refresh and try again."
//             });
//         }

//         deductedIncome = income;

//         const creditedUser = await User.findOneAndUpdate(
//             {
//                 userId,
//                 _id: updatedUser._id
//             },
//             {
//                 $inc: {
//                     walletBalance: reqAmount
//                 }
//             },
//             {
//                 new: true,
//                 runValidators: true
//             }
//         );

//         if (!creditedUser) {
//             throw new Error("Unable to credit fund wallet.");
//         }

//         walletCredited = true;

//         await Transaction.create({
//             userId,
//             type: "credit_to_wallet",
//             amount: reqAmount,
//             status: "approved",
//             description:
//                 `Fund Transfer: Direct $${income.direct}, Level $${income.level}`,
//             date: new Date()
//         });

//         return res.status(200).json({
//             success: true,
//             message:
//                 `$${reqAmount} credited to your fund wallet successfully.`,
//             data: {
//                 amount: reqAmount,
//                 direct: income.direct,
//                 level: income.level,
//                 walletBalance: Number(
//                     creditedUser.walletBalance || 0
//                 ),
//                 directIncome: Number(
//                     creditedUser.directIncome || 0
//                 ),
//                 levelIncome: Number(
//                     creditedUser.levelIncome || 0
//                 )
//             }
//         });

//     } catch (error) {
//         console.error("Credit To Wallet Error:", error);

//         if (userId && deductedIncome) {
//             try {
//                 if (walletCredited) {
//                     await User.updateOne(
//                         { userId },
//                         {
//                             $inc: {
//                                 walletBalance: -deductedIncome.total
//                             }
//                         }
//                     );
//                 }

//                 await refundUserIncomeBalances(
//                     userId,
//                     deductedIncome
//                 );

//             } catch (refundError) {
//                 console.error(
//                     "CRITICAL: Credit-to-wallet rollback failed:",
//                     refundError
//                 );
//             }
//         }

//         return res.status(500).json({
//             success: false,
//             message: "Server error during fund transfer."
//         });
//     }
// };

// // ==========================================
// // GET WALLET INFO
// // ==========================================

// exports.getWalletInfo = async (req, res) => {
//     try {
//         const userId = String(
//             req.user?.userId || ""
//         ).trim();

//         if (!userId) {
//             return res.status(401).json({
//                 success: false,
//                 message: "Authentication required."
//             });
//         }

//         const user = await User.findOne({
//             userId
//         }).lean();

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: "User not found."
//             });
//         }

//         const directIncome = Number(
//             user.directIncome || 0
//         );

//         const levelIncome = Number(
//             user.levelIncome || 0
//         );

//         const achievement = await GlobalAchievement.findOne({
//             userId
//         }).lean();

//         const globalAchievementLevels = (
//             achievement?.levels || []
//         ).map((level) => ({
//             level: Number(level.level),

//             creditedBalance: Number(
//                 level.creditedBalance || 0
//             ),

//             totalCredited: Number(
//                 level.totalCredited || 0
//             ),

//             dailyAmount: Number(
//                 level.dailyAmount || 0
//             ),

//             installmentsPaid: Number(
//                 level.installmentsPaid || 0
//             ),

//             payoutDays: Number(
//                 level.payoutDays || 0
//             ),

//             payoutStartAt: level.payoutStartAt || null,

//             teamQualified: Boolean(
//                 level.teamQualified
//             ),

//             directQualified: Boolean(
//                 level.directQualified
//             ),

//             completed: Boolean(
//                 level.completed
//             )
//         }));

//         const globalAchievementBalance = roundMoney(
//             globalAchievementLevels.reduce(
//                 (total, level) =>
//                     total + level.creditedBalance,
//                 0
//             )
//         );

//         const availableBalance = roundMoney(
//             directIncome +
//             levelIncome +
//             globalAchievementBalance
//         );

//         return res.status(200).json({
//             success: true,

//             directIncome,
//             levelIncome,

//             globalAchievementBalance,
//             globalAchievementLevels,

//             totalIncome: availableBalance,
//             availableBalance,

//             totalWithdrawn: Number(
//                 user.totalWithdrawn ??
//                 user.totalWithdrawal ??
//                 0
//             ),

//             walletBalance: Number(
//                 user.walletBalance || 0
//             ),

//             walletAddress: user.walletAddress || null,

//             dailyWithdrawalLimit: null,
//             dailyWithdrawalLimitEnabled: false
//         });

//     } catch (error) {
//         console.error("Wallet Info Error:", error);

//         return res.status(500).json({
//             success: false,
//             message:
//                 "Server error while fetching wallet info."
//         });
//     }
// };

// // ==========================================
// // GET WALLET HISTORY
// // ==========================================

// exports.getWalletHistory = async (req, res) => {
//     try {
//         const authenticatedUserId = String(
//             req.user?.userId || ""
//         );

//         const requestedUserId = String(
//             req.params.userId || authenticatedUserId
//         );

//         if (!authenticatedUserId) {
//             return res.status(401).json({
//                 success: false,
//                 message: "Authentication required."
//             });
//         }

//         if (
//             requestedUserId !== authenticatedUserId &&
//             req.user?.role !== "admin"
//         ) {
//             return res.status(403).json({
//                 success: false,
//                 message:
//                     "You are not allowed to view this wallet history."
//             });
//         }

//         const transactions = await Transaction.find({
//             userId: requestedUserId
//         }).sort({
//             date: -1
//         });

//         return res.status(200).json({
//             success: true,
//             data: transactions
//         });

//     } catch (error) {
//         console.error("Wallet History Error:", error);

//         return res.status(500).json({
//             success: false,
//             message:
//                 "Failed to fetch wallet history."
//         });
//     }
// };














const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Withdrawal = require("../models/Withdrawal");
const PackageActivation = require("../models/PackageActivation");
const GlobalAchievement = require("../models/GlobalAchievement");

// ==========================================
// CONFIGURATION
// ==========================================

const MIN_WITHDRAWAL = 2;
const MIN_CREDIT_TO_WALLET = 1;
const WITHDRAWAL_FEE_PERCENT = 10;

// const WITHDRAWAL_START_HOUR = 9;
// const WITHDRAWAL_END_HOUR = 12;

const roundMoney = (value) =>
    Math.round((Number(value) + Number.EPSILON) * 10000) / 10000;

const isLeaderRole = (user) =>
    String(user?.role || "").trim().toLowerCase() === "leader";

const calculateFee = (amount) =>
    roundMoney((Number(amount || 0) * WITHDRAWAL_FEE_PERCENT) / 100);

const splitIncomeDetails = (income) => {
    const split = (value) => {
        const total = roundMoney(Number(value || 0));
        const wallet = roundMoney(total / 2);
        return { wallet, withdrawal: roundMoney(total - wallet) };
    };

    const direct = split(income.direct);
    const level = split(income.level);
    const globalAchievement = (income.globalAchievement || []).map((item) => {
        const parts = split(item.amount);
        return {
            level: Number(item.level),
            wallet: parts.wallet,
            withdrawal: parts.withdrawal
        };
    });

    const walletGA = globalAchievement
        .filter((x) => x.wallet > 0)
        .map((x) => ({ level: x.level, amount: x.wallet }));

    const withdrawalGA = globalAchievement
        .filter((x) => x.withdrawal > 0)
        .map((x) => ({ level: x.level, amount: x.withdrawal }));

    const walletTotal = roundMoney(
        direct.wallet +
        level.wallet +
        walletGA.reduce((sum, x) => sum + x.amount, 0)
    );

    const withdrawalTotal = roundMoney(
        direct.withdrawal +
        level.withdrawal +
        withdrawalGA.reduce((sum, x) => sum + x.amount, 0)
    );

    return {
        wallet: {
            direct: direct.wallet,
            level: level.wallet,
            globalAchievement: walletGA,
            total: walletTotal
        },
        withdrawal: {
            direct: direct.withdrawal,
            level: level.withdrawal,
            globalAchievement: withdrawalGA,
            total: withdrawalTotal
        }
    };
};

// ==========================================
// IST HELPERS
// ==========================================

const getISTParts = () => {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());

    const result = {};

    for (const part of parts) {
        result[part.type] = part.value;
    }

    return result;
};

const getISTStartOfToday = () => {
    const parts = getISTParts();

    return new Date(
        `${parts.year}-${parts.month}-${parts.day}T00:00:00+05:30`
    );
};

// const isWithdrawalTimeAllowed = () => {
//     const parts = getISTParts();
//     const hour = Number(parts.hour);

//     return (
//         hour >= WITHDRAWAL_START_HOUR &&
//         hour < WITHDRAWAL_END_HOUR
//     );
// };

// ==========================================
// ACTIVE PACKAGE CHECK
// ==========================================

const getActivePackageInfo = async (userId) => {
    const packages = await PackageActivation.find({
        userId: String(userId),
        packageAmount: { $gte: 2 },
        status: "active"
    })
        .select("packageAmount status")
        .lean();

    const validPackages = packages.filter((pkg) => {
        const amount = Number(pkg.packageAmount);
        return Number.isFinite(amount) && amount >= 2;
    });

    return {
        hasActivePackage: validPackages.length > 0,
        totalActivePackages: validPackages.length
    };
};

// ==========================================
// VALIDATE INCOME DETAILS
// DIRECT + LEVEL + GLOBAL ACHIEVEMENT
// ==========================================

const getIncomeDetails = (details) => {
    const direct = Number(details?.direct ?? 0);
    const level = Number(details?.level ?? 0);

    if (
        !Number.isFinite(direct) ||
        !Number.isFinite(level)
    ) {
        return {
            valid: false,
            message: "Invalid income amount."
        };
    }

    if (direct < 0 || level < 0) {
        return {
            valid: false,
            message: "Negative amounts are not allowed."
        };
    }

    const globalAchievement = [];
    const suppliedLevels = details?.globalAchievement || [];

    if (!Array.isArray(suppliedLevels)) {
        return {
            valid: false,
            message: "Invalid Global Achievement details."
        };
    }

    const seenLevels = new Set();

    for (const item of suppliedLevels) {
        const levelNumber = Number(item?.level);
        const amount = Number(item?.amount);

        if (
            !Number.isInteger(levelNumber) ||
            levelNumber < 1 ||
            levelNumber > 20 ||
            !Number.isFinite(amount) ||
            amount < 0
        ) {
            return {
                valid: false,
                message: "Invalid Global Achievement level amount."
            };
        }

        if (seenLevels.has(levelNumber)) {
            return {
                valid: false,
                message: "Duplicate Global Achievement level."
            };
        }

        seenLevels.add(levelNumber);

        if (amount > 0) {
            globalAchievement.push({
                level: levelNumber,
                amount: roundMoney(amount)
            });
        }
    }

    const globalAchievementTotal = roundMoney(
        globalAchievement.reduce(
            (total, item) => total + item.amount,
            0
        )
    );

    const normalizedDirect = roundMoney(direct);
    const normalizedLevel = roundMoney(level);

    const total = roundMoney(
        normalizedDirect +
        normalizedLevel +
        globalAchievementTotal
    );

    return {
        valid: true,
        direct: normalizedDirect,
        level: normalizedLevel,
        globalAchievement,
        globalAchievementTotal,
        total
    };
};

// ==========================================
// DEDUCT DIRECT + LEVEL BALANCES
// ==========================================

const deductUserIncomeBalances = async (userId, income) => {
    return User.findOneAndUpdate(
        {
            userId: String(userId),
            directIncome: { $gte: income.direct },
            levelIncome: { $gte: income.level }
        },
        {
            $inc: {
                directIncome: -income.direct,
                levelIncome: -income.level
            }
        },
        {
            new: true,
            runValidators: true
        }
    );
};

// ==========================================
// REFUND DIRECT + LEVEL BALANCES
// ==========================================

const refundUserIncomeBalances = async (userId, income) => {
    await User.updateOne(
        { userId: String(userId) },
        {
            $inc: {
                directIncome: income.direct,
                levelIncome: income.level
            }
        }
    );
};

// ==========================================
// DEDUCT GLOBAL ACHIEVEMENT BALANCES
// ONLY ACTUALLY CREDITED INSTALLMENTS
// ATOMIC MULTI-LEVEL DEDUCTION
// ==========================================

const deductGlobalAchievementBalances = async (
    userId,
    income
) => {
    const entries = Array.isArray(income.globalAchievement)
        ? income.globalAchievement
        : [];

    if (entries.length === 0) {
        return [];
    }

    const normalizedEntries = entries.map((item) => ({
        level: Number(item.level),
        amount: roundMoney(item.amount)
    }));

    const totalAmount = roundMoney(
        normalizedEntries.reduce(
            (total, item) => total + item.amount,
            0
        )
    );

    const levelConditions = normalizedEntries.map((item) => ({
        levels: {
            $elemMatch: {
                level: item.level,
                creditedBalance: { $gte: item.amount }
            }
        }
    }));

    const increment = {
        totalCreditedBalance: -totalAmount
    };

    const arrayFilters = [];

    normalizedEntries.forEach((item, index) => {
        const identifier = `ga${index}`;

        increment[
            `levels.$[${identifier}].creditedBalance`
        ] = -item.amount;

        arrayFilters.push({
            [`${identifier}.level`]: item.level,
            [`${identifier}.creditedBalance`]: {
                $gte: item.amount
            }
        });
    });

    const updated = await GlobalAchievement.updateOne(
        {
            userId: String(userId),
            totalCreditedBalance: { $gte: totalAmount },
            $and: levelConditions
        },
        {
            $inc: increment
        },
        {
            arrayFilters
        }
    );

    if (updated.modifiedCount !== 1) {
        throw new Error(
            "Global Achievement balance changed or is insufficient for one or more selected levels. Please refresh and try again."
        );
    }

    return normalizedEntries;
};

// ==========================================
// REFUND GLOBAL ACHIEVEMENT BALANCES
// ATOMIC MULTI-LEVEL REFUND
// ==========================================

const refundGlobalAchievementBalances = async (
    userId,
    deducted
) => {
    if (!Array.isArray(deducted) || deducted.length === 0) {
        return;
    }

    const normalizedEntries = deducted.map((item) => ({
        level: Number(item.level),
        amount: roundMoney(item.amount)
    }));

    const totalAmount = roundMoney(
        normalizedEntries.reduce(
            (total, item) => total + item.amount,
            0
        )
    );

    const levelConditions = normalizedEntries.map((item) => ({
        levels: {
            $elemMatch: {
                level: item.level
            }
        }
    }));

    const increment = {
        totalCreditedBalance: totalAmount
    };

    const arrayFilters = [];

    normalizedEntries.forEach((item, index) => {
        const identifier = `ga${index}`;

        increment[
            `levels.$[${identifier}].creditedBalance`
        ] = item.amount;

        arrayFilters.push({
            [`${identifier}.level`]: item.level
        });
    });

    const refunded = await GlobalAchievement.updateOne(
        {
            userId: String(userId),
            $and: levelConditions
        },
        {
            $inc: increment
        },
        {
            arrayFilters
        }
    );

    if (refunded.modifiedCount !== 1) {
        throw new Error(
            "Unable to refund all Global Achievement levels. Manual balance verification is required."
        );
    }
};

// ==========================================
// CHECK INCOME BALANCES
// ==========================================

const checkIncomeBalances = async (userId, income, user) => {
    if (
        income.direct > Number(user.directIncome || 0) ||
        income.level > Number(user.levelIncome || 0)
    ) {
        return {
            valid: false,
            message: "Insufficient balance in Direct or Level Income."
        };
    }

    if (income.globalAchievement.length > 0) {
        const achievement = await GlobalAchievement.findOne({
            userId: String(userId)
        }).lean();

        if (!achievement) {
            return {
                valid: false,
                message: "Global Achievement balance not found."
            };
        }

        for (const item of income.globalAchievement) {
            const level = (achievement.levels || []).find(
                (entry) =>
                    Number(entry.level) === Number(item.level)
            );

            if (
                !level ||
                item.amount > Number(level.creditedBalance || 0)
            ) {
                return {
                    valid: false,
                    message:
                        `Insufficient credited balance in Global Achievement Level ${item.level}.`
                };
            }
        }
    }

    return { valid: true };
};

// ==========================================
// TRANSACTION PASSWORD CHECK
// ==========================================

const isTransactionPasswordValid = (
    transactionPassword,
    user
) => {
    return (
        typeof transactionPassword === "string" &&
        transactionPassword.trim() &&
        user.transactionPassword &&
        transactionPassword.toLowerCase() ===
            String(user.transactionPassword).toLowerCase()
    );
};


// ==========================================
// WITHDRAW FUNDS
// ==========================================

exports.withdrawFunds = async (req, res) => {
    const userId = String(req.user?.userId || "").trim();

    let deductedIncome = null;
    let deductedGlobalLevels = [];
    let userIncomeDeducted = false;

    let walletCredited = false;
    let walletCreditNet = 0;

    const createdTransactionIds = [];
    let withdrawalRecordId = null;
    let withdrawalRecordsCreated = false;

    try {
        const {
            amount,
            transactionPassword,
            details
        } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        const reqAmount = Number(amount);

        if (
            !Number.isFinite(reqAmount) ||
            reqAmount < MIN_WITHDRAWAL
        ) {
            return res.status(400).json({
                success: false,
                message: `Minimum withdrawal is $${MIN_WITHDRAWAL}.`
            });
        }

        // if (!isWithdrawalTimeAllowed()) {
        //     return res.status(400).json({
        //         success: false,
        //         message:
        //             "Withdrawal time is only between 09:00 AM and 12:00 PM IST."
        //     });
        // }

        const user = await User.findOne({ userId });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // LEADER ROLE BLOCK
        if (isLeaderRole(user)) {
            return res.status(403).json({
                success: false,
                message: "Leader role is not allowed to withdraw."
            });
        }

        const packageInfo = await getActivePackageInfo(userId);

        if (!packageInfo.hasActivePackage) {
            return res.status(400).json({
                success: false,
                message:
                    "You do not have any active package. Please activate a package to withdraw."
            });
        }

        if (
            !user.walletAddress ||
            !String(user.walletAddress).trim()
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Please update your USDT BEP20 wallet address."
            });
        }

        if (!isTransactionPasswordValid(transactionPassword, user)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Transaction Password."
            });
        }

        const income = getIncomeDetails(details);

        if (!income.valid) {
            return res.status(400).json({
                success: false,
                message: income.message
            });
        }

        if (Math.abs(income.total - reqAmount) > 0.00005) {
            return res.status(400).json({
                success: false,
                message: "Amount distribution mismatch."
            });
        }

        const balanceCheck = await checkIncomeBalances(
            userId,
            income,
            user
        );

        if (!balanceCheck.valid) {
            return res.status(400).json({
                success: false,
                message: balanceCheck.message
            });
        }

        // One withdrawal request per IST day.
        const startOfToday = getISTStartOfToday();

        const alreadyWithdrawn = await Transaction.exists({
            userId,
            type: "withdrawal",
            date: { $gte: startOfToday }
        });

        if (alreadyWithdrawn) {
            return res.status(400).json({
                success: false,
                message:
                    "You can apply for withdrawal only once a day."
            });
        }

        // Split every selected income source into two gross portions.
        const split = splitIncomeDetails(income);

        const walletGross = split.wallet.total;
        const withdrawalGross = split.withdrawal.total;

        // Apply separate 10% fees to both portions.
        const walletFee = calculateFee(walletGross);
        const withdrawalFee = calculateFee(withdrawalGross);

        const walletNet = roundMoney(walletGross - walletFee);
        const withdrawalNet = roundMoney(
            withdrawalGross - withdrawalFee
        );

        // Deduct the full gross amount from original balances.
        const updatedUser = await deductUserIncomeBalances(
            userId,
            income
        );

        if (!updatedUser) {
            return res.status(400).json({
                success: false,
                message:
                    "Income balance changed or is insufficient. Please refresh and try again."
            });
        }

        userIncomeDeducted = true;
        deductedIncome = income;

        // Deduct Global Achievement credited balances.
        deductedGlobalLevels =
            await deductGlobalAchievementBalances(
                userId,
                income
            );

        // Credit only net wallet half.
        const creditedUser = await User.findOneAndUpdate(
            {
                userId,
                _id: updatedUser._id
            },
            {
                $inc: {
                    walletBalance: walletNet
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!creditedUser) {
            throw new Error("Unable to credit wallet portion.");
        }

        walletCredited = true;
        walletCreditNet = walletNet;

        const expectedCreditDate = new Date().toLocaleDateString(
            "en-GB",
            {
                timeZone: "Asia/Kolkata",
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );

        const sources = [];

        if (income.direct > 0) {
            sources.push("Direct");
        }

        if (income.level > 0) {
            sources.push("Level");
        }

        if (income.globalAchievementTotal > 0) {
            sources.push("Global Achievement");
        }

        // Wallet-side credit transaction.
        if (walletGross > 0) {
            const walletTransaction = await Transaction.create({
                userId,
                type: "credit_to_wallet",
                amount: walletNet,
                grossAmount: walletGross,
                status: "approved",
                description:
                    `Withdrawal split - wallet portion. Gross: $${walletGross}, Fee (${WITHDRAWAL_FEE_PERCENT}%): $${walletFee}, Net credited: $${walletNet}.`,
                date: new Date()
            });

            createdTransactionIds.push(walletTransaction._id);
        }

        // External withdrawal transaction.
        if (withdrawalGross > 0) {
            const withdrawalTransaction = await Transaction.create({
                userId,
                type: "withdrawal",
                amount: withdrawalGross,
                grossAmount: withdrawalGross,
                status: "pending",
                description:
                    `Withdrawal split - external portion. Gross: $${withdrawalGross}, Fee (${WITHDRAWAL_FEE_PERCENT}%): $${withdrawalFee}, Net payable: $${withdrawalNet}. Sources: ${sources.join(", ")}.`,
                date: new Date()
            });

            createdTransactionIds.push(withdrawalTransaction._id);

            const withdrawalRecord = await Withdrawal.create({
                userId,
                name: user.name || user.username || "-",
                source: sources.join(", "),
                grossAmount: withdrawalGross,
                fee: withdrawalFee,
                netAmount: withdrawalNet,
                incomeUsed: withdrawalGross,
                walletUsed: 0,
                walletAddress: user.walletAddress,
                status: "pending"
            });

            withdrawalRecordId = withdrawalRecord._id;
        }

        withdrawalRecordsCreated = true;

        return res.status(200).json({
            success: true,
            message:
                `Withdrawal split request for $${reqAmount} submitted successfully.`,
            data: {
                totalRequested: reqAmount,

                wallet: {
                    grossAmount: walletGross,
                    feePercent: WITHDRAWAL_FEE_PERCENT,
                    fee: walletFee,
                    netAmount: walletNet,
                    creditedToWallet: walletNet
                },

                withdrawal: {
                    grossAmount: withdrawalGross,
                    feePercent: WITHDRAWAL_FEE_PERCENT,
                    fee: withdrawalFee,
                    netAmount: withdrawalNet,
                    status: "pending"
                },

                expectedCreditDate,
                userId: user.userId,
                name: user.name || user.username || "-",
                walletBalance: Number(
                    creditedUser.walletBalance || 0
                )
            }
        });

    } catch (error) {
        console.error("Withdrawal Error:", error);

        if (!withdrawalRecordsCreated) {
            // Remove partially created records and reverse wallet credit.
            try {
                if (withdrawalRecordId) {
                    await Withdrawal.deleteOne({
                        _id: withdrawalRecordId,
                        userId
                    });
                }

                if (createdTransactionIds.length) {
                    await Transaction.deleteMany({
                        _id: { $in: createdTransactionIds },
                        userId
                    });
                }

                if (walletCredited && walletCreditNet > 0) {
                    await User.updateOne(
                        { userId },
                        {
                            $inc: {
                                walletBalance: -walletCreditNet
                            }
                        }
                    );
                }
            } catch (rollbackError) {
                console.error(
                    "CRITICAL: Withdrawal record/wallet rollback failed:",
                    rollbackError
                );
            }

            // Refund GA and Direct/Level independently.
            if (userId && deductedGlobalLevels.length > 0) {
                try {
                    await refundGlobalAchievementBalances(
                        userId,
                        deductedGlobalLevels
                    );
                } catch (gaRefundError) {
                    console.error(
                        "CRITICAL: Global Achievement refund failed:",
                        gaRefundError
                    );
                }
            }

            if (
                userId &&
                deductedIncome &&
                userIncomeDeducted
            ) {
                try {
                    await refundUserIncomeBalances(
                        userId,
                        deductedIncome
                    );
                } catch (incomeRefundError) {
                    console.error(
                        "CRITICAL: Direct/Level income refund failed:",
                        incomeRefundError
                    );
                }
            }
        }

        return res.status(500).json({
            success: false,
            message: "Server error during withdrawal."
        });
    }
};

// ==========================================
// CREDIT TO FUND WALLET
// DIRECT + LEVEL ONLY
// ==========================================

exports.creditToWallet = async (req, res) => {
    const userId = String(req.user?.userId || "").trim();

    let deductedIncome = null;
    let deductedGlobalLevels = [];

    let walletCredited = false;
    let walletCreditNet = 0;
    let createdTransactionId = null;

    try {
        const {
            amount,
            transactionPassword,
            details
        } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        const reqAmount = Number(amount);

        if (
            !Number.isFinite(reqAmount) ||
            reqAmount < MIN_CREDIT_TO_WALLET
        ) {
            return res.status(400).json({
                success: false,
                message:
                    `Minimum credit amount is $${MIN_CREDIT_TO_WALLET}.`
            });
        }

        const user = await User.findOne({ userId });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // LEADER ROLE BLOCK
        if (isLeaderRole(user)) {
            return res.status(403).json({
                success: false,
                message:
                    "Leader role is not allowed to credit funds to wallet."
            });
        }

        const packageInfo = await getActivePackageInfo(userId);

        if (!packageInfo.hasActivePackage) {
            return res.status(400).json({
                success: false,
                message:
                    "An active package is required to use this feature."
            });
        }

        if (!isTransactionPasswordValid(transactionPassword, user)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Transaction Password."
            });
        }

        // Preserve existing Direct + Level only eligibility.
        // const income = getIncomeDetails({
        //     direct: details?.direct,
        //     level: details?.level,
        //     globalAchievement: []
        // });
        const income = getIncomeDetails({
    direct: details?.direct,
    level: details?.level,
    globalAchievement: details?.globalAchievement || []
});

        if (!income.valid) {
            return res.status(400).json({
                success: false,
                message: income.message
            });
        }

        if (Math.abs(income.total - reqAmount) > 0.00005) {
            return res.status(400).json({
                success: false,
                message: "Amount distribution mismatch."
            });
        }

        // if (
        //     income.direct > Number(user.directIncome || 0) ||
        //     income.level > Number(user.levelIncome || 0)
        // ) {
        //     return res.status(400).json({
        //         success: false,
        //         message:
        //             "Insufficient balance in Direct or Level Income."
        //     });
        // }
        const balanceCheck = await checkIncomeBalances(
    userId,
    income,
    user
);

if (!balanceCheck.valid) {
    return res.status(400).json({
        success: false,
        message: balanceCheck.message
    });
}

        // Apply 10% fee to the complete gross amount.
        const feeAmount = calculateFee(reqAmount);
        const netAmount = roundMoney(reqAmount - feeAmount);

        const updatedUser = await deductUserIncomeBalances(
            userId,
            income
        );

        if (!updatedUser) {
            return res.status(400).json({
                success: false,
                message:
                    "Income balance changed or is insufficient. Please refresh and try again."
            });
        }

        deductedIncome = income;
        // Deduct Global Achievement credited balances
deductedGlobalLevels =
    await deductGlobalAchievementBalances(
        userId,
        income
    );

        const creditedUser = await User.findOneAndUpdate(
            {
                userId,
                _id: updatedUser._id
            },
            {
                $inc: {
                    walletBalance: netAmount
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!creditedUser) {
            throw new Error("Unable to credit fund wallet.");
        }

        walletCredited = true;
        walletCreditNet = netAmount;

        const transaction = await Transaction.create({
            userId,
            type: "credit_to_wallet",
            amount: netAmount,
            grossAmount: reqAmount,
            status: "approved",
          description:
    `Fund Transfer. Gross: $${reqAmount}, Fee (${WITHDRAWAL_FEE_PERCENT}%): $${feeAmount}, Net credited: $${netAmount}. Direct: $${income.direct}, Level: $${income.level}, Global Achievement: ${income.globalAchievement.map(item => `L${item.level}: $${item.amount}`).join(", ") || "$0"}.`,
     date: new Date()
        });

        createdTransactionId = transaction._id;

        return res.status(200).json({
            success: true,
            message:
                `$${netAmount} credited to your wallet balance.`,
            data: {
                grossAmount: reqAmount,
                feePercent: WITHDRAWAL_FEE_PERCENT,
                fee: feeAmount,
                netAmount,
                direct: income.direct,
                level: income.level,
                walletBalance: Number(
                    creditedUser.walletBalance || 0
                ),
                directIncome: Number(
                    creditedUser.directIncome || 0
                ),
                levelIncome: Number(
                    creditedUser.levelIncome || 0
                )
            }
        });

    } catch (error) {
        console.error("Credit To Wallet Error:", error);

        try {
            if (createdTransactionId) {
                await Transaction.deleteOne({
                    _id: createdTransactionId,
                    userId
                });
            }
        } catch (deleteError) {
            console.error(
                "Credit-to-wallet transaction cleanup failed:",
                deleteError
            );
        }

        try {
            if (walletCredited && walletCreditNet > 0) {
                await User.updateOne(
                    { userId },
                    {
                        $inc: {
                            walletBalance: -walletCreditNet
                        }
                    }
                );
            }
        } catch (walletRefundError) {
            console.error(
                "CRITICAL: Credit-to-wallet wallet rollback failed:",
                walletRefundError
            );
        }

        try {
            if (userId && deductedIncome) {
                await refundUserIncomeBalances(
                    userId,
                    deductedIncome
                );
            }
        } catch (incomeRefundError) {
            console.error(
                "CRITICAL: Credit-to-wallet income refund failed:",
                incomeRefundError
            );
        }

        return res.status(500).json({
            success: false,
            message: "Server error during fund transfer."
        });
    }
};


// ==========================================
// GET WALLET INFO
// ==========================================

exports.getWalletInfo = async (req, res) => {
    try {
        const userId = String(
            req.user?.userId || ""
        ).trim();

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        const user = await User.findOne({
            userId
        }).lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const directIncome = Number(
            user.directIncome || 0
        );

        const levelIncome = Number(
            user.levelIncome || 0
        );

        const achievement = await GlobalAchievement.findOne({
            userId
        }).lean();

        const globalAchievementLevels = (
            achievement?.levels || []
        ).map((level) => ({
            level: Number(level.level),

            creditedBalance: Number(
                level.creditedBalance || 0
            ),

            totalCredited: Number(
                level.totalCredited || 0
            ),

            dailyAmount: Number(
                level.dailyAmount || 0
            ),

            installmentsPaid: Number(
                level.installmentsPaid || 0
            ),

            payoutDays: Number(
                level.payoutDays || 0
            ),

            payoutStartAt: level.payoutStartAt || null,

            teamQualified: Boolean(
                level.teamQualified
            ),

            directQualified: Boolean(
                level.directQualified
            ),

            completed: Boolean(
                level.completed
            )
        }));

        const globalAchievementBalance = roundMoney(
            globalAchievementLevels.reduce(
                (total, level) =>
                    total + level.creditedBalance,
                0
            )
        );

        const availableBalance = roundMoney(
            directIncome +
            levelIncome +
            globalAchievementBalance
        );

        return res.status(200).json({
            success: true,

            directIncome,
            levelIncome,

            globalAchievementBalance,
            globalAchievementLevels,

            totalIncome: availableBalance,
            availableBalance,

            totalWithdrawn: Number(
                user.totalWithdrawn ??
                user.totalWithdrawal ??
                0
            ),

            walletBalance: Number(
                user.walletBalance || 0
            ),

            walletAddress: user.walletAddress || null,

            dailyWithdrawalLimit: null,
            dailyWithdrawalLimitEnabled: false
        });

    } catch (error) {
        console.error("Wallet Info Error:", error);

        return res.status(500).json({
            success: false,
            message:
                "Server error while fetching wallet info."
        });
    }
};

// ==========================================
// GET WALLET HISTORY
// ==========================================

exports.getWalletHistory = async (req, res) => {
    try {
        const authenticatedUserId = String(
            req.user?.userId || ""
        );

        const requestedUserId = String(
            req.params.userId || authenticatedUserId
        );

        if (!authenticatedUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        if (
            requestedUserId !== authenticatedUserId &&
            req.user?.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message:
                    "You are not allowed to view this wallet history."
            });
        }

        const transactions = await Transaction.find({
            userId: requestedUserId
        }).sort({
            date: -1
        });

        return res.status(200).json({
            success: true,
            data: transactions
        });

    } catch (error) {
        console.error("Wallet History Error:", error);

        return res.status(500).json({
            success: false,
            message:
                "Failed to fetch wallet history."
        });
    }
};
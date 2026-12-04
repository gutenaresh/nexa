const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const adminAuth = require('../middleware/adminAuth');
const User = require('../models/User');
const Withdrawal = require('../models/Withdrawal');
const Transaction = require('../models/Transaction');
const Deposit = require('../models/Deposit');
const verifyAdmin = require('../middleware/adminAuth');
 const LoginHistory = require('../models/LoginHistory');
const IpRule = require('../models/IpRule');
const BlockedDevice = require('../models/BlockedDevice'); // Apna model import karein
const DemoTopupSettings = require('../models/DemoTopupSettings');
const DummyTransaction = require('../models/DummyTransaction');
const DummyUser = require('../models/DummyUser');

const { ethers } = require('ethers');
require('dotenv').config();

// Load environment variables
 const BSC_NODE_URL = process.env.BSC_NODE_URL;
const USDT_CONTRACT_ADDRESS = process.env.USDT_CONTRACT_ADDRESS;

  
const tokenABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint amount) returns (bool)",
];

  

 
// Admin impersonate user
// 🔹 IMPERSONATE USER (Login as User from Admin Panel)
// router.post('/impersonate', adminAuth, async (req, res) => {
//   try {
//     const { userId } = req.body; // Frontend se userId body me aayega

//     // 1. Find the target user
//     const user = await User.findOne({ userId: Number(userId) }).lean();
//     if (!user) {
//       return res.status(404).json({ message: 'User not found' });
//     }

//     // 🔥 NOTE: Hum yahan "user.isBlocked" check NAHI kar rahe hain.
//     // Iska matlab Admin ek blocked user ke account me bhi easily login kar sakta hai.

//     // 2. Generate Token (Same format as normal login)
//     const userToken = jwt.sign(
//       { id: user._id }, // Normal login me _id use hoti hai token me
//       process.env.JWT_SECRET ,
//       { expiresIn: '30m' }
//     );

//     // 3. Sensitive data hide karein frontend pe bhejte time
//     delete user.password;
//     delete user.transactionPassword;

//     // 4. Send token and user data back to frontend
//     res.json({ 
//       message: "Impersonation successful",
//       token: userToken, 
//       user 
//     });

//   } catch (err) {
//     console.error("Impersonation Error:", err);
//     res.status(500).json({ message: 'Server error' });
//   }
// });

// Dashboard summary
// Dashboard summary (UPDATED FOR ALL CARDS)
// Dashboard summary (UPDATED FOR ALL CARDS - WITH FIX FOR STRINGS & GROSSAMOUNT)
// Dashboard summary (UPDATED WITH 100% BULLETPROOF JS COUNT FOR TOPUPS)
// Dashboard summary
// Dashboard summary




// router.get('/dashboard', verifyAdmin, async (req, res) => {
//   try {
//     // 🔥 INDIA TIMEZONE FIX FOR "TODAY"
//     const now = new Date();
//     const formatter = new Intl.DateTimeFormat('en-US', { 
//         timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' 
//     });
    
//     const parts = formatter.formatToParts(now);
//     let month, day, year;
//     for (let p of parts) {
//       if (p.type === 'month') month = p.value;
//       if (p.type === 'day') day = p.value;
//       if (p.type === 'year') year = p.value;
//     }
    
//     // Exactly raat 12:00 AM IST
//     const startOfTodayIST = new Date(`${year}-${month}-${day}T00:00:00+05:30`);
//     const startOfTodayTime = startOfTodayIST.getTime();

//     // SAARE ASYNC KAAM EK SATH KARENGE SPEED KE LIYE
//     const [
//       totalUsers,
//       todayUsers,
//       paidUsers,
//       depositStats,
//       withdrawalStats,
//       // 🔥 TRANSACTION KI JHANJHAT KHATAM! SIRF USERS KO DIRECT FETCH KARENGE
//       allUsers
//     ] = await Promise.all([
//       User.countDocuments(),
//       User.countDocuments({ createdAt: { $gte: startOfTodayIST } }),
//       User.countDocuments({ topUpAmount: { $gt: 0 } }),
      
//       // DEPOSIT STATS
//       Deposit.aggregate([
//         {
//           $facet: {
//             total: [{ $group: { _id: null, sum: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } } }],
//             today: [
//               { $match: { createdAt: { $gte: startOfTodayIST } } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } } }
//             ],
//             pendingToday: [
//               { $match: { createdAt: { $gte: startOfTodayIST }, status: "pending" } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } } }
//             ]
//           }
//         }
//       ]),

//       // WITHDRAWAL STATS (🔥 LEADER AUTO WITHDRAW EXCLUDED FROM NORMAL STATS)
//       Withdrawal.aggregate([
//         {
//           $facet: {
//             // ✅ NORMAL TOTALS (Excluding Leader Settlements via address checks or remarks)
//             totalAll: [
//               { $match: { walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
//             ],
//             approvedTotal: [
//               { $match: { status: "approved", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
//             ],
//             approvedToday: [
//               { $match: { createdAt: { $gte: startOfTodayIST }, status: "approved", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
//             ],
//             pendingTotal: [
//               { $match: { status: "pending", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
//             ],
//             pendingToday: [
//               { $match: { createdAt: { $gte: startOfTodayIST }, status: "pending", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
//             ],

//             // ✅ LEADER AUTO-WITHDRAW BOX CALCULATION (Isme sirf wahi count honge)
//             leaderAutoWithdrawTotal: [
//               { $match: { $or: [{ remarks: "Leader Auto Settlement" }, { walletAddress: "-" }] } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
//             ],
//             leaderAutoWithdrawToday: [
//               { $match: { createdAt: { $gte: startOfTodayIST }, $or: [{ remarks: "Leader Auto Settlement" }, { walletAddress: "-" }] } },
//               { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
//             ]
//           }
//         }
//       ]),

//       // 🔥 SIRF USERS FETCH KARO
//       User.find({}, { userId: 1, role: 1, sponsorId: 1, isToppedUp: 1, topUpAmount: 1, createdAt: 1, topUpDate: 1 }).lean()
//     ]);

//     // ==============================================================
//     // 🚀 DIRECT COUNTING ENGINE 
//     // ==============================================================
//     const userMap = {};
//     allUsers.forEach(u => {
//       userMap[Number(u.userId)] = u;
//     });

//     let leaderTopupTotal = 0;
//     let leaderTopupToday = 0;
//     let normalTopupTotal = 0;
//     let normalTopupToday = 0;

//     let leaderBusinessTotal = 0;
//     let leaderBusinessToday = 0;
//     let normalBusinessTotal = 0;
//     let normalBusinessToday = 0;

//     const specialNormalUsers = [1054948]; 

//     allUsers.forEach(user => {
//       if (!user.isToppedUp) return;

//       const dateToCheck = user.topUpDate || user.createdAt || new Date(0);
//       const isToday = new Date(dateToCheck).getTime() >= startOfTodayTime;
      
//       let amount = Number(user.topUpAmount) || 30;
//       let isLeaderTopup = false;
//       const sponsorId = user.sponsorId ? Number(user.sponsorId) : null; 
//       const sponsorUser = userMap[sponsorId];

//       if (sponsorId && sponsorUser) {
//           if (sponsorUser.role === 'leader' || specialNormalUsers.includes(sponsorId)) {
//               isLeaderTopup = true;
//           }
//       }

//       if (isLeaderTopup) {
//         leaderTopupTotal++;
//         leaderBusinessTotal += amount;
//         if (isToday) {
//           leaderTopupToday++;
//           leaderBusinessToday += amount;
//         }
//       } else {
//         normalTopupTotal++;
//         normalBusinessTotal += amount;
//         if (isToday) {
//           normalTopupToday++;
//           normalBusinessToday += amount;
//         }
//       }
//     });

//     const totalTopupBusiness = leaderBusinessTotal + normalBusinessTotal;
//     const todayTopupBusiness = leaderBusinessToday + normalBusinessToday;

//     const dep = depositStats[0] || {};
//     const withD = withdrawalStats[0] || {};

//     res.json({
//       totalUsers,
//       todayUsers,
//       paidUsers,
      
//       totalDeposit: dep.total?.[0]?.sum || 0,
//       todayDeposit: dep.today?.[0]?.sum || 0,
//       pendingDepositToday: dep.pendingDepositToday?.[0]?.sum || dep.pendingToday?.[0]?.sum || 0,
      
//       totalWithdrawal: withD.totalAll?.[0]?.sum || 0,
//       approvedWithdrawalTotal: withD.approvedTotal?.[0]?.sum || 0,
//       approvedWithdrawalToday: withD.approvedToday?.[0]?.sum || 0,
//       pendingWithdrawalTotal: withD.pendingTotal?.[0]?.sum || 0,
//       pendingWithdrawalToday: withD.pendingToday?.[0]?.sum || 0,

//       // ✅ LEADER AUTO-WITHDRAWAL SENT TO FRONTEND
//       leaderAutoWithdrawTotal: withD.leaderAutoWithdrawTotal?.[0]?.sum || 0,
//       leaderAutoWithdrawToday: withD.leaderAutoWithdrawToday?.[0]?.sum || 0,

//       totalTopupBusiness,
//       todayTopupBusiness,

//       leaderTopupTotal,
//       leaderTopupToday,
//       normalTopupTotal,
//       normalTopupToday,

//       leaderBusinessTotal,
//       leaderBusinessToday,
//       normalBusinessTotal,
//       normalBusinessToday
//     });

//   } catch (error) {
//     console.error('Dashboard error:', error);
//     res.status(500).json({ message: 'Dashboard data fetch failed' });
//   }
// });

// // GET /api/admin/stats
// router.get("/stats", verifyAdmin, async (req, res) => {
//   try {
//     // 1. 🔥 INDIA (IST) TIMEZONE FIX FOR "TODAY"
//     const now = new Date();
//     const formatter = new Intl.DateTimeFormat('en-US', { 
//         timeZone: 'Asia/Kolkata', 
//         year: 'numeric', 
//         month: '2-digit', 
//         day: '2-digit' 
//     });
    
//     const parts = formatter.formatToParts(now);
//     let month, day, year;
//     for (let p of parts) {
//       if (p.type === 'month') month = p.value;
//       if (p.type === 'day') day = p.value;
//       if (p.type === 'year') year = p.value;
//     }
    
//     // Exactly raat 12:00 AM IST
//     const startOfTodayIST = new Date(`${year}-${month}-${day}T00:00:00+05:30`);

//     // 2. 🔥 DATA FETCH WITH STRING-TO-NUMBER SAFETY
//     const totalUsers = await User.countDocuments();
    
//     const todayUsers = await User.countDocuments({
//       createdAt: { $gte: startOfTodayIST }
//     });

//     const totalDeposit = await Deposit.aggregate([
//       { 
//         $group: { 
//           _id: null, 
//           total: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } 
//         } 
//       }
//     ]);

//     const totalWithdrawal = await Withdrawal.aggregate([
//       { 
//         $group: { 
//           _id: null, 
//           // grossAmount aur amount dono ko safely check karega
//           total: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } 
//         } 
//       }
//     ]);

//     res.json({
//       totalUsers,
//       todayUsers,
//       totalDeposit: totalDeposit[0]?.total || 0,
//       totalWithdrawal: totalWithdrawal[0]?.total || 0
//     });

//   } catch (error) {
//     console.error('Stats error:', error);
//     res.status(500).json({ message: 'Stats data fetch failed' });
//   }
// });


router.get('/dashboard', verifyAdmin, async (req, res) => {
  try {
    // 🔥 INDIA TIMEZONE FIX FOR "TODAY"
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', { 
        timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' 
    });
    
    const parts = formatter.formatToParts(now);
    let month, day, year;
    for (let p of parts) {
      if (p.type === 'month') month = p.value;
      if (p.type === 'day') day = p.value;
      if (p.type === 'year') year = p.value;
    }
    
    // Exactly raat 12:00 AM IST
    const startOfTodayIST = new Date(`${year}-${month}-${day}T00:00:00+05:30`);
    const startOfTodayTime = startOfTodayIST.getTime();

    // SAARE ASYNC KAAM EK SATH KARENGE SPEED KE LIYE
    const [
      totalUsers,
      todayUsers,
      paidUsers,
      depositStats,
      withdrawalStats,
      // 🔥 TRANSACTION KI JHANJHAT KHATAM! SIRF USERS KO DIRECT FETCH KARENGE
      allUsers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: startOfTodayIST } }),
      User.countDocuments({ topUpAmount: { $gt: 0 } }),
      
      // DEPOSIT STATS
      Deposit.aggregate([
        {
          $facet: {
            total: [{ $group: { _id: null, sum: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } } }],
            today: [
              { $match: { createdAt: { $gte: startOfTodayIST } } },
              { $group: { _id: null, sum: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } } }
            ],
            pendingToday: [
              { $match: { createdAt: { $gte: startOfTodayIST }, status: "pending" } },
              { $group: { _id: null, sum: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } } }
            ]
          }
        }
      ]),

      // WITHDRAWAL STATS (🔥 LEADER AUTO WITHDRAW EXCLUDED FROM NORMAL STATS)
      Withdrawal.aggregate([
        {
          $facet: {
            // ✅ NORMAL TOTALS (Excluding Leader Settlements via address checks or remarks)
            totalAll: [
              { $match: { walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
              { $group: { 
                  _id: null, 
                  sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } 
                } 
              }
            ],
            approvedTotal: [
              { $match: { status: "approved", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
              { $group: { 
                  _id: null, 
                  sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } },
                  netTotal: { $sum: { $convert: { input: { $ifNull: ["$netAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } // 🔥 NET ADDED
                } 
              }
            ],
            approvedToday: [
              { $match: { createdAt: { $gte: startOfTodayIST }, status: "approved", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
              { $group: { 
                  _id: null, 
                  sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } },
                  netTotal: { $sum: { $convert: { input: { $ifNull: ["$netAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } // 🔥 NET ADDED
                } 
              }
            ],
            pendingTotal: [
              { $match: { status: "pending", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
              { $group: { 
                  _id: null, 
                  sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } },
                  netTotal: { $sum: { $convert: { input: { $ifNull: ["$netAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } // 🔥 NET ADDED
                } 
              }
            ],
            pendingToday: [
              { $match: { createdAt: { $gte: startOfTodayIST }, status: "pending", walletAddress: { $ne: "-" }, remarks: { $ne: "Leader Auto Settlement" } } },
              { $group: { 
                  _id: null, 
                  sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } },
                  netTotal: { $sum: { $convert: { input: { $ifNull: ["$netAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } // 🔥 NET ADDED
                } 
              }
            ],

            // ✅ LEADER AUTO-WITHDRAW BOX CALCULATION (Isme sirf wahi count honge)
            leaderAutoWithdrawTotal: [
              { $match: { $or: [{ remarks: "Leader Auto Settlement" }, { walletAddress: "-" }] } },
              { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
            ],
            leaderAutoWithdrawToday: [
              { $match: { createdAt: { $gte: startOfTodayIST }, $or: [{ remarks: "Leader Auto Settlement" }, { walletAddress: "-" }] } },
              { $group: { _id: null, sum: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } } }
            ]
          }
        }
      ]),

      // 🔥 SIRF USERS FETCH KARO
      User.find({}, { userId: 1, role: 1, sponsorId: 1, isToppedUp: 1, topUpAmount: 1, createdAt: 1, topUpDate: 1 }).lean()
    ]);

    // ==============================================================
    // 🚀 DIRECT COUNTING ENGINE 
    // ==============================================================
  const userMap = {};
allUsers.forEach(u => {
  userMap[String(u.userId || '').trim()] = u;
});

    let leaderTopupTotal = 0;
    let leaderTopupToday = 0;
    let normalTopupTotal = 0;
    let normalTopupToday = 0;

    let leaderBusinessTotal = 0;
    let leaderBusinessToday = 0;
    let normalBusinessTotal = 0;
    let normalBusinessToday = 0;

const specialNormalUsers = [1054948];

    allUsers.forEach(user => {
      if (!user.isToppedUp) return;

      const dateToCheck = user.topUpDate || user.createdAt || new Date(0);
      const isToday = new Date(dateToCheck).getTime() >= startOfTodayTime;
      
      let amount = Number(user.topUpAmount) || 30;
      let isLeaderTopup = false;
     const sponsorId = user.sponsorId
  ? String(user.sponsorId).trim()
  : null;

const sponsorUser = sponsorId ? userMap[sponsorId] : null;


      if (sponsorId && sponsorUser) {
    if (
        String(sponsorUser.role || '').toLowerCase() === 'leader' ||
        specialNormalUsers.includes(sponsorId)
    ) {
        isLeaderTopup = true;
    }
}

      if (isLeaderTopup) {
        leaderTopupTotal++;
        leaderBusinessTotal += amount;
        if (isToday) {
          leaderTopupToday++;
          leaderBusinessToday += amount;
        }
      } else {
        normalTopupTotal++;
        normalBusinessTotal += amount;
        if (isToday) {
          normalTopupToday++;
          normalBusinessToday += amount;
        }
      }
    });

    const totalTopupBusiness = leaderBusinessTotal + normalBusinessTotal;
    const todayTopupBusiness = leaderBusinessToday + normalBusinessToday;

    const dep = depositStats[0] || {};
    const withD = withdrawalStats[0] || {};

    res.json({
      totalUsers,
      todayUsers,
      paidUsers,
      
      totalDeposit: dep.total?.[0]?.sum || 0,
      todayDeposit: dep.today?.[0]?.sum || 0,
      pendingDepositToday: dep.pendingDepositToday?.[0]?.sum || dep.pendingToday?.[0]?.sum || 0,
      
      // GROSS WITHDRAWALS
      totalWithdrawal: withD.totalAll?.[0]?.sum || 0,
      approvedWithdrawalTotal: withD.approvedTotal?.[0]?.sum || 0,
      approvedWithdrawalToday: withD.approvedToday?.[0]?.sum || 0,
      pendingWithdrawalTotal: withD.pendingTotal?.[0]?.sum || 0,
      pendingWithdrawalToday: withD.pendingToday?.[0]?.sum || 0,

      // 🔥 NET WITHDRAWALS (SENT TO FRONTEND)
      netApprovedTotal: withD.approvedTotal?.[0]?.netTotal || 0,
      netApprovedToday: withD.approvedToday?.[0]?.netTotal || 0,
      netPendingTotal: withD.pendingTotal?.[0]?.netTotal || 0,
      netPendingToday: withD.pendingToday?.[0]?.netTotal || 0, // 🔥 YE NAYI LINE ADD KARNI HAI
      // ✅ LEADER AUTO-WITHDRAWAL SENT TO FRONTEND
      leaderAutoWithdrawTotal: withD.leaderAutoWithdrawTotal?.[0]?.sum || 0,
      leaderAutoWithdrawToday: withD.leaderAutoWithdrawToday?.[0]?.sum || 0,

      totalTopupBusiness,
      todayTopupBusiness,

      leaderTopupTotal,
      leaderTopupToday,
      normalTopupTotal,
      normalTopupToday,

      leaderBusinessTotal,
      leaderBusinessToday,
      normalBusinessTotal,
      normalBusinessToday
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Dashboard data fetch failed' });
  }
});

// GET /api/admin/stats
router.get("/stats", verifyAdmin, async (req, res) => {
  try {
    // 1. 🔥 INDIA (IST) TIMEZONE FIX FOR "TODAY"
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', { 
        timeZone: 'Asia/Kolkata', 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit' 
    });
    
    const parts = formatter.formatToParts(now);
    let month, day, year;
    for (let p of parts) {
      if (p.type === 'month') month = p.value;
      if (p.type === 'day') day = p.value;
      if (p.type === 'year') year = p.value;
    }
    
    // Exactly raat 12:00 AM IST
    const startOfTodayIST = new Date(`${year}-${month}-${day}T00:00:00+05:30`);

    // 2. 🔥 DATA FETCH WITH STRING-TO-NUMBER SAFETY
    const totalUsers = await User.countDocuments();
    
    const todayUsers = await User.countDocuments({
      createdAt: { $gte: startOfTodayIST }
    });

    const totalDeposit = await Deposit.aggregate([
      { 
        $group: { 
          _id: null, 
          total: { $sum: { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } } } 
        } 
      }
    ]);

    const totalWithdrawal = await Withdrawal.aggregate([
      { 
        $group: { 
          _id: null, 
          // grossAmount aur amount dono ko safely check karega
          total: { $sum: { $convert: { input: { $ifNull: ["$grossAmount", "$amount"] }, to: "double", onError: 0, onNull: 0 } } } 
        } 
      }
    ]);

    res.json({
      totalUsers,
      todayUsers,
      totalDeposit: totalDeposit[0]?.total || 0,
      totalWithdrawal: totalWithdrawal[0]?.total || 0
    });

  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Stats data fetch failed' });
  }
});







 
router.get('/all-users', verifyAdmin, async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 50)
    );

    let query = {};

    if (search) {
      const conditions = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { userId: { $regex: search, $options: 'i' } }
      ];

      query = { $or: conditions };
    } else {
      // Default: show Leaders and Super Leaders
      query = {
        role: { $in: ['leader', 'superleader'] }
      };
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password -transactionPassword')
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip((page - 1) * limit)
        .lean(),

      User.countDocuments(query)
    ]);

    return res.json({
      success: true,
      users,
      total,
      totalCount: total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    console.error('Fetch Users Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Error fetching users'
    });
  }
});


const RoleChangeHistory = require('../models/RoleChangeHistory');




// =======================================================
// UPDATE USER ROLE - NO WALLET BONUS OR DEDUCTION
// =======================================================

router.put('/update-role/:userId', verifyAdmin, async (req, res) => {
  try {
    const { newRole, adminPassword } = req.body;

    const targetUserId = String(
      req.params.userId || ''
    ).trim();

    const allowedRoles = [
      'user',
      'admin',
      'promo',
      'leader'
    ];

    // Validate role
    if (!allowedRoles.includes(newRole)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role selected.'
      });
    }

    // Admin password required
    if (!adminPassword) {
      return res.status(400).json({
        success: false,
        message: 'Admin password is required.'
      });
    }

    // Identify logged-in admin
    const tokenData = req.admin || req.user || {};

    const adminDbId =
      tokenData.adminId ||
      tokenData.id ||
      tokenData._id;

    if (!adminDbId) {
      return res.status(401).json({
        success: false,
        message: 'Admin identity not found.'
      });
    }

    // Verify admin password
    let adminRecord = null;
    let isPasswordValid = false;
    let adminName = 'Admin';

    try {
      adminRecord = await Admin.findById(adminDbId);
    } catch (error) {
      adminRecord = null;
    }

    if (adminRecord) {

      isPasswordValid = await bcrypt.compare(
        adminPassword,
        adminRecord.password
      );

      adminName =
        adminRecord.name ||
        adminRecord.username ||
        adminRecord.email ||
        'Admin';

    } else {

      let adminUser = null;

      try {
        adminUser = await User.findById(adminDbId);
      } catch (error) {
        adminUser = null;
      }

      if (
        adminUser &&
        adminUser.role === 'admin' &&
        adminUser.password
      ) {
        isPasswordValid = await bcrypt.compare(
          adminPassword,
          adminUser.password
        );

        adminName =
          adminUser.name ||
          adminUser.userId ||
          'Admin';
      }
    }

    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect Admin Password!'
      });
    }

    // Find target user
    const targetUser = await User.findOne({
      userId: targetUserId
    });

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Target user not found.'
      });
    }

    const oldRole = targetUser.role || 'user';

    // Same role selected
    if (oldRole === newRole) {
      return res.json({
        success: true,
        message: 'User already has this role.',
        user: {
          userId: targetUser.userId,
          role: targetUser.role,
          walletBalance: Number(
            targetUser.walletBalance || 0
          )
        }
      });
    }

    // IMPORTANT:
    // Only role changes.
    // Wallet balance is NOT modified.

    targetUser.role = newRole;

    await targetUser.save();

    // Save permanent role-change history
    try {

      await RoleChangeHistory.create({
        targetUserId: targetUser.userId,
        targetName: targetUser.name || '',
        oldRole: oldRole,
        newRole: newRole,
        adminId: String(adminDbId),
        adminName: adminName,
        changedAt: new Date()
      });

    } catch (historyError) {

      console.error(
        'Role changed but history save failed:',
        historyError
      );

      return res.status(500).json({
        success: false,
        roleUpdated: true,
        message:
          'Role was updated, but history could not be saved. Please contact support.'
      });
    }

    return res.json({
      success: true,
      message:
        `User role updated from ${oldRole} to ${newRole.toUpperCase()} successfully.`,

      user: {
        userId: targetUser.userId,
        role: targetUser.role,
        walletBalance: Number(
          targetUser.walletBalance || 0
        )
      }
    });

  } catch (error) {

    console.error('Update Role Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server Error updating role.'
    });
  }
});




// =======================================================
// GET ROLE CHANGE HISTORY
// =======================================================

router.get('/role-history', verifyAdmin, async (req, res) => {
  try {

    const history = await RoleChangeHistory.find({})
      .sort({ changedAt: -1 })
      .limit(200)
      .lean();

    return res.json({
      success: true,
      data: history
    });

  } catch (error) {

    console.error('Role History Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch role change history.'
    });
  }
});

// =======================================================
// 2. UPDATE ROLE & HANDLE $30 LOGIC (TRANSACTION FIX ADDED)
// =======================================================
// router.put('/update-role/:userId', verifyAdmin, async (req, res) => {
//   try {
//     const { newRole, adminPassword } = req.body;
//     const targetUserId = req.params.userId;

//     if (!adminPassword) {
//       return res.status(400).json({ success: false, message: "Admin password is required." });
//     }

//     // 🔍 1. Token se Admin ID nikalo
//     const tokenData = req.admin || req.user;
//     const adminDbId = tokenData.adminId || tokenData.id || tokenData._id;

//     // 🔍 2. Admin dhundo database me
//     const adminRecord = await Admin.findById(adminDbId);
//     let isAdminPasswordValid = false;

//     if (adminRecord) {
//         isAdminPasswordValid = await bcrypt.compare(adminPassword, adminRecord.password);
//     } else {
//         const adminUser = await User.findById(adminDbId);
//         if (adminUser && adminUser.role === 'admin') {
//             isAdminPasswordValid = await bcrypt.compare(adminPassword, adminUser.password);
//         }
//     }

//     if (!isAdminPasswordValid) {
//       return res.status(400).json({ success: false, message: "Incorrect Admin Password!" }); 
//     }

//     // 3. Target user update logic
//     const targetUser = await User.findOne({ userId: targetUserId });
//     if (!targetUser) {
//       return res.status(404).json({ success: false, message: "Target user not found" });
//     }

//     const oldRole = targetUser.role;

//     // 🔥 LEADER $30 LOGIC WITH TRANSACTION HISTORY 🔥 (Superleader ko isme add nahi kiya)
//     if (oldRole !== 'leader' && newRole === 'leader') {
//       targetUser.walletBalance = (targetUser.walletBalance || 0) + 30;
      
//       // ✅ Passbook entry (Taki user ko pata chale $30 kahan se aaya)
//       await Transaction.create({
//         userId: targetUser.userId,
//         type: "credit_to_wallet",
//         amount: 30,
//         source: "admin_bonus",
//         description: "Promoted to Leader: $30 Showcase Balance Added",
//         status: "success",
//         date: new Date()
//       });

//     } 
//     else if (oldRole === 'leader' && newRole !== 'leader') {
//       targetUser.walletBalance = Math.max(0, (targetUser.walletBalance || 0) - 30);
      
//       // ✅ Passbook entry (Taki deduction ka record rahe)
//       await Transaction.create({
//         userId: targetUser.userId,
//         type: "debit",
//         amount: 30,
//         source: "admin_deduction",
//         description: "Demoted from Leader: $30 Balance Deducted",
//         status: "success",
//         date: new Date()
//       });
//     }

//     targetUser.role = newRole;
//     await targetUser.save();

//     res.json({ success: true, message: `User role updated to ${newRole.toUpperCase()} successfully.` });
//   } catch (error) {
//     console.error("Update Role Error:", error);
//     res.status(500).json({ success: false, message: "Server Error updating role" });
//   }
// });


// =======================================================
// 3. DIRECT LOGIN (Impersonation)
// =======================================================
// router.post('/direct-login/:userId', verifyAdmin, async (req, res) => {
//   try {
//     const targetUser = await User.findOne({ userId: req.params.userId });
//     if (!targetUser) {
//       return res.status(404).json({ success: false, message: "User not found" });
//     }

//     // Generate token for the target user
//     const token = jwt.sign(
//       { userId: targetUser.userId, role: targetUser.role },
//       process.env.JWT_SECRET, 
//       { expiresIn: '12h' }
//     );

//     res.json({ 
//       success: true, 
//       token, 
//       user: {
//         userId: targetUser.userId,
//         name: targetUser.name,
//         email: targetUser.email,
//         role: targetUser.role
//       } 
//     });
//   } catch (error) {
//     console.error("Direct Login Error:", error);
//     res.status(500).json({ success: false, message: "Direct login failed" });
//   }
// });



// ==========================================
// 🚀 1. FETCH USER INFO FOR SPONSOR CHANGE
// ==========================================
router.get('/sponsor-change-info/:userId', verifyAdmin, async (req, res) => {
    try {
        const user = await User.findOne({ userId: req.params.userId })
            .select('userId name sponsorId isToppedUp topUpDate directCount');
            
        if (!user) return res.status(404).json({ success: false, message: 'Target User not found!' });

        let currentSponsorName = "None";
        if (user.sponsorId) {
            const sp = await User.findOne({ userId: user.sponsorId }).select('name');
            if (sp) currentSponsorName = sp.name;
        }

        res.json({ success: true, data: { ...user.toObject(), currentSponsorName } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});
 
// ==========================================
// 🚀 1. GET SPONSOR CHANGE HISTORY (SUPER FAST OPTIMIZED)
// ==========================================
router.get('/sponsor-change-history', verifyAdmin, async (req, res) => {
    try {
        // 🔥 JADOO YAHAN HAI: 
        // 1. .select() -> Sirf wahi data layega jo zaroori hai (baaki sab ignore karega)
        // 2. .lean() -> Mongoose ke heavy functions ko hata kar direct pure JSON dega (10x faster)
        const history = await Transaction.find({ type: "sponsor_change" })
            .select('userId description createdAt') 
            .sort({ createdAt: -1 })
            .limit(50)
            .lean(); 

        res.json({ success: true, data: history });
    } catch (err) {
        console.error("Sponsor History Fetch Error:", err);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});


// ==========================================
// 🚀 2. EXECUTE SPONSOR CHANGE (UPDATED WITH LOGGING)
// ==========================================
// ==========================================
// 🚀 2. EXECUTE SPONSOR CHANGE (WITH ANTI-CRASH LOOP DETECTION)
// ==========================================
router.post('/execute-sponsor-change', verifyAdmin, async (req, res) => {
    try {
        const { targetUserId, newSponsorId, adminPassword } = req.body;

        if (!adminPassword) return res.status(400).json({ success: false, message: "Admin password is required." });

        const tokenData = req.admin || req.user;
        const adminDbId = tokenData?.adminId || tokenData?.id || tokenData?._id;
        if (!adminDbId) return res.status(403).json({ success: false, message: "Admin token missing ID." });

        const admin = await Admin.findById(adminDbId);
        if (!admin) return res.status(404).json({ success: false, message: "Admin account not found. Please Re-Login." });

        const isMatch = await bcrypt.compare(adminPassword, admin.password);
        if (!isMatch) return res.status(403).json({ success: false, message: "Incorrect Admin Password! Access Denied." });

        if (String(targetUserId) === String(newSponsorId)) {
            return res.status(400).json({ success: false, message: "User cannot be their own sponsor!" });
        }

        const targetUser = await User.findOne({ userId: targetUserId });
        if (!targetUser) return res.status(404).json({ success: false, message: "Target user not found." });

        const newSponsor = await User.findOne({ userId: newSponsorId });
        if (!newSponsor) return res.status(404).json({ success: false, message: `New sponsor ID #${newSponsorId} not found.` });

        // 🔥🔥🔥 CIRCULAR LOOP DETECTION (ANTI-CRASH SYSTEM) 🔥🔥🔥
        // Check karte hain ki kahin Naya Sponsor, Target User ke neeche (downline) toh nahi aata?
        let currentUplineId = newSponsor.sponsorId;
        let loopCount = 0; // Failsafe limit
        
        while (currentUplineId && loopCount < 1000) { // Max 1000 level deep check
            if (String(currentUplineId) === String(targetUser.userId)) {
                return res.status(400).json({ 
                    success: false, 
                    message: "🚨 ERROR: Circular Loop Detected! Aap kisi User ko uski khud ki Downline (Team) ke neeche shift nahi kar sakte. Isse site crash ho jayegi!" 
                });
            }
            // Upar ki taraf check karte jao
            const uplineUser = await User.findOne({ userId: currentUplineId }).select('sponsorId').lean();
            currentUplineId = uplineUser ? uplineUser.sponsorId : null;
            loopCount++;
        }
        // 🔥🔥🔥 ANTI-CRASH CHECK END 🔥🔥🔥

        // Execute Sponsor Change
        const oldSponsorId = targetUser.sponsorId;
        targetUser.sponsorId = newSponsorId;
        await targetUser.save();

        // YAHAN HISTORY SAVE HO RAHI HAI
        await Transaction.create({
            userId: targetUser.userId,
            type: "sponsor_change",
            source: "admin",
            amount: 0,
            description: `Changed from Old Sponsor #${oldSponsorId || 'None'} to New Sponsor #${newSponsor.userId} (${newSponsor.name})`,
            status: "completed"
        });

        res.json({ 
            success: true, 
            message: `Successfully changed sponsor for #${targetUser.userId}.` 
        });

    } catch (err) {
        console.error("Sponsor Change Error:", err);
        res.status(500).json({ success: false, message: 'Server Error during sponsor change.' });
    }
});







 

// 🔹 GET /login-stats (For Advanced Login Analytics)
//  router.get("/login-stats", verifyAdmin, async (req, res) => {
//   try {
//     const { fromDate, toDate } = req.query; // NAYA: Range filters
    
//     let matchStage = {};
    
//     if (fromDate || toDate) {
//       matchStage.createdAt = {}; // 🔥 FIX 1: loginTime ko createdAt kiya
      
//       if (fromDate) {
//         const start = new Date(fromDate);
//         start.setHours(0, 0, 0, 0);
//         matchStage.createdAt.$gte = start; // 🔥 FIX 2
//       }
      
//       if (toDate) {
//         const end = new Date(toDate);
//         end.setHours(23, 59, 59, 999);
//         matchStage.createdAt.$lte = end; // 🔥 FIX 3
//       }
//     } else {
//       // Default: Only today
//       const today = new Date();
//       today.setHours(0, 0, 0, 0);
//       matchStage = { createdAt: { $gte: today } }; // 🔥 FIX 4
//     }

//     const userLogins = await LoginHistory.aggregate([
//       { $match: matchStage },
//       {
//         $group: {
//           _id: "$userId", 
//           name: { $first: "$name" },
//           mobile: { $first: "$mobile" }, 
//           loginCount: { $sum: 1 }, 
//           lastLoginTime: { $max: "$createdAt" } // 🔥 FIX 5: loginTime ko $createdAt kiya
//         }
//       },
//       {
//         $project: {
//           userId: "$_id",
//           name: 1,
//           mobile: 1, 
//           loginCount: 1,
//           lastLoginTime: 1,
//           _id: 0
//         }
//       },
//       { $sort: { loginCount: -1 } } 
//     ]);

//     const totalLoginAttempts = userLogins.reduce((acc, user) => acc + user.loginCount, 0);
//     const uniqueUsers = userLogins.length;

//     res.json({
//       success: true,
//       summary: { totalLoginAttempts, uniqueUsers },
//       userLogins
//     });

//   } catch (error) {
//     console.error("Error in /login-stats:", error);
//     res.status(500).json({ success: false, message: "Error fetching login stats" });
//   }
// });


router.get("/login-stats", verifyAdmin, async (req, res) => {
  try {
    const { fromDate, toDate } = req.query; // Range filters
    
    let matchStage = {};
    
    if (fromDate || toDate) {
      matchStage.createdAt = {}; // 🔥 FIX 1: loginTime ko createdAt kiya
      
      if (fromDate) {
        const start = new Date(fromDate);
        start.setHours(0, 0, 0, 0);
        matchStage.createdAt.$gte = start; 
      }
      
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        matchStage.createdAt.$lte = end; 
      }
    } else {
      // Default: Only today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      matchStage = { createdAt: { $gte: today } }; 
    }

    const userLogins = await LoginHistory.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$userId", // String format wale userId ke basis par group banega
          name: { $first: "$name" },
          mobile: { $first: "$mobile" }, 
          loginCount: { $sum: 1 }, 
          lastLoginTime: { $max: "$createdAt" } 
        }
      },
      {
        $project: {
          userId: { $toString: "$_id" }, // 🔥 NAYA FIX: Strictly String mein convert kar diya
          name: 1,
          mobile: 1, 
          loginCount: 1,
          lastLoginTime: 1,
          _id: 0
        }
      },
      { $sort: { loginCount: -1 } } 
    ]);

    const totalLoginAttempts = userLogins.reduce((acc, user) => acc + user.loginCount, 0);
    const uniqueUsers = userLogins.length;

    res.json({
      success: true,
      summary: { totalLoginAttempts, uniqueUsers },
      userLogins
    });

  } catch (error) {
    console.error("Error in /login-stats:", error);
    res.status(500).json({ success: false, message: "Error fetching login stats" });
  }
});
// Admin reverses a transaction
 


 
router.get('/search-user/:userId', verifyAdmin, async (req, res) => {
      try {
        const { userId } = req.params; // ID ab URL se aayegi (req.params)
        
        // Database me search karne ka logic (case-insensitive)
        const user = await User.findOne({ userId: new RegExp(`^${userId}$`, 'i') }); 
        
        if (!user) return res.status(404).json({ message: "User not found!" });

        // Is user ke IP par aur kitne log hain?
        const usersOnSameIp = await User.find({ ipAddress: user.ipAddress }).select('userId name email');
        
        res.json({ user, usersOnSameIp });
    } catch (err) { 
        console.error(err);
        res.status(500).json({ message: "Server error" }); 
    }
});

// 2. 🔍 IP SEARCH (IP daalo, uski limit aur logged users paao)
router.post('/search-ip', verifyAdmin, async (req, res) => {
      try {
        const { ipAddress } = req.body;
        const users = await User.find({ ipAddress }).select('userId name email isBlocked');
        let rule = await IpRule.findOne({ ipAddress });
        
        if (!rule) rule = { ipAddress, limit: 5, isBlocked: false }; // Default

        res.json({ users, rule });
    } catch (err) { res.status(500).json({ message: "Server error" }); }
});

// 3. ⚙️ UPDATE IP RULE (Limit badhana ya IP Block karna)
router.post('/update-ip-rule', verifyAdmin, async (req, res) => {
      try {
        const { ipAddress, limit, isBlocked } = req.body;
        
        // Validation: ipAddress aana zaroori hai
        if (!ipAddress) {
            return res.status(400).json({ message: "IP Address is required" });
        }

        // 🔥 USE THIS: findOneAndUpdate with Upsert
        // Agar IP milega toh update hoga, nahi toh naya create ho jayega (upsert: true)
        const updatedRule = await IpRule.findOneAndUpdate(
            { ipAddress: ipAddress }, 
            { 
                limit: Number(limit), // 🔥 Number mein convert karna zaroori hai
                isBlocked: Boolean(isBlocked) 
            }, 
            { new: true, upsert: true } 
        );

        res.json({ message: "IP Rules Updated Successfully!", rule: updatedRule });
        
    } catch (err) { 
        console.error("IP Rule Update Error:", err);
        res.status(500).json({ message: "Server error" }); 
    }
});

// 4. 🚫 TOGGLE SPONSOR LINK (Referral Deactivate/Activate)
router.post('/toggle-sponsor', async (req, res) => {
    try {
        const { userId, status } = req.body; // status true = deactivated
        const user = await User.findOneAndUpdate(
            { userId }, 
            { isSponsorDeactivated: status }, 
            { new: true }
        );
        res.json({ message: status ? "Sponsor Link Blocked!" : "Sponsor Link Activated!" });
    } catch (err) { res.status(500).json({ message: "Server error" }); }
});


// 📊 5. GET LIVE IP & LOGIN STATS
// 📊 5. GET LIVE IP & LOGIN STATS (Unique Users Only)
// 📊 5. GET LIVE IP & LOGIN STATS (Unique Users Only)
// 📊 backend/routes/admin.js ma aa badlav karo
// 📊 5. GET LIVE IP & LOGIN STATS (OPTIMIZED FOR SPEED)
// 📊 5. GET LIVE IP & LOGIN STATS (OPTIMIZED FOR SPEED - NO LOOPS)
 
// ------------------------------------------------------------------
// ✅ TELEGRAM MANAGEMENT ROUTES (ADMIN ONLY)
// ------------------------------------------------------------------

// 1. Unlink / Reset User's Telegram Account
router.put('/user/:userId/reset-telegram', verifyAdmin, async (req, res) => {
    try {
        const { userId } = req.params; // Database ka _id
        
        const updatedUser = await User.findByIdAndUpdate(userId, {
            $unset: { telegramId: "" }, // Telegram ID delete karega
            isTelegramJoined: false     // Status wapas false karega
        }, { new: true });

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({ success: true, message: "Telegram account unlinked successfully." });
    } catch (error) {
        console.error("Admin Reset Telegram Error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

// 2. Manual Verify User (Bypass Telegram)
router.put('/user/:userId/manual-verify', verifyAdmin, async (req, res) => {
    try {
        const { userId } = req.params; // Database ka _id
        
        const updatedUser = await User.findByIdAndUpdate(userId, {
            isTelegramJoined: true,
            telegramId: `ADMIN_VERIFIED_${Date.now()}` // Fake ID taaki system error na de
        }, { new: true });

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({ success: true, message: "User manually verified by Admin." });
    } catch (error) {
        console.error("Admin Manual Verify Error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

// GET /api/admin/deposits
// Fetch all deposits for admin view
// GET /api/admin/deposits
// Fetch all deposits (System + Manual) for admin view
router.get('/deposits', verifyAdmin, async (req, res) => {
  try {
    // 1. Pehle Deposit collection se system deposits laao
    const systemDeposits = await Deposit.find().sort({ createdAt: -1 }).lean();
    
    // 2. Phir Transaction collection se manual deposits laao (Agar wo Deposit collection me nahi hain)
    const manualTxns = await Transaction.find({ 
      type: 'deposit', 
      source: 'manual' 
    }).sort({ createdAt: -1 }).lean();

    // Dono ko mix kar do (par dhyaan rahe ID duplicate na ho)
    const allDeposits = [...systemDeposits];
    
    manualTxns.forEach(tx => {
       // Agar same txnHash wala record pehle se array me nahi hai toh hi daalo
       const exists = allDeposits.some(d => d.txnHash === tx.txnHash);
       if(!exists){
           allDeposits.push({
               _id: tx._id,
               userId: tx.userId,
               amount: tx.amount,
               txnHash: tx.txnHash || `MANUAL-${tx._id.toString().substring(0,8)}`,
               status: tx.status || 'approved',
               createdAt: tx.createdAt || tx.date
           });
       }
    });

    // 3. Naye mix array ko date ke hisaab se sort karo
    allDeposits.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    // 4. Sabke naam fetch karo
    const userIds = [...new Set(allDeposits.map(dep => dep.userId))];
    const users = await User.find({ userId: { $in: userIds } }, 'userId name').lean();
    const userMap = Object.fromEntries(users.map(u => [u.userId, u.name]));

    // 5. Response me naam daal kar bhejo
    const enrichedDeposits = allDeposits.map(dep => ({
      ...dep,
      name: userMap[dep.userId] || 'Unknown User'
    }));

    res.json(enrichedDeposits);
  } catch (err) {
    console.error('Failed to fetch all deposits:', err);
    res.status(500).json({ message: 'Failed to fetch all deposits' });
  }
});

// PUT: Reverse any transaction by ID
// routes/admin.js
// routes/admin.js (ya jaha tu admin routes rakhta hai)
 

// -----------------------------
// ✅ Bulk Reverse Transactions
// -----------------------------
const { reverseTransactions } = require("../controllers/admin/reverseTransactions");
router.put("/transactions/reverse", verifyAdmin, reverseTransactions);


 




 




// Get all users
// ✅ Protected Route: Get all users (admin only)
// Backend Code (Node.js/Express)
router.get('/users', verifyAdmin, async (req, res) => {
  try {
    // 🔥 Frontend ki demand ke hisaab se sab fields add kar diye hain
    // Aur Sponsor Name nikalne ke liye Aggregation ($lookup) use kiya hai
    const users = await User.aggregate([
      {
        $lookup: {
          from: "users", // MongoDB me collection ka naam hamesha lowercase aur plural hota hai
          localField: "sponsorId",
          foreignField: "userId",
          as: "sponsorInfo"
        }
      },
      {
        // Sponsor details array me aati hai, usko object me badalne ke liye
        $unwind: {
          path: "$sponsorInfo",
          preserveNullAndEmptyArrays: true // Agar kisi ka sponsor nahi hai toh bhi wo ID hide nahi hogi
        }
      },
      {
        // 🎯 Sirf wahi data select karo jo frontend par chahiye (Performance ke liye)
        $project: {
          userId: 1,
          name: 1,
          sponsorId: 1,
          sponsorName: "$sponsorInfo.name", // 👈 Sponsor ka asli naam yahan se niklega
          mobile: 1,
          email: 1, 
          depositAddress: 1,
          walletAddress: 1,          // ✅ Withdrawal wallet address
          walletBalance: 1,
          topUpAmount: 1,
          globalTeamCount: 1,        // ✅ My Community
          todayGlobalTeamAdded: 1,   // ✅ Today Community
          createdAt: 1
        }
      },
      {
        $sort: { createdAt: -1 } // Sabse naye users sabse upar dikhenge
      }
    ]);

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});


// Get all users as global team with count and real userIds
router.get('/global-team', verifyAdmin, async (req, res) => {
  try {
    const users = await User.find({}, { userId: 1, _id: 0 }).lean();
    const userIds = users.map(u => u.userId);
    res.json({
      totalGlobalTeam: userIds.length,
      userIds: userIds
    });
  } catch (err) {
    console.error('Error fetching global team:', err);
    res.status(500).json({ message: 'Failed to fetch global team' });
  }
});






// 🚀 NAYA: FAST TRACK ADD-ON OFFER PROGRESS TRACKER API
// ==========================================
// 🚀 FAST TRACK PROGRESS (100x SUPER FAST OPTIMIZED)
// ==========================================
// router.get('/fast-track-progress', verifyAdmin, async (req, res) => {
//     try {
//         const NEW_OFFER_START = new Date("2026-06-14T00:00:00+05:30");
//         // 👇 YAHAN BHI 6 JULY CUTOFF ADD KIYA 👇
//         const NEW_OFFER_END = new Date("2026-07-06T23:59:59+05:30"); 
//         const now = new Date();

//         // 1. 🔥 Ek hi baar saara zaroori data uthao 
//         // 🛑 LEADERS KO LIST SE GAYAB KAR DIYA (role: { $ne: 'leader' })
//         const allUsers = await User.find({ 
//             isToppedUp: true,
//             role: { $ne: 'leader' } 
//         })
//         .select('userId name topUpDate sponsorId role')
//         .lean();

//         // 2. RAM (Memory) me ek Map banayenge fast calculation ke liye
//         const userMap = {};
//         for (let user of allUsers) {
//             if (!user.topUpDate) continue;
            
//             const topUpDate = new Date(user.topUpDate);
//             // Sponsor ko apne top-up se 144 ghante milte hain
//             const hourDeadline = new Date(topUpDate.getTime() + (144 * 60 * 60 * 1000));
            
//             // 🔥 SMART CUTOFF: Ya toh 144 ghante, ya 6 July raat 12 baje (Jo bhi pehle aaye)
//             const finalCutoff = new Date(Math.min(hourDeadline.getTime(), NEW_OFFER_END.getTime()));
            
//             userMap[user.userId] = {
//                 userId: user.userId,
//                 name: user.name,
//                 topUpDate: user.topUpDate,
//                 deadline: finalCutoff, // Ab list is cutoff ke hisaab se chalegi
//                 directs: 0
//             };
//         }

//         // 3. 🔥 In-Memory Directs Calculation (Database par no load)
//         for (let directUser of allUsers) {
//             if (directUser.sponsorId && userMap[directUser.sponsorId] && directUser.topUpDate) {
//                 const sponsor = userMap[directUser.sponsorId];
//                 const directTopUpDate = new Date(directUser.topUpDate);

//                 // Agar direct 14 June ke baad aaya hai aur sponsor ki Final Cutoff ke andar hai
//                 if (directTopUpDate >= NEW_OFFER_START && directTopUpDate <= sponsor.deadline) {
//                     sponsor.directs += 1;
//                 }
//             }
//         }

//         // 4. Sirf unko filter karenge jinke > 0 directs hain
//         let progressList = [];
//         for (let key in userMap) {
//             const sponsor = userMap[key];
//             if (sponsor.directs >= 1) {
//                 let status = 'In Progress';
                
//                 if (sponsor.directs >= 6) {
//                     status = 'Achieved';
//                 } 
//                 // Agar aaj ki date cutoff ko cross kar chuki hai, toh sidha Failed
//                 else if (now > sponsor.deadline) {
//                     status = 'Failed / Closed';
//                 }

//                 sponsor.status = status;
//                 progressList.push(sponsor);
//             }
//         }

//         // 5. Sabse zyada directs wale top par
//         progressList.sort((a, b) => b.directs - a.directs);
        
//         res.json({ success: true, data: progressList });
//     } catch (error) {
//         console.error("Fast Track Progress Error:", error);
//         res.status(500).json({ success: false, message: "Server Error" });
//     }
// });

router.get('/fast-track-progress', verifyAdmin, async (req, res) => {
    try {
        // 🔥 TIME CONFIGURATIONS (SYNCED WITH CRON)
        const PHASE1_START = new Date("2026-06-14T00:00:00+05:30");
        const PHASE1_END = new Date("2026-07-06T23:59:59+05:30"); 
        const PHASE2_START = new Date("2026-07-11T00:00:00+05:30"); // 👇 NAYA PHASE 2 👇
        
        const now = new Date();

        // 1. 🔥 Ek hi baar saara zaroori data uthao 
        // 🛑 LEADERS KO LIST SE GAYAB KAR DIYA (role: { $ne: 'leader' })
        const allUsers = await User.find({ 
            isToppedUp: true,
            role: { $ne: 'leader' } 
        })
        .select('userId name topUpDate sponsorId role')
        .lean();

        // 2. RAM (Memory) me ek Map banayenge fast calculation ke liye
        const userMap = {};
        for (let user of allUsers) {
            if (!user.topUpDate) continue;
            
            const topUpDate = new Date(user.topUpDate);
            
            // Sponsor ko apne top-up se 144 ghante milte hain
            const hourDeadline = new Date(topUpDate.getTime() + (144 * 60 * 60 * 1000));
            
            let finalCutoff;
            let directStartTime;
            let phase = 0;

            // 🔹 PHASE 1 LOGIC (14 June - 6 July)
            if (topUpDate >= PHASE1_START && topUpDate <= PHASE1_END) {
                phase = 1;
                // SMART CUTOFF: Ya toh 144 ghante, ya 6 July raat 12 baje (Jo bhi pehle aaye)
                finalCutoff = new Date(Math.min(hourDeadline.getTime(), PHASE1_END.getTime()));
                directStartTime = PHASE1_START;
            } 
            // 🔹 PHASE 2 LOGIC (11 July Se)
            else if (topUpDate >= PHASE2_START) {
                phase = 2;
                // Phase 2 me seedha 144 ghante milenge
                finalCutoff = hourDeadline;
                directStartTime = PHASE2_START;
            } 
            // 🔹 BLACKOUT ZONE YA OLD OFFER: Progress me nahi dikhayenge
            else {
                continue; 
            }
            
            userMap[user.userId] = {
                userId: user.userId,
                name: user.name,
                topUpDate: user.topUpDate,
                deadline: finalCutoff,
                directStartTime: directStartTime,
                phase: phase,
                directs: 0
            };
        }

        // 3. 🔥 In-Memory Directs Calculation (Database par no load)
        for (let directUser of allUsers) {
            if (directUser.sponsorId && userMap[directUser.sponsorId] && directUser.topUpDate) {
                const sponsor = userMap[directUser.sponsorId];
                const directTopUpDate = new Date(directUser.topUpDate);

                // Check: Direct user sponsor ki start time ke baad aur cutoff se pehle aaya ho
                if (directTopUpDate >= sponsor.directStartTime && directTopUpDate <= sponsor.deadline) {
                    sponsor.directs += 1;
                }
            }
        }

        // 4. Sirf unko filter karenge jinke > 0 directs hain
        let progressList = [];
        for (let key in userMap) {
            const sponsor = userMap[key];
            if (sponsor.directs >= 1) {
                let status = 'In Progress';
                
                if (sponsor.directs >= 6) {
                    status = 'Achieved';
                } 
                // Agar aaj ki date cutoff ko cross kar chuki hai, toh sidha Failed
                else if (now > sponsor.deadline) {
                    status = 'Failed / Closed';
                }

                sponsor.status = status;
                progressList.push(sponsor);
            }
        }

        // 5. Sabse zyada directs wale top par
        progressList.sort((a, b) => b.directs - a.directs);
        
        res.json({ success: true, data: progressList });
    } catch (error) {
        console.error("Fast Track Progress Error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});


// POST /auth/register (Admin adds a new user)
 



 

// ✅ Get all blocked users
router.get("/blocked-users", async (req, res) => {
  try {
    const users = await User.find({ isBlocked: true }).sort({ createdAt: -1 });
    // add blockedAt timestamp if you track it
    const formatted = users.map((u) => ({
      _id: u._id,
      userId: u.userId,
      name: u.name,
      email: u.email,
      status: u.isBlocked ? "Blocked" : "Active",
      blockedAt: u.updatedAt, // assuming last update was block time
    }));
    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Unblock a user
// ✅ SECURE: Unblock a user
router.put("/unblock-user/:userId", verifyAdmin, async (req, res) => {
  try {
    // 🔥 FIX: String() lagaya for NoSQL Injection protection
    const user = await User.findOne({ userId: String(req.params.userId) });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isBlocked = false;
    await user.save();
    res.json({ message: "✅ User unblocked successfully" });
  } catch (err) {
    console.error("Unblock User Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ SECURE: Block a user
router.put("/block-user/:userId", verifyAdmin, async (req, res) => {
  try {
    // 🔥 FIX: String() lagaya for NoSQL Injection protection
    const user = await User.findOne({ userId: String(req.params.userId) });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isBlocked = true;
    await user.save();
    res.json({ message: "🚫 User blocked successfully" });
  } catch (err) {
    console.error("Block User Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

 

// router.get('/topup-users', verifyAdmin, async (req, res) => {
//   try {
//     const topups = await Transaction.aggregate([
//       { 
//         $match: { 
//           type: { $in: ['topup', 'package_activation'] }, 
//           status: { $in: ['success', 'completed'] }
//         } 
//       },
//       {
//         $group: {
//           _id: {
//             userId: "$toUserId", // Jisko package mila
//             date: { $dateToString: { format: "%Y-%m-%d", date: { $ifNull: ["$date", "$createdAt"] } } }
//           },
//           latest: { $last: "$$ROOT" }
//         }
//       },
//       { $replaceRoot: { newRoot: "$latest" } },
//       { $sort: { date: -1 } }
//     ]);

//     // 🔥 FIX 1: Number() ki jagah String() use kiya gaya hai
//     const allUserIds = new Set();
//     topups.forEach(t => {
//         const receiver = t.toUserId || t.userId;
//         if (receiver) allUserIds.add(String(receiver)); 
//         if (t.fromUserId) allUserIds.add(String(t.fromUserId));
//     });

//     const users = await User.find(
//       { userId: { $in: Array.from(allUserIds) } }, 
//       { userId: 1, name: 1, mobile: 1 } 
//     ).lean();

//     // 🔥 FIX 2: Mapping me bhi String() use kiya hai
//     const userMap = {};
//     users.forEach(u => userMap[String(u.userId)] = u);

//     const packageMap = {
//       2: 'SAVING 1', 5: 'SAVING 2', 10: 'SAVING 3', 20: 'SAVING 4',
//       50: 'SAVING 5', 100: 'SAVING 6', 200: 'SAVING 7', 500: 'SAVING 8', 1000: 'SAVING 9'
//     };

//     const result = topups.map(tx => {
//       let amountStr = "0";
//       if (tx.amount !== undefined && tx.amount !== null) {
//           if (tx.amount.$numberDecimal) amountStr = tx.amount.$numberDecimal;
//           else amountStr = tx.amount.toString();
//       }
//       let amount = Number(amountStr) || 0;

//       const packageName = packageMap[amount] || `Custom`;
      
//       // 🔥 FIX 3: receiverId ko properly String banaya
//       const receiverId = String(tx.toUserId || tx.userId);

//       // 🔥 NAYA LOGIC: Kisne Top-Up kiya?
//       let topUpByName = "Self"; 
//       if (tx.fromUserId && String(tx.fromUserId) !== receiverId) {
//           const senderIdStr = String(tx.fromUserId);
//           const senderName = userMap[senderIdStr]?.name || 'Unknown';
//           topUpByName = `${senderName} (#${senderIdStr})`; 
//       } else if (tx.source === 'admin' || tx.source === 'system') {
//           topUpByName = "System / Admin";
//       }

//       return {
//         _id: tx._id,
//         userId: receiverId,
//         // 🔥 FIX 4: userMap se data proper String key pass karke nikala
//         name: userMap[receiverId]?.name || 'Unknown',
//         mobile: userMap[receiverId]?.mobile || 'N/A', 
//         topUpAmount: amount,
//         packageName: packageName,
//         topUpBy: topUpByName, 
//         topUpDate: tx.date || tx.createdAt
//       };
//     });

//     res.json(result);
//   } catch (err) {
//     console.error('Error in /topup-users:', err);
//     res.status(500).json({ error: 'Failed to fetch top-up users' });
//   }
// });



router.get('/topup-users', verifyAdmin, async (req, res) => {
  try {
    const topups = await Transaction.aggregate([
      {
        $match: {
          type: {
            $in: [
              'topup',
              'package_activation',
              'leader_direct_activation'
            ]
          },
          status: {
            $in: ['success', 'completed']
          }
        }
      },

      // Latest transaction first
      {
        $sort: {
          date: -1,
          createdAt: -1
        }
      },

      // One latest activation per member per day
      {
        $group: {
          _id: {
            userId: {
              $ifNull: ['$toUserId', '$userId']
            },
            date: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: {
                  $ifNull: ['$date', '$createdAt']
                }
              }
            }
          },
          latest: {
            $first: '$$ROOT'
          }
        }
      },

      {
        $replaceRoot: {
          newRoot: '$latest'
        }
      },

      {
        $sort: {
          date: -1,
          createdAt: -1
        }
      }
    ]);

    // Collect receiver and sender IDs
    const allUserIds = new Set();

    topups.forEach(tx => {
      const receiverId = tx.toUserId || tx.userId;

      if (receiverId != null) {
        allUserIds.add(String(receiverId).trim());
      }

      if (tx.fromUserId != null) {
        allUserIds.add(String(tx.fromUserId).trim());
      }
    });

    // Fetch complete user details
    const users = await User.find(
      {
        userId: {
          $in: Array.from(allUserIds)
        }
      },
      {
        userId: 1,
        name: 1,
        mobile: 1,
        email: 1,
        role: 1,
        sponsorId: 1
      }
    ).lean();

    // String-based User ID mapping
    const userMap = {};

    users.forEach(user => {
      const id = String(user.userId || '').trim();

      if (id) {
        userMap[id] = user;
      }
    });

    // Package names
    const packageMap = {
      2: 'SAVING 1',
      5: 'SAVING 2',
      10: 'SAVING 3',
      20: 'SAVING 4',
      31: 'INVESTMENT PACKAGE',
      50: 'SAVING 5',
      100: 'SAVING 6',
      200: 'SAVING 7',
      500: 'SAVING 8',
      1000: 'SAVING 9'
    };

    const result = topups.map(tx => {
      // Activated member
      const receiverId = String(
        tx.toUserId || tx.userId || ''
      ).trim();

      // Person who performed activation
      const senderId = tx.fromUserId != null
        ? String(tx.fromUserId).trim()
        : '';

      const receiver = userMap[receiverId] || null;
      const sender = senderId
        ? userMap[senderId] || null
        : null;

      // Convert transaction amount safely
      let amount = 0;

      if (tx.amount != null) {
        amount = Number(
          tx.amount?.$numberDecimal ??
          tx.amount.toString()
        ) || 0;
      }

      const packageName =
        packageMap[amount] || 'Custom Package';

      // Identify who activated the package
      let topUpBy = 'Self';
      let topUpByRole = 'Self';

      if (
        tx.source === 'admin' ||
        tx.source === 'system'
      ) {
        topUpBy = 'System / Admin';
        topUpByRole = 'Admin/System';

      } else if (
        senderId &&
        senderId !== receiverId
      ) {
        const senderRole = String(
          sender?.role || ''
        ).toLowerCase();

        if (
          senderRole === 'leader' ||
          tx.type === 'leader_direct_activation'
        ) {
          topUpBy = `Leader: ${sender?.name || 'Unknown'} (#${senderId})`;
          topUpByRole = 'Leader';

        } else if (sender) {
          topUpBy = `${sender.name || 'Unknown'} (#${senderId})`;
          topUpByRole = sender.role || 'User';

        } else {
          topUpBy = `Unknown (#${senderId})`;
          topUpByRole = 'Unknown';
        }
      }

      return {
        _id: tx._id,

        // Activated member information
        userId: receiverId,
        name: receiver?.name || 'Unknown',
        mobile: receiver?.mobile || 'N/A',
        email: receiver?.email || 'N/A',
        sponsorId: receiver?.sponsorId || null,

        // Package information
        topUpAmount: amount,
        packageName,

        // Activation performed by
        topUpBy,
        topUpById: senderId || null,
        topUpByName: sender?.name || (
          topUpByRole === 'Admin/System'
            ? 'Admin / System'
            : 'Self'
        ),
        topUpByRole,

        // Transaction information
        transactionType: tx.type || 'N/A',
        source: tx.source || 'N/A',
        description: tx.description || 'N/A',
        transactionStatus: tx.status || 'N/A',

        topUpDate: tx.date || tx.createdAt || null
      };
    });

    return res.json(result);

  } catch (err) {
    console.error('Error in /topup-users:', err);

    return res.status(500).json({
      error: 'Failed to fetch top-up users'
    });
  }
});

router.get('/highest-active-packages', verifyAdmin, async (req, res) => {
  try {
    const currentDate = new Date();

    // 1. Last 25 Days ke sabhi ACTIVE packages fetch karo (jinka endDate aaj se aage hai)
    const activePackages = await PackageActivation.find({
      endDate: { $gt: currentDate },
      status: 'active'
    }).sort({ packageAmount: -1, endDate: -1 }).lean();

    const highestPackageMap = new Map();
    const allUserIds = new Set();

    // 2. Har User ka HIGHEST active package filter karne ka logic
    activePackages.forEach(pkg => {
      const receiverId = String(pkg.userId || pkg.memberId);
      if (!receiverId) return;

      allUserIds.add(receiverId);
      if (pkg.purchasedBy) allUserIds.add(String(pkg.purchasedBy));

      if (!highestPackageMap.has(receiverId)) {
        highestPackageMap.set(receiverId, pkg);
      } else {
        const existingPkg = highestPackageMap.get(receiverId);
        
        // Check 1: Agar current package ka amount bada hai
        if (pkg.packageAmount > existingPkg.packageAmount) {
          highestPackageMap.set(receiverId, pkg);
        } 
        // Check 2: Agar package amount SAME hai, toh sabse lambi validity (latest endDate) wala rakho
        else if (pkg.packageAmount === existingPkg.packageAmount) {
          if (new Date(pkg.endDate) > new Date(existingPkg.endDate)) {
            highestPackageMap.set(receiverId, pkg);
          }
        }
      }
    });

    // 3. User Details Fetch (String IDs se fix karke)
    const users = await User.find(
      { userId: { $in: Array.from(allUserIds) } }, 
      { userId: 1, name: 1, mobile: 1 } 
    ).lean();

    const userMap = {};
    users.forEach(u => {
      if (u.userId) userMap[String(u.userId)] = u;
    });

    const packageMap = {
      2: 'SAVING 1', 5: 'SAVING 2', 10: 'SAVING 3', 20: 'SAVING 4',
      50: 'SAVING 5', 100: 'SAVING 6', 200: 'SAVING 7', 500: 'SAVING 8', 1000: 'SAVING 9'
    };

    // 4. Final Response Array construct karna
    const result = Array.from(highestPackageMap.values()).map(pkg => {
      const receiverId = String(pkg.userId || pkg.memberId);
      
      let amountStr = "0";
      if (pkg.packageAmount !== undefined && pkg.packageAmount !== null) {
        if (pkg.packageAmount.$numberDecimal) amountStr = pkg.packageAmount.$numberDecimal;
        else amountStr = pkg.packageAmount.toString();
      }
      const amount = Number(amountStr) || 0;
      const packageName = packageMap[amount] || `Custom ($${amount})`;

      // TopUp / Purchased By Logic
      let topUpByName = "Self"; 
      if (pkg.purchasedBy && String(pkg.purchasedBy) !== receiverId) {
        const senderIdStr = String(pkg.purchasedBy);
        const senderName = userMap[senderIdStr]?.name || 'Unknown';
        topUpByName = `${senderName} (#${senderIdStr})`; 
      } else if (pkg.source === 'admin' || pkg.source === 'system') {
        topUpByName = "System / Admin";
      }

      return {
        _id: pkg._id,
        userId: receiverId,
        name: userMap[receiverId]?.name || 'Unknown',
        mobile: userMap[receiverId]?.mobile || 'N/A', 
        topUpAmount: amount,
        highestPackageAmount: amount,
        packageName: packageName,
        topUpBy: topUpByName, 
        purchasedBy: pkg.purchasedBy || receiverId,
        startDate: pkg.startDate,
        endDate: pkg.endDate,
        daysCompleted: pkg.daysCompleted || 0,
        totalDays: pkg.totalDays || 25,
        status: pkg.status || 'active'
      };
    });

    // Highest package amount ke hisaab se descending order me sort karo
    result.sort((a, b) => b.highestPackageAmount - a.highestPackageAmount);

    res.json(result);
  } catch (err) {
    console.error('Error in /highest-active-packages:', err);
    res.status(500).json({ error: 'Failed to fetch highest active packages' });
  }
});


// NAYA ROUTE: Auto Compound Users List
 
 const AutoCompoundV2 = require('../models/AutoCompoundV2');


 

// ======================================
// AUTO COMPOUND V2 - ADMIN USERS REPORT
// ======================================

router.get('/auto-compound-users', verifyAdmin, async (req, res) => {
  try {
    // Fetch all Auto Compound V2 packages
    const packages = await AutoCompoundV2.find({})
      .sort({ createdAt: -1 })
      .lean();

    // Collect all member and purchaser IDs
    const allUserIds = new Set();

    packages.forEach(pkg => {
      const receiverId = pkg.memberId || pkg.userId;

      if (receiverId) {
        allUserIds.add(String(receiverId));
      }

      if (
        pkg.purchasedBy &&
        pkg.purchasedBy !== 'SYSTEM_AUTO_COMPOUND'
      ) {
        allUserIds.add(String(pkg.purchasedBy));
      }
    });

    // Fetch user details
    const users = allUserIds.size
      ? await User.find(
          {
            userId: {
              $in: Array.from(allUserIds)
            }
          },
          {
            userId: 1,
            name: 1,
            mobile: 1
          }
        ).lean()
      : [];

    // Create user lookup map
    const userMap = {};

    users.forEach(user => {
      userMap[String(user.userId)] = user;
    });

    // Prepare admin report
    const result = packages.map(pkg => {
      const receiverId = String(
        pkg.memberId || pkg.userId || ''
      );

      const purchaserId = String(
        pkg.purchasedBy || ''
      );

      // Identify who activated the package
      let topUpBy = 'Self';

      if (purchaserId === 'SYSTEM_AUTO_COMPOUND') {
        topUpBy = 'System';
      } else if (
        purchaserId &&
        purchaserId !== receiverId
      ) {
        const sender = userMap[purchaserId];

        topUpBy = `${sender?.name || 'Unknown'} (#${purchaserId})`;
      }

      const member = userMap[receiverId];

      const selectedDays = Number(pkg.selectedDays || 0);
      const daysCompleted = Number(pkg.daysCompleted || 0);

      const distributionDays = Number(
        pkg.distributionDays || 0
      );

      const distributionDaysCompleted = Number(
        pkg.distributionDaysCompleted || 0
      );

      return {
        _id: String(pkg._id),
        packageId: String(pkg._id),

        // Member information
        userId: receiverId,
        name: member?.name || 'Unknown',
        mobile: member?.mobile || 'N/A',

        // Activation information
        purchasedBy: purchaserId,
        topUpBy,

        // Package details
        amount: Number(pkg.packageAmount || 0),
        duration: selectedDays,
        selectedDays,

        // Main cycle progress
        daysCompleted,
        daysRemaining: Math.max(
          0,
          selectedDays - daysCompleted
        ),

        // Balance details
        currentBalance: Number(pkg.currentBalance || 0),
        originalAmountSeparated: Number(
          pkg.originalAmountSeparated || 0
        ),
        remainingAmount: Number(
          pkg.remainingAmount || 0
        ),
        dailyInstallment: Number(
          pkg.dailyInstallment || 0
        ),

        // Distribution progress
        distributionDays,
        distributionDaysCompleted,
        distributionDaysRemaining: Math.max(
          0,
          distributionDays - distributionDaysCompleted
        ),

        // Package status
        status: String(
          pkg.status || 'unknown'
        ).toLowerCase(),

        // Dates
        startDate: pkg.startDate || null,
        endDate: pkg.endDate || null,
        date: pkg.createdAt || pkg.startDate || null
      };
    });

    // Success response
    return res.json({
      success: true,
      total: result.length,
      data: result
    });

  } catch (err) {
    console.error(
      'Error in /auto-compound-users:',
      err
    );

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch Auto Compound V2 users'
    });
  }
});


 
router.get('/income-reports', verifyAdmin, async (req, res) => {
    try {
        const { date } = req.query; 

        // 1. Fetching All Users Wallet Balances
        const users = await User.find({}, {
            userId: 1, name: 1,
            directIncome: 1, totalDirectIncome: 1,
            levelIncome: 1, totalLevelIncome: 1,
            roiIncome: 1, totalRoiIncome: 1,
            autoCompoundIncome: 1, totalAutoCompoundIncome: 1,
            totalRewardIncome: 1, totalFastTrackIncome: 1
        }).lean();

        const parseNum = (val) => {
            if (!val) return 0;
            if (val.$numberDecimal) return parseFloat(val.$numberDecimal);
            return parseFloat(val) || 0;
        };

        let lifeDirect = 0, lifeLevel = 0, lifeRoi = 0, lifeCompound = 0;
        
        const formattedUsers = users.map(u => {
            // Lifetime System Calculations
            const td = parseNum(u.totalDirectIncome);
            const tl = parseNum(u.totalLevelIncome);
            const tr = parseNum(u.totalRoiIncome);
            const tc = parseNum(u.totalAutoCompoundIncome);
            
            lifeDirect += td;
            lifeLevel += tl;
            lifeRoi += tr;
            lifeCompound += tc;

            // 🔥 DYNAMIC TOTAL EARNINGS CALCULATION (Fix for $0.00 issue)
            const calculatedTotalEarned = td + tl + tr + tc + parseNum(u.totalRewardIncome) + parseNum(u.totalFastTrackIncome);

            return {
                userId: u.userId,
                name: u.name,
                directIncome: parseNum(u.directIncome),
                levelIncome: parseNum(u.levelIncome),
                roiIncome: parseNum(u.roiIncome),
                compoundIncome: parseNum(u.autoCompoundIncome),
                totalEarned: calculatedTotalEarned // Ab exact sum aayega!
            };
        });

        // 2. Fetching Daily Stats for Selected Date
        let targetDate = new Date();
        if (date) targetDate = new Date(date);
        
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);

        // 🔥 MATCHING EXACT CRON TRANSACTION TYPES
        const dailyTxns = await Transaction.aggregate([
            { 
                $match: { 
                    date: { $gte: startOfDay, $lte: endOfDay }, 
                    type: { $in: ['direct_income', 'level_income', 'daily_level_income', 'daily_roi', 'roi_income', 'compound_release'] },
                    status: 'success'
                } 
            },
            { $group: { _id: "$type", totalAmount: { $sum: "$amount" } } }
        ]);

        let todayDirect = 0, todayLevel = 0, todayRoi = 0, todayCompound = 0;
        dailyTxns.forEach(tx => {
            const amt = parseNum(tx.totalAmount);
            if (tx._id === 'direct_income') todayDirect += amt;
            // Cron ki 'daily_level_income' aur normal 'level_income' dono count honge
            if (tx._id === 'level_income' || tx._id === 'daily_level_income') todayLevel += amt;
            // Cron ki 'daily_roi' count hogi
            if (tx._id === 'daily_roi' || tx._id === 'roi_income') todayRoi += amt;
            if (tx._id === 'compound_release') todayCompound += amt;
        });

        res.json({
            success: true,
            today: { direct: todayDirect, level: todayLevel, roi: todayRoi, compound: todayCompound },
            lifetime: { direct: lifeDirect, level: lifeLevel, roi: lifeRoi, compound: lifeCompound },
            users: formattedUsers
        });

    } catch (err) {
        console.error("Income Report Error:", err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});






 const REWARD_MILESTONES = [
  { target: 50, strongLeg: 25, otherLegs: 25, reward: 30, title: "Target 1 (50 Points)" },
  { target: 250, strongLeg: 125, otherLegs: 125, reward: 100, title: "Target 2 (250 Points)" },
  { target: 750, strongLeg: 375, otherLegs: 375, reward: 200, title: "Target 3 (750 Points)" },
  { target: 1750, strongLeg: 875, otherLegs: 875, reward: 300, title: "Target 4 (1750 Points)" },
  { target: 3750, strongLeg: 1875, otherLegs: 1875, reward: 500, title: "Target 5 (3750 Points)" },
  { target: 6750, strongLeg: 3375, otherLegs: 3375, reward: 1000, title: "Target 6 (6750 Points)" },
  { target: 11750, strongLeg: 5875, otherLegs: 5875, reward: 1500, title: "Target 7 (11750 Points)" },
 ];

// 🔥 Helper Function: Ab ID ke sath Name bhi return karega + Breakaway
const getMonthlyLegStatsForAdmin = async (sponsorId, startOfMonth, endOfMonth) => {
    // 💡 Name aur 'role' field ko bhi fetch kar rahe hain
    const directs = await User.find({ sponsorId: sponsorId }, 'userId name isToppedUp topUpDate role');
    
    let legsData = [];

    for (let direct of directs) {
        let currentLegUsers = []; 
        
        // 🛑 FIX: Direct user ka apna top-up count hata diya gaya hai.
        let queue = [direct];
        while (queue.length > 0) {
            const currentNode = queue.shift();
            
            // 🔥 ABSOLUTE BREAKAWAY WALL 🔥
            // Agar yeh node Leader hai, toh iske aage ki downline queue mein nahi jayegi
            if (currentNode.role === 'leader') {
                continue; 
            }

            const downlines = await User.find({ sponsorId: currentNode.userId }, 'userId name isToppedUp topUpDate role');
            
            for (let d of downlines) {
                if (d.isToppedUp && d.topUpDate >= startOfMonth && d.topUpDate <= endOfMonth) {
                    currentLegUsers.push({ userId: d.userId, name: d.name }); 
                }
                queue.push(d); // Push full object to check 'role' in next loop
            }
        }
        
        legsData.push({ size: currentLegUsers.length, usersList: currentLegUsers });
    }

    // Sort by largest leg first
    legsData.sort((a, b) => b.size - a.size);

    let strongLegCount = 0;
    let strongLegUsers = [];
    let otherLegsCount = 0;
    let otherLegUsers = [];

    if (legsData.length > 0) {
        strongLegCount = legsData[0].size;
        strongLegUsers = legsData[0].usersList; 
    }

    if (legsData.length > 1) {
        for (let i = 1; i < legsData.length; i++) {
            otherLegsCount += legsData[i].size;
            otherLegUsers = otherLegUsers.concat(legsData[i].usersList); 
        }
    }

    return { 
        strongLeg: strongLegCount, 
        otherLegs: otherLegsCount, 
        totalTeam: strongLegCount + otherLegsCount,
        strongLegList: strongLegUsers,
        otherLegList: otherLegUsers  
    };
};
 

 
router.get('/monthly-salary-admin-report', verifyAdmin, async (req, res) => {
    try {
        // 1. Saare users utha lo
        const allUsers = await User.find({}, 'userId name sponsorId isToppedUp topUpAmount topUpDate isSalaryQualified salaryQualifiedDate salaryMonthsPaid').lean();

        // 2. RAM MEIN NETWORK TREE
        const userMap = new Map();
        const directMap = new Map(); 

        for (let u of allUsers) {
            const uidStr = String(u.userId); // Fix: String ID taaki proper match ho
            userMap.set(uidStr, u);
            if (u.sponsorId) {
                const spIdStr = String(u.sponsorId);
                if (!directMap.has(spIdStr)) {
                    directMap.set(spIdStr, []);
                }
                directMap.get(spIdStr).push(uidStr);
            }
        }

        // ==========================================
        // 🔥 LAST CLAIM DATE NIKALNA (Fix for String IDs)
        // ==========================================
        const allSalaryClaims = await Transaction.find({ type: 'salary_claim' }).select('userId date').lean();
        const lastClaimMap = new Map();

        for (let claim of allSalaryClaims) {
            const claimDate = new Date(claim.date);
            const uidStr = String(claim.userId);
            
            // Sirf last claim ki date save karenge
            if (!lastClaimMap.has(uidStr) || claimDate > new Date(lastClaimMap.get(uidStr))) {
                lastClaimMap.set(uidStr, claim.date);
            }
        }
        // ==========================================

        const tenDaysMs = 10 * 24 * 60 * 60 * 1000;
        const currentTime = Date.now();
        let reportData = [];

        // 3. REPORT GENERATION
        for (let user of allUsers) {
            if (!user.isToppedUp || (user.topUpAmount || 0) < 50) continue;

            let isExpired = false;
            let timeLeftMs = 0;
            let deadline = null;
            
            // Yahan hum calculate karenge ki team me aakhri package kab laga
            let latestContributoryTime = user.topUpDate ? new Date(user.topUpDate).getTime() : 0;

            if (user.topUpDate) {
                deadline = new Date(user.topUpDate).getTime() + tenDaysMs;
                timeLeftMs = deadline - currentTime;
                if (timeLeftMs < 0) isExpired = true;
            } else {
                isExpired = true;
            }

            let qualifiedL1Count = 0;
            let l1UsersList = [];
            let qualifiedL2Count = 0;
            let l2UsersList = [];

            if (deadline) {
                const directs = directMap.get(String(user.userId)) || [];
                
                // L1 Loop
                for (let dId of directs) {
                    const child = userMap.get(dId);
                    if (child && child.isToppedUp && (child.topUpAmount || 0) >= 50 && child.topUpDate && new Date(child.topUpDate).getTime() <= deadline) {
                        qualifiedL1Count++;
                        l1UsersList.push({ userId: child.userId, name: child.name });
                        
                        // Sabse latest topup date pakdo
                        let childTime = new Date(child.topUpDate).getTime();
                        if(childTime > latestContributoryTime) latestContributoryTime = childTime;
                    }
                    
                    // L2 Loop
                    const subDirects = directMap.get(dId) || [];
                    for (let subId of subDirects) {
                        const subChild = userMap.get(subId);
                        if (subChild && subChild.isToppedUp && (subChild.topUpAmount || 0) >= 50 && subChild.topUpDate && new Date(subChild.topUpDate).getTime() <= deadline) {
                            qualifiedL2Count++;
                            l2UsersList.push({ userId: subChild.userId, name: subChild.name });
                            
                            // Sabse latest topup date pakdo
                            let subChildTime = new Date(subChild.topUpDate).getTime();
                            if(subChildTime > latestContributoryTime) latestContributoryTime = subChildTime;
                        }
                    }
                }
            }

            let status = "pending";
            if (user.isSalaryQualified) {
                status = "qualified"; 
            } else if (qualifiedL1Count >= 3 && qualifiedL2Count >= 6) {
                status = "qualified"; 
            } else if (isExpired) {
                status = "failed"; 
            }

            // ==========================================
            // 🔥 REAL ACHIEVED DATE LOGIC
            // ==========================================
            let finalAchievedDate = user.salaryQualifiedDate || null;
            
            // Agar DB me date nahi hai aur user qualified hai, 
            // toh team ke aakhri topup date ko uski "Achieved Date" manenge!
            if (!finalAchievedDate && status === "qualified" && latestContributoryTime > 0) {
                finalAchievedDate = new Date(latestContributoryTime);
            }

            // Report mein data daalo
            reportData.push({
                userId: user.userId,
                name: user.name || "User",
                topUpAmount: user.topUpAmount,
                topUpDate: user.topUpDate,
                l1Count: qualifiedL1Count,
                l2Count: qualifiedL2Count,
                l1List: l1UsersList, 
                l2List: l2UsersList, 
                status: status,
                salaryMonthsPaid: user.salaryMonthsPaid || 0,
                timeLeftDays: timeLeftMs > 0 ? (timeLeftMs / (1000 * 60 * 60 * 24)).toFixed(1) : 0,
                
                // Last Claim wahi purana chalega jo database me save hai
                lastClaimDate: lastClaimMap.get(String(user.userId)) || null,
                achievedDate: finalAchievedDate 
            });
        }

        // Sorting Logic
        reportData.sort((a, b) => {
            if (a.status === 'qualified' && b.status !== 'qualified') return -1;
            if (a.status !== 'qualified' && b.status === 'qualified') return 1;
            return (b.l1Count + b.l2Count) - (a.l1Count + a.l2Count);
        });

        res.json({ success: true, data: reportData });

    } catch (error) {
        console.error("Admin Monthly Salary Progress Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});


 const PackageActivation = require('../models/PackageActivation');

 router.get('/monthly-salary-claims-report', verifyAdmin, async (req, res) => {
    try {
        // 1. Current Month Range & Claims
        const currentDate = new Date();
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const recentClaims = await Transaction.find({ type: 'salary_claim', date: { $gte: startOfMonth } }).lean();
        const claimedUserIds = new Set(recentClaims.map(t => t.userId));

        // 2. 25-Day Maintenance Packages (Claim Eligibility ke liye)
        const twentyFiveDaysAgo = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000);
        const recentPackages = await PackageActivation.find({
            packageAmount: { $gte: 50 },
            startDate: { $gte: twentyFiveDaysAgo }
        }).lean();
        const activeTopupUserIds = new Set(recentPackages.map(p => p.userId));

        // 3. Fetch All Users & Build RAM Tree
        const allUsers = await User.find({}, 'userId name sponsorId isToppedUp topUpAmount topUpDate isSalaryQualified unclaimedSalary salaryMonthsPaid').lean();
        
        const userMap = new Map();
        const directMap = new Map();

        for (let u of allUsers) {
            userMap.set(u.userId, u);
            if (u.sponsorId) {
                if (!directMap.has(u.sponsorId)) directMap.set(u.sponsorId, []);
                directMap.get(u.sponsorId).push(u.userId);
            }
        }

        const tenDaysMs = 10 * 24 * 60 * 60 * 1000;
        let reportData = [];

        // 4. 🔥 CORE LOGIC: Find Real Achievers & Check Claim Status
        for (let user of allUsers) {
            // Sirf wahi check honge jiska apna $50+ topup hai
            if (!user.isToppedUp || (user.topUpAmount || 0) < 50) continue;

            // --- STEP A: KYA YEH ASLI ACHIEVER HAI? (Purana 10-Day Logic) ---
            let isAchiever = false;
            
            if (user.isSalaryQualified) {
                isAchiever = true; // Database me paas hai
            } else {
                // Dynamically check 10-day rule (Taaki koi mismatch na ho)
                let deadline = user.topUpDate ? new Date(user.topUpDate).getTime() + tenDaysMs : null;
                if (deadline) {
                    let qL1 = 0, qL2 = 0;
                    const directs = directMap.get(user.userId) || [];
                    for (let dId of directs) {
                        const child = userMap.get(dId);
                        if (child && child.isToppedUp && (child.topUpAmount || 0) >= 50 && child.topUpDate && new Date(child.topUpDate).getTime() <= deadline) {
                            qL1++;
                        }
                        const subDirects = directMap.get(dId) || [];
                        for (let subId of subDirects) {
                            const subChild = userMap.get(subId);
                            if (subChild && subChild.isToppedUp && (subChild.topUpAmount || 0) >= 50 && subChild.topUpDate && new Date(subChild.topUpDate).getTime() <= deadline) {
                                qL2++;
                            }
                        }
                    }
                    if (qL1 >= 3 && qL2 >= 6) isAchiever = true;
                }
            }

            // Agar Achiever NAHI hai, toh isko list me mat dalo (Skip)
            if (!isAchiever) continue; 

            // --- STEP B: CHECK CLAIM MAINTENANCE (25-Day Rule) ---
            let claimStatus = "";
            let l1Active25 = 0;
            let l2Active25 = 0;

            // Achiever ki current 25-day ki team nikal lo
            const directs = directMap.get(user.userId) || [];
            for (let dId of directs) {
                if (activeTopupUserIds.has(dId)) l1Active25++;
                const subDirects = directMap.get(dId) || [];
                for (let subId of subDirects) {
                    if (activeTopupUserIds.has(subId)) l2Active25++;
                }
            }

            // Final Status check
            if (claimedUserIds.has(user.userId)) {
                claimStatus = "Claimed";
            } else if (user.unclaimedSalary >= 100) {
                if (user.salaryMonthsPaid >= 1) { // 2nd month onwards block check
                    if (l1Active25 >= 3 && l2Active25 >= 6) {
                        claimStatus = "Ready to Claim";
                    } else {
                        claimStatus = "Blocked (Team Inactive)";
                    }
                } else {
                    claimStatus = "Ready to Claim"; // 1st month walo ka hamesha ready
                }
            } else {
                claimStatus = "Waiting for Cron"; // Salary cron job se aani baaki hai
            }

            // Data push karo
            reportData.push({
                userId: user.userId,
                name: user.name || "User",
                unclaimedSalary: user.unclaimedSalary || 0,
                salaryMonthsPaid: user.salaryMonthsPaid || 0,
                l1Active: l1Active25,
                l2Active: l2Active25,
                status: claimStatus
            });
        }

        // Sorting: Jo claim karne ke liye ready hai ya blocked hai wo upar aaye
        reportData.sort((a, b) => {
            const rank = { "Ready to Claim": 1, "Blocked (Team Inactive)": 2, "Waiting for Cron": 3, "Claimed": 4 };
            return rank[a.status] - rank[b.status];
        });

        res.json({ success: true, data: reportData });

    } catch (error) {
        console.error("Admin Claims Report Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});









// Route: GET /api/admin/cron-salary-predictor
router.get('/cron-salary-predictor', verifyAdmin, async (req, res) => {
    try {
        const User = require('../models/User');
        const Transaction = require('../models/Transaction');

        // Qualified users jinki 6 mahine ki salary poori nahi hui hai
        const qualifiedUsers = await User.find({ 
            isSalaryQualified: true, 
            salaryMonthsPaid: { $lt: 6 } 
        }).lean();

        let upcomingQueue = [];
        let futureQueue = [];

        // Aaj ki date (Midnight par set ki hui)
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (const user of qualifiedUsers) {
            if (user.salaryMonthsPaid === 0) {
                // Case 1: Naya Achiever - Isko aaj raat instant salary milegi
                upcomingQueue.push({
                    userId: user.userId,
                    name: user.name,
                    monthsPaid: user.salaryMonthsPaid,
                    reason: "First Instant Salary",
                    dueDate: "Tonight (12:05 AM)"
                });
            } else {
                // Case 2: Purana Achiever - Check karo 1 mahina hua ya nahi
                const lastSalaryTxn = await Transaction.findOne({
                    userId: user.userId,
                    type: 'monthly_salary_generated'
                }).sort({ date: -1 });

                if (lastSalaryTxn) {
                    const lastDate = new Date(lastSalaryTxn.date);
                    const nextEligibleDate = new Date(lastDate);
                    nextEligibleDate.setMonth(nextEligibleDate.getMonth() + 1);
                    nextEligibleDate.setHours(0, 0, 0, 0);

                    const userData = {
                        userId: user.userId,
                        name: user.name,
                        monthsPaid: user.salaryMonthsPaid,
                        lastPaidOn: lastDate,
                        nextEligibleDate: nextEligibleDate
                    };

                    if (today.getTime() >= nextEligibleDate.getTime()) {
                        // 1 mahina pura ho gaya, aaj raat milegi
                        userData.reason = "1 Month Completed";
                        userData.dueDate = "Tonight (12:05 AM)";
                        upcomingQueue.push(userData);
                    } else {
                        // Abhi din baaki hain
                        futureQueue.push(userData);
                    }
                }
            }
        }

        // Pichle 48 ghante me cron ne kisko paisa diya (Recently Paid)
        const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
        const recentPayouts = await Transaction.aggregate([
            { $match: { type: 'monthly_salary_generated', date: { $gte: twoDaysAgo } } },
            { $sort: { date: -1 } },
            {
                $lookup: {
                    from: 'users', // Aapke DB me collection ka naam 'users' hona chahiye
                    localField: 'userId',
                    foreignField: 'userId',
                    as: 'userInfo'
                }
            },
            { $unwind: '$userInfo' },
            {
                $project: {
                    userId: 1,
                    amount: 1,
                    date: 1,
                    status: 1,
                    name: '$userInfo.name',
                    monthsPaid: '$userInfo.salaryMonthsPaid'
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                upcomingTonight: upcomingQueue,
                upcomingFuture: futureQueue,
                recentlyPaid: recentPayouts
            }
        });

    } catch (error) {
        console.error("Cron Predictor Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

 


router.get('/wallet-direct-stats', verifyAdmin, async (req, res) => {
    try {
        const { fromDate, toDate } = req.query;

        // 🔥 DATE FILTER LOGIC (IST Timezone Support)
        let dateFilter = {};
        if (fromDate || toDate) {
            dateFilter.date = {}; 
            if (fromDate) {
                dateFilter.date.$gte = new Date(`${fromDate}T00:00:00+05:30`);
            }
            if (toDate) {
                dateFilter.date.$lte = new Date(`${toDate}T23:59:59+05:30`);
            }
        }

        const amountToNumber = { 
            $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } 
        };

        const stats = await User.aggregate([
            {
                $project: {
                    userId: 1,
                    name: 1,
                    role: 1, 
                    walletBalance: { $ifNull: ["$walletBalance", 0] },
                    usdtBep20Balance: { $ifNull: ["$usdtBep20Balance", 0] }, // 🔥 13 July ke baad ka naya wallet
                }
            },
            {
                $lookup: {
                    from: "users", 
                    localField: "userId",
                    foreignField: "sponsorId",
                    pipeline: [
                        { $match: { isToppedUp: true } }, 
                        { $count: "paidDirects" }
                    ],
                    as: "directsData"
                }
            },
            {
                // 🔥 TRANSACTIONS BREAKDOWN CALCULATION 🔥
                $lookup: {
                    from: "transactions", 
                    let: { uid: "$userId" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $or: [
                                        { $eq: ["$userId", "$$uid"] },
                                        { $eq: ["$toUserId", "$$uid"] }
                                    ]
                                },
                                ...(dateFilter.date ? { date: dateFilter.date } : {})
                            }
                        },
                        {
                            $group: {
                                _id: null,
                                
                                p2pReceived: {
                                    $sum: {
                                        $cond: [
                                            { $or: [
                                                { $and: [
                                                    { $eq: ["$userId", "$$uid"] },
                                                    // 🔥 ADDED: usdt_bep20_transfer ko bhi P2P mein count karega
                                                    { $in: ["$type", ["p2p_receive", "p2p_transfer_receive", "transfer_receive", "credit"]] },
                                                    { $in: ["$source", ["p2p", "p2p_transfer", "usdt_bep20_transfer"]] }
                                                ]},
                                                { $and: [
                                                    { $eq: ["$toUserId", "$$uid"] },
                                                    { $in: ["$type", ["transfer", "p2p_transfer", "fund_transfer"]] }
                                                ]}
                                            ]},
                                            amountToNumber,
                                            0
                                        ]
                                    }
                                },
                                
                                totalDeposit: {
                                    $sum: {
                                        $cond: [
                                            { $and: [
                                                { $eq: ["$userId", "$$uid"] }, 
                                                { $in: ["$status", ["success", "approved", "completed"]] },
                                                { $in: ["$type", ["deposit", "add_fund", "fund_added"]] }
                                            ]},
                                            amountToNumber,
                                            0
                                        ]
                                    }
                                },
                                
                                fastTrackIncome: {
                                    $sum: {
                                        $cond: [
                                            { $and: [
                                                { $eq: ["$userId", "$$uid"] }, 
                                                { $in: ["$status", ["success", "approved", "completed"]] },
                                                { $in: ["$type", ["fast_track", "fast_track_income"]] }
                                            ]},
                                            amountToNumber,
                                            0
                                        ]
                                    }
                                },
                                
                                leaderBonus: {
                                    $sum: {
                                        $cond: [
                                            { $and: [
                                                { $eq: ["$userId", "$$uid"] }, 
                                                { $in: ["$status", ["success", "approved", "completed"]] },
                                                { $eq: ["$type", "credit_to_wallet"] },
                                                { $eq: ["$source", "instant_leader_bonus"] } 
                                            ]},
                                            amountToNumber,
                                            0
                                        ]
                                    }
                                },

                                creditToWallet: {
                                    $sum: {
                                        $cond: [
                                            { $and: [
                                                { $eq: ["$userId", "$$uid"] }, 
                                                { $in: ["$status", ["success", "approved", "completed"]] },
                                                { $or: [
                                                    { $and: [
                                                        { $eq: ["$type", "credit_to_wallet"] },
                                                        { $ne: ["$source", "instant_leader_bonus"] }, 
                                                        { $not: { $regexMatch: { input: { $ifNull: ["$source", ""] }, regex: /p2p/i } } }
                                                    ]},
                                                    { $and: [
                                                        { $eq: ["$type", "credit"] },
                                                        { $eq: ["$source", "system"] }
                                                    ]}
                                                ]}
                                            ]},
                                            amountToNumber,
                                            0
                                        ]
                                    }
                                },
                                
                                totalWithdrawal: {
                                    $sum: {
                                        $cond: [
                                            { $and: [
                                                { $eq: ["$userId", "$$uid"] }, 
                                                { $in: ["$type", ["withdrawal", "withdraw", "payout"]] }
                                            ]}, 
                                            amountToNumber, 
                                            0
                                        ]
                                    }
                                }
                            }
                        }
                    ],
                    as: "txStats"
                }
            },
            {
                // 🔥 MAIN ADD FIELDS 
                $addFields: {
                    paidDirectCount: { $ifNull: [{ $arrayElemAt: ["$directsData.paidDirects", 0] }, 0] },
                    p2pReceived: { $ifNull: [{ $arrayElemAt: ["$txStats.p2pReceived", 0] }, 0] },
                    totalDeposit: { $ifNull: [{ $arrayElemAt: ["$txStats.totalDeposit", 0] }, 0] },
                    fastTrackIncome: { $ifNull: [{ $arrayElemAt: ["$txStats.fastTrackIncome", 0] }, 0] },
                    leaderBonus: { $ifNull: [{ $arrayElemAt: ["$txStats.leaderBonus", 0] }, 0] },
                    
                    // 🛑 LEADER RULE FOR CREDIT TO WALLET
                    creditToWallet: { 
                        $cond: [
                            { $eq: ["$role", "leader"] }, 
                            0, 
                            { $ifNull: [{ $arrayElemAt: ["$txStats.creditToWallet", 0] }, 0] } 
                        ] 
                    }, 
                    
                    // 🛑 LEADER RULE FOR TOTAL WITHDRAWAL
                    totalWithdrawal: { 
                        $cond: [
                            { $eq: ["$role", "leader"] }, 
                            0, 
                            { $ifNull: [{ $arrayElemAt: ["$txStats.totalWithdrawal", 0] }, 0] } 
                        ] 
                    }
                }
            },
            {
                $project: { directsData: 0, txStats: 0 } 
            },
            {
                // 🔥 FILTER KAREGA SIRF UNKO JINKA KOI BHI BALANCE YA RECORD HAI
                $match: {
                    $or: [
                        { walletBalance: { $gt: 0 } },
                        { usdtBep20Balance: { $gt: 0 } }, // NAYA WALLET BHI MATCH HOGA
                        { paidDirectCount: { $gt: 0 } },
                        { p2pReceived: { $gt: 0 } },
                        { totalDeposit: { $gt: 0 } },
                        { fastTrackIncome: { $gt: 0 } },
                        { leaderBonus: { $gt: 0 } },
                        { creditToWallet: { $gt: 0 } },
                        { totalWithdrawal: { $gt: 0 } }
                    ]
                }
            },
            { $sort: { walletBalance: -1, usdtBep20Balance: -1 } } 
        ]);

        res.json({ success: true, data: stats });
    } catch (error) {
        console.error("Wallet Direct Stats Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});
 
// ========================================================
// 📊 PAGE 1: USER DIRECTS REPORT (NORMAL USERS ONLY)
// ========================================================
// ========================================================
// 📊 PAGE 1: USER DIRECTS REPORT (ALL USERS + LEADERS)
// ========================================================
router.get('/user-directs-report', verifyAdmin, async (req, res) => {
    try {
        const stats = await User.aggregate([
            {
                // 🔥 NAYA FIX: Ab saare users (Normal + Leader) fetch honge
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "sponsorId",
                    pipeline: [
                        { $match: { isToppedUp: true } }, // Sirf active directs gino
                        { $count: "count" }
                    ],
                    as: "directs"
                }
            },
            {
                $project: {
                    userId: 1,
                    name: 1,
                    role: 1, // Role field jaroori hai frontend filter ke liye
                    country: 1,
                    isToppedUp: 1,
                    createdAt: 1,
                    directCount: { $ifNull: [{ $arrayElemAt: ["$directs.count", 0] }, 0] }
                }
            },
            { $sort: { directCount: -1, createdAt: -1 } }
        ]);

        res.json({ success: true, data: stats });
    } catch (error) {
        console.error("User Directs Report Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ========================================================
// 📊 PAGE 2: USER LIFETIME TX REPORT (NORMAL USERS ONLY)
// ========================================================
// ========================================================
// 📊 PAGE 2: USER LIFETIME TX REPORT (ALL USERS + LEADERS)
// ========================================================
router.get('/user-lifetime-tx-report', verifyAdmin, async (req, res) => {
    try {
        const { fromDate, toDate } = req.query;

        // 🔥 DATE FILTER LOGIC
        let dateFilter = {};
        if (fromDate || toDate) {
            dateFilter.date = {}; 
            if (fromDate) {
                dateFilter.date.$gte = new Date(`${fromDate}T00:00:00+05:30`);
            }
            if (toDate) {
                dateFilter.date.$lte = new Date(`${toDate}T23:59:59+05:30`);
            }
        }

        const amountToNumber = { $convert: { input: "$amount", to: "double", onError: 0, onNull: 0 } };

        const stats = await User.aggregate([
            {
                $project: {
                    userId: 1,
                    name: 1,
                    role: 1, // Leader/Normal frontend filter ke liye
                    walletBalance: { $ifNull: ["$walletBalance", 0] }
                }
            },
            {
                $lookup: {
                    from: "transactions",
                    let: { uid: "$userId" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $or: [
                                        { $eq: ["$userId", "$$uid"] },
                                        { $eq: ["$toUserId", "$$uid"] }
                                    ]
                                },
                                status: { $in: ["success", "approved", "completed", "pending"] },
                                ...(dateFilter.date ? { date: dateFilter.date } : {})
                            }
                        },
                        {
                            $group: {
                                _id: null,
                                
                                // Withdrawals
                                withdrawn: {
                                    $sum: { $cond: [{ $in: ["$type", ["withdrawal", "withdraw", "payout"]] }, amountToNumber, 0] }
                                },
                                
                                // Credit To Wallet (Manual + Auto Split)
                                c2w: {
                                    $sum: {
                                        $cond: [{
                                            $or: [
                                                { $and: [{ $eq: ["$type", "credit_to_wallet"] }, { $not: { $regexMatch: { input: { $ifNull: ["$source", ""] }, regex: /p2p/i } } }] },
                                                { $and: [{ $eq: ["$type", "credit"] }, { $eq: ["$source", "system"] }] }
                                            ]
                                        }, amountToNumber, 0]
                                    }
                                },
                                
                                // P2P Sent
                                p2pSent: {
                                    $sum: {
                                        $cond: [{
                                            $and: [
                                                { $eq: ["$userId", "$$uid"] },
                                                { $in: ["$type", ["transfer", "p2p_transfer", "p2p_transfer_send"]] }
                                            ]
                                        }, amountToNumber, 0]
                                    }
                                },
                                
                                // P2P Received
                                p2pReceived: {
                                    $sum: {
                                        $cond: [{
                                            $or: [
                                                { $and: [{ $eq: ["$userId", "$$uid"] }, { $in: ["$type", ["p2p_receive", "p2p_transfer_receive"]] }] },
                                                { $and: [{ $eq: ["$toUserId", "$$uid"] }, { $in: ["$type", ["transfer", "p2p_transfer"]] }] }
                                            ]
                                        }, amountToNumber, 0]
                                    }
                                }
                            }
                        }
                    ],
                    as: "tx"
                }
            },
            {
                // 🔥 MAIN ADD FIELDS (Leader C2W & Withdraw Rule Applied)
                $addFields: {
                    p2pSent: { $ifNull: [{ $arrayElemAt: ["$tx.p2pSent", 0] }, 0] },
                    p2pReceived: { $ifNull: [{ $arrayElemAt: ["$tx.p2pReceived", 0] }, 0] },
                    
                    // Leader ka C2W hide hoga
                    c2w: {
                        $cond: [
                            { $eq: ["$role", "leader"] },
                            0,
                            { $ifNull: [{ $arrayElemAt: ["$tx.c2w", 0] }, 0] }
                        ]
                    },
                    // Leader ka Withdraw hide hoga
                    withdrawn: {
                        $cond: [
                            { $eq: ["$role", "leader"] },
                            0,
                            { $ifNull: [{ $arrayElemAt: ["$tx.withdrawn", 0] }, 0] }
                        ]
                    }
                }
            },
            {
                $project: { tx: 0 } // Kachra saaf
            },
            {
                $match: {
                    $or: [
                        { withdrawn: { $gt: 0 } }, 
                        { c2w: { $gt: 0 } }, 
                        { p2pSent: { $gt: 0 } }, 
                        { p2pReceived: { $gt: 0 } }, 
                        { walletBalance: { $gt: 0 } }
                    ]
                }
            },
            { $sort: { withdrawn: -1 } }
        ]);

        res.json({ success: true, data: stats });
    } catch (error) {
        console.error("User Lifetime Tx Report Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ==========================================
// 1. OPTIMIZED TRANSACTIONS ROUTE
// ==========================================
router.get("/transactions", verifyAdmin, async (req, res) => {
  try {
    // 🔥 LIMIT ADDED: Sirf latest 3000 transactions layega (No Server Crash)
    const limit = parseInt(req.query.limit) || 3000;

    const transactions = await Transaction.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    // 🔥 SMART FETCH: Sirf wahi users fetch karega jinki transaction in 3000 mein hai (Saves 90% RAM)
    const userIds = [...new Set(
      transactions.flatMap(tx => [tx.userId, tx.fromUserId, tx.toUserId]).filter(Boolean)
    )];

    const users = await User.find({ userId: { $in: userIds } }, { userId: 1, name: 1 }).lean();

    // Map userId -> name
    const userMap = Object.fromEntries(users.map(u => [u.userId, u.name]));

    // Format transactions
    const formatted = transactions.map(tx => ({
      _id: tx._id,
      userId: tx.userId,
      name: userMap[tx.userId] || "Unknown",
      type: tx.type,
      // 🔥 FIX: Decimal128 error se bachne ke liye safe parsing
      amount: tx.amount ? parseFloat(tx.amount.toString()) : 0,
      source: tx.source || "-",          
      description: tx.description || "",  
      fromUserId: tx.fromUserId || null,
      toUserId: tx.toUserId || null,
      fromName: tx.fromUserId ? (userMap[tx.fromUserId] || "N/A") : "-",
      toName: tx.toUserId ? (userMap[tx.toUserId] || "N/A") : "-",
      package: tx.package || null,
      plan: tx.plan || null,
      level: tx.level || null,
      date: tx.date || tx.createdAt || new Date(),
      createdAt: tx.createdAt || new Date(),
      updatedAt: tx.updatedAt || new Date(),
      txnHash: tx.txnHash || tx.txHash || null, 
      status: tx.status || "completed"
    }));

    // Array return kar rahe hain, aapka frontend direct isko map kar lega
    res.json(formatted);
  } catch (error) {
    console.error("Failed to fetch transactions:", error);
    res.status(500).json({ message: "Failed to fetch transactions" });
  }
});


// ==========================================
// 2. OPTIMIZED DEPOSITS ROUTE
// ==========================================
router.get('/deposits', verifyAdmin, async (req, res) => {
  try {
    // 🔥 LIMIT & LEAN ADDED: Super fast query
    const limit = parseInt(req.query.limit) || 3000;
    const deposits = await Deposit.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(); 

    // 🔥 SMART FETCH: Sirf related users
    const userIds = [...new Set(deposits.map(dep => dep.userId).filter(Boolean))];
    const users = await User.find({ userId: { $in: userIds } }, { userId: 1, name: 1 }).lean();

    const userMap = Object.fromEntries(users.map(u => [u.userId, u.name]));

    const enriched = deposits.map(dep => ({
      ...dep, // .lean() use kiya hai isliye .toObject() ki zaroorat nahi
      name: userMap[dep.userId] || 'Unknown',
      amount: dep.amount ? parseFloat(dep.amount.toString()) : 0
    }));

    res.json(enriched);
  } catch (err) {
    console.error('Failed to fetch deposits:', err);
    res.status(500).json({ message: 'Failed to fetch deposits' });
  }
});


 
router.get('/all-deposits-fast', verifyAdmin, async (req, res) => {
    try {
        // 1. Sirf deposits aur manual_credits fetch karo, lean() se query 5x fast ho jayegi
        const deposits = await Transaction.find({ 
            type: { $in: ['deposit', 'manual_credit'] } 
        }).sort({ createdAt: -1 }).lean();

        // 2. Unik User IDs nikalo (🔥 ERROR FIXED: Number() ki jagah String() lagaya)
        const uniqueUserIds = [...new Set(deposits.map(d => String(d.userId)))];

        // 3. Ek hi baar mein saare users ke naam utha lo
        const users = await User.find({ userId: { $in: uniqueUserIds } }, 'userId name').lean();
        
        // 4. Memory (RAM) mein Map banao
        const userMap = {};
        users.forEach(u => userMap[String(u.userId)] = u.name); // 🔥 ERROR FIXED

        // 5. Final data merge karke bhej do
        const finalData = deposits.map(d => ({
            ...d,
            name: userMap[String(d.userId)] || 'Unknown', // 🔥 ERROR FIXED
            amount: d.amount && d.amount.$numberDecimal ? Number(d.amount.$numberDecimal) : Number(d.amount),
        }));

        res.json({ success: true, data: finalData });
    } catch (error) {
        console.error('Fast Deposits Fetch Error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});



const { sweepFunds } = require('../controllers/depositController'); // Jahan aapka sweep logic rakha hai
 
// ==========================================
// 🚀 FORCE SWEEP DEPOSIT
// ==========================================
router.post('/force-sweep-deposit/:userId', verifyAdmin, async (req, res) => {
    try {
        const rawUserId = req.params.userId;
        
        // "WF" ke sath ya bina "WF" ke dhoondhne ka smart logic
        let user = await User.findOne({ userId: String(rawUserId) });
        if (!user) {
            const onlyNumbers = rawUserId.replace(/\D/g, ''); // Extraction of only numbers (8489157)
            if(onlyNumbers) user = await User.findOne({ userId: onlyNumbers });
        }
        
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Background mein sweep start kar diya
        sweepFunds(user._id).catch(err => console.error("Force Sweep Error:", err));

        // Frontend ko turant success bhej diya taaki page freeze na ho
        res.json({ 
            success: true, 
            message: `Successfully triggered sweep for User #${rawUserId} to Master Wallet!` 
        });
    } catch (error) {
        console.error("Force Sweep Route Error:", error);
        res.status(500).json({ success: false, message: "Server error during force sweep." });
    }
});

// ==========================================
// 1. GET ALL DEPOSIT ADDRESSES
// ==========================================
router.get('/users-deposit-addresses', verifyAdmin, async (req, res) => {
    try {
        const users = await User.find(
            { depositAddress: { $exists: true, $ne: null, $ne: "" } },
            'userId name depositAddress' 
        ).sort({ userId: -1 }); 

        res.json({ success: true, data: users });
    } catch (error) {
        console.error("Fetch Deposit Addresses Error:", error);
        res.status(500).json({ success: false, message: "Failed to fetch addresses." });
    }
});

// ==========================================
// 2. CHECK LIVE BLOCKCHAIN BALANCE (Single User)
// ==========================================
// 🔥 SIRF FREE WALA RPC (BINANCE PUBLIC) USE KAREGA ADMIN PANEL KE LIYE
const freeProvider = new ethers.JsonRpcProvider("https://bsc-dataseed.binance.org/");
const usdtAbi = ["function balanceOf(address owner) view returns (uint256)"];
const usdtContractFree = new ethers.Contract(process.env.USDT_CONTRACT_ADDRESS, usdtAbi, freeProvider);

router.get('/check-live-balance/:userId', verifyAdmin, async (req, res) => {
    try {
        const rawUserId = req.params.userId;
        
        // Smart User Search here too
        let user = await User.findOne({ userId: String(rawUserId) });
        if (!user) {
            const onlyNumbers = rawUserId.replace(/\D/g, '');
            if(onlyNumbers) user = await User.findOne({ userId: onlyNumbers });
        }
        
        if (!user || !user.depositAddress) {
            return res.json({ success: true, liveBalance: "0.00" });
        }

        const balanceWei = await usdtContractFree.balanceOf(user.depositAddress);
        const balanceUSDT = ethers.formatUnits(balanceWei, 18);

        res.json({ success: true, liveBalance: parseFloat(balanceUSDT).toFixed(2) });
    } catch (error) {
        console.error("Live Balance Check Error:", error);
        res.status(500).json({ success: false, message: "Error fetching balance" });
    }
});

 
 
 



const SystemStat = require('../models/SystemStat');
// Aapka jo bhi verifyAdmin middleware hai, use yahan check kar lena
// const { verifyAdmin } = require('../middleware/auth'); 

// ==========================================
// 1. GET CURRENT INDIA BOOST TARGET
// ==========================================
// ==========================================
// 1. GET SYSTEM SETTINGS (All Countries)
// ==========================================
router.get('/system-settings', verifyAdmin, async (req, res) => {
    try {
        const stat = await SystemStat.findOne({});
        res.json({ 
            success: true, 
            extraIndiaDailyTarget: stat?.extraIndiaDailyTarget || 0,
            extraNigeriaDailyTarget: stat?.extraNigeriaDailyTarget || 0,
            extraSouthAfricaDailyTarget: stat?.extraSouthAfricaDailyTarget || 0
        });
    } catch (error) {
        console.error("Error fetching system settings:", error);
        res.status(500).json({ success: false, message: "Server error fetching settings." });
    }
});

// ==========================================
// 2. UPDATE COUNTRY BOOST TARGETS
// ==========================================
router.post('/update-boost-targets', verifyAdmin, async (req, res) => {
    try {
        const { indiaTarget, nigeriaTarget, southAfricaTarget } = req.body;

        // Validation
        if (
            Number(indiaTarget) < 0 || isNaN(indiaTarget) ||
            Number(nigeriaTarget) < 0 || isNaN(nigeriaTarget) ||
            Number(southAfricaTarget) < 0 || isNaN(southAfricaTarget)
        ) {
            return res.status(400).json({ success: false, message: "Invalid target numbers." });
        }

        // Database mein single document ko update karega
        await SystemStat.findOneAndUpdate(
            {},
            { 
                $set: { 
                    extraIndiaDailyTarget: Number(indiaTarget),
                    extraNigeriaDailyTarget: Number(nigeriaTarget),
                    extraSouthAfricaDailyTarget: Number(southAfricaTarget)
                } 
            },
            { upsert: true }
        );

        res.json({ 
            success: true, 
            message: `Daily Extra Boost targets successfully updated for all countries.` 
        });
    } catch (error) {
        console.error("Error updating boost targets:", error);
        res.status(500).json({ success: false, message: "Server error updating settings." });
    }
});


router.get('/direct-income', verifyAdmin, async (req, res) => {
  try {
    const { userId, fromDate, toDate } = req.query;
    const filter = { type: 'direct_income' };

    if (userId) filter.userId = Number(userId);
    if (fromDate || toDate) filter.createdAt = {};
    if (fromDate) filter.createdAt.$gte = new Date(fromDate);
    if (toDate) filter.createdAt.$lte = new Date(toDate);

    // Fetch transactions
    const incomes = await Transaction.find(filter).sort({ createdAt: -1 });

    // Format response (no names, just IDs)
    const formatted = incomes.map(inc => ({
      _id: inc._id,
      userId: inc.userId,
      fromUserId: inc.fromUserId || '-',
      packageName: inc.package || '-',
      amount: inc.amount,
      createdAt: inc.createdAt,
    }));

    res.json(formatted);

  } catch (err) {
    console.error('Error fetching direct incomes:', err);
    res.status(500).json({ message: 'Server error' });
  }
});



// Route: GET /api/admin/level-income
// Route: GET /api/admin/level-income
// Route: GET /api/admin/level-income
router.get('/level-income', verifyAdmin, async (req, res) => {
  try {
    const { userId, fromDate, toDate, level } = req.query;
    const filter = { type: 'level_income' };

    // Filter by userId if provided
    if (userId) filter.userId = Number(userId);

    // Filter by level if provided
    if (level) filter.level = Number(level);

    // Filter by date range
    if (fromDate || toDate) filter.createdAt = {};
    if (fromDate) filter.createdAt.$gte = new Date(fromDate);
    if (toDate) filter.createdAt.$lte = new Date(toDate);

    // Fetch transactions
    const incomes = await Transaction.find(filter).sort({ createdAt: -1 });

    // Format response
    const formatted = incomes.map(inc => ({
      _id: inc._id,
      userId: inc.userId,
      fromUserId: inc.fromUserId || '-',
      packageName: inc.package || '-',
      amount: inc.amount,
      level: inc.level || '-',       // <-- added level
      createdAt: inc.createdAt,
    }));

    res.json(formatted);

  } catch (err) {
    console.error('Error fetching level incomes:', err);
    res.status(500).json({ message: 'Server error' });
  }
});





// GET /api/admin/spin-income

// 🔹 Admin: Update user spins or transaction amount
 




router.get('/wallet-summary', verifyAdmin, async (req, res) => {
  try {
    const { userId, fromDate, toDate, type, search } = req.query;

    const filter = {};

    // User filter
    if (userId) filter.userId = Number(userId);

    // Date filter
    if (fromDate || toDate) filter.createdAt = {};
    if (fromDate) filter.createdAt.$gte = new Date(fromDate);
    if (toDate) {
      const endOfDay = new Date(toDate);
      endOfDay.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = endOfDay;
    }

    // Type filter
    if (type && type !== "all") filter.type = type;

    // Fetch transactions
    const transactions = await Transaction.find(filter).sort({ createdAt: -1 });

    // Collect unique userIds
    const userIds = [...new Set(transactions.map(tx => tx.userId))];

    // Fetch users with balances
    const users = await User.find(
      { userId: { $in: userIds } },
      {
        userId: 1,
        name: 1,
        walletBalance: 1,
        directIncome: 1,
        levelIncome: 1,
        planIncome: 1,
        spinIncome: 1,
        roiIncome: 1,
      }
    );

    // Build user map
    const userMap = Object.fromEntries(
      users.map(u => [
        u.userId,
        {
          name: u.name,
          walletBalance: u.walletBalance || 0,
          directIncome: u.directIncome || 0,
          levelIncome: u.levelIncome || 0,
          planIncome: u.planIncome || 0,
          spinIncome: u.spinIncome || 0,
          roiIncome: u.roiIncome || 0,
        },
      ])
    );

    // Format response
    let formatted = transactions.map(tx => ({
      _id: tx._id,
      userId: tx.userId,
      name: userMap[tx.userId]?.name || "-",
      type: tx.type,          // deposit, withdrawal, transfer, etc.
      amount: tx.amount,
      description: tx.description || "-", // optional
      createdAt: tx.createdAt,
      walletBalance: userMap[tx.userId]?.walletBalance || 0,
      directIncome: userMap[tx.userId]?.directIncome || 0,
      levelIncome: userMap[tx.userId]?.levelIncome || 0,
      planIncome: userMap[tx.userId]?.planIncome || 0,
      spinIncome: userMap[tx.userId]?.spinIncome || 0,
      roiIncome: userMap[tx.userId]?.roiIncome || 0,
    }));

    // Search filter (matches id/name/type/description)
    if (search) {
      const lower = search.toLowerCase();
      formatted = formatted.filter(
        tx =>
          tx.userId?.toString().includes(lower) ||
          tx.name?.toLowerCase().includes(lower) ||
          tx.type?.toLowerCase().includes(lower) ||
          tx.description?.toLowerCase().includes(lower)
      );
    }

    res.json(formatted);
  } catch (err) {
    console.error("Error fetching wallet summary:", err);
    res.status(500).json({ message: "Server error" });
  }
});


 

// ------------------------- CREDIT TO WALLET -------------------------
// Route: POST /credit
// Purpose: Transfer funds from a user's income (direct, level, spin) to their wallet balance
// Request Body:
// {
//   userId: Number,
//   transactionPassword: String,
//   credits: [
//     { source: "direct" | "level" | "spin", amount: Number }
//   ]
// }

router.post("/credit",verifyAdmin , async (req, res) => {
  try {
    const { userId, credits, transactionPassword } = req.body;

    // 1️⃣ Transaction password must be provided
    if (!transactionPassword)
      return res.status(400).json({
        success: false,
        message: "Transaction password is required",
      });

    // 2️⃣ Find the user by userId
    const user = await User.findOne({ userId });
    if (!user)
      return res.status(404).json({ success: false, message: "User not found" });

    // 3️⃣ Validate transaction password
    const isPasswordValid = await bcrypt.compare(transactionPassword, user.transactionPassword);
    if (!isPasswordValid)
      return res.status(401).json({ success: false, message: "Invalid transaction password" });

    // 4️⃣ Validate each credit item
    for (const { source, amount } of credits) {
      // Check valid source and positive amount
      if (amount <= 0 || !["direct", "level", "spin"].includes(source)) {
        return res.status(400).json({
          success: false,
          message: `Invalid credit source or amount for "${source}"`,
        });
      }

      // Check user has enough balance in the selected income
      if (amount > user[`${source}Income`]) {
        return res.status(400).json({
          success: false,
          message: `Cannot credit more than available ${source} balance`,
        });
      }
    }

    // 5️⃣ Apply credits
    for (const { source, amount } of credits) {
      // Deduct from user's income
      user[`${source}Income`] -= amount;

      // Add to wallet balance
      user.walletBalance += amount;

      // Record transaction in database
      await Transaction.create({
        userId: user.userId,
        type: "credit_to_wallet",      // Transaction type
        source,                        // Income source
        amount,                        // Amount credited
        description: `Credited $${amount} from ${source} income to wallet`,
        createdAt: new Date(),         // Timestamp
      });
    }

    // 6️⃣ Save updated user balances
    await user.save();

    // 7️⃣ Return response with updated balances
    res.json({
      success: true,
      message: "Credits added to wallet successfully",
      walletBalance: user.walletBalance,
      incomes: {
        direct: user.directIncome,
        level: user.levelIncome,
        spin: user.spinIncome,
      },
    });
  } catch (err) {
    // 8️⃣ Handle unexpected server errors
    console.error("Credit Wallet Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while crediting wallet",
    });
  }
});



 
// GET /api/admin/withdrawals
 

// GET all withdrawals with user info and schedule
// GET all withdrawals (flattened with schedule)
// GET /api/admin/withdrawals
// GET /api/admin/withdrawals
router.get('/withdrawals', verifyAdmin, async (req, res) => {
  try {
    const showAll = req.query.all === 'true';

    // 🔹 1. Date Parsing Logic
    const parseDate = (str) => {
      if (!str) return null;
      const [d, m, y] = str.split('-').map(Number);
      return new Date(y, m - 1, d);
    };

    const normalizeDate = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const today = normalizeDate(new Date());

    const fromDate = req.query.from
      ? normalizeDate(parseDate(req.query.from))
      : today;

    const toDate = req.query.to
      ? normalizeDate(parseDate(req.query.to))
      : new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Ensure 'toDate' covers the entire day till 11:59 PM
    const endOfDayToDate = new Date(toDate);
    endOfDayToDate.setHours(23, 59, 59, 999);

    // 🔹 2. FAST DB QUERY: Filter directly in MongoDB instead of RAM
    let withdrawalQuery = {};
    if (!showAll) {
        withdrawalQuery.createdAt = { $gte: fromDate, $lte: endOfDayToDate };
    }

    const withdrawals = await Withdrawal.find(withdrawalQuery).sort({ createdAt: -1 }).lean();

    // 🔹 3. SMART USER FETCHING: Fetch only the users present in current withdrawals
    const uniqueUserIds = [...new Set(withdrawals.map(w => w.userId))]; 
    
    const users = await User.find(
        { userId: { $in: uniqueUserIds } }, 
        { userId: 1, name: 1, walletAddress: 1 }
    ).lean();

    const userMap = users.reduce((acc, u) => {
      acc[String(u.userId)] = {
        name: u.name || '-',
        walletAddress: u.walletAddress || ''
      };
      return acc;
    }, {});

    // =========================================================================
    // 🔹 3.5 🔥 NEW LOGIC: FIND FIRST WITHDRAWAL FOR EACH USER
    // =========================================================================
    // Hum har user ki sabse purani (oldest) withdrawal ka ID nikal rahe hain.
   const firstWithdrawals = await Withdrawal.aggregate([
        { $match: { userId: { $in: uniqueUserIds } } },
        { $sort: { createdAt: 1 } }, // Oldest first
        { $group: { _id: "$userId", firstWithdrawalTime: { $first: "$createdAt" } } }
    ]);

    const firstTimeMap = {};
    firstWithdrawals.forEach(item => {
        // Time ko milliseconds mein save kar rahe hain fast calculation ke liye
        firstTimeMap[String(item._id)] = new Date(item.firstWithdrawalTime).getTime();
    });
    // =========================================================================

    const isInRange = (date) => {
      const d = normalizeDate(new Date(date));
      return d >= fromDate && d <= toDate;
    };

    // 🔹 4. FORMATTING LOGIC
    const flattened = withdrawals.flatMap((w) => {
      const userKey = String(w.userId);
      const currentTxnTime = new Date(w.createdAt).getTime();

      // 🔥 NAYA CHECK: Agar request pehli request ke 2 minute (120000 ms) ke andar aayi hai, toh use FIRST hi maano
      const userFirstTime = firstTimeMap[userKey];
      const isFirstWithdrawal = userFirstTime && (currentTxnTime - userFirstTime <= 120000);

      // NAME RESOLVE
      const resolvedName = w.name && String(w.name).trim() !== '-' ? w.name : userMap[userKey]?.name || '-';
      // NON-SCHEDULE WALLET (parent)
      const parentWallet =
        w.status === 'approved'
          ? (w.walletAddress || '')
          : (w.walletAddress || userMap[userKey]?.walletAddress || '');

      // WITH SCHEDULE
      if (Array.isArray(w.schedule) && w.schedule.length > 0) {
        let remainingGross = Number(w.grossAmount || 0);

        return w.schedule.map((day, index) => {
          const gross = Math.min(Number(day.grossAmount || 0), remainingGross);
          const fee = Number(day.fee || 0);
          const net = +(gross - fee).toFixed(2);
          remainingGross -= gross;

          const dateObj = day.date
            ? new Date(day.date)
            : new Date(new Date(w.createdAt).getTime() + index * 1000);

          // FINAL WALLET LOCK LOGIC (DAY-WISE)
          const finalWallet =
            day.status === 'approved'
              ? (day.walletAddress || '')
              : (
                  day.walletAddress ||
                  w.walletAddress ||
                  userMap[userKey]?.walletAddress ||
                  ''
                );

          return {
            _id: `${w._id}-${index}`,
            withdrawalId: w._id,
            userId: w.userId,
            name: resolvedName,
            walletAddress: finalWallet,
            source: w.source,
            grossAmount: gross,
            fee,
            netAmount: net,
            status: day.status || 'pending',
            date: dateObj,
            txnHash: w.txnHash || '',
            isInRange: isInRange(dateObj),
            isFirstWithdrawal // 🔥 Ye frontend jayega
          };
        });
      }

      // NO SCHEDULE (single withdrawal)
      const dateObj = new Date(w.createdAt);

      return [{
        _id: w._id,
        withdrawalId: w._id,
        userId: w.userId,
        name: resolvedName,
        walletAddress: parentWallet,
        source: w.source,
        grossAmount: Number(w.grossAmount || 0),
        fee: Number(w.fee || 0),
       netAmount: +(Number(w.netAmount || 0)).toFixed(2),

      //  netAmount: +(Number(w.grossAmount || 0) - Number(w.fee || 0)).toFixed(2),
        status: w.status || 'pending',
        date: dateObj,
        txnHash: w.txnHash || '',
        isInRange: isInRange(dateObj),
        isFirstWithdrawal // 🔥 Ye frontend jayega
      }];


   
    });

    const result = showAll ? flattened : flattened.filter(r => r.isInRange);
    result.sort((a, b) => b.grossAmount - a.grossAmount);

    res.json({ success: true, withdrawals: result });
  } catch (err) {
    console.error("Withdrawals fetch error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// APPROVE a withdrawal (single withdrawal record)
// Sirf status update karne ke liye
router.put('/withdrawals/approve/:id', verifyAdmin, async (req, res) => {
  try {
    const fullId = req.params.id;
    const { txnHash } = req.body;

    // 1. Agar ID mein '-' hai (matlab schedule wali row hai), toh asli ID alag karo
    let actualId = fullId;
    let dayIndex = null;

    if (fullId.includes('-')) {
      const parts = fullId.split('-');
      actualId = parts[0]; // Ye asli MongoDB ID hogi
      dayIndex = parseInt(parts[1]); // Ye schedule ka index hoga
    }

    const withdrawal = await Withdrawal.findById(actualId);
    if (!withdrawal) return res.status(404).json({ message: 'Withdrawal not found' });

    // 2. Agar schedule hai, toh sirf us din ko approve karo
    if (dayIndex !== null && withdrawal.schedule && withdrawal.schedule[dayIndex]) {
      withdrawal.schedule[dayIndex].status = "approved";
      
      // Agar saare days approve ho gaye, toh main status bhi approve kar do
      const allDone = withdrawal.schedule.every(d => d.status === "approved");
      if (allDone) {
        withdrawal.status = "approved";
        withdrawal.txnHash = txnHash;
      }
    } else {
      // 3. Normal withdrawal (binna schedule wala)
      withdrawal.status = "approved";
      withdrawal.txnHash = txnHash;
    }

    await withdrawal.save();
    res.json({ success: true, message: "Approved successfully", withdrawal });

  } catch (err) {
    console.error("Approve Error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// APPROVE a dummy txn with txnHash
// ✅ Dummy Transaction Route (Fixed for Schedule IDs)
router.put('/withdrawals/dummy/:id', verifyAdmin, async (req, res) => {
  try {
    const { txnHash } = req.body;
    if (!txnHash) return res.status(400).json({ message: 'Transaction hash required' });

    const fullId = req.params.id;
    let actualId = fullId;
    let dayIndex = null;

    // 1. Agar ID mein '-' hai, toh asli ID aur index nikaalo
    if (fullId.includes('-')) {
      const parts = fullId.split('-');
      actualId = parts[0];
      dayIndex = parseInt(parts[1]);
    }

    const withdrawal = await Withdrawal.findById(actualId);
    if (!withdrawal) return res.status(404).json({ message: 'Withdrawal not found' });

    // 2. Agar schedule hai, toh sirf us specific din ko approve karo
    if (dayIndex !== null && withdrawal.schedule && withdrawal.schedule[dayIndex]) {
      withdrawal.schedule[dayIndex].status = 'approved';
      withdrawal.schedule[dayIndex].walletAddress = withdrawal.schedule[dayIndex].walletAddress || withdrawal.walletAddress;
      
      // Check agar saare days done hain
      const allDone = withdrawal.schedule.every(day => day.status === 'approved');
      if (allDone) {
        withdrawal.status = 'approved';
        withdrawal.txnHash = txnHash;
      }
    } else {
      // 3. Normal withdrawal ke liye
      withdrawal.status = 'approved';
      withdrawal.txnHash = txnHash;
    }

    await withdrawal.save();
    res.json({ success: true, message: 'Dummy transaction approved' });
  } catch (err) {
    console.error("Dummy Approve Error:", err);
    res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  }
});

// REJECT a withdrawal
router.put('/withdrawals/reject/:id', verifyAdmin, async (req, res) => {
  try {
    const withdrawal = await Withdrawal.findById(req.params.id);
    if (!withdrawal) return res.status(404).json({ message: 'Withdrawal not found' });

    if (Array.isArray(withdrawal.schedule)) {
      withdrawal.schedule = withdrawal.schedule.map(day => ({ ...day, status: 'rejected' }));
    }
    withdrawal.status = 'rejected';
    await withdrawal.save();

    res.json({ success: true, message: 'Withdrawal rejected' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});




// C:\Users\HP\Desktop\worldfinance24\backend\routes\admin.js

// 1. 🔥 LEADER LIST FETCH KARNE KI API
// 1. 🔥 LEADER LIST FETCH KARNE KI API
// 1. 🔥 LEADER LIST FETCH KARNE KI API
// 1. 🔥 LEADER WITHDRAWAL LIST API (Updated with Dynamic Math)
router.get('/leader-withdrawal-list', verifyAdmin, async (req, res) => {
    try {
        const leaders = await User.find(
            { role: 'leader' }, 
            'userId name walletBalance directIncome levelIncome rewardIncome poolIncome walletAddress activePools'
        ).lean();
        
        const leaderData = leaders.map(user => {
            
            // 🔥 JADOO YAHAN HAI: Admin ab user ki tarah live calculate karega
            let dynamicPoolIncome = 0;
            if (user.activePools && user.activePools.length > 0) {
                for (let pool of user.activePools) {
                    let earned = (pool.daysPaid || 0) * (pool.dailyAmount || 0);
                    let available = earned - (pool.withdrawnAmount || 0);
                    if (available > 0) {
                        dynamicPoolIncome += available;
                    }
                }
            }

            // 🔥 RULE: Fast Track aur Wallet Balance isme JUDEGA NAHI
            const totalIncome = 
                (user.directIncome || 0) + 
                (user.levelIncome || 0) + 
                (user.rewardIncome || 0) + 
                dynamicPoolIncome; // Purane user.poolIncome ki jagah naya live total
            
            const eligibleWithdrawal = Math.floor(totalIncome / 10) * 10; // Sirf 10 ke multiples
            
            return {
                userId: user.userId,
                name: user.name,
                walletBalance: user.walletBalance || 0,
                totalIncome: totalIncome,
                eligibleWithdrawal: eligibleWithdrawal,
                remainingAfter: totalIncome - eligibleWithdrawal,
                walletAddress: user.walletAddress || "Not Set"
            };
        });

        // Jinka balance sabse zyada hai wo upar aayenge
        leaderData.sort((a, b) => b.totalIncome - a.totalIncome);

        res.json({ success: true, data: leaderData });
    } catch (error) {
        console.error("Leader List Error:", error);
        res.status(500).json({ success: false, message: "Failed to fetch leaders." });
    }
});


// 🔥 Yahan authMiddleware ki jagah verifyAdmin laga diya gaya hai
// 🔥 NAYA ROUTE: Ek hi baar mein SABHI users ka level report nikalne ke liye
// 🔥 ROUTE: GET /api/admin/all-users-level-reports
// admin.js me isko aise hi paste karna hai
router.get('/all-users-level-reports', verifyAdmin, async (req, res) => {
    try {
        const allUsers = await User.find({}, 'userId name sponsorId isToppedUp').lean();
        
        const directMap = new Map();
        for (let u of allUsers) {
            if (u.sponsorId) {
                if (!directMap.has(u.sponsorId)) directMap.set(u.sponsorId, []);
                directMap.get(u.sponsorId).push(u);
            }
        }

        const levelTargets = {
            1: { required: 1, maxIncome: 10 },
            2: { required: 2, maxIncome: 20 },
            3: { required: 4, maxIncome: 40 },
            4: { required: 8, maxIncome: 80 },
            5: { required: 15, maxIncome: 150 },
            6: { required: 20, maxIncome: 200 },
            7: { required: 50, maxIncome: 500 },
            8: { required: 70, maxIncome: 700 },
            9: { required: 100, maxIncome: 1000 },
            10: { required: 150, maxIncome: 1500 },
            11: { required: 300, maxIncome: 3000 },
            12: { required: 500, maxIncome: 5000 }
        };

        let allUsersReport = [];

        for (let user of allUsers) {
            let report = [];
            let currentLevelUsers = directMap.get(user.userId) || [];
            
            let totalEligibleLevels = 0;
            let totalIncomeCap = 0;

            for (let depth = 1; depth <= 12; depth++) {
                let activeCount = 0;
                let nextLevelUsers = [];
                
                for (let u of currentLevelUsers) {
                    if (u.isToppedUp) activeCount++;
                    const children = directMap.get(u.userId) || [];
                    nextLevelUsers.push(...children);
                }
                
                const target = levelTargets[depth];
                const isEligible = activeCount >= target.required;
                
                if (isEligible) {
                    totalEligibleLevels++;
                    totalIncomeCap += target.maxIncome;
                }

                report.push({
                    level: depth,
                    actualActiveTeam: activeCount,
                    requiredTeam: target.required,
                    incomeCap: target.maxIncome,
                    isEligible: isEligible
                });
                
                currentLevelUsers = nextLevelUsers;
            }

            allUsersReport.push({
                userId: user.userId,
                name: user.name || 'Unknown User',
                totalEligibleLevels: totalEligibleLevels,
                totalIncomeCap: totalIncomeCap,
                levelDetails: report
            });
        }

        // 🌟 Jiska sabse zyada maximum income (fund) ban raha hai wo upar aayega
        allUsersReport.sort((a, b) => b.totalIncomeCap - a.totalIncomeCap);

        res.json({
            success: true,
            data: allUsersReport
        });

    } catch (err) {
        console.error("All Users Report Error:", err);
        res.status(500).json({ success: false, message: "Server error while generating report." });
    }
});


// 2. 🔥 LEADER AUTO-WITHDRAWAL EXECUTE API (Updated with Dynamic Math)
router.post('/execute-leader-withdrawal/:userId', verifyAdmin, async (req, res) => {
    try {
        const leaderId = Number(req.params.userId);
        const user = await User.findOne({ userId: leaderId, role: 'leader' });

        if (!user) return res.status(404).json({ success: false, message: "Leader not found." });

        // 🔥 Live calculate Pool Income for execute as well
        let dynamicPoolIncome = 0;
        if (user.activePools && user.activePools.length > 0) {
            for (let pool of user.activePools) {
                let earned = (pool.daysPaid || 0) * (pool.dailyAmount || 0);
                let available = earned - (pool.withdrawnAmount || 0);
                if (available > 0) {
                    dynamicPoolIncome += available;
                }
            }
        }

        // 🔥 RULE: SIRF 4 INCOMES KA TOTAL (Wallet Balance & Fast Track excluded)
        const dInc = user.directIncome || 0;
        const lInc = user.levelIncome || 0;
        const rInc = user.rewardIncome || 0;
        const pInc = dynamicPoolIncome; // Use dynamic pool income

        const totalIncome = dInc + lInc + rInc + pInc;
        const eligibleAmt = Math.floor(totalIncome / 10) * 10; 
        
        if (eligibleAmt < 10) {
            return res.status(400).json({ success: false, message: "Income balance is less than $10. Cannot withdraw." });
        }

        let remainingToDeduct = eligibleAmt;
        const deductions = { direct: 0, level: 0, reward: 0, pool: 0 };

        // 🧠 Logic: Income boxes se deduction
        if (user.directIncome > 0 && remainingToDeduct > 0) {
            let amt = Math.min(user.directIncome, remainingToDeduct);
            deductions.direct = amt;
            user.directIncome -= amt;
            remainingToDeduct -= amt;
        }
        if (user.levelIncome > 0 && remainingToDeduct > 0) {
            let amt = Math.min(user.levelIncome, remainingToDeduct);
            deductions.level = amt;
            user.levelIncome -= amt;
            remainingToDeduct -= amt;
        }
        if (user.rewardIncome > 0 && remainingToDeduct > 0) {
            let amt = Math.min(user.rewardIncome, remainingToDeduct);
            deductions.reward = amt;
            user.rewardIncome -= amt;
            remainingToDeduct -= amt;
        }
        if (dynamicPoolIncome > 0 && remainingToDeduct > 0) {
            let amt = Math.min(dynamicPoolIncome, remainingToDeduct);
            deductions.pool = amt;
            user.poolIncome = Math.max(0, (user.poolIncome || 0) - amt); // Sync master wallet
            remainingToDeduct -= amt;

            // 🔥 PRO-LOGIC: Active Pools ke andar `withdrawnAmount` set karna
            let poolAmtToDistribute = amt;
            if (user.activePools && user.activePools.length > 0) {
                for (let pool of user.activePools) {
                    if (poolAmtToDistribute <= 0) break;
                    
                    let earnedInThisPool = (pool.daysPaid || 0) * (pool.dailyAmount || 0);
                    let availableInThisPool = earnedInThisPool - (pool.withdrawnAmount || 0);

                    if (availableInThisPool > 0) {
                        let deductFromPool = Math.min(availableInThisPool, poolAmtToDistribute);
                        pool.withdrawnAmount = (pool.withdrawnAmount || 0) + deductFromPool;
                        poolAmtToDistribute -= deductFromPool;
                    }
                }
                
                // 🔥🔥 FIX: MARK ARRAY AS MODIFIED TO SAVE IN DB
                user.markModified('activePools'); 
            }
        }

        const incomeSources = [
            { name: "direct", amt: deductions.direct },
            { name: "level", amt: deductions.level },
            { name: "reward", amt: deductions.reward },
            { name: "pool", amt: deductions.pool }
        ];

        const finalAddress = user.walletAddress && user.walletAddress.trim() !== "" ? user.walletAddress : "-";

        for (let src of incomeSources) {
            if (src.amt > 0) {
                const withdrawShare = src.amt * 0.50;     
                const withdrawFee = withdrawShare * 0.10; 
                const netWithdrawAmount = withdrawShare - withdrawFee;

                user.totalWithdrawn = (user.totalWithdrawn || 0) + src.amt;

                await Withdrawal.create({
                    userId: user.userId,
                    source: src.name,
                    grossAmount: withdrawShare,
                    fee: withdrawFee, 
                    netAmount: netWithdrawAmount,
                    walletAddress: finalAddress, 
                    status: "approved", 
                    date: new Date(),
                    remarks: "Leader Auto Settlement" 
                });

                await Transaction.create({
                    userId: user.userId, type: "withdrawal", source: src.name, amount: withdrawShare,
                    description: `Leader Settlement: Withdrawal from ${src.name.toUpperCase()}`, status: "approved"
                });
             }
        }

        await user.save();

        res.json({ success: true, message: `Successfully settled $${eligibleAmt} for Leader #${user.userId}` });
    } catch (error) {
        console.error("Execute Leader Withdraw Error:", error);
        res.status(500).json({ success: false, message: "Server error during withdrawal." });
    }
});




// Admin update user password
router.put('/admin/update-password/:userId', verifyAdmin, async (req, res) => {
  const { userId } = req.params;
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 4) {
    return res.status(400).json({ message: 'Password must be at least 4 characters long.' });
  }

  try {
    const user = await User.findOne({ userId });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    console.log(`✅ system updated password for userId ${userId}`);
    res.json({ message: 'Password updated successfully by system' });
  } catch (error) {
    console.error("❗ Error updating password:", error);
    res.status(500).json({ message: 'Server error' });
  }
});


// 📍 Backend Route: Admin Wallet History (Add this in your Admin Routes file)

// 📍 Backend Route: Admin Wallet History (Updated with verifyAdmin)

router.get('/wallet-update-history', verifyAdmin, async (req, res) => {
    try {
        // 🔥 QUERY FIX: Ab hum un users ko bhi lenge jinka walletAddress set hai
        const users = await User.find({
            walletAddress: { $exists: true, $ne: "" } 
        })
        .select('userId name walletAddress walletAddressUpdatedAt walletAddressHistory createdAt') // walletAddressUpdatedAt add kiya
        .lean();

        const formattedData = users.map(user => {
            let history = user.walletAddressHistory && user.walletAddressHistory.length > 0 
                ? [...user.walletAddressHistory] 
                : []; // Empty history handle karne ke liye

            const reversedHistory = history.reverse();
            const latestChange = reversedHistory[0];
            
            return {
                _id: user._id,
                userId: user.userId,
                name: user.name,
                currentWallet: user.walletAddress || "Not Set",
                currentAddedAt: user.walletAddressUpdatedAt || user.createdAt, // Naya address kab set hua
                latestUpdateAt: latestChange ? latestChange.changedAt : (user.walletAddressUpdatedAt || user.createdAt),
                latestUpdatedBy: latestChange ? (latestChange.updatedBy || 'User (Old Data)') : 'User (Initial Setup)',
                changeCount: history.length, // 🔥 Kitni baar change hua (Count)
                history: reversedHistory
            };
        });

        formattedData.sort((a, b) => new Date(b.latestUpdateAt) - new Date(a.latestUpdateAt));

        res.json({ success: true, data: formattedData });
    } catch (err) {
        console.error("Wallet History Error:", err);
        res.status(500).json({ success: false, message: "Server error fetching history" });
    }
});

 



// 1. Get Single User Route
// 1. Get User Route
router.get('/user/:userId', verifyAdmin, async (req, res) => {
  try {
    // 🔥 FIX: Number() hata diya gaya hai
    const user = await User.findOne({ userId: req.params.userId }).lean();
    
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Fallback for missing balances in old accounts
    user.walletBalance = user.walletBalance || 0;
    user.usdtBep20Balance = user.usdtBep20Balance || 0;
    user.cctBalance = user.cctBalance || 0;

    // Yahan hum password aur transactionPassword hide NAHI kar rahe hain
    res.json({ user: user });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// 2. Search User Route
router.get('/search-user/:userId', verifyAdmin, async (req, res) => {
  try {
    // 1. Pehle user ko dhundo (🔥 FIX: Number() removed)
    const user = await User.findOne({ userId: req.params.userId }).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    // 2. ✅ NAYA LOGIC: Agar iska koi sponsorId hai, toh database se uska naam nikalo
    if (user.sponsorId) {
      // 🔥 FIX: sponsorId se bhi Number() hata diya
      const sponsor = await User.findOne({ userId: user.sponsorId }).select('name').lean();
      // Agar sponsor mila toh uska naam daalo, warna "Unknown" likh do
      user.sponsorName = sponsor ? sponsor.name : "Unknown"; 
    } else {
      user.sponsorName = "N/A"; // Agar kisi ne refer nahi kiya
    }

    // 3. Fallback for balances (Taaki frontend pe blank na aaye)
    user.walletBalance = user.walletBalance || 0;
    user.usdtBep20Balance = user.usdtBep20Balance || 0;
    user.cctBalance = user.cctBalance || 0;

    // 🔥 4. FIX FOR OLD HISTORY DATA: Purani history entries me jahan addedAt nahi hai
    if (user.walletAddressHistory && user.walletAddressHistory.length > 0) {
      user.walletAddressHistory = user.walletAddressHistory.map(entry => {
        if (!entry.addedAt) {
          // Agar entry purani hai aur time nahi hai, toh user kab bana tha uska time de do
          entry.addedAt = user.createdAt || user.updatedAt || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); 
        }
        return entry;
      });
    }

    // Ensure we are sending EVERYTHING, including passwords and the new sponsorName
    res.json({ user: user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});




// ======================================================
// DUMMY USER AUTOMATION - IST DAY HELPERS
// ======================================================

const getDummyIndiaDayRange = () => {
    const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

    const start = new Date(`${date}T00:00:00+05:30`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

    return { date, start, end };
};


// ======================================================
// GET DUMMY USER SETTINGS + TODAY STATS
// GET /admin/demo-user-settings
// ======================================================

router.get("/demo-user-settings", verifyAdmin, async (req, res) => {
    try {
        const { start, end, date } = getDummyIndiaDayRange();

        let settings = await DemoTopupSettings.findOne({
            key: "DEMO_TOPUP_SETTINGS"
        }).lean();

        if (!settings) {
            settings = await DemoTopupSettings.create({
                key: "DEMO_TOPUP_SETTINGS"
            });

            settings = settings.toObject();
        }

        const [realUsers, dummyUsers] = await Promise.all([
            User.countDocuments({
                createdAt: { $gte: start, $lt: end }
            }),

            DummyUser.countDocuments({
                createdAt: { $gte: start, $lt: end },
                isDummy: true
            })
        ]);

        const target = Number(settings.dailyDummyTarget || 0);
        const totalUsers = realUsers + dummyUsers;

        res.json({
            success: true,

            settings: {
                dailyDummyTarget: target,
                intervalMinutes: settings.intervalMinutes,
                idsPerInterval: settings.idsPerInterval,
                automationEnabled: settings.automationEnabled,
                lastRunAt: settings.lastRunAt
            },

            stats: {
                date,
                realUsers,
                dummyUsers,
                totalUsers,
                remaining: Math.max(0, target - dummyUsers),
                lastRunAt: settings.lastRunAt
            }
        });

    } catch (error) {
        console.error("GET DUMMY USER SETTINGS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch Dummy User settings."
        });
    }
});


// ======================================================
// UPDATE DUMMY USER SETTINGS
// PUT /admin/demo-user-settings
// ======================================================



router.put("/demo-user-settings", verifyAdmin, async (req, res) => {
    try {
        const {
            dailyDummyTarget,
            intervalMinutes,
            idsPerInterval,
            automationEnabled,
            authPassword
        } = req.body;

        // 1. Validate settings
        const target = Number(dailyDummyTarget);
        const interval = Number(intervalMinutes);
        const perInterval = Number(idsPerInterval);

        if (
            !Number.isInteger(target) ||
            target < 0 ||
            !Number.isInteger(interval) ||
            interval < 1 ||
            !Number.isInteger(perInterval) ||
            perInterval < 1 ||
            typeof automationEnabled !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid Dummy User automation settings."
            });
        }

        // 2. Admin login password required
        if (
            typeof authPassword !== "string" ||
            !authPassword.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Admin login password is required."
            });
        }

        // 3. Identify logged-in admin from verified token
        const tokenData = req.admin || req.user || {};

        const adminDbId =
            tokenData.adminId ||
            tokenData.id ||
            tokenData._id;

        if (!adminDbId) {
            return res.status(401).json({
                success: false,
                message: "Admin identity not found. Please login again."
            });
        }

        const mongoose = require("mongoose");
        const isObjectId = mongoose.Types.ObjectId.isValid(
            String(adminDbId)
        ) && String(adminDbId).length === 24;

        let adminRecord = null;
        let adminUser = null;

        // 4. First check Admin collection
        if (isObjectId) {
            adminRecord = await Admin.findById(adminDbId);
        }

        // If not found by MongoDB ID, check custom adminId
        if (!adminRecord) {
            adminRecord = await Admin.findOne({
                adminId: String(adminDbId)
            });
        }

        // 5. If not found in Admin collection, check User collection
        if (!adminRecord && isObjectId) {
            adminUser = await User.findById(adminDbId);
        }

        // User collection account must have admin role
        if (
            !adminRecord &&
            (!adminUser || adminUser.role !== "admin")
        ) {
            return res.status(401).json({
                success: false,
                message: "Admin account not found. Please login again."
            });
        }

        // 6. Get stored admin password
        const storedPassword = adminRecord
            ? adminRecord.password
            : adminUser.password;

        if (!storedPassword) {
            return res.status(401).json({
                success: false,
                message: "Admin password not found. Please login again."
            });
        }

        console.log("DUMMY SETTINGS PASSWORD DEBUG:", {
            authPasswordReceived: Boolean(authPassword),
            adminFound: Boolean(adminRecord || adminUser),
            adminSource: adminRecord ? "Admin" : "User",
            storedPasswordIsBcrypt:
                /^\$2[aby]\$/.test(String(storedPassword))
        });

        // 7. Verify admin login password
        const isPasswordValid = await bcrypt.compare(
            authPassword,
            String(storedPassword)
        );

        console.log(
            "DUMMY SETTINGS PASSWORD MATCH:",
            isPasswordValid
        );

        if (!isPasswordValid) {
            return res.status(403).json({
                success: false,
                message: "Incorrect Admin Login Password! Update denied."
            });
        }

        // 8. Save settings only after successful verification
        const settings = await DemoTopupSettings.findOneAndUpdate(
            { key: "DEMO_TOPUP_SETTINGS" },
            {
                $set: {
                    dailyDummyTarget: target,
                    intervalMinutes: interval,
                    idsPerInterval: perInterval,
                    automationEnabled,
                    updatedBy: String(
                        adminRecord
                            ? (adminRecord.adminId || adminRecord._id)
                            : (adminUser.adminId || adminUser._id)
                    )
                },
                $setOnInsert: {
                    key: "DEMO_TOPUP_SETTINGS"
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        ).lean();

        // 9. Success response
        return res.status(200).json({
            success: true,
            message: "Dummy User automation settings updated successfully.",
            settings: {
                dailyDummyTarget: settings.dailyDummyTarget,
                intervalMinutes: settings.intervalMinutes,
                idsPerInterval: settings.idsPerInterval,
                automationEnabled: settings.automationEnabled,
                lastRunAt: settings.lastRunAt
            }
        });

    } catch (error) {
        console.error(
            "UPDATE DUMMY USER SETTINGS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update Dummy User settings.",
            error: process.env.NODE_ENV === "development"
                ? error.message
                : undefined
        });
    }
});

 
router.put('/:userId', verifyAdmin, async (req, res) => { 
  try {
    // 🚨 HACKER BLOCKER: Hum req.body se SIRF wahi nikalenge jo Admin ko change karna allowed hai.
    // Iske alawa koi role, balance, ya userId bhejega toh wo hava (ignore) ho jayega.
    const { 
        authPassword, 
        password, 
        transactionPassword,
        name,
        email, 
        walletAddress
    } = req.body;
    
   // Admin login password verification
const tokenData = req.admin || req.user || {};

const adminDbId =
    tokenData.adminId ||
    tokenData.id ||
    tokenData._id;

if (!adminDbId) {
    return res.status(401).json({
        success: false,
        message: "Admin identity not found. Please login again."
    });
}

const mongoose = require("mongoose");

const isObjectId =
    mongoose.Types.ObjectId.isValid(String(adminDbId)) &&
    String(adminDbId).length === 24;

let adminRecord = null;
let adminUser = null;

// Check Admin collection
if (isObjectId) {
    adminRecord = await Admin.findById(adminDbId);
}

// Check custom adminId
if (!adminRecord) {
    adminRecord = await Admin.findOne({
        adminId: String(adminDbId)
    });
}

// Check User collection if necessary
if (!adminRecord && isObjectId) {
    adminUser = await User.findById(adminDbId);
}

if (!adminRecord && (!adminUser || adminUser.role !== "admin")) {
    return res.status(401).json({
        success: false,
        message: "Admin account not found. Please login again."
    });
}

const storedPassword = adminRecord
    ? adminRecord.password
    : adminUser.password;

const isPasswordValid = await bcrypt.compare(
    String(authPassword),
    String(storedPassword || "")
);

if (!isPasswordValid) {
    return res.status(403).json({
        success: false,
        message: "Incorrect Admin Login Password! Update denied."
    });
}

    const user = await User.findOne({ userId: req.params.userId });
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // 🔒 100% SECURE UPDATE LOGIC (Sirf 5 Allowed Fields update hongi)
    if (name) user.name = name.trim();
    if (email) user.email = email.trim().toLowerCase();
    if (password) user.password = password;
    if (transactionPassword) user.transactionPassword = transactionPassword;

    // 🔥 WALLET HISTORY LOGIC (Existing Safe Logic)
    if (walletAddress && walletAddress.trim() !== user.walletAddress) {
      const oldHistory = user.walletAddressHistory ? [...user.walletAddressHistory] : [];
      
      if (user.walletAddress && user.walletAddress.trim() !== "") {
          const oldHistoryEntry = {
              address: user.walletAddress,
              addedAt: user.walletAddressUpdatedAt || user.createdAt || user.updatedAt || new Date(), 
              changedAt: new Date(), 
              updatedBy: "Admin"
          };
          user.walletAddressHistory = [...oldHistory, oldHistoryEntry];
      }
      
      user.walletAddress = walletAddress.trim();
      user.walletAddressUpdatedAt = new Date(); 
    }
    
    // Yahan par database save hoga (Sirf Allowed cheezein hi badli hain)
    const updatedUser = await user.save();

    // Withdrawal addresses update karo agar wallet change hua hai
    if (walletAddress) {
      await Withdrawal.updateMany(
        { userId: req.params.userId, status: "pending" },
        { $set: { walletAddress: walletAddress.trim() } }
      );
      await Withdrawal.updateMany(
        {
          userId: req.params.userId,
          "schedule.status": "pending"
        },
        {
          $set: { "schedule.$[elem].walletAddress": walletAddress.trim() }
        },
        {
          arrayFilters: [{ "elem.status": "pending" }]
        }
      );
    }

    // 🔥 SECURITY FIX: Response me password wapas mat bhejo
    const safeUserData = updatedUser.toObject(); 
    delete safeUserData.password;
    delete safeUserData.transactionPassword;
    delete safeUserData.authPassword; 
    delete safeUserData.__v;

    res.json({
      message: "✅ User profile safely updated",
      user: safeUserData 
    });

  } catch (err) {
    console.error("❌ User update failed:", err);
    res.status(500).json({ message: "Update failed" });
  }
});






module.exports = router;

// // C:\Users\HP\Desktop\worldfinance24\backend\controllers\userController.js
// const User = require('../models/User');
// const sanitizeUser = require('../utils/sanitizeUser');
// const SystemStat = require('../models/SystemStat'); 

// // 🔍 1. Get User By ID (Ye function frontend Dashboard se call hota hai)
// exports.getUserById = async (req, res) => {
//   try {
//     // 🔥 FIX: Number() validation hata di hai kyunki ab ID String ("WF...") hai
//     const targetUserId = req.params.userId || req.params.id; 

//     // Agar ID bilkul na bheji ho tabhi block karenge
//     if (!targetUserId) {
//       return res.status(400).json({ message: 'User ID is required' });
//     }

//     // Seedha string id se search hoga
//     const user = await User.findOne({ userId: targetUserId }).select("+usdtBep20Balance");
    
//     if (!user) {
//         return res.status(404).json({ message: 'User not found' });
//     }

//     // 🔥 Total Real Users ka count nikalna
//     const totalRealUsers = await User.countDocuments({ isToppedUp: true });

//     // 🔥 Total Fake Users (Cron wala) ka count nikalna
//     const stat = await SystemStat.findOne();
//     const globalFakeCount = stat ? stat.globalFakeCount : 0; 

//     // Frontend ko user data, real count, aur fake count ek sath bhejo
//     res.json({
//       success: true,
//  user: { ...sanitizeUser(user), createdAt: user.createdAt },
//        totalRealUsers: totalRealUsers, 
//       globalFakeCount: globalFakeCount 
//     });
//   } catch (err) {
//     console.error("Dashboard Fetch Error:", err);
//     res.status(500).json({ message: 'Server error' });
//   }
// };

// // 👤 2. Get Sponsor Name (Registration Verification ke liye)
// exports.getSponsorName = async (req, res) => {
//   try {
//     const { id } = req.params;
    
//     // 🔥 FIX: parseInt() hata diya hai taaki string ID ko direct search kar sake
//     const sponsor = await User.findOne({ userId: id });
    
//     if (!sponsor) {
//       return res.status(404).json({ message: 'Invalid Sponsor' });
//     }
    
//     res.json({ name: sponsor.name });
//   } catch (err) {
//     res.status(500).json({ message: 'Error fetching sponsor' });
//   }
// };

 

 


// C:\Users\HP\Desktop\worldfinance24\backend\controllers\userController.js

const User = require('../models/User');
const sanitizeUser = require('../utils/sanitizeUser');
const SystemStat = require('../models/SystemStat');

// 1. Get User By ID (Dashboard)
exports.getUserById = async (req, res) => {
  try {
    const targetUserId = req.params.userId || req.params.id;

    if (!targetUserId) {
      return res.status(400).json({
        message: 'User ID is required'
      });
    }

    const user = await User.findOne({
      userId: targetUserId
    }).select("+usdtBep20Balance");

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    // Total Real Users
    const totalRealUsers = await User.countDocuments({
      isToppedUp: true
    });

    // Total Fake Users
    const stat = await SystemStat.findOne();
    const globalFakeCount = stat ? stat.globalFakeCount : 0;

    // ==========================================
    // GET USER + SANITIZE DEBUG LOGS
    // ==========================================
    console.log("\n========== GET USER API DEBUG ==========");
    console.log("REQUESTED USER ID:", targetUserId);
    console.log("DATABASE USER ID:", user.userId);

    console.log("DB directIncome:", user.directIncome);
    console.log("DB totalDirectIncome:", user.totalDirectIncome);

    console.log("DB levelIncome:", user.levelIncome);
    console.log("DB totalLevelIncome:", user.totalLevelIncome);

    // Sanitize user only once
    const sanitized = sanitizeUser(user);

    console.log("SANITIZED directIncome:", sanitized.directIncome);
    console.log("SANITIZED totalDirectIncome:", sanitized.totalDirectIncome);

    console.log("SANITIZED levelIncome:", sanitized.levelIncome);
    console.log("SANITIZED totalLevelIncome:", sanitized.totalLevelIncome);

    console.log("SANITIZED totalEarnings:", sanitized.totalEarnings);

    console.log("FINAL API USER DATA:", {
      userId: sanitized.userId,
      directIncome: sanitized.directIncome,
      totalDirectIncome: sanitized.totalDirectIncome,
      totalEarnings: sanitized.totalEarnings
    });

    console.log("TOTAL REAL USERS:", totalRealUsers);
    console.log("GLOBAL FAKE COUNT:", globalFakeCount);
    console.log("========== END GET USER DEBUG ==========\n");

    // Send response to frontend
    return res.json({
      success: true,
      user: {
        ...sanitized,
        createdAt: user.createdAt
      },
      totalRealUsers: totalRealUsers,
      globalFakeCount: globalFakeCount
    });

  } catch (err) {
    console.error("Dashboard Fetch Error:", err);

    return res.status(500).json({
      message: 'Server error'
    });
  }
};


// 2. Get Sponsor Name
exports.getSponsorName = async (req, res) => {
  try {
    const { id } = req.params;

    const sponsor = await User.findOne({
      userId: id
    });

    if (!sponsor) {
      return res.status(404).json({
        message: 'Invalid Sponsor'
      });
    }

    return res.json({
      name: sponsor.name
    });

  } catch (err) {
    console.error("Get Sponsor Name Error:", err);

    return res.status(500).json({
      message: 'Error fetching sponsor'
    });
  }
};

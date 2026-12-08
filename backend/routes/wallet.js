const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/User');
const Deposit = require('../models/Deposit');
const Withdrawal = require('../models/Withdrawal');
const Transaction = require('../models/Transaction');
const Setting = require('../models/Setting');
 const TopUp = require('../models/TopUp');
const Package = require('../models/Package');
const ethers = require("ethers"); // ✅ add this
const DummyUser = require("../models/DummyUser"); 
const DummyTransaction = require("../models/DummyTransaction"); 
 
 const authMiddleware = require("../middleware/authMiddleware"); // sets req.user
const checkFeature = require("../middleware/checkFeatureEnabled");
// routes wali file ke sabse upar:
const walletController = require('../controllers/walletController');
const transferController = require('../controllers/transferController'); // Ye import hona zaroori hai

const withdrawalController = require('../controllers/withdrawalController'); // Apna naya controller import kiya
// Helper: Get Settings
const getSettings = async () => await Setting.findOne();
// 🔹 Get Wallet Balance
// ✅ Fetch wallet balance
// GET /api/wallet/:userId



router.get("/admin-address", (req, res) => {
  const address = process.env.PLATFORM_WALLET;
  res.json({ address });
});

 


 
 

 


// ==========================================
// ✅ HELPER: Get Lifetime Incomes (Har type ki total earning)
// ==========================================
 

// ==========================================
// ✅ HELPER: Get Lifetime Incomes (Har type ki total earning)
// ==========================================
const getLifetimeIncomes = async (userId) => {
  const numericId = Number(userId);

  // Fetch sum of all incomes from Transaction history (Added "reward_income")
  const txns = await Transaction.find({
    userId: numericId,
    type: { $in: ["direct_income", "level_income", "plan_income", "spin_income", "binary_income", "reward_income"] },
  });

  let direct = 0;
  let level  = 0;
  let plan   = 0;
  let spin   = 0;
  let binary = 0;
  let reward = 0; // Naya variable reward ke liye

  for (const t of txns) {
    const amt = t.amount ? parseFloat(t.amount.toString()) : 0;
    if (t.type === "direct_income")  direct += amt;
    if (t.type === "level_income")   level  += amt;
    if (t.type === "plan_income")    plan   += amt;
    if (t.type === "spin_income")    spin   += amt;
    if (t.type === "binary_income")  binary += amt;
    if (t.type === "reward_income")  reward += amt; // Reward amount jodo
  }

  return { direct, level, plan, spin, binary, reward };
};


const packageEarnings = {
    10: [2, 3, 5, 5, 5],
  30: [5, 10, 15, 15, 15],
  60: [10, 20, 30, 30, 30],
  120: [20, 40, 60, 60, 60],
  240: [40, 80, 120, 120, 120],
  480: [80, 160, 240, 240, 240],
  960: [160, 320, 480, 480, 480]
};

const unlockDays = [3, 13, 43, 73, 103];

// ✅ NEW FUNCTION
// ✅ UPDATED FUNCTION 1: calculatePackageEarnings
// 🔥 Aaj ki date set kar di (Cut-off date)
const RULE_CHANGE_DATE = new Date("2026-05-06T14:30:00+05:30").getTime();

// ✅ UPDATED FUNCTION 1: calculatePackageEarnings
const calculatePackageEarnings = (packages, planKey) => {
  const filtered = (packages || []).filter(p => p.plan === planKey);
  let total = 0;

  const package30 = (packages || []).find(p => p.amount === 30);

  filtered.forEach(pkg => {
    const earningsArray = packageEarnings[pkg.amount];
    if (!earningsArray) return;

    let effectiveStartDate = pkg.startDate; // Default: Original Date

    if (pkg.amount === 10) {
      if (!package30) {
        // Agar 30 nahi liya toh income 0 (Timer ruka hua hai)
        return; 
      } else {
        // Agar 30 liya hai, toh check karo kab liya?
        const pkg30Time = new Date(package30.startDate).getTime();
        if (pkg30Time >= RULE_CHANGE_DATE) {
          // Naya user: Aaj ya aaj ke baad 30 liya hai, toh 30 ki date use hogi
          effectiveStartDate = package30.startDate;
        }
        // Purane users ke liye else ki zaroorat nahi, wo original date hi use karenge
      }
    }

    const diffDays = Math.floor((Date.now() - new Date(effectiveStartDate)) / (1000 * 60 * 60 * 24));

    if (diffDays >= unlockDays[0]) total += earningsArray[0];
    if (diffDays >= unlockDays[1]) total += earningsArray[1];
    if (diffDays >= unlockDays[2]) total += earningsArray[2];
    if (diffDays >= unlockDays[3]) total += earningsArray[3];
    if (diffDays >= unlockDays[4]) total += earningsArray[4];
  });

  return total;
};


// ✅ UPDATED FUNCTION 2: getLevelUnlockData
const getLevelUnlockData = (pkg, level, packages) => {
  let effectiveStartDate = pkg.startDate; 

  if (pkg.amount === 10) {
    const package30 = (packages || []).find(p => p.amount === 30);
    if (!package30) {
      return { isUnlocked: false, timeLeft: "Activate the $30 package to start your timer." };
    } else {
      const pkg30Time = new Date(package30.startDate).getTime();
      if (pkg30Time >= RULE_CHANGE_DATE) {
         // Naya user
         effectiveStartDate = package30.startDate;
      }
    }
  }

  const diffDays = Math.floor((Date.now() - new Date(effectiveStartDate)) / (1000 * 60 * 60 * 24));
  const requiredDays = unlockDays[level];

  if (requiredDays === undefined) {
    return { isUnlocked: false, timeLeft: "Invalid Level" };
  }

  const isUnlocked = diffDays >= requiredDays;
  let timeLeft = "";

  if (!isUnlocked) {
    const daysLeft = requiredDays - diffDays;
    timeLeft = `${daysLeft} days remaining`;
  }

  return { isUnlocked, timeLeft };
};
 
 
// 🧾 GET /wallet/deposit-history/:userId
router.get('/deposit-history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const numericUserId = Number(userId);

    if (isNaN(numericUserId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const deposits = await Deposit.find({ userId: numericUserId }).sort({ createdAt: -1 });
    res.json(deposits); // ✅ Backend directly array return kar raha hai []
  } catch (err) {
    console.error('Error fetching deposit history:', err);
    res.status(500).json({ message: 'Server error' });
  }
});


// 🔹 Wallet Transfer
const bcrypt = require('bcrypt');

 
 

// 🔹 Calculate total withdrawn from DB
async function getTotalWithdrawn(userId) {
  const result = await Withdrawal.aggregate([
    { $match: { userId, status: { $in: ["completed", "processed"] } } },
    { $group: { _id: null, total: { $sum: "$grossAmount" } } }
  ]);
  return result[0]?.total || 0;
}

 

// ======================================================
// 🚀 USDT BEP20 TRANSFER ROUTE (Strict Downline Only)
// ======================================================
// ======================================================
// 🚀 USDT BEP20 TRANSFER ROUTE (Strict Downline Only)
// ======================================================
router.post('/usdt-bep20-transfer', authMiddleware, async (req, res) => {
  try {
    // 🔥 FIX: Sender ki ID authMiddleware (req.user) se lenge
    const { toUserId, amount, transactionPassword } = req.body;
    const senderId = req.user.userId;

    // 🛑 Validation Checks
    if (!toUserId || !amount || !transactionPassword) {
        return res.status(400).json({ message: "Missing required fields." });
    }

    const [sender, receiver] = await Promise.all([
      User.findOne({ userId: Number(senderId) }),
      User.findOne({ userId: Number(toUserId) }),
    ]);

    if (!sender) return res.status(404).json({ message: 'Sender not found' });
    if (!receiver) return res.status(404).json({ message: 'Recipient not found' });

    // 🛑 SELF-TRANSFER BLOCK
    if (sender.userId === receiver.userId) {
        return res.status(400).json({ message: 'You cannot transfer funds to yourself.' });
    }

    const amt = Number(amount);
    
    // ✨ LIMIT CHECK: Minimum $10
    if (amt < 10) return res.status(400).json({ message: "Minimum transfer amount is $10" });

    // ✨ INTEGER CHECK: Koi decimal nahi
    if (amt % 1 !== 0) return res.status(400).json({ message: "Decimals not allowed. Please enter a whole number." });

    // 🔥 PROMO USER LOGIC 
    if (sender.role === "promo") {
        sender.usdtBep20Balance -= amt;
        receiver.usdtBep20Balance = (receiver.usdtBep20Balance || 0) + amt;
        await sender.save();
        await receiver.save();
        return res.json({ message: 'USDT BEP20 Transfer successful (Promo Mode)' });
    }

    // ============================================
    // 🛡️ STRICT RULES & CHECKS START
    // ============================================

    // 🛑 RULE 1: PASSWORD CHECK
    const isPasswordValid = (transactionPassword.toLowerCase() === sender.transactionPassword.toLowerCase());
    if (!isPasswordValid) {
      return res.status(403).json({ message: 'Invalid transaction password' });
    }

    // 🛑 RULE 2: USDT BEP20 BALANCE CHECK & LEADER RESERVE LOGIC 🔥
    const currentBalance = sender.usdtBep20Balance || 0;

    if (currentBalance < amt) {
      return res.status(400).json({ message: 'Insufficient USDT BEP20 balance' });
    }

    // NAYA LOGIC: Leader & Superleader ko transfer ke baad minimum $30 rakhna hoga
    if (sender.role === 'leader' ) {
        if ((currentBalance - amt) < 30) {
            const maxAllowed = Math.max(0, currentBalance - 30);
            return res.status(400).json({ 
                message: `Transfer Denied! you  must maintain a mandatory $30  in USDT BEP20 Wallet. You can transfer a maximum of $${maxAllowed}.` 
            });
        }
    }

    // 🛑 RULE 3: STRICT DOWNLINE CHECK
    let isDownline = false;
    let currentSponsorId = receiver.sponsorId;
    let depth = 0;
    const maxDepth = 1000; 

    while (currentSponsorId && depth < maxDepth) {
      if (Number(currentSponsorId) === Number(sender.userId)) {
        isDownline = true; 
        break;
      }
      
      const uplineUser = await User.findOne({ userId: Number(currentSponsorId) }).lean();
      if (!uplineUser) break; 
      
      currentSponsorId = uplineUser.sponsorId;
      depth++;
    }

    if (!isDownline) {
      return res.status(403).json({ message: 'Transfer restricted. You can only transfer USDT BEP20 to your direct or downline team members.' });
    }

    // ============================================
    // 💸 USDT BEP20 TRANSFER EXECUTION
    // ============================================
    sender.usdtBep20Balance -= amt;
    receiver.usdtBep20Balance = (receiver.usdtBep20Balance || 0) + amt;

    await sender.save();
    await receiver.save();

    const Transaction = require('../models/Transaction'); 
    
    // Sender Log
    await Transaction.create({
      userId: sender.userId,
      type: 'transfer', 
      source: 'usdt_bep20',
      fromUserId: sender.userId,
      toUserId: receiver.userId,
      amount: amt,
      grossAmount: amt,
      status: 'success',
      description: `Transferred $${amt} USDT BEP20 to Downline ID #${receiver.userId}`,
      date: new Date()
    });

    // Receiver Log 
    await Transaction.create({
      userId: receiver.userId,
      type: 'credit',
      source: 'usdt_bep20_transfer',
      fromUserId: sender.userId,
      toUserId: receiver.userId,
      amount: amt,
      grossAmount: amt,
      status: 'success',
      description: `Received $${amt} USDT BEP20 from Upline ID #${sender.userId}`,
      date: new Date()
    });

    res.json({ success: true, message: `Successfully transferred $${amt} USDT BEP20 to ${receiver.name}.` });

  } catch (err) {
    console.error("USDT BEP20 Transfer error:", err);
    res.status(500).json({ message: 'USDT BEP20 Transfer failed due to server error' });
  }
});


// ==============================================================
// 🔥 PROMO USDT BEP20 TRANSFER ROUTE (For Promo Users Only)
// ==============================================================
router.post("/promo-usdt-bep20-transfer", authMiddleware, async (req, res) => {
  try {
    const { amount, transactionPassword } = req.body;

    const currentUser = await User.findOne({ userId: req.user.userId });
    if (!currentUser) return res.status(404).json({ message: "User not found" });

    // 🛡️ Role Security Check
    if (currentUser.role !== "promo") {
      return res.status(403).json({ message: "Unauthorized: For promo users only." });
    }

    // 1. Password Check
    const isPasswordValid = (transactionPassword.toLowerCase() === currentUser.transactionPassword.toLowerCase());
    if (!isPasswordValid) return res.status(403).json({ message: "Invalid Transaction Password." });

    // 2. Amount Limits ($10 to $1000)
    const amt = Number(amount);
    if (amt < 10 || amt > 1000) {
      return res.status(400).json({ message: "Promo transfer amount must be between $10 and $1000." });
    }
    if (amt % 1 !== 0) {
      return res.status(400).json({ message: "Decimals not allowed. Please enter a whole number." });
    }

    // ==========================================
    // 3. 🔥 90% ARRAY / 10% DATABASE LOGIC
    // ==========================================
    const indianNames = [
        "Ruhan Abbasi", "Jagat Solanki", "Rajdeep Vanzara", "Hemant Chauda", "Pravin Dabhi",
        "Dharmesh Gohil", "Kalpesh Vadher", "Mahendra Chudasama", "Bharat Sarvaiya", "Kirit Khachar",
        "Nirav Barad", "Faizan Husaini", "Mikaeel Nizari", "Aqib Abbasi", "Shadman Faruqi",
        "Yahya Rizwan", "Sufyan Qadri", "Reyan Firdausi", "Arham Kashmiri", "Azaan Madani",
        "Huzaif Husaini", "Devjit Rongpi", "Bikram Terang", "Rupam Engti", "Pranjal Bey",
        "Madhab Daimary", "Rituram Basumatari", "Dipen Narzary", "Anup Teron", "Jitul Kemprai",
        "Bhaben Ronghang", "Moin Faruqi", "Naeem Abbasi", "Fardeen Nizari", "Talha Husaini",
        "Azeem Rizwan", "Sameeh Qadri", "Ariz Firdausi", "Noman Kashmiri", "Rafey Madani",
        "Ayaan Abbasi", "Shivendra Chaudhary", "Kundan Rajak", "Nawal Kishore", "Devesh Tanti",
        "Raghav Prasad", "Lalan Mandal", "Gautam Sinha", "Arun Chaurasia", "Bipin Sah",
        "Shashi Ranjan", "Ritesh Barnwal", "Madhav Rai", "Neeraj Keshri", "Ujjwal Bhagat",
        "Sudhanshu Kumar", "Pritam Das", "Dilip Mahto", "Vivekanand Pandit", "Anmol Raut",
        "Shivam Pasi", "Rajnish Goswami", "Chirag Teli", "Prakash Lohar", "Adarsh Kahar",
        "Hemant Nonia", "Sanjiv Beldar", "Anup Kanu", "Ravikant Sonar", "Ajeet Halwai",
        "Niranjan Baniya", "Mithun Koiri", "Rajan Mallah", "Rupesh Bind", "Satyendra Kevat",
        "Vikas Bharati", "Anil Tatwa", "Prashant Dom", "Manjeet Turha", "Sushil Hajam",
        "Dhananjay Kalwar", "Kartik Bhumihar", "Ashutosh Kamat", "Shubham Kaharwar", "Rohit Dhanuk",
        "Abhay Chero", "Nitesh Khatik", "Gaurav Bauri", "Mukul Pande", "Tej Narayan",
        "Harshvardhan Karna", "Lokesh Bisen", "Surendra Khawas", "Akhilesh Baitha", "Bhanu Rautia",
        "Vimal Godhi", "Pawan Kewat", "Chandan Kapar", "Rakesh Kurmi", "Aman Gaddi",
        "Dheeraj Thami", "Krishna Puri", "Ankit Nath", "Vivek Gorait", "Rajeev Kharwar",
        "Umesh Dangi", "Prem Rishi", "Mohan Bhar", "Kailash Giri", "Manoj Saday",
        "Shiv Kumar Mehto", "Rituraj Panika", "Nandan Aheer", "Saurabh Karmali", "Pradeep Bhuiyan",
        "Ravi Kharadi", "Yogesh Bhokta", "Ajay Bantar", "Deepak Mahuri", "Abhinav Basfor",
        "Vinod Pasiwan", "Pankaj Kharik", "Niraj Patwa", "Rajat Beldar", "Santosh Kori",
        "Shyam Dholi", "Pramod Chik", "Anurag Barhi", "Vikrant Rajwar", "Mukesh Banjara",
        "Sandeep Bhuihar", "Kundan Turi", "Harendra Khatikwar", "Shailesh Ghosh", "Amit Kewari",
        "Ranjan Paneri", "Brijesh Lohra", "Naveen Kharot", "Uday Bhaskar", "Rupak Dutta",
        "Mithilesh Dev", "Aravind Subramanian", "Harpreet Sandhu", "Vivek Tiwari", "Kishore Reddy",
        "Jignesh Patel", "Rakesh Mahato", "Karthikeyan Iyer", "Gurvinder Brar", "Anurag Shukla",
        "Srinivas Rao", "Dhaval Shah", "Prakash Munda", "Saravanan Krishnan", "Maninder Gill",
        "Amit Dwivedi", "Venkatesh Naidu", "Hardik Mehta", "Rajesh Soren", "Muthukumar Raman",
        "Ruhan Abbasi", "Jagat Solanki", "Rajdeep Vanzara", "Hemant Chauda", "Pravin Dabhi",
        "Dharmesh Gohil", "Kalpesh Vadher", "Mahendra Chudasama", "Bharat Sarvaiya", "Kirit Khachar",
        "Nirav Barad", "Faizan Husaini", "Mikaeel Nizari", "Aqib Abbasi", "Shadman Faruqi",
        "Yahya Rizwan", "Sufyan Qadri", "Reyan Firdausi", "Arham Kashmiri", "Azaan Madani",
        "Huzaif Husaini", "Devjit Rongpi", "Bikram Terang", "Rupam Engti", "Pranjal Bey",
        "Madhab Daimary", "Rituram Basumatari", "Dipen Narzary", "Anup Teron", "Jitul Kemprai",
        "Bhaben Ronghang", "Moin Faruqi", "Naeem Abbasi", "Fardeen Nizari", "Talha Husaini",
        "Azeem Rizwan", "Sameeh Qadri", "Ariz Firdausi", "Noman Kashmiri", "Rafey Madani",
        "Ayaan Abbasi", "Shivendra Chaudhary", "Kundan Rajak", "Nawal Kishore", "Devesh Tanti",
        "Raghav Prasad", "Lalan Mandal", "Gautam Sinha", "Arun Chaurasia", "Bipin Sah",
        "Shashi Ranjan", "Ritesh Barnwal", "Madhav Rai", "Neeraj Keshri", "Ujjwal Bhagat",
        "Sudhanshu Kumar", "Pritam Das", "Dilip Mahto", "Vivekanand Pandit", "Anmol Raut",
        "Shivam Pasi", "Rajnish Goswami", "Chirag Teli", "Prakash Lohar", "Adarsh Kahar",
        "Hemant Nonia", "Sanjiv Beldar", "Anup Kanu", "Ravikant Sonar", "Ajeet Halwai",
        "Niranjan Baniya", "Mithun Koiri", "Rajan Mallah", "Rupesh Bind", "Satyendra Kevat",
        "Vikas Bharati", "Anil Tatwa", "Prashant Dom", "Manjeet Turha", "Sushil Hajam",
        "Dhananjay Kalwar", "Kartik Bhumihar", "Ashutosh Kamat", "Shubham Kaharwar", "Rohit Dhanuk",
        "Abhay Chero", "Nitesh Khatik", "Gaurav Bauri", "Mukul Pande", "Tej Narayan",
        "Harshvardhan Karna", "Lokesh Bisen", "Surendra Khawas", "Akhilesh Baitha", "Bhanu Rautia",
        "Vimal Godhi", "Pawan Kewat", "Chandan Kapar", "Rakesh Kurmi", "Aman Gaddi",
        "Dheeraj Thami", "Krishna Puri", "Ankit Nath", "Vivek Gorait", "Rajeev Kharwar",
        "Umesh Dangi", "Prem Rishi", "Mohan Bhar", "Kailash Giri", "Manoj Saday",
        "Shiv Kumar Mehto", "Rituraj Panika", "Nandan Aheer", "Saurabh Karmali", "Pradeep Bhuiyan",
        "Ravi Kharadi", "Yogesh Bhokta", "Ajay Bantar", "Deepak Mahuri", "Abhinav Basfor",
        "Vinod Pasiwan", "Pankaj Kharik", "Niraj Patwa", "Rajat Beldar", "Santosh Kori",
        "Shyam Dholi", "Pramod Chik", "Anurag Barhi", "Vikrant Rajwar", "Mukesh Banjara",
        "Sandeep Bhuihar", "Kundan Turi", "Harendra Khatikwar", "Shailesh Ghosh", "Amit Kewari",
        "Ranjan Paneri", "Brijesh Lohra", "Naveen Kharot", "Uday Bhaskar", "Rupak Dutta",
        "Mithilesh Dev", "Aravind Subramanian", "Harpreet Sandhu", "Vivek Tiwari", "Kishore Reddy",
        "Jignesh Patel", "Rakesh Mahato", "Karthikeyan Iyer", "Gurvinder Brar", "Anurag Shukla",
        "Srinivas Rao", "Dhaval Shah", "Prakash Munda", "Saravanan Krishnan", "Maninder Gill",
        "Amit Dwivedi", "Venkatesh Naidu", "Hardik Mehta", "Rajesh Soren", "Muthukumar Raman",
        
        // 🔥 Naye Add Kiye Gaye 5x Names (Mixed Indian Regions)
        "Rahul Sharma", "Vikram Singh", "Anand Desai", "Rajat Verma", "Gaurav Joshi",
        "Kunal Kapoor", "Naveen Yadav", "Sanjay Gupta", "Punit Malhotra", "Varun Chauhan",
        "Sunil Agarwal", "Vishal Thakur", "Kamal Kadam", "Arjun Nair", "Suresh Pillai",
        "Ajit Pawar", "Prateek Jain", "Rohan Mehta", "Tariq Ansari", "Zeeshan Ali",
        "Imran Sheikh", "Farhan Khan", "Danish Qureshi", "Armaan Malik", "Salman Baig",
        "Abhishek Banerjee", "Sourav Chatterjee", "Arup Dasgupta", "Tapas Bose", "Bimal Sen",
        "Kamlesh Oza", "Mayank Trivedi", "Ronak Bhatt", "Parth Mistry", "Dhruv Patel",
        "Navjot Sidhu", "Harjinder Dhillon", "Amritpal Singh", "Tejinder Kaur", "Paramjit Grewal",
        "Pranav Kulkarni", "Tejas Deshmukh", "Nitin Shinde", "Swapnil Kale", "Ganesh Patil",
        "Yusuf Pathan", "Firoz Sayyad", "Riyaz Ahmed", "Shabbir Hussain", "Wasim Akram",
        "Aditya Chaurasia", "Rishabh Pandey", "Sachin Tiwari", "Gagan Tripathi", "Bhuvan Bam",
        "Manish Sisodia", "Lalit Modi", "Karan Johar", "Tarun Gogoi", "Hiranya Borah",
        "Jeetendra Kalita", "Bhaskar Phukan", "Anshuman Barua", "Nayan Saikia", "Kishore Hazarika",
        "Babu Namboothiri", "Jayan Menon", "Krishnan Nambiar", "Madhavan Varma", "Rajan Kurien",
        "Sundar Pichai", "Narayan Murthy", "Satya Nadella", "Chetan Bhagat", "Ashish Vidyarthi",
        "Milind Soman", "Rahul Dravid", "Sourav Ganguly", "VVS Laxman", "Zaheer Khan",
        "Irfan Pathan", "Mohammad Kaif", "Anil Kumble", "Javagal Srinath", "Ashish Nehra",
        "Murali Kartik", "Parthiv Patel", "Dinesh Karthik", "Robin Uthappa", "Manish Pandey",
        "Kedar Jadhav", "Ambati Rayudu", "Stuart Binny", "Piyush Chawla", "Amit Mishra",
        "Jaydev Unadkat", "Umesh Yadav", "Mohammed Shami", "Bhuvneshwar Kumar", "Ishant Sharma",
        "Nadeem Saifi", "Shravan Rathod", "Anand Milind", "Jatin Pandit", "Lalit Pandit",
        "Sameer Anjaan", "Javed Akhtar", "Gulzar Deenvi", "Prasoon Joshi", "Irshad Kamil",
        "Amitabh Bhattacharya", "Swanand Kirkire", "Manoj Muntashir", "Kausar Munir", "Varun Grover",
        "Piyush Mishra", "Arijit Singh", "Shaan Mukherjee", "Sonu Nigam", "Udit Narayan",
        "Kumar Sanu", "Abhijeet Bhattacharya", "Babul Supriyo", "Kailash Kher", "Mohit Chauhan",
        "Rajat Tokas", "Paridhi Sharma", "Karan Singh Grover", "Karan Wahi", "Rithvik Dhanjani",
        "Ravi Dubey", "Sargun Mehta", "Nia Sharma", "Krystle D'Souza", "Hina Khan",
        "Divyanka Tripathi", "Anita Hassanandani", "Surbhi Jyoti", "Surbhi Chandna", "Shivangi Joshi",
        "Mohsin Khan", "Harshad Chopda", "Shaheer Sheikh", "Zain Imam", "Pearl V Puri",
        "Dheeraj Dhoopar", "Shraddha Arya", "Ruhi Chaturvedi", "Manit Joura", "Sanjay Gagnani",
        "Vikas Gupta", "Shilpa Shinde", "Gauahar Khan", "Tanishaa Mukerji", "Karishma Tanna",
        "Gautam Gulati", "Prince Narula", "Rishabh Sinha", "Manveer Gurjar", "Bani Judge",
        "Shilpa Shetty", "Raj Kundra", "Shamita Shetty", "Rajiv Adatia", "Rakhi Sawant",
        "Rahul Vaidya", "Aly Goni", "Jasmin Bhasin", "Rubina Dilaik", "Abhinav Shukla",
        "Eijaz Khan", "Pavitra Punia", "Nishant Bhat", "Pratik Sehajpal", "Divya Agarwal",
        "Varun Sood", "Rannvijay Singha", "Neha Dhupia", "Karan Kundrra", "Tejasswi Prakash",
        "Shiv Thakare", "Priyanka Chahar", "Ankit Gupta", "Archana Gautam", "Soundarya Sharma",
        "Shalin Bhanot", "Tina Datta", "Gautam Vig", "Nimrit Ahluwalia", "Abdu Rozik",
        "MC Stan", "Sajid Khan", "Sumbul Touqeer", "Sreejita De", "Vikkas Manaktala",
        "Anurag Kashyap", "Vikramaditya Motwane", "Dibakar Banerjee", "Zoya Akhtar", "Kiran Rao",
        "Farhan Akhtar", "Ritesh Sidhwani", "Aditya Chopra", "Yash Chopra", "Karan Johar",
        "Sanjay Bhansali", "Rajkumar Hirani", "Vidhu Vinod", "Rakeysh Omprakash", "Ashutosh Gowariker",
        "Rohit Shetty", "Imtiaz Ali", "Vishal Bhardwaj", "Shoojit Sircar", "Neeraj Pandey",
        "Kabir Khan", "Ali Abbas", "Prabhu Deva", "Remo D'Souza", "Farah Khan",
        "Sajid Nadiadwala", "Boney Kapoor", "Anil Kapoor", "Sanjay Kapoor", "Arjun Kapoor",
        "Janhvi Kapoor", "Khushi Kapoor", "Sonam Kapoor", "Rhea Kapoor", "Harsh Varrdhan",
        "Pankaj Tripathi", "Nawazuddin Siddiqui", "Manoj Bajpayee", "Kay Kay Menon", "Rajkummar Rao",
        "Ayushmann Khurrana", "Vicky Kaushal", "Sushant Singh", "Varun Dhawan", "Sidharth Malhotra",
        "Karthik Aaryan", "Tiger Shroff", "Ranveer Singh", "Ranbir Kapoor", "Imran Khan",
        "Abhishek Bachchan", "Amitabh Bachchan", "Shah Rukh Khan", "Salman Khan", "Aamir Khan",
        "Saif Ali Khan", "Akshay Kumar", "Ajay Devgn", "Suniel Shetty", "Jackie Shroff",
        "Govinda Ahuja", "Mithun Chakraborty", "Dharmendra Deol", "Sunny Deol", "Bobby Deol",
        "Rishi Kapoor", "Randhir Kapoor", "Rajeev Kapoor", "Shashi Kapoor", "Shammi Kapoor",
        "Raj Kapoor", "Dilip Kumar", "Dev Anand", "Guru Dutt", "Ashok Kumar",
        "Kishore Kumar", "Pran Sikand", "Amrish Puri", "Om Puri", "Anupam Kher",
        "Naseeruddin Shah", "Paresh Rawal", "Boman Irani", "Kader Khan", "Shakti Kapoor",
        "Gulshan Grover", "Prakash Raj", "Sonu Sood", "Rana Daggubati", "Prabhas Raju",
        "Allu Arjun", "Ram Charan", "N. T. Rama Rao", "Mahesh Babu", "Pawan Kalyan",
        "Chiranjeevi Konidela", "Nagarjuna Akkineni", "Venkatesh Daggubati", "Balakrishna Nandamuri", "Ravi Teja",
        "Vijay Chandrasekhar", "Ajith Kumar", "Suriya Sivakumar", "Vikram Kennedy", "Dhanush Kasthuri",
        "Silambarasan Thesingu", "Karthi Sivakumar", "Vishal Reddy", "Arya Jamshad", "Jayam Ravi",
        "Sivakarthikeyan Doss", "Vijay Sethupathi", "Fahadh Faasil", "Dulquer Salmaan", "Nivin Pauly",
        "Tovino Thomas", "Prithviraj Sukumaran", "Asif Ali", "Biju Menon", "Kunchacko Boban",
        "Jayaram Subramaniam", "Dileep Gopalakrishnan", "Mammootty Panaparambil", "Mohanlal Viswanathan", "Suresh Gopi",
        "Upendra Rao", "Puneeth Rajkumar", "Shiva Rajkumar", "Sudeep Sanjeev", "Darshan Thoogudeepa",
        "Yash Gowda", "Rakshit Shetty", "Rishab Shetty", "Dhruva Sarja", "Ganesh Balakrishna",
        "Sriimurali Vidyasagar", "Prem Kumar", "Prajwal Devaraj", "Chiranjeevi Sarja", "Nenapirali Prem",
        "Ravi Chandran", "Ambarish Amar", "Vishnuvardhan Sampath", "Shankar Nag", "Ananth Nag",
        "Saurav Ganguly", "Rahul Dravid", "V. V. S. Laxman", "Sachin Tendulkar", "Virender Sehwag",
        "Gautam Gambhir", "Shikhar Dhawan", "Rohit Sharma", "Virat Kohli", "Cheteshwar Pujara",
        "Ajinkya Rahane", "K. L. Rahul", "Shreyas Iyer", "Manish Pandey", "Suryakumar Yadav",
        "Rishabh Pant", "Hardik Pandya", "Krunal Pandya", "Ravindra Jadeja", "Ravichandran Ashwin",
        "Harbhajan Singh", "Anil Kumble", "Pragyan Ojha", "Amit Mishra", "Yuzvendra Chahal",
        "Kuldeep Yadav", "Zaheer Khan", "Ashish Nehra", "Irfan Pathan", "Munaf Patel",
        "Ishant Sharma", "Umesh Yadav", "Mohammed Shami", "Bhuvneshwar Kumar", "Jasprit Bumrah",
        "Mohammed Siraj", "Shardul Thakur", "Navdeep Saini", "T. Natarajan", "Deepak Chahar",
        "Piyush Chawla", "Rahul Chahar", "Washington Sundar", "Axar Patel", "Rahul Tewatia",
        "Shivendra Shekhawat", "Rananjay Rathore", "Bhairav Singh", "Umed Singh", "Tejpal Bhati",
        "Narayan Das", "Shambhu Nath", "Kamleshwar Prasad", "Ghanshyam Tiwari", "Hariom Gupta",
        "Purushottam Lal", "Radheshyam Sharma", "Kanhaiya Lal", "Sitaram Verma", "Ramlal Chaudhary",
        "Govind Ballabh", "Kedar Nath", "Badrinath Pandey", "Shivshankar Menon", "Gauri Shankar",
        "Uma Shankar", "Bhavani Shankar", "Ravi Shankar", "Uday Shankar", "Abhay Shankar",
        "Dinbandhu Mahato", "Kripasindhu Das", "Anukul Chandra", "Bhabatosh Manna", "Subhashis Roy",
        "Prosenjit Chatterjee", "Dev Adhikari", "Jeet Madnani", "Abir Chatterjee", "Parambrata Biswas",
        "Jisshu Sengupta", "Rudranil Ghosh", "Saswata Chatterjee", "Ankush Hazra", "Soham Chakraborty",
        "Hiran Chatterjee", "Rahul Banerjee", "Ritwick Chakraborty", "Abanindranath Tagore", "Gaganendranath Tagore",
        "Satyajit Ray", "Ritwik Ghatak", "Mrinal Sen", "Tapan Sinha", "Tarun Majumdar",
        "Uttam Kumar", "Soumitra Chatterjee", "Chhabi Biswas", "Pahari Sanyal", "Bhanu Bandyopadhyay",
        "Robi Ghosh", "Utpal Dutt", "Amol Palekar", "Farooq Shaikh", "Deven Verma",
        "Asrani", "Jagdeep", "Johnny Walker", "Mehmood Ali", "Mukri",
        "Tun Tun", "Johnny Lever", "Rajpal Yadav", "Sanjay Mishra", "Vijay Raaz",
        "Brahmanandam Kanneganti", "Ali Basha", "Sunil Varma", "Vennela Kishore", "Raghu Babu"
    ];

    let randomName = "";
    let randomFakeId = "";
    const chance = Math.random() * 100;

    if (chance <= 30) {
      // 90% CHANCE: Naya 7-digit ID
      randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
      randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
    } else {
      // 10% CHANCE: Purana FakeUser
      const FakeUser = require('../models/FakeUser'); 
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

      const fakeUsers = await FakeUser.aggregate([
        { $match: { date: { $lte: threeDaysAgo } } },
        { $sample: { size: 1 } }
      ]);

      if (fakeUsers && fakeUsers.length > 0) {
        randomName = fakeUsers[0].name;
        randomFakeId = fakeUsers[0].userId;
      } else {
        randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
        randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
      }
    }

    // ==========================================
    // 4. RECORD IN DUMMY TRANSACTION
    // ==========================================
    const DummyTransaction = require('../models/DummyTransaction'); 

    await DummyTransaction.create({
      userId: currentUser.userId,
      generatedId: randomFakeId, 
      amount: amt, 
      type: "transfer", // "usdt_bep20_transfer" bhi rakh sakte hain agar alag identify karna ho
      description: `Demo USDT BEP20 transfer of $${amt} sent to promo ID ${randomFakeId}`,
      date: new Date()
    });

    return res.json({ 
      success: true, 
      generatedId: randomFakeId, 
      name: randomName,
      message: `Promo USDT BEP20 transfer of $${amt} processed successfully.` 
    });

  } catch (err) {
    console.error("Promo USDT BEP20 Transfer Simulation Error:", err);
    res.status(500).json({ message: "Server processing error: " + err.message });
  }
});


 


// ==========================================
// 🔥 PROMO USER TRANSFER API (Auto Generate ID & Name)
// ==========================================
router.post("/promo-transfer", authMiddleware, async (req, res) => {
  try {
    const { amount, transactionPassword } = req.body;

    const currentUser = await User.findOne({ userId: req.user.userId });
    if (!currentUser) return res.status(404).json({ message: "User not found" });

    // 🛡️ Role Security Check
    if (currentUser.role !== "promo") {
      return res.status(403).json({ message: "Unauthorized: For promo users only." });
    }

    // 1. Password Check
    const isPasswordValid = (transactionPassword.toLowerCase() === currentUser.transactionPassword.toLowerCase());
    if (!isPasswordValid) return res.status(403).json({ message: "Invalid Transaction Password." });

    // 2. Amount Limits ($10 to $1000)
    const amt = Number(amount);
    if (amt < 10 || amt > 1000) {
      return res.status(400).json({ message: "Promo transfer amount must be between $10 and $1000." });
    }

    // ==========================================
    // 3. 🔥 90% ARRAY / 10% DATABASE LOGIC
    // ==========================================
    const indianNames = [
"Ruhan Abbasi", "Jagat Solanki", "Rajdeep Vanzara", "Hemant Chauda", "Pravin Dabhi",
    "Dharmesh Gohil", "Kalpesh Vadher", "Mahendra Chudasama", "Bharat Sarvaiya", "Kirit Khachar",
    "Nirav Barad", "Faizan Husaini", "Mikaeel Nizari", "Aqib Abbasi", "Shadman Faruqi",
    "Yahya Rizwan", "Sufyan Qadri", "Reyan Firdausi", "Arham Kashmiri", "Azaan Madani",
    "Huzaif Husaini", "Devjit Rongpi", "Bikram Terang", "Rupam Engti", "Pranjal Bey",
    "Madhab Daimary", "Rituram Basumatari", "Dipen Narzary", "Anup Teron", "Jitul Kemprai",
    "Bhaben Ronghang", "Moin Faruqi", "Naeem Abbasi", "Fardeen Nizari", "Talha Husaini",
    "Azeem Rizwan", "Sameeh Qadri", "Ariz Firdausi", "Noman Kashmiri", "Rafey Madani",
    "Ayaan Abbasi", "Shivendra Chaudhary", "Kundan Rajak", "Nawal Kishore", "Devesh Tanti",
    "Raghav Prasad", "Lalan Mandal", "Gautam Sinha", "Arun Chaurasia", "Bipin Sah",
    "Shashi Ranjan", "Ritesh Barnwal", "Madhav Rai", "Neeraj Keshri", "Ujjwal Bhagat",
    "Sudhanshu Kumar", "Pritam Das", "Dilip Mahto", "Vivekanand Pandit", "Anmol Raut",
    "Shivam Pasi", "Rajnish Goswami", "Chirag Teli", "Prakash Lohar", "Adarsh Kahar",
    "Hemant Nonia", "Sanjiv Beldar", "Anup Kanu", "Ravikant Sonar", "Ajeet Halwai",
    "Niranjan Baniya", "Mithun Koiri", "Rajan Mallah", "Rupesh Bind", "Satyendra Kevat",
    "Vikas Bharati", "Anil Tatwa", "Prashant Dom", "Manjeet Turha", "Sushil Hajam",
    "Dhananjay Kalwar", "Kartik Bhumihar", "Ashutosh Kamat", "Shubham Kaharwar", "Rohit Dhanuk",
    "Abhay Chero", "Nitesh Khatik", "Gaurav Bauri", "Mukul Pande", "Tej Narayan",
    "Harshvardhan Karna", "Lokesh Bisen", "Surendra Khawas", "Akhilesh Baitha", "Bhanu Rautia",
    "Vimal Godhi", "Pawan Kewat", "Chandan Kapar", "Rakesh Kurmi", "Aman Gaddi",
    "Dheeraj Thami", "Krishna Puri", "Ankit Nath", "Vivek Gorait", "Rajeev Kharwar",
    "Umesh Dangi", "Prem Rishi", "Mohan Bhar", "Kailash Giri", "Manoj Saday",
    "Shiv Kumar Mehto", "Rituraj Panika", "Nandan Aheer", "Saurabh Karmali", "Pradeep Bhuiyan",
    "Ravi Kharadi", "Yogesh Bhokta", "Ajay Bantar", "Deepak Mahuri", "Abhinav Basfor",
    "Vinod Pasiwan", "Pankaj Kharik", "Niraj Patwa", "Rajat Beldar", "Santosh Kori",
    "Shyam Dholi", "Pramod Chik", "Anurag Barhi", "Vikrant Rajwar", "Mukesh Banjara",
    "Sandeep Bhuihar", "Kundan Turi", "Harendra Khatikwar", "Shailesh Ghosh", "Amit Kewari",
    "Ranjan Paneri", "Brijesh Lohra", "Naveen Kharot", "Uday Bhaskar", "Rupak Dutta",
    "Mithilesh Dev", "Aravind Subramanian", "Harpreet Sandhu", "Vivek Tiwari", "Kishore Reddy",
    "Jignesh Patel", "Rakesh Mahato", "Karthikeyan Iyer", "Gurvinder Brar", "Anurag Shukla",
    "Srinivas Rao", "Dhaval Shah", "Prakash Munda", "Saravanan Krishnan", "Maninder Gill",
    "Amit Dwivedi", "Venkatesh Naidu", "Hardik Mehta", "Rajesh Soren", "Muthukumar Raman",
    ];

    let randomName = "";
    let randomFakeId = "";
    const chance = Math.random() * 100;

    if (chance <= 30) {
      // 90% CHANCE: Naya 7-digit ID
      randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
      randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
    } else {
      // 10% CHANCE: Purana FakeUser
      const FakeUser = require('../models/FakeUser'); // Path adjust kar lena agar alag folder me ho
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

      const fakeUsers = await FakeUser.aggregate([
        { $match: { date: { $lte: threeDaysAgo } } },
        { $sample: { size: 1 } }
      ]);

      if (fakeUsers && fakeUsers.length > 0) {
        randomName = fakeUsers[0].name;
        randomFakeId = fakeUsers[0].userId;
      } else {
        randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
        randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
      }
    }

    // ==========================================
    // 4. RECORD IN DUMMY TRANSACTION
    // ==========================================
    const DummyTransaction = require('../models/DummyTransaction'); 

    await DummyTransaction.create({
      userId: currentUser.userId,
      generatedId: randomFakeId, 
      amount: amt, 
      type: "transfer", 
      description: `Demo transfer of $${amt} sent to promo ID ${randomFakeId}`,
      date: new Date()
    });

    return res.json({ 
      success: true, 
      generatedId: randomFakeId, 
      name: randomName,
      message: `Promo transfer of $${amt} processed successfully.` 
    });

  } catch (err) {
    console.error("Promo Transfer Simulation Error:", err);
    res.status(500).json({ message: "Server processing error: " + err.message });
  }
});
// ==========================================
// 🚀 LEADER SPECIAL: TRANSFER ROUTE
// ==========================================
// router.post(
//   '/leader-transfer',
//   authMiddleware,
//   async (req, res) => {
//     try {
//       const { toUserId, amount, transactionPassword } = req.body;
//       const fromUserId = req.user.userId;

//       // Amount ko Number me convert kar lete hain taaki validation sahi se ho
//       const transferAmount = Number(amount);

//       // 🔥 1. MINIMUM $10 CHECK
//       if (!toUserId || !transferAmount || transferAmount < 10) {
//         return res.status(400).json({ message: " Minimum transfer amount is $10." });
//       }

//       // 🔥 2. INTEGER CHECK (10, 11, 12 allowed, 10.5 nahi)
//       if (!Number.isInteger(transferAmount)) {
//         return res.status(400).json({ message: "Transfer amount must be a whole number (e.g., 10, 11, 12). Decimals are not allowed." });
//       }

//       if (!transactionPassword) {
//         return res.status(400).json({ message: "Transaction password is required." });
//       }

//       // 🔹 1. Leader (Sender) Check
//       const sender = await User.findOne({ userId: fromUserId });
//       if (!sender) return res.status(404).json({ message: "Sender not found." });

//       if (sender.role !== 'leader') {
//           return res.status(403).json({ message: "Access denied. Only leaders can use this route." });
//       }

//       const isValidPassword = (transactionPassword.toLowerCase() === sender.transactionPassword.toLowerCase());
//       if (!isValidPassword) return res.status(403).json({ message: "Invalid transaction password." });

//       if (String(fromUserId) === String(toUserId)) {
//         return res.status(400).json({ message: "You cannot transfer funds to yourself." });
//       }

//       const receiver = await User.findOne({ userId: toUserId });
//       if (!receiver) return res.status(404).json({ message: "Target user not found." });

//       // =======================================================
//       // 🔹 2. 🔥 DOWNLINE ONLY CHECK (No Upline / No Crossline)
//       // =======================================================
//       let isDownline = false;
//       const isDirectReferral = Number(receiver.sponsorId) === Number(sender.userId);

//       if (isDirectReferral) {
//           isDownline = true;
//       } else {
//           // Upar ki taraf check karenge ki target user ke upline me sender aata hai ya nahi
//           let checkUplineId = receiver.sponsorId;
//           let depth = 1;
//           // Maximum 50 levels tak check karega
//           while (checkUplineId && depth <= 50) {
//               if (Number(checkUplineId) === Number(sender.userId)) {
//                   isDownline = true;
//                   break;
//               }
//               const nextNode = await User.findOne({ userId: checkUplineId }).select('sponsorId');
//               if (!nextNode) break;
//               checkUplineId = nextNode.sponsorId;
//               depth++;
//           }
//       }

//       if (!isDownline) {
//           return res.status(403).json({ 
//               message: "Action Denied! You can only transfer funds to your own Downline. Upline or Crossline transfer is restricted." 
//           });
//       }

//       // =======================================================
//       // 🔹 3. 🔥 REAL BALANCE CHECK (Locked $30 Showcase Logic)
//       // =======================================================
//       // Leader ka total balance minus 30 = Usable Balance (Transfer ke liye 30 fix locked hai)
//       const usableBalance = sender.walletBalance - 30;

//       if (transferAmount > usableBalance) {
//         return res.status(400).json({ 
//           message: `Insufficient Earned Balance! You cannot transfer the $30 Leader Balance. You need more than $30 available to transfer.` 
//         });
//       }

//       // 🔹 4. Deduct and Add
//       sender.walletBalance -= transferAmount;
//       receiver.walletBalance += transferAmount;

//       await sender.save();
//       await receiver.save();

//       // 🔹 5. Create Transactions
//       const Transaction = require('../models/Transaction');

//       await Transaction.create({
//         userId: sender.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Transferred to ${receiver.name} (${receiver.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       await Transaction.create({
//         userId: receiver.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Received from ${sender.name} (${sender.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       res.status(200).json({
//         success: true,
//         message: `$${transferAmount} successfully transferred to ${receiver.userId}.`
//       });

//     } catch (error) {
//       console.error("Leader Transfer Error:", error);
//       res.status(500).json({ message: "Server error during leader transfer." });
//     }
//   }
// );



// router.post(
//   '/leader-transfer',
//   authMiddleware,
//   async (req, res) => {
//     try {
//       const { toUserId, amount, transactionPassword } = req.body;
//       const fromUserId = req.user.userId;

//       // Amount ko Number me convert kar lete hain taaki validation sahi se ho
//       const transferAmount = Number(amount);

//       // 🔥 1. MINIMUM $10 CHECK
//       if (!toUserId || !transferAmount || transferAmount < 10) {
//         return res.status(400).json({ message: " Minimum transfer amount is $10." });
//       }

//       // 🔥 2. INTEGER CHECK (10, 11, 12 allowed, 10.5 nahi)
//       if (!Number.isInteger(transferAmount)) {
//         return res.status(400).json({ message: "Transfer amount must be a whole number (e.g., 10, 11, 12). Decimals are not allowed." });
//       }

//       if (!transactionPassword) {
//         return res.status(400).json({ message: "Transaction password is required." });
//       }

//       // 🔹 1. Leader (Sender) Check
//       const sender = await User.findOne({ userId: fromUserId });
//       if (!sender) return res.status(404).json({ message: "Sender not found." });

//       if (sender.role !== 'leader') {
//           return res.status(403).json({ message: "Access denied. Only leaders can use this route." });
//       }

//       const isValidPassword = (transactionPassword.toLowerCase() === sender.transactionPassword.toLowerCase());
//       if (!isValidPassword) return res.status(403).json({ message: "Invalid transaction password." });

//       if (String(fromUserId) === String(toUserId)) {
//         return res.status(400).json({ message: "You cannot transfer funds to yourself." });
//       }

//       const receiver = await User.findOne({ userId: toUserId });
//       if (!receiver) return res.status(404).json({ message: "Target user not found." });

//       // =======================================================
//       // 🔹 2. 🔥 DOWNLINE ONLY CHECK (No Upline / No Crossline)
//       // =======================================================
//       let isDownline = false;
//       const isDirectReferral = Number(receiver.sponsorId) === Number(sender.userId);

//       if (isDirectReferral) {
//           isDownline = true;
//       } else {
//           // Upar ki taraf check karenge ki target user ke upline me sender aata hai ya nahi
//           let checkUplineId = receiver.sponsorId;
//           let depth = 1;
//           // Maximum 50 levels tak check karega
//           while (checkUplineId && depth <= 50) {
//               if (Number(checkUplineId) === Number(sender.userId)) {
//                   isDownline = true;
//                   break;
//               }
//               const nextNode = await User.findOne({ userId: checkUplineId }).select('sponsorId');
//               if (!nextNode) break;
//               checkUplineId = nextNode.sponsorId;
//               depth++;
//           }
//       }

//       if (!isDownline) {
//           return res.status(403).json({ 
//               message: "Action Denied! You can only transfer funds to your own Downline. Upline or Crossline transfer is restricted." 
//           });
//       }

//       // =======================================================
//       // 🔹 3. 🔥 NORMAL BALANCE CHECK (Removed $30 Lock)
//       // =======================================================
//       if (transferAmount > sender.walletBalance) {
//         return res.status(400).json({ 
//           message: "Insufficient Wallet Balance!" 
//         });
//       }

//       // 🔹 4. Deduct and Add
//       sender.walletBalance -= transferAmount;
//       receiver.walletBalance += transferAmount;

//       await sender.save();
//       await receiver.save();

//       // 🔹 5. Create Transactions
//       const Transaction = require('../models/Transaction');

//       await Transaction.create({
//         userId: sender.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Transferred to ${receiver.name} (${receiver.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       await Transaction.create({
//         userId: receiver.userId,
//         type: "transfer",
//         amount: transferAmount,
//         fromUserId: sender.userId,
//         toUserId: receiver.userId,
//         description: `Fund Received from ${sender.name} (${sender.userId})`,
//         status: "success",
//         date: new Date()
//       });

//       res.status(200).json({
//         success: true,
//         message: `$${transferAmount} successfully transferred to ${receiver.userId}.`
//       });

//     } catch (error) {
//       console.error("Leader Transfer Error:", error);
//       res.status(500).json({ message: "Server error during leader transfer." });
//     }
//   }
// );




// =====================================================================
// 🔥 ONE-TIME FIX API: Puraane users ke box balance theek karne ke liye
// =====================================================================
// router.get("/fix-old-users-pool", async (req, res) => {
//     try {
//         // Un sabhi users ko dhundho jinke paas kam se kam 1 pool active hai
//         const users = await User.find({ "activePools.0": { $exists: true } });
//         let fixedCount = 0;

//         for (let user of users) {
//             let totalGenerated = 0;
            
//             // 1. Calculate karo ki is user ne aaj tak pool se total kitna kamaya hai
//             user.activePools.forEach(p => {
//                 totalGenerated += (Number(p.daysPaid) || 0) * (Number(p.dailyAmount) || 0);
//             });

//             // 2. Check karo ki abhi uske paas kitna bacha hai, taaki pata chale usne nikala kitna tha
//             let currentPoolWallet = Number(user.poolIncome) || 0;
//             let alreadyWithdrawn = totalGenerated - currentPoolWallet;

//             // Agar usne kuch nikala tha (alreadyWithdrawn > 0), toh usko dabbon me set karo
//             if (alreadyWithdrawn > 0.01) {
                
//                 // Waterfall Method: Pehle Level 1 me dalo, bach jaye toh Level 2 me, and so on...
//                 for (let p of user.activePools) {
//                     let generatedForThisPool = (Number(p.daysPaid) || 0) * (Number(p.dailyAmount) || 0);
                    
//                     if (alreadyWithdrawn > 0.01) {
//                         let deductHere = Math.min(alreadyWithdrawn, generatedForThisPool);
//                         p.withdrawnAmount = deductHere; // Box me withdrawn amount save kar diya
//                         alreadyWithdrawn -= deductHere;
//                     } else {
//                         // Agar nikalne ka amount khatam ho gaya, toh aage ke boxes 0 rahenge
//                         if (!p.withdrawnAmount) p.withdrawnAmount = 0; 
//                     }
//                 }
                
//                 // Mongoose ko batao ki array me changes huye hain aur save karo
//                 user.markModified('activePools');
//                 await user.save();
//                 fixedCount++;
//             }
//         }

//         res.json({ 
//             success: true, 
//             message: `Jadoo ho gaya bhai! Total ${fixedCount} puraane users ke dabbe (boxes) ekdum theek ho gaye hain. 🚀` 
//         });

//     } catch (error) {
//         console.error("Fix Users Error:", error);
//         res.status(500).json({ success: false, message: error.message });
//     }
// });
  
// GLOBAL_POOLS array yahan rakhne ki ab zaroorat nahi hai kyunki cron job calculation kar raha hai.

// ==========================================
// 1. GET WITHDRAWABLE BALANCES API (UPDATED)
// ==========================================
// ==========================================
// 1. GET WITHDRAWABLE BALANCES API
// ==========================================




// Phir tumhare routes kuch aise dikhenge:
 router.post('/transfer', authMiddleware, transferController.walletTransfer);

 
// 1. Wallet Info Get karne ka route
// router.get('/info', authMiddleware, async (req, res) => {
//     try {
//         // req.user.userId token se mil jayega
//         const user = await User.findOne({ userId: req.user.userId });
//         if (!user) return res.status(404).json({ success: false, message: "Sender not found" });

//         res.json({ success: true, walletBalance: user.walletBalance || 0 });
//     } catch (err) {
//       res.status(500).json({ success: false, message: "Server error" });
//     }
// });

// 2. Fund Transfer karne ka route
// router.post('/transfer', authMiddleware, async (req, res) => {
//     try {
//         const { receiverId, amount, transactionPassword } = req.body;
//         const senderUserId = req.user.userId; // Token se mila hua logged-in user

//         // Sender dhoondo
//         const sender = await User.findOne({ userId: senderUserId });
//         if (!sender) return res.status(404).json({ success: false, message: "Sender not found" });

//         // Receiver dhoondo
//         const receiver = await User.findOne({ userId: receiverId });
//         if (!receiver) return res.status(404).json({ success: false, message: "Receiver not found!" });

//         // Khud ko transfer na kare
//         if (sender.userId === receiver.userId) {
//             return res.status(400).json({ success: false, message: "You cannot transfer funds to yourself!" });
//         }

//         // Transaction password match check
//         if (!sender.transactionPassword || transactionPassword.toLowerCase() !== sender.transactionPassword.toLowerCase()) {
//             return res.status(400).json({ success: false, message: "Invalid Transaction Password!" });
//         }

//         // Balance check
//         if ((sender.walletBalance || 0) < amount) {
//             return res.status(400).json({ success: false, message: "Insufficient wallet balance!" });
//         }

//         // Transfer execution
//         sender.walletBalance -= Number(amount);
//         receiver.walletBalance = (receiver.walletBalance || 0) + Number(amount);

//         await sender.save();
//         await receiver.save();

//         res.json({ success: true, message: `Successfully transferred $${amount} to ${receiverId}` });
//     } catch (err) {
//         console.error("Transfer Error:", err);
//         res.status(500).json({ success: false, message: "Transfer failed due to server error" });
//       }
//     });




router.get("/withdrawable/:userId", async (req, res) => {
  try {
    const user = await User.findOne({ userId: Number(req.params.userId) });
    if (!user) return res.status(404).json({ message: "User not found" });

    // 🔥 NAYA LOGIC: Ab koi loop nahi chalega, seedha user ke real wallet check honge!
    res.json({
      walletBalance: user.walletBalance || 0, // Main Top-up Wallet
      direct: user.directIncome || 0,         // Available Direct Income
      level: user.levelIncome || 0,           // Available Level Income
      reward: user.rewardIncome || 0,         // Available Reward Income
      pool: user.poolIncome || 0,             // Daily Cron job wala Auto-Pool wallet
      isUserToppedUp: user.isToppedUp
    });

  } catch (err) {
    console.error("Withdrawable Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


 
router.get('/info', authMiddleware, withdrawalController.getWalletInfo);


router.post('/withdraw', authMiddleware, withdrawalController.withdrawFunds);


router.post('/credit-to-wallet', authMiddleware, withdrawalController.creditToWallet);

 
// router.post("/promo-withdraw", authMiddleware, async (req, res) => {
//   try {
//     const { items, transactionPassword } = req.body;

//     const currentUser = await User.findOne({ userId: req.user.userId });
//     if (!currentUser) return res.status(404).json({ message: "User not found" });

//     // 🛡️ Role Security Check
//     if (currentUser.role !== "promo") {
//       return res.status(403).json({ message: "Unauthorized: For promo users only." });
//     }

//     // 1. Password Check
//     const isPasswordValid = (transactionPassword.toLowerCase() === currentUser.transactionPassword.toLowerCase());
//     if (!isPasswordValid) return res.status(403).json({ message: "Invalid Transaction Password." });

//     // 💰 Calculation
//     let totalAmt = 0;
//     if (items && Array.isArray(items)) {
//       items.forEach(item => {
//         totalAmt += Math.floor(parseFloat(item.amount) || 0);
//       });
//     }

//     // 🔥 Minimum 10 and Multiples of 10 Check
//     if (totalAmt < 10) {
//       return res.status(400).json({ message: "Minimum withdrawal amount is $10." });
//     }
    
//     if (totalAmt % 10 !== 0) {
//       return res.status(400).json({ message: "Withdrawal amount must be in multiples of $10 (e.g., 10, 20, 30...)." });
//     }

//     // ==========================================
//     // 2. 🔥 90% ARRAY / 10% DATABASE LOGIC
//     // ==========================================
//     const indianNames = [
//       "Aarav Patil", "Rohan Sharma", "Aditya Singh", "Rahul Verma", "Vikas Yadav", "Amit Kumar", "Ankit Gupta",
//       "Sandeep Mishra", "Vivek Tiwari", "Rajesh Patel", "Mohit Sharma", "Ravi Yadav", "Akash Singh", "Deepak Verma",
//       "Pankaj Kumar", "Nitin Sharma", "Karan Malhotra", "Saurabh Gupta", "Abhishek Jain", "Manish Patel", "Harsh Mehta",
//       "Yash Shah", "Dhruv Patel", "Jay Mehta", "Meet Shah", "Kunal Joshi", "Rakesh Solanki", "Pravin Chauhan",
//       "Vimal Desai", "Chirag Modi", "Hardik Patel", "Nilesh Gandhi", "Vijay Parmar", "Sanjay Bhatt", "Rohit Trivedi",
//       "Gautam Shah", "Aman Joshi", "Vikas Mehra", "Anurag Singh", "Shubham Yadav", "Ayush Pandey", "Kartik Sharma",
//       "Prashant Tiwari", "Ritesh Verma", "Sachin Mishra", "Vinay Kumar", "Akhil Gupta", "Rajat Singh", "Harshit Jain",
//       "Sumit Patel", "Arjun Kapoor", "Kabir Khanna", "Vivaan Arora", "Ishaan Malhotra", "Reyansh Sethi", "Ayaan Batra",
//       "Dev Sharma", "Aryan Gupta", "Krish Verma", "Laksh Yadav", "Priya Sharma", "Pooja Patel", "Sneha Verma",
//       "Neha Gupta", "Riya Singh", "Anjali Yadav", "Kavita Mishra", "Simran Kaur", "Komal Sharma", "Aarti Patel",
//       "Megha Verma", "Swati Gupta", "Ritu Singh", "Nisha Sharma", "Divya Patel", "Pallavi Verma", "Shreya Gupta",
//       "Anita Singh", "Monika Yadav", "Jyoti Mishra", "Sonia Sharma", "Rashmi Patel", "Preeti Verma", "Sakshi Gupta",
//       "Tanya Singh", "Payal Sharma", "Madhuri Patel", "Nandini Verma", "Khushi Gupta", "Isha Singh", "Radhika Sharma",
//       "Muskan Patel", "Ananya Verma", "Kiara Gupta", "Myra Singh", "Meher Sharma", "Siya Patel", "Aarohi Verma",
//       "Aakash Rao", "Ramesh Gowda", "Suresh Naidu", "Vinod Reddy", "Prakash Rao", "Mahesh Gowda", "Harsha Naik",
//       "Lokesh Shetty", "Ganesh Hegde", "Kiran Acharya", "Darshan Rao", "Naveen Gowda", "Tejas Shetty", "Raghav Rao",
//       "Anand Murthy", "Pradeep Hegde", "Manjunath Naik", "Srinivas Rao", "Venkatesh Gowda", "Ashwin Shetty",
//       "Arvind Menon", "Rahul Nair", "Joseph Mathew", "Bibin George", "Vishnu Pillai", "Akhil Kurup", "Nikhil Menon",
//       "Sandeep Nair", "Manu Varghese", "Rakesh Panicker", "Karthik Iyer", "Arjun Subramanian", "Hari Krishnan",
//       "Pravin Natarajan", "Ashwin Balaji", "Raghav Raman", "Vivek Chandran", "Naveen Iyer", "Gokul Swamy",
//       "Dinesh Pillai", "Sai Reddy", "Praneeth Goud", "Venkatesh Naidu", "Harsha Varma", "Ajay Chowdary", "Ram Charan",
//       "Surya Teja", "Nani Krishna", "Bharat Rao", "Kiran Reddy", "Gurpreet Singh", "Harpreet Kaur", "Jaspreet Singh",
//       "Maninder Gill", "Hardeep Sandhu", "Kuldeep Brar", "Navjot Sidhu", "Paramveer Singh", "Rupinder Dhillon",
//       "Amritpal Grewal", "Rajveer Rathore", "Vikram Sisodia", "Pratap Chauhan", "Gajendra Shekhawat", "Ajit Rajawat",
//       "Lokesh Bhati", "Sohan Parihar", "Mahendra Solanki", "Bhawani Jhala", "Dinesh Tanwar", "Amit Dahiya",
//       "Rohit Hooda", "Vikas Malik", "Naveen Jakhar", "Deepak Sangwan", "Ajay Kadian", "Karan Punia", "Mukesh Deswal",
//       "Yogesh Phogat", "Parveen Mor", "Ankit Yadav", "Shivam Mishra", "Ayush Pandey", "Vivek Dubey", "Rahul Tripathi",
//       "Mohit Srivastava", "Abhishek Shukla", "Aman Bajpai", "Kunal Pathak", "Deepak Awasthi", "Nitish Kumar",
//       "Chandan Jha", "Pankaj Thakur", "Mukesh Sinha", "Saurabh Rai", "Gautam Anand", "Manish Ojha", "Rahul Narayan",
//       "Sunil Paswan", "Abhay Mandal", "Soumik Banerjee", "Arijit Chatterjee", "Sayan Ghosh", "Debashish Bose",
//       "Subrata Das", "Prasenjit Roy", "Tapas Sen", "Kaushik Mitra", "Anirban Dutta", "Souvik Pal", "Satyajit Nayak",
//       "Debasis Sahoo", "Prakash Mohanty", "Manas Panda", "Santosh Rout", "Rajesh Pati", "Bikash Swain", "Chandan Jena",
//       "Rakesh Behera", "Dillip Samal", "Ritam Bora", "Anup Deka", "Pranab Saikia", "Nayan Gogoi", "Dipak Kalita",
//       "Rahul Baruah", "Kaushik Talukdar", "Manas Bhuyan", "Bikram Phukan", "Ajit Bordoloi", "Ravi Soren", "Ajay Murmu",
//       "Deepak Hembrom", "Vikash Tudu", "Rajesh Kisku", "Pankaj Marandi", "Nitesh Minz", "Santosh Besra", "Akash Purty",
//       "Rohit Mahli", "Mohit Rawat", "Rahul Negi", "Deepak Bisht", "Ankit Nautiyal", "Saurabh Gusain", "Lokesh Kunwar",
//       "Pankaj Bhandari", "Ashish Uniyal", "Akash Dhami", "Nitin Bartwal", "Aamir Khan", "Bilal Mir", "Tariq Lone",
//       "Adil Bhat", "Sameer Zargar", "Junaid Sofi", "Imran Parray", "Faisal Butt", "Arif Andrabi", "Yasin Malik",
//       "Kevin Dsouza", "Ryan Fernandes", "Jason Pinto", "Allan Mascarenhas", "Trevor Almeida", "Aaron Menezes",
//       "Joel Sequeira", "Edwin Rebello", "Rohan Correia", "Clive Noronha", "Aryan Malhotra", "Kabir Khanna",
//       "Vivaan Arora", "Ishaan Kapoor", "Reyansh Mehra", "Ayaan Sethi", "Dev Batra", "Aryan Oberoi", "Krish Talwar",
//       "Laksh Juneja", "Priya Malhotra", "Simran Arora", "Riya Kapoor", "Ananya Khanna", "Kiara Batra", "Myra Talwar",
//       "Siya Oberoi", "Meher Juneja", "Aarohi Sethi", "Shanaya Mehra", "Aarav Deshmukh"
//     ];

// let randomName = "";
//     let randomFakeId = "";

//     // 🎲 0 se 100 ke beech ek random number
//     const chance = Math.random() * 100;

//     if (chance <= 90) {
//       // 90% CHANCE: List se uthao aur naya ID banao
//       // Make sure 'indianNames' array is defined above this route in your file!
//       randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
//       randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
//     } else {
//       // 10% CHANCE: 3-din purana FakeUser Database se uthao
//       const FakeUser = require('../models/FakeUser');
//       const threeDaysAgo = new Date();
//       threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

//       const fakeUsers = await FakeUser.aggregate([
//         { $match: { date: { $lte: threeDaysAgo } } },
//         { $sample: { size: 1 } }
//       ]);

//       if (fakeUsers && fakeUsers.length > 0) {
//         randomName = fakeUsers[0].name;
//         randomFakeId = fakeUsers[0].userId;
//       } else {
//         // Fallback
//         randomName = indianNames[Math.floor(Math.random() * indianNames.length)];
//         randomFakeId = Math.floor(1000000 + Math.random() * 9000000);
//       }
//     }

//     // ==========================================
//     // 3. RECORD IN DUMMY TRANSACTION
//     // ==========================================
//     const DummyTransaction = require('../models/DummyTransaction'); 

//     const fakeJoinDate = new Date();
//     fakeJoinDate.setDate(fakeJoinDate.getDate() - Math.floor(Math.random() * 5 + 1));

//     // A. Pehle Fake Topup ki entry
//     await DummyTransaction.create({
//       userId: currentUser.userId,
//       generatedId: randomFakeId, 
//       amount: 30, 
//       type: "topup", 
//       description: `Node Activated with $30`,
//       date: fakeJoinDate
//     });

//     // B. Ab Fake Withdrawal ki entry
//     await DummyTransaction.create({
//       userId: currentUser.userId,
//       generatedId: randomFakeId, 
//       amount: totalAmt, 
//       type: "Withdrawal", 
//       description: `Demo withdrawal of $${totalAmt} generated for promo ID ${randomFakeId}`,
//       date: new Date()
//     });

//     // 🔥 NAYA: Fake Report Generate karna Frontend ke Modal ke liye
//     const totalFee = totalAmt * 0.10; // 10% fee
//     const netAmountAfterFee = totalAmt - totalFee;
    
//     // Promo ke liye hum 100% net withdraw dikha rahe hain
//     let finalReport = {
//         totalRequested: totalAmt,
//         totalFeeDeducted: totalFee,
//         totalNetUSDT: netAmountAfterFee, 
//         totalToTopupWallet: 0,
//         teamSizeTracked: 1000, 
//         communityPercentage: 100
//     };

//     return res.json({ 
//       success: true, 
//       generatedId: randomFakeId, 
//       name: randomName,
//       message: `Promo withdrawal of $${totalAmt} processed. (Hidden $30 Topup also generated!)`,
//       report: finalReport // 🔥 Yahan Frontend ko Report mil jayegi!
//     });

//   } catch (err) {
//     console.error("Promo Withdraw Simulation Error:", err);
//     res.status(500).json({ message: "Server processing error: " + err.message });
//   }
// });
 
// ---------------------------
// =========================================================
// 🔥 NEW: CREDIT TO WALLET ($30 PLAN WITH 4 INCOMES)
// =========================================================
 

 




// 🔹 GET specific withdrawal history for a user




// router.post("/promo-withdraw", authMiddleware, async (req, res) => {
//   try {
//     const { items, transactionPassword } = req.body;

//     // 1. Find current user
//     const currentUser = await User.findOne({
//       userId: req.user.userId
//     });

//     if (!currentUser) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found"
//       });
//     }

//     // 2. Promo role security check
//     if (String(currentUser.role || "").toLowerCase() !== "promo") {
//       return res.status(403).json({
//         success: false,
//         message: "Unauthorized: For promo users only."
//       });
//     }

//     // 3. Transaction password validation
//     if (
//       !transactionPassword ||
//       !currentUser.transactionPassword ||
//       String(transactionPassword) !== String(currentUser.transactionPassword)
//     ) {
//       return res.status(403).json({
//         success: false,
//         message: "Invalid Transaction Password."
//       });
//     }

//     // 4. Validate withdrawal items
//     if (!Array.isArray(items) || items.length === 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Withdrawal items are required."
//       });
//     }

//     let totalAmt = 0;

//     for (const item of items) {
//       const rawAmount = String(item?.amount ?? "").trim();

//       if (!/^\d+(?:\.\d{1,4})?$/.test(rawAmount)) {
//         return res.status(400).json({
//           success: false,
//           message: "Invalid amount. Maximum 4 decimal places allowed."
//         });
//       }

//       const amount = Number(rawAmount);

//       if (!Number.isFinite(amount) || amount < 0) {
//         return res.status(400).json({
//           success: false,
//           message: "Invalid withdrawal amount."
//         });
//       }

//       totalAmt += amount;
//     }

//     totalAmt = Number(totalAmt.toFixed(4));

//     // 5. Minimum withdrawal $2
//     if (totalAmt < 2) {
//       return res.status(400).json({
//         success: false,
//         message: "Minimum withdrawal amount is $2."
//       });
//     }

//     // 6. Indian names list
//     const indianNames = [
//       "Aarav Patil", "Rohan Sharma", "Aditya Singh", "Rahul Verma",
//       "Vikas Yadav", "Amit Kumar", "Ankit Gupta", "Sandeep Mishra",
//       "Vivek Tiwari", "Rajesh Patel", "Mohit Sharma", "Ravi Yadav",
//       "Akash Singh", "Deepak Verma", "Pankaj Kumar", "Nitin Sharma",
//       "Karan Malhotra", "Saurabh Gupta", "Abhishek Jain", "Manish Patel",
//       "Harsh Mehta", "Yash Shah", "Dhruv Patel", "Jay Mehta",
//       "Meet Shah", "Kunal Joshi", "Rakesh Solanki", "Pravin Chauhan",
//       "Vimal Desai", "Chirag Modi", "Hardik Patel", "Nilesh Gandhi",
//       "Vijay Parmar", "Sanjay Bhatt", "Rohit Trivedi", "Gautam Shah",
//       "Aman Joshi", "Vikas Mehra", "Anurag Singh", "Shubham Yadav",
//       "Ayush Pandey", "Kartik Sharma", "Prashant Tiwari", "Ritesh Verma",
//       "Sachin Mishra", "Vinay Kumar", "Akhil Gupta", "Rajat Singh",
//       "Harshit Jain", "Sumit Patel", "Arjun Kapoor", "Kabir Khanna",
//       "Vivaan Arora", "Ishaan Malhotra", "Reyansh Sethi", "Ayaan Batra",
//       "Dev Sharma", "Aryan Gupta", "Krish Verma", "Laksh Yadav",
//       "Priya Sharma", "Pooja Patel", "Sneha Verma", "Neha Gupta",
//       "Riya Singh", "Anjali Yadav", "Kavita Mishra", "Simran Kaur",
//       "Komal Sharma", "Aarti Patel", "Megha Verma", "Swati Gupta",
//       "Ritu Singh", "Nisha Sharma", "Divya Patel", "Pallavi Verma",
//       "Shreya Gupta", "Anita Singh", "Monika Yadav", "Jyoti Mishra",
//       "Sonia Sharma", "Rashmi Patel", "Preeti Verma", "Sakshi Gupta",
//       "Tanya Singh", "Payal Sharma", "Madhuri Patel", "Nandini Verma",
//       "Khushi Gupta", "Isha Singh", "Radhika Sharma", "Muskan Patel",
//       "Ananya Verma", "Kiara Gupta", "Myra Singh", "Meher Sharma",
//       "Siya Patel", "Aarohi Verma", "Aakash Rao", "Ramesh Gowda",
//       "Suresh Naidu", "Vinod Reddy", "Prakash Rao", "Mahesh Gowda",
//       "Harsha Naik", "Lokesh Shetty", "Ganesh Hegde", "Kiran Acharya",
//       "Darshan Rao", "Naveen Gowda", "Tejas Shetty", "Raghav Rao",
//       "Anand Murthy", "Pradeep Hegde", "Manjunath Naik", "Srinivas Rao",
//       "Venkatesh Gowda", "Ashwin Shetty", "Arvind Menon", "Rahul Nair",
//       "Joseph Mathew", "Bibin George", "Vishnu Pillai", "Akhil Kurup",
//       "Nikhil Menon", "Sandeep Nair", "Manu Varghese", "Rakesh Panicker",
//       "Karthik Iyer", "Arjun Subramanian", "Hari Krishnan",
//       "Pravin Natarajan", "Ashwin Balaji", "Raghav Raman",
//       "Vivek Chandran", "Naveen Iyer", "Gokul Swamy", "Dinesh Pillai",
//       "Sai Reddy", "Praneeth Goud", "Venkatesh Naidu", "Harsha Varma",
//       "Ajay Chowdary", "Ram Charan", "Surya Teja", "Nani Krishna",
//       "Bharat Rao", "Kiran Reddy", "Gurpreet Singh", "Harpreet Kaur",
//       "Jaspreet Singh", "Maninder Gill", "Hardeep Sandhu", "Kuldeep Brar",
//       "Navjot Sidhu", "Paramveer Singh", "Rupinder Dhillon",
//       "Amritpal Grewal", "Rajveer Rathore", "Vikram Sisodia",
//       "Pratap Chauhan", "Gajendra Shekhawat", "Ajit Rajawat",
//       "Lokesh Bhati", "Sohan Parihar", "Mahendra Solanki",
//       "Bhawani Jhala", "Dinesh Tanwar", "Amit Dahiya", "Rohit Hooda",
//       "Vikas Malik", "Naveen Jakhar", "Deepak Sangwan", "Ajay Kadian",
//       "Karan Punia", "Mukesh Deswal", "Yogesh Phogat", "Parveen Mor",
//       "Ankit Yadav", "Shivam Mishra", "Ayush Pandey", "Vivek Dubey",
//       "Rahul Tripathi", "Mohit Srivastava", "Abhishek Shukla",
//       "Aman Bajpai", "Kunal Pathak", "Deepak Awasthi", "Nitish Kumar",
//       "Chandan Jha", "Pankaj Thakur", "Mukesh Sinha", "Saurabh Rai",
//       "Gautam Anand", "Manish Ojha", "Rahul Narayan", "Sunil Paswan",
//       "Abhay Mandal", "Soumik Banerjee", "Arijit Chatterjee",
//       "Sayan Ghosh", "Debashish Bose", "Subrata Das", "Prasenjit Roy",
//       "Tapas Sen", "Kaushik Mitra", "Anirban Dutta", "Souvik Pal",
//       "Satyajit Nayak", "Debasis Sahoo", "Prakash Mohanty",
//       "Manas Panda", "Santosh Rout", "Rajesh Pati", "Bikash Swain",
//       "Chandan Jena", "Rakesh Behera", "Dillip Samal", "Ritam Bora",
//       "Anup Deka", "Pranab Saikia", "Nayan Gogoi", "Dipak Kalita",
//       "Rahul Baruah", "Kaushik Talukdar", "Manas Bhuyan",
//       "Bikram Phukan", "Ajit Bordoloi", "Ravi Soren", "Ajay Murmu",
//       "Deepak Hembrom", "Vikash Tudu", "Rajesh Kisku", "Pankaj Marandi",
//       "Nitesh Minz", "Santosh Besra", "Akash Purty", "Rohit Mahli",
//       "Mohit Rawat", "Rahul Negi", "Deepak Bisht", "Ankit Nautiyal",
//       "Saurabh Gusain", "Lokesh Kunwar", "Pankaj Bhandari",
//       "Ashish Uniyal", "Akash Dhami", "Nitin Bartwal", "Aamir Khan",
//       "Bilal Mir", "Tariq Lone", "Adil Bhat", "Sameer Zargar",
//       "Junaid Sofi", "Imran Parray", "Faisal Butt", "Arif Andrabi",
//       "Yasin Malik", "Kevin Dsouza", "Ryan Fernandes",
//       "Jason Pinto", "Allan Mascarenhas", "Trevor Almeida",
//       "Aaron Menezes", "Joel Sequeira", "Edwin Rebello",
//       "Rohan Correia", "Clive Noronha", "Aryan Malhotra",
//       "Kabir Khanna", "Vivaan Arora", "Ishaan Kapoor",
//       "Reyansh Mehra", "Ayaan Sethi", "Dev Batra", "Aryan Oberoi",
//       "Krish Talwar", "Laksh Juneja", "Priya Malhotra",
//       "Simran Arora", "Riya Kapoor", "Ananya Khanna",
//       "Kiara Batra", "Myra Talwar", "Siya Oberoi", "Meher Juneja",
//       "Aarohi Sethi", "Shanaya Mehra", "Aarav Deshmukh"
//     ];

//     // 7. Generate random display name
//     const randomName =
//       indianNames[Math.floor(Math.random() * indianNames.length)];

//     // 8. Load DummyTransaction model
//     const DummyTransaction = require("../models/DummyTransaction");

//     // 9. Generate unique ID: GW + 7 digits
//     let randomFakeId = null;

//     for (let attempt = 0; attempt < 30; attempt++) {
//       const candidateId =
//         "GW" + Math.floor(1000000 + Math.random() * 9000000);

//       const [existingUser, existingTransaction] = await Promise.all([
//         User.exists({ userId: candidateId }),
//         DummyTransaction.exists({ generatedId: candidateId })
//       ]);

//       if (!existingUser && !existingTransaction) {
//         randomFakeId = candidateId;
//         break;
//       }
//     }

//     if (!randomFakeId) {
//       return res.status(500).json({
//         success: false,
//         message: "Unable to generate a unique demo ID. Please try again."
//       });
//     }

//     // 10. Generate demo date
//     const fakeJoinDate = new Date();
//     fakeJoinDate.setDate(
//       fakeJoinDate.getDate() - Math.floor(Math.random() * 5 + 1)
//     );

//     // 11. Create demo top-up entry
//     await DummyTransaction.create({
//       userId: randomFakeId,
//       generatedId: randomFakeId,
//       name: randomName,
//       amount: 30,
//       type: "demo_topup",
//       promoUserId: String(currentUser.userId),
//       isPromo: true,
//       isDemo: true,
//       country: "India",
//       countryCode: "IN",
//       status: "DEMO",
//       description: "Demo node activation with $30",
//       createdAt: fakeJoinDate
//     });

//     // 12. Create demo withdrawal entry
//     await DummyTransaction.create({
//       userId: randomFakeId,
//       generatedId: randomFakeId,
//       name: randomName,
//       amount: totalAmt,
//       type: "promo_withdraw",
//       promoUserId: String(currentUser.userId),
//       isPromo: true,
//       isDemo: true,
//       country: "India",
//       countryCode: "IN",
//       status: "DEMO",
//       description: `Demo withdrawal of $${totalAmt.toFixed(4)} generated for promo ID ${randomFakeId}`,
//       createdAt: new Date()
//     });

//     // 13. Demo report calculation
//     const totalFee = Number((totalAmt * 0.10).toFixed(4));
//     const netAmountAfterFee = Number((totalAmt - totalFee).toFixed(4));

//     const finalReport = {
//       totalRequested: totalAmt,
//       totalFeeDeducted: totalFee,
//       totalNetUSDT: netAmountAfterFee,
//       totalToTopupWallet: 0,
//       teamSizeTracked: 1000,
//       communityPercentage: 100
//     };

//     // 14. Success response
//     return res.status(200).json({
//       success: true,
//       generatedId: randomFakeId,
//       name: randomName,
//       message: "Promo withdrawal simulation created successfully.",
//       report: finalReport
//     });

//   } catch (err) {
//     console.error("Promo Withdraw Simulation Error:", err);

//     return res.status(500).json({
//       success: false,
//       message: "Server processing error."
//     });
//   }
// });





router.post("/promo-withdraw", authMiddleware, async (req, res) => {
  try {
    const { items, transactionPassword } = req.body;

    // 1. Find current user
    const currentUser = await User.findOne({
      userId: req.user.userId
    });

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // 2. Promo role security check
    if (String(currentUser.role || "").toLowerCase() !== "promo") {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: For promo users only."
      });
    }

    // 3. Transaction password validation
    if (
      !transactionPassword ||
      !currentUser.transactionPassword ||
      String(transactionPassword) !== String(currentUser.transactionPassword)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid Transaction Password."
      });
    }

    // 4. Validate withdrawal items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Withdrawal items are required."
      });
    }

    let totalAmt = 0;

    for (const item of items) {
      const rawAmount = String(item?.amount ?? "").trim();

      if (!/^\d+(?:\.\d{1,4})?$/.test(rawAmount)) {
        return res.status(400).json({
          success: false,
          message: "Invalid amount. Maximum 4 decimal places allowed."
        });
      }

      const amount = Number(rawAmount);

      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Withdrawal amount must be greater than zero."
        });
      }

      totalAmt += amount;
    }

    totalAmt = Number(totalAmt.toFixed(4));

    // 5. Random display names
    const indianNames = [
      "Aarav Patil",
      "Rohan Sharma",
      "Aditya Singh",
      "Rahul Verma",
      "Vikas Yadav",
      "Amit Kumar",
      "Ankit Gupta",
      "Sandeep Mishra",
      "Vivek Tiwari",
      "Rajesh Patel",
      "Mohit Sharma",
      "Ravi Yadav",
      "Akash Singh",
      "Deepak Verma",
      "Pankaj Kumar",
      "Nitin Sharma",
      "Karan Malhotra",
      "Saurabh Gupta",
      "Abhishek Jain",
      "Manish Patel",
      "Harsh Mehta",
      "Yash Shah",
      "Dhruv Patel",
      "Jay Mehta",
      "Priya Sharma",
      "Pooja Patel",
      "Sneha Verma",
      "Neha Gupta",
      "Riya Singh",
      "Anjali Yadav",
      "Simran Kaur",
      "Arjun Kapoor",
      "Kabir Khanna",
      "Vivaan Arora",
      "Ishaan Malhotra",
      "Reyansh Sethi",
       "Pavan", "Ranveer Bairwa", "Harsh", "pa X", "habibi", "Satyam Payre", "Deepa Doshi", "Aruna Devi", "Sada shiv", "Sadashiv", "RACHANA P Vaidya", "Jivraj Parmar", "Santosh kumar", "Shakuntala Devi", "Liyakat Mulla", "Criyhi", "Kibir", "Laltu", "Manash", "Harun", "Rohit", "Maina", "Sakaesh", "Shailendra Kumar", "Krishnakk", "Sagar Patra", "Sanjeet ram", "Sanjay Kumar", "yogesh kumar rai", "Satish Jatt", "Mlm", "ARBIND KUMAR", "Lakshmi Devi", "MUKESH  KUMAR", "Kamal hile", "Amit Kumar Bharti", "Arjun Tiwari", "Monika Gangopadhyay", "Manish dewangan", "Rahim Badsha", "Ranjay Kumar Uekay", "Karan Mehal", "dev raj", "Pradhan lal Balai", "K Nishad", "sheela devi", "Dilip", "Saqli", "Elora", "Ajanta", "Liyakat Mulla", "Bhagat Singh", "Shiv Kumar Patel", "Uttapal", "Lifafa", "Tagar", "Manik", "Ganga", "Mani Ramji", "Akram Al Deyam", "Laxmi Harijan", "Tameshwari sahu", "Gangdeo Ram", "Misbha", "Liyakat Mulla", "Ajay", "Abh", "Liyakat Mulla", "Mahak", "Gitaben", "Ab salam", "Vinay Chik Baraik", "P Krishna", "BATTULA VEERA BHUSHANAM", "Raima", "SUNIL  KUMAR", "Sonali", "Monalisa", "Nirakar Barik", "Shubhangi Chaudhari", "Dipali narendra Sase", "M srinivas", "Ganji Ramesh", "Paramjeet kumar", "meena vaishnav", "Deepak Singh", "Bhagat singh", "meena vaishnav", "Poonam Jatav", "Deva Rathod", "Ramesh Thakor", "Siva Krishna Reddi", "Vaibhav Deshmukh", "Ranjit Nayak", "N Appala Naidu", "Narapinni Appala konda", "P Ruthvikreddy", "P Swapna", "P Swapna", "P Santha Kumari", "P Santha Kumari", "Narapinni Simhachalam", "Pardesi das", "Kiran Shambharkar", "Gunasekhar Reddy", "Gunasekhar Reddy", "Liyakat Mulla", "Aisha adi B", "Crypto AKS", "Crypto Atif", "SANGITA VANIYA", "BEVARA MADHUSUDHANA RAO", "Narapinni Devi", "Manoj Kumar Jha", "Manoj Kumar Jha", "Raju", "Bhanu kumar", "N Appala Naidu", "Mo Zulfiqar", "Shankar lal dewangan", "Pradeep Kumar", "Pundalika B", "ROCKY", "Swapnil Shende", "bashir deraiya", "Ranjeet", "Ali", "K B", "Liyakat Mulla", "Davlu", "THOTA HARIKRISHNA", "Uttam Dev", "Pinki", "Ajit Kumar Srivastava", "Sanjay kumar", "Tameshwari sahu", "UGRESH KUMAR", "Akram Hussain", "Jashodaben Maurya", "Virendra kumar Tox", "Gangdeo ram", "Gangdeo ram", "Netai Chandra Sardar", "Kshama mishra", "Omanand pandey", "Shankar Singh", "Fajan", "Kiran tiwari", "Mohini", "AMARESH", "Narapinni Devi", "Narapinni Appala Naidu", "ynr", "Amol Ramdasji Shrawankar", "Raju tiwari", "Liyakat Mulla", "GAUTAM KUMAR SHARMA", "RANDEEP KUMAR", "PRATIMA KUMARI", "Aftab alam ba", "UGRESH KUMAR", "JAYKUMAR DURGAYYA JILLALA", "Mr Pranjal Kumar", "Gaga", "Ajay", "Kuldeep", "Mr Pranjal Kumal", "Kuldeep Kumar", "Gagadish", "Kalu", "Amarnath bharti", "RAVI KUMAR T R", "Vinodkumar Shyamrao Gohil", "Liyakat Mulla", "Onkar Harijan", "Onkar Harijan", "subash", "Hamsed", "Bevara Sumalatha", "Bevara sumalatha", "Dhirendra Kumar Thakur", "D sahu", "Sanjay Bhadouriya", "Prashik bandu meshram", "Rudransh Yadav", "Abhishek", "Ratan Ari", "Shiv Kumar Patel", "Raju Dayre", "Bhupendra", "Praveen", "Dil korke", "Anil Choubey", "Pooj Shigvan", "Santosh Kumar", "NagenderVerma", "Rakesh Desai", "Akash Dhage", "Mridupaban Bora", "Sudhir", "Shiv Kumar", "Dhaniram rathor", "JAYANTA KUMAR SENAPATI", "Debendra Behuria", "Mohan", "Mohan mohanta", "Neta kt", "Omkar kt", "Mehrab Ali", "Happy", "Vishnukant Sharma", "Prakash", "Krasankant Sharma", "RAJESH MALI", "MAHESH MALI", "Vivek Nimje", "Rohit kumar", "Inder Thakur", "Mady", "Abhishek gautam", "TEJVEER SINGH", "Shubhangi Dandekar", "Divya Saini", "Divya Saini", "ASHIFA HOQUE SUBARNA", "Viju", "Viju", "Jhulo yadav", "Sudha", "Maikel purty", "Kshiti c", "Manasawa I", "Raj Sinha", "JOHN BISWAL", "Sahib", "Vija", "Sharmi MLM", "Kishor Dhawad", "Susila", "Kumar Raj", "Raja", "Pappu Mandal", "MLM RAJ", "Vija", "Jignasha", "Rudransh Yadav", "Shubh", "Sonali bhatra", "Vijay Kum", "K SONY", "Vijay", "Radha challan", "MLM PARTH", "VKN", "Salman Shaikh", "MAHENDRA SAWANT", "Hemant Govind Ghanekar", "VKN", "Parveen Kumar", "Sanjay Bhadouriya", "Vijay k", "Hemant Govind Ghanekar", "Ganesh", "B R SARKAR", "Vijay ram", "Vijay", "Upendra Kumar singh", "Hemant Govind Ghanekar", "Sunita", "Vaishali Deshmukh", "Shyam narayan", "Raj Dabhade", "Kuldeep singh", "Cb patel", "Dave d", "Ukp", "Inder Thakur", "Abhinav", "Sanjay kumar", "Anita Devi", "Ankit", "Kavita Verma", "Amitabh Sharma", "ANIL KUMAR SRIVASTAVA", "Naresh Verma", "Niraj kumar tiwari", "Rakesh", "Naresh verma", "PRAMOD PRADHAN", "AKSHAY GAIKWAD", "Bijaya kumar mahali", "Nirmal", "Pooja Shigvan", "PRAMOD SALUNKHE", "Bhavna bariya", "Govind Kumar", "PRAMOD SALUNKHE", "VIKESH MALI", "PRAMOD SALUNKHE", "Pramod Salunkhe", "R patel", "Mayur", "Rajendra Jaitpal", "Aas Mohammad", "AKRAMKHAN", "Siromani Devi", "Haider", "ROHIT", "Suresh kumar gothwal", "Sanjay Kumar", "SACHITRA BIHARI ROUT", "Rani", "Simran patel", "Sonali patel", "Ram kumar", "Amol ji", "Radhika a", "Baikunth Singh", "Suresh", "Ravi kumar", "GANESH PRASAD", "Hetal", "Thapa singh", "Aas Mohammad", "Rajeev kumar singh", "Raghuraj Kumar Sen", "Lav kishor pandey", "R Peshivadia", "Rajeev kumar singh", "Afzal shaik", "Y Peshivadia", "Prince Yadav", "Hayder patel", "SARVESH KUMAR", "Sanjay Kishore Prasad", "K sahu", "Ruchi", "Prachurjya Bora", "Aas Mohammad", "Pooja Shigvan", "Radhika b", "Prachurjya Bora", "Aas Mohammad", "Naresh kumar sahu", "Suresh ji", "Aas Mohammad", "Pooja Shigvan", "Tttt", "Virendra Kumar Tailwal", "Aas Mohammad", "Pooja Shigvan", "Suresh kumar", "Rupali", "Auresh", "Daarasingh", "ISHWAR CHANDRA JANA", "Suresh kumar", "Bhagat Singh", "Asif jafri", "Rajendra Shigvan", "Rajendra Shigvan", "Saqli", "Aas Mohammad", "Mohd Iqbal", "Salim Jafri", "Radhika h", "Sarita vishwakarma", "Naresh varma", "Radhika", "Yes world four", "Liyakat Mulla", "Subhash", "AVINASH KUMAR SINGH", "AVINASH SINGH", "Abdul salam", "Dharmendra singh shekhawat", "Suman", "Amarjeet", "Nilesh II", "Maya", "kalmesh", "Swadhin saha", "Anuj", "Nilesh I", "Anil tiwari", "Kesang Rapchik", "TITHI GHOSH", "Harsh Tripathi", "Shyamji", "RANI SAHA", "Sreetam Rout", "Sanjay", "Past moment", "Ananta Charan", "Deepak Gupta", "KMM A", "Rajendra", "Divyansh deep", "Paramajyoti senapati", "Amar Singh", "Poonam", "Pinki", "Lokesh kumar", "Rudra Charan", "Ankit", "Bikash Pradhan", "mayank", "balram", "Roshan", "Pratima", "vikas", "Liyakat Mulla", "Monalisa Pradhan", "Abhi", "Rajendra Shigvan", "Bholu", "Sudhir kumar singh", "Ramjulum", "Keshav das", "Ankit singh", "Anuj sahu", "Parveen Kumar", "Ziddi", "Amna", "Maira", "Mrs Ansari", "Ajay", "Ay T", "Gunjan soni", "Ummed Singh Rawat", "Aman malav", "pranab dutta", "PRANAB KUMAR DUTTA", "RS Maurya", "Sanjay Kumar", "U Lakshmi devi", "UNDELA OBULREDDY", "Suryakant gawade", "Mahesh", "Dipak Mandal", "Rajina Bibi", "Jagannath Anuse", "Vishnu Dayal Mahto", "Ramesh Kumar Rathore", "TITAN Two", "Akhileshwar Nath Pandey", "Ranjeet", "Ranjeet", "Subhadra Grow X", "Nasir Khan", "Rk kumar", "Rajesh", "Manish Bhinde", "Ram", "Rahul", "Viraj", "Narsing", "Kiran yuvraj chavan", "Varsha Mahadik", "MAHENDRA", "Siddharth", "ROSHAN", "Yashu", "Ram Sajiwan", "Milan", "Loli", "Srivant", "Tunakar Dalai", "Istikhar khan", "Ramkhtyar singh kushwah", "Mina kumari", "Md sahmid", "Gunjan", "Balasaheb pawar", "ARBIND KUMAR", "Seema devi", "Bidesi", "Ranjit Nayak", "Rupa", "Prem Kot", "Abhishek", "Rupa", "Gita Devi", "Sushanta Biswal", "Bilash das", "Aslam Zende", "Chand Bagani", "Parakas sahu", "Srikanta Kumar Kar", "Fahim", "Farhan", "Riya Sarkar", "Liyakat Mulla", "PUSHPENDRA SINGH", "Chanchal", "Sitaram", "Ranjeet kumar patel", "Kalsoom begum", "Debananda Sahu", "Health Wealth Happiness", "N k sahu", "Amrut Surve", "SAJEEB", "NAVEEN KUMAR", "Dashama", "HHV", "Sanjay", "Babalu patel", "Ritesh maurya", "Sharvan Choudhary", "SHYAM KUMAR  SAHU", "Naresh Rawani", "monu", "Sonu", "SANJAY KUMBHARE", "Santosh B", "Ramesh Jadhav", "Vijay Tiwari", "Naresh Rawani", "Sharad lokhande", "Hariom", "Raju korade", "Nitu Thapa", "Susant", "Pankaj Sain", "Raja kumar", "Surja", "Raju", "Munna Yadav", "Robe", "Sona", "Hardik", "Khushi", "Radhe Radhe", "IQBAL", "Devpalsingh", "devraj", "Santosh Godbole", "Prakash Lokhande", "Maya Yadav", "Rohit Gupta", "VASUDEVAN CHIRKUNDAT", "Techi BAPI", "Nafisa", "Mk singh", "Nisar Ahmed", "Nisar Ahmed", "Nisar Ahmed", "DEEPENDRA GAHANE", "Raja", "Ramesh", "omveer kushwah", "Ramakant Prajapati", "Sunil Sahani", "Rampraves Nishad", "Ruwat Pegu", "Neeraj Jain", "Amulya kumar singh", "Bishwajeet kr", "Emran Tumang Kapina", "Ghanshyam", "Alkesh singh", "Kuldeep", "Waseem Haider", "Najis Ansari", "Rampraves Nishad", "Saroj Kumar", "Wanborlang syad", "Shilpa", "New", "Main wallet five", "Main wallet four", "Main wallet three", "Diamond mlm", "Naveen Kumar", "MLM KING", "Keshav kumar", "Pankaj Das", "Pankaj Das", "Keshu ram sahu", "pranab dutta", "PRANAB KUMAR DUTTA", "ch suhani", "C H Karuna", "heeralalkushwah", "Gunjana vishwakarma", "Prshan choudhary", "KPPAJA ANAND", "ifixit ph ammi", "Mahesh bandiwaddar", "pinki anand", "sanjeev koraddi", "Geeta", "Amit Kumar Gupta", "RAM CHANDER", "harsh", "RAM PRAVESH SINGH", "om prakash", "Setu sharma", "Mushkan", "Gudiya devi", "Ritika choudhary", "Gunjan", "Manish", "Harsh Kumar", "Manisha", "Brajendra Singh", "Prem prakash Jaiswal", "Prem prakash jaiswal", "Ritik kumar", "Lokesh", "Lokesh kumar", "Mahaveer Vishwakarma", "Mahaveer vishavkarma", "Vikram", "Mala", "Harendra biswal", "Purbeek", "Yukti", "Jagdish", "Bholenath", "Gangaram", "Sonu", "Kalash", "ANUJ PRASAD", "Sairam", "Sairam", "Jay", "Munna walkey", "Sahadat seikh", "MANSINH CHAUHAN", "Dilip kumar Bhaskar", "Dilip Tanwar", "Palak", "Manish Kumar", "Royal", "Bhakti", "Darshan", "Rhb", "Jitendra Kumar Singh", "Phb", "Yogesh Yadav", "TAHERA BIBI", "Mukesh", "ABDUL HANNAN", "Kuber sen", "Dinesh Thasale", "Sanjay kumar", "Uday mandal", "arjunbhai chauhan", "Virendra", "Darshan", "Poonam", "Amar", "SACHIN GAIKWAD", "S P MODIYA", "Lokesh kumar", "Pratap", "Sangeeta bala", "Sanjeev Kumar", "Om Shiv", "Liyakat Mulla", "Samiksha Shukla", "Nilesh Nishad", "Abh", "Shilpa k", "Mahendra Singh Pandey", "Nayan B", "Deepak Singh", "Nayan A", "Deepak Gupta", "Saad Algur", "Kuldeep kumar", "HBA", "Raddhi", "Safeek khan", "Hamza khan", "VINOD KUMAR VISHWAKARMA", "Devv", "Liyakat Mulla", "Liyakat Mulla", "NIRANJAN DAS", "Ananda jena", "Kishor kumar nayak", "KRISHNA SAHANI", "Girish", "Bhajram", "Ruchita vaidya", "Priyesh Kumar", "N  K  Kumar", "Shaleegram", "Ram B", "Karunakargowd", "Palkar Chiplun", "Devendra", "Rajendra singh", "AVIJIT BASAK", "BHERU BHEEL", "Baba chalan", "Jyoti", "Sundargopal bhatrs", "Areba naaz", "Ajay majhi", "Mahendra Chaudhari", "Mubina Bano", "Samiksha Bansal", "Toufik Zare", "Aas Mohammad", "Motirambhatra", "Vasu Enterprises", "P R MODIYA", "Rohit kumar", "Shivam", "Satyam", "M Taswar", "Rajesh Kumar", "Ajad Rajbhar", "Satyam Kumar", "Humera naaj", "Abubakar Awati", "Ram Milan Gaur", "Badal", "Tapan", "Kd yadav", "Appaso Yedage", "Sourav yadav", "Satyam Kumar", "Niranjan Kumar", "Durga", "Sunil", "Provas", "Subash", "Vikramsain", "Ram A", "Bapi", "Ashis", "Arup", "Uttam", "VIKASH KUMAR VARMA", "Mahipal Singh", "Narayana Ganapati Hegde", "Simal Marndi", "Samal Marndi", "Anshu Singh", "Chetna", "SUSHILA KUMARI DANGI", "rodi bai", "Brijesh Kumar", "Gita", "S S MODIYA", "Santosh rajpurohit", "Liyakat Mulla", "Sandeep Kumar", "Babu", "Vedant", "Parasram Uprale", "Rupesh palkar", "Anuj Kumar", "Naveen Sah", "Rajendra", "MLM DIAMOND", "Rajendra", "RAJ MLM", "Pinki", "Reema devi", "Vijendra Kumar", "Ritik", "Roshan", "Anuradha devi", "Chiranjeev Kumar", "Jamila Shaikh", "RAMROOP SHARMA", "MLM KING", "Annu", "Rajiv Yadav", "Sandeep nishad", "Balvir Singh", "S R MODIYA", "Sandeep Dagdu Ambre", "Sudhakar sailu vantepaka", "SARAT CHANDRA NAIK", "Dharm Singh", "SATYARANJAN GHADAI", "VINIT KUMAR NAYAK", "Sanjiv mahipal", "AVADHLAL KUSHWAHA", "Hamid Deshmukh", "SUBODH KUMAR", "Mohd Izhaar", "Supravat debnath", "Rakesh kumar Pandey", "Samiksha Bansal", "Sylvia Fernandes", "BAJARANGI LAL GUPTA", "D N PADALIYA", "Vivek Raut", "Happy", "A D PADALIYA", "Swayam Tone", "Vijaya", "Shravani", "Ankit Kumar", "SHAILENDRA KUMAR", "Nirdesh Kumar", "Ankit Kumar", "BRIJLAL SHARMA", "Vijay singh", "kurapati Thomas", "RAM SINGH", "Santosh Devi", "Santosh Devi", "Krishna", "Ajay waghmare", "Sandhya", "Sandhya Chaya", "Rajas Takale", "RAJAS TAKALE", "Brijesh Kumar kushwaha", "Vikash Kumar Varma", "Rakesh sah", "manju devi", "Jaya jadhav", "Bababwbbw", "Radhe Radhe", "P khant", "BMW", "Liyakat Mulla", "Manish Bhinde", "M patel", "A Sharma", "Vijay Maurya", "Harimohan sahani", "Rajesh kumar", "Pankaj Parate", "Sarvansen", "Aas Mohammad", "Happy", "KHANT J R", "Parth", "PJ PATEL", "Norati", "Liyakat Mulla", "Jamuna", "Susanta", "Suya", "Mahanta", "Bhulo", "Deepak Singh", "Bikas", "Yagya XVIII", "Rohit Kumar", "Yagya XVII", "Bhagyashree", "Santu", "Yagya XVI", "Radhamohan", "Ayush Kumar", "Yagya XV", "Shanti Swaroop", "ANIL KUMAR PATHAK", "Chandan yes four", "Shubhada Sonalikar", "Shubhada Sonalikar", "Hotam sisodiya", "Liladhar Zope", "Ayush Kumar", "GALAXY UP", "Apoorva", "Anmol Kumar", "Haranagiri Mahesh", "Routhu Satyannarayana", "Routhu Charansai", "Routhu Ramakumari", "Liladhar Zope", "Bhuri singh", "Liyakat Mulla", "Top id", "Yagya XIV", "Yagya XIII", "FinalTry", "Arvind Kumar yadav", "Narigara", "Sondagar", "Sumiya", "Dip", "Abhay Ravidas", "Rana sk", "Saif Shaik", "Muhammad Taswar", "Jitendra Kumar Dubey", "Shankar lal bheel", "Ram vilas", "Sk MEHERAJ Hossain", "Balabhadra", "Jagannath", "VIBHA SINGH", "ASHRAF IQBAL", "Suraj kumar", "Shashidhar Kumar", "Mahesh", "Shashidhar Kumar", "Rakesh", "KaledhPK", "Tara Devi", "Vikash Patel", "Anju devi", "Chitiproul Shekhar", "Shashidhar Kumar", "Shashidhar Kumar", "AVINASH Kumar singh", "AVINASH SINGH", "Ramgopal maurya", "Durgesh sharma", "Abhishek Nigam", "Shashidhar Kumar", "Shashidhar Kumar", "Bhanu Prakash Srivastava", "Satish Pandey", "Omprakash Sharma", "Rajendra Shigvan", "Praveen Kumar", "D patel", "Rakesh Vakhare", "Niraj Gandhi", "Shobhit", "Sanjay Patel", "Rathod", "Shirivalli", "SOHIL KHAN", "KALU RAM", "Shatruhan Lal Dewangan", "Jyotshna", "Jay patel", "Sohil Khan", "Dilip Kumar Ganjhu", "Deepak sahu", "Aditya Kumar", "Kanchan paswan", "Dulal Chandra Sharma", "Satyam", "NAGMA KHAN", "Janavi Rane", "Susant Mohapatra", "Aditya Priyadarsini Mohanty", "Aditya Priyadarsini Mohanty", "Aditya Priyadarsini Mohanty", "MUSHAM RAMESH", "Dnyandev Gaikwad", "Sabuj Barman", "Kuldeep Kumar Mishra", "Liyakat Mulla", "Vansh nagar", "Ramji", "Jitendra Kumar Jena", "GURU DAYAL", "Ramdev", "Ashish Yadav", "Past life", "Pinki", "Pinki", "Suresh", "Manju", "Jyoti Ranjan Das", "Arun", "Pawan Kumar", "Fayaz", "Liyakat Mulla", "Liyakat Mulla", "Liyakat Mulla", "Capitalmarketfx", "yes", "Raheem", "Harun", "Suresh kumar", "Suresh kumar", "Parveen Kumar", "Parveen Kumar", "Liyakat Mulla", "raj", "Ram Singh", "Lomaan", "Arbaaz", "SANDEEP GORLE", "Wasim Nalband", "Nidhi", "Shoheb Asangi", "Praful Deshpande", "Santosh", "Laxmi", "toufik", "Hansa", "Rajendra Shigvan", "Amar", "Robin", "Bera", "Kamal", "Kanju madam", "Kanju", "Manju madam", "Manju", "Sanju madam", "Thomas", "TestReg", "MoreMoney", "ReceiveMoney", "RaceMoney", "Sanju", "MoneyTest", "Prakash chandra Nahak", "Manoj Kumar Rai", "BypassTest", "PositiveDownline", "Liyakat Mulla", "MyDownlineA", "AddrCompare", "NewAttack", "DownlineTest", "ContinueAttack", "WalletHacker", "MongoHack", "DeepAttack", "FinalHack", "Asmat Ali", "bharat lal kushawah", "William", "DeepCrawler", "Machindranat Gaikwad", "DeepCrawler", "DataMiner", "Indu devi", "Amit Kumar", "VAIBHAV", "Sushil Kumar Singh", "RV KHANT", "Chand Ram", "JR KHANT", "AKASH BHAJANTRI", "DAULAT RAM", "Sarvan Kumar Suthar", "Sarvan kumar suthar", "DAULAT RAM", "Din Mohammad", "Din Mohammad", "Keassann", "Satyam kumar", "Hardik", "Hardik", "Sweety Munda", "Machhi Kalpeshkumar Mohanbhai", "Sharat vagmore", "Kajal", "Raju", "Somir", "Mithun", "Alok", "Arun", "Liyakat Mulla", "PIYUSH KUMAR JATAV", "Shree Ram", "Rama Maru Singh", "Mohit Jaiswal", "Pappu", "Bapi", "Pchayadevi", "Akhilesh", "Rajat", "Reena koli", "Inna One", "Ravindra koli", "Inna Inna", "ISHWAR SHARMA", "ISHWAR SHARMA", "Sushama Kumari", "Seema", "Seema singh", "Shiv Kumar Patel", "Babru Behera", "Ayush singh", "SHIMU AKTER", "sameena", "Anjum", "ABHIRAM", "PRASANTA NAYAK", "Test", "Testuserdl", "AdminHunter", "Murtaza", "Mustafa", "Sameer Mahat", "Toufik Mahat", "Arif Gadyal", "Javeed Kadlimatti", "Zuber Kadlimatti", "Masood Kalburgi", "Aradhya Mishra", "Khalid Karajagi", "Gousbhai Khalifa", "Sakeeb Peerzade", "Brajesh Kumar Prajapati", "TxnTestUser", "FreshAttacker", "Firoj Momin", "AttackTest", "RahulKumar", "RahulKumar", "RahulKumar", "Mateen Pathan", "Zayeem Sagar", "Musyeb Sagar", "Kabeer Ahmad", "Faruq Maldar", "Umesh Chand Yadav", "Khokan", "Jhako", "Manta", "Santanu", "Ekka", "Munna", "Produt", "Robe", "Mahima sahani", "Ram Ram ji", "Brajesh Kumar Prajapati", "Ram Ram ji", "Jagdish parmar", "Dineshkumar", "Vishal Sharma", "R S PATEL", "Shubh", "Jignasha", "Kakali Bora", "Kakali Bora", "MD Sohail", "Amit Kumar Bharti", "AKSHAY KUMAR ORAON", "Nandkishor Potter", "Vinod kumar", "Asmar", "JOY", "LOVE", "Ravi Kumar koli", "Mohd israr", "NEERAJ verma", "Sita devi", "Govind singh", "Laxmi kumari", "Babli", "Bhailal Rohit", "Gudiya Devi", "Rajendra Itiwad", "Arjun Gupta", "Vimal Kumar", "TUNGARLI", "LIONS DEN", "Monalika Das", "Rawat ji", "Neha", "Ajay rajak", "Mina Kumari", "Khim Singh", "Mina Kumari", "Khim Singh", "Arvind kumar", "Chandani", "Arvind kumar", "Sadanand tukaram pawar", "Ratan mondal", "Jinkubha", "Velubha jadeja", "Girraj", "Raushan", "Vicky", "Munni Bai", "Bunty", "Puja", "Ramkishan Bansal", "Saurabh Ghorpade", "Umesh Jadhav", "Krishna Kumar", "Subash sharma", "Krish kapoor", "Tara", "AMBIKA SHARMA", "Diwakar Verma", "Mahraj ji", "Hariom sahu", "Dasharathi Patra", "Ashok Bansal", "Moti Chand Chauhan", "Girish chand", "Pappu", "Pallavi", "Anushka", "Srivant", "Divyansh Chandaliya", "Manoj Kumar", "Rupendra Gautam", "GAJANAN", "Shobha Kumari", "Nisha Kumari", "Subhash Chandra Yogi", "Kamal singh", "Anita Devi", "Inder Thakur", "Abdul Hamed", "Deepak Gupta", "Abdul Hamed", "Abdul Hamed", "PRANAB BORUAH", "S S Nirmal", "Liyakat Mulla", "Tisha", "Kieshan", "Liyakat Mulla", "Liyakat Mulla", "Liyakat Mulla", "SANTOSH SHIVAJI PATIL", "SANTOSH SHIVAJI PATIL", "Shashi Shekhar", "ram pravesh", "Akhil ahmed khatri", "Buddhi prakash nagar", "Pyarelal", "Rohit Kumar", "Gopal sengar", "gungun", "Shafik Pathan", "Abdulrazak Pathan", "Sushank", "yagya XII", "Yagya XI", "Raj", "Abdul Hamed", "Israr Khan", "Kamal Diwan", "PRANAB KUMAR DUTTA", "PRANAB KUMAR DUTTA", "G dhaked", "G dhaked", "Mohd Iqbal", "varun Kumar", "Karan Kumar", "Meena Pandey", "Praveen Kumar Singh", "Rambhaj", "Suresh Kumar Soni", "Arvind Kumar", "Swaminath Verma", "Himanshu Patel", "Priyanshu Patel", "Dasharath Tevare", "Palak Kaur", "Krisna", "Sarita seth", "Shalini Patel", "ransingh pargi", "Ashkaran", "Urmila Verma", "Pankaj kumar", "Rakesh kumar Prajapati", "Ram Chandra Sutradhar", "Sanjeev Kumar Verma", "Saqlin Khan", "Naazma begam", "Shashidhar Kumar", "Sai Mahender xix", "Ravinder Thakur", "Saqlin Khan", "mahender xviii", "Saqlin Khan", "Hemant Kumar fondis", "Saqlin Khan", "Saroj devi", "Sqlain Bhutta", "Saqlin Khan", "Hemant Kumar Fondis", "Sammo", "Munshi b", "Mala", "Sofiya", "Rama", "Muna", "Amarjeet", "Madn", "Suneel", "Radha", "Man", "Bimlas", "Rahul", "Auran", "Adivk", "Kiran husband nw", "Kiran husband nw", "Kiran husband nw", "Kiran ll", "Ajit Kumar Bhuyan", "rajuaman one for three", "Shailendra Kumar", "Sheela devi", "Dhirendra Kumar Thakur", "Ashok Kumar Eight", "Dinesh Dinakarrao Pawar", "Ashok Kumar Seven", "Horen thakur", "Sani basumata", "Paplaj Mata Ji Eight", "Riyaz S", "Md Mustaque", "Hemant", "Santram sonwani", "Baba Ramdev ji", "Ayan khan", "Rakesh gajera", "Madan Singh", "Ramshay Bheel", "Kprasad", "Madan Singh", "Saqlin Khan", "Saqlin Khan", "Bhaskarrao Buddekar", "Dhirendra Kumar Thakur", "IFTASHAM ARA", "Ram", "Ram Bhajan Singh", "Afroj Ansari", "Saqlin Khan", "Liyakat Mulla", "Saqlin Khan", "Ramesh Diwakar", "Liyakat Mulla", "Vijay Gulab Soyam", "Liyakat Mulla", "Mahesh yadav", "Gajanan Laxman Adakane", "Manoj Kumar Jha", "surjeet sharma", "Liyakat Mulla", "Jamavant Patel", "Ravi", "Manoj Kumar Jha", "PRABHATI JEMA", "Vijay Shankarrao Nagare", "Vijay Shankarrao Nagare", "Arya singh", "Arya singh", "Trilok Chand", "Fahad", "Aktar", "Handi", "Pagli", "Shhan", "Shruti", "Kuldeep kumar", "Sahana", "Kuldeep kumar", "Qawan", "Awara", "Sobiiii", "Sram", "Sufain", "Sufi", "Awara", "Saana", "Shuba", "Awab", "Safi", "Awani", "Awan", "Anea", "Sanna", "Aweet", "Aherni", "Hami", "Huni", "Habi", "Nubi", "Komiy", "Komi", "Kami", "Kamo", "Kami", "Subi", "Shag", "Saaaaabbbbaa", "Saiba", "Saba", "Saab", "Hiri", "Soni", "Ahaaaaani", "Kash", "Ashish", "Sania", "Sani", "Saina", "Sruti", "Ahmi", "Ahmina", "Ahro", "Rekha Verma", "Ashi", "Hero", "Shruti", "Rambilash", "Ahmadi", "Hiro", "Hina", "Hira", "Rino", "Reem", "Rima", "Sobia", "Sobi", "Shaban", "Shobi", "Ahanay", "Hani", "Aomia", "Somi", "Sumi", "Aumia", "Ahaina", "Ahaana", "Sumiya devi", "Ahardi", "Ahman", "Sonie", "Shero", "Rino", "Kashi", "Sufi", "Sarni", "Sohona", "Suaraya", "Sraya", "Suni", "Shami", "Shobi", "Koml", "Kami", "Slmn", "Shoni", "Ahbab", "Shahab", "Ahmad", "Shaan", "Shayan", "Zulfi", "Gul khn", "Janan", "Shani jan", "Akhilesh chandra mishra", "Vijay", "Anoop Kumar Kashyap", "Lal Mohammad", "Pavan dev", "Tilak Raj Verma", "Ranjeet", "Elite Earner Kishan", "Vikas Kumar Yadav", "Saras Chand Shrivastava", "Saqlin Khan", "Sanjeev Koraddi", "Liyakat Mulla", "Anant", "Sonali  Satish pawar", "Bhagat singh", "Krishnmohan", "Saqlin Khan", "Shailendra Kumar Modi", "Ramai Singh Maravi", "Ganes", "Braj Parihar", "Madhu", "Sapna devi", "Laxminand", "Shaillesh Bhawre", "Rajmal khatik", "Rahul choudhary", "Saqlin Khan", "Gunjana vishwakarma", "Gunjana", "Ajay kumar singh", "Bikash Kumar", "Kirti", "Kannu", "Mukesh Kumar", "Mukesh Kumar", "Rajpot", "Rajpot", "Kula shab", "Saleem", "Bhandi", "Tigerkhan", "Siknder", "Batol khan", "Naaz khan", "Tayab", "Srfraz", "Shahzaib", "Laraib", "Naztofan", "Bibinaz", "Shahnaza", "Kaka", "Abersh", "Ayesha Naz", "Noreen", "Manzor", "Sana gul", "Sona akhtr", "Emanali", "Faitma", "Arslan", "Lahori munda", "Chniot", "Ziddi lrka", "Kumar", "Rani", "Aleza", "Ayza", "Sing", "Lovely", "Hmauin", "Shan", "Bhabi", "Asad abbas", "Chman Ali", "Lila khan", "Murslain", "Ayesha", "Billa", "Shazia", "Dadi jan", "Murtaza", "Khan", "Jan Khan", "Ali khan", "Nore ul haq", "Noor khan wali", "Nori", "Qatal khan", "Talah", "Amna", "Shariah", "Nazia", "Nawziah", "Khawarsawed", "Maryam", "Abd ul manan", "Saghr", "Ali khan", "Ijaz", "Danish Ali", "Numan", "King mlm", "Nasir ali", "Muzamil", "Ali raza", "Earnyou", "Arman Ansari", "Nagma Paewin", "Nagma parwin", "Nisar ansari", "Akash demeti", "Neelam pal", "Akbar", "Dharender Kumar", "INDIAN TOP NM LEADER", "ROMAN LAL NISHAD", "Nikita kaurav", "Yaqoob Yaqoob", "David Brenner", "Anita kumari", "Rizwan Khan", "Meem bahadur", "Vinod bhati", "Dimpal bhati", "ANUJ KUMAR", "Sana patel", "Arif Shaikh", "Rajkumar Singh", "Lalit Kumar", "Anup", "Chanchal", "PARADEEP RAM", "Gurudayal", "Ajay Kumar", "Poonam Bansal", "Ram charan", "Ram Prakash", "Raghuver Dayal Verma", "Umashankar Bansal", "Lucky", "Bipin singh jat", "C C chitfund", "Mukesh Kumar Sharma", "Pankj", "vifoyopsagarliccom", "Caxadg", "Azxv", "Babu", "Qyagf", "Qaead", "Babu", "xCFdBaeDAFEbdeeD", "xCFdBae", "pafam", "pafamaf", "pafamafsagarlic", "pafamafsagarliccom", "Ram Nayan Singh", "Abhay Verma", "BIKRAM MAHTO", "Yamala Gowri shankar", "Dasharathi Patra", "rob", "Shailendra Kumar", "Parveen Kumar", "robitak", "Parveen Kumar", "robitaksagar", "robitaksagarliccom", "risekop", "Dasharathi Patra", "risekopseal", "risekopsealjump", "risekopsealjumpcom", "Vinod amliyar Amliyar", "Shailendra Kumar", "lix", "lixefoy", "lixefoysealjump", "lixefoysealjumpcom", "ljumpcom", "xCFdB", "yoxelidsealjumpco", "yoxe", "yoxe", "yoxelidsealjumpcom", "Adnan Adil khan", "Jasram", "DILIP MODI", "Sondev Sharma", "Santosh Kumar", "Raghuvar Dayal Verma", "Shivnath oraon", "Umesh Kumari Sharma", "Shrikant Butla", "Shrikant Butla", "SAMENDRA KUMAR DAS", "NIRAJ YADAV", "sunil", "Kiki", "Saqlin Khan", "Main wallet two", "SISIR Yes Main", "sunil", "Manjeet Singh", "Faiq Khan", "Shweta Vaidya", "A b h", "Uttam Sarangdhar Kolhe", "Amit Vyas", "Bhagaban Nag", "Rangalal Dhurve", "DIXIT TANDEL", "AMUL T", "raj singh", "Amulya kumar singh", "Gnesh sao", "Nevy", "Din Mohammad", "Deen Mohammad", "Bhura Pal", "Rmesh dhimr", "sergio", "Hello", "meera devi", "Ajay rajput", "Ajay rajput", "Nita Sharma", "Yogita Ji", "Vayunandan Mishra N", "Manisha Sawant", "Jagansingh Chaudhary", "Dr Prasann Mishra", "Abdul D", "Abdul C", "Abdul B", "Abdul A", "Sunil Sharma", "SUREKHA BHUSAL", "Ruby Kumari", "Krushna Chandra Jena", "Bhawana pandey", "Aman munda", "Koustuve Bramachari", "Asha devi", "Diwakar paswan", "Mukesh munda", "GYAN CHANDRA BHARTI", "Vilas Aglawe Patil", "Dilip yadav", "Arjun bhai Raju bhai", "Rupali Bhole", "Sanjeev Kumar", "AVINASH SINGH", "AVINASH SINGH", "Arjun bhai Raju bhai", "Ransingh Pargi", "Hetel prajapati", "Pappu vishwas", "Hema ben Pravin", "Irshad Hussain", "Shah Bhavesh", "Sai", "Sabbir hussen", "Angela Darnell", "Veman kumar", "Dhanlaxmi  J Parmar", "Suresh Kumar", "Prashant mistry", "BHIM RAJ NAGAR", "Deepak Kumar", "Shaktya nand", "vicky", "Maya", "Ram", "Mahendra", "Deepa", "Nawab Ahmad", "Gaurv", "Maya", "Vimal Kumar Gupta", "Shyam Lal", "Check", "ram charan Vishwakarma", "VASU", "Terseer Thomas", "Vinodanand Jha", "Piyush Verma", "Rahul Kumar", "Rajiv sharma", "Lokesh kumar teli", "Surender Singh Rawat", "Devendra", "Devendra", "Mantu kumar", "saifullah", "Sonali patel", "Fasiuddin", "Mehul patel", "RAJIV YADAV", "Pankaj kumar", "Trending block", "Emmanuel jay", "David James", "virendra kushwaha", "Devesh Tiwari", "AJAY kumar YADAV", "Msughaondo Theophilus", "rodi bai", "Iqwal khan", "Peter Fernandes", "MILIND NAIK", "VASUDEVA MURTHY", "Divya Prakash", "Vikas Ghodake", "Sushil kumar", "Raj Kumar", "Ramhit Chauhan", "KANTI TANDI", "Mangesh Rana", "rodi bai", "Peter Fernandes", "SATISHCHAND GUPTA", "SATISHCHAND GUPTA", "pawan Kumar", "kuldeep", "Saqlin Khan", "Sunil Das", "Neeraj kumar", "Rani", "Inder kumar", "Rajendra Sahoo", "Madan lal dhurwe", "Imtiaz", "Altaf", "Hiten", "krishna kumar", "Anwar", "Stephen", "Priya", "Laxminand", "heera ram", "RAJESH KUMAR SINGH", "Ram ji", "Ram ji", "Ram ji", "Anil saini", "Sita ram saini", "habibi", "Soniben", "Rajubhai", "Tarun KUMAR SAHU", "Dhanpal Khant", "Dhanpal Khant", "Hemant Kumar", "Shiven", "Pushpendra Kumar", "Ibrahim", "Sanjay Srivastwa", "Vikas yadav", "Bhausaheb Gawandhe", "IRFAN MALIK", "ANANTA DAS", "ARUN KUMAR", "Hadinazir", "Hadinazir", "Hadinazir", "bhagwati", "DAYAL KISHOR", "Ayush Kumar", "Ayush Kumar", "Piyush Verma", "Piyush Verma", "Md Mumtaz Alam", "Deepakkumar", "Jai Bhagwan", "Vinod", "Manan", "Manan", "Shyam", "Natvarbhai", "Harishankar singh", "Vihan", "Mansingh", "Baikunty", "Om Prakash", "Rupa garg", "Anu Gurjar", "Kuldeep Azad", "Hiren shah", "Aamna yunus Shaik", "Mangesh Rana", "JAYRAM SAHU", "Dhoni roy", "Uttam", "Radha Rani", "Mohan Chandel", "Rajkumar", "Harendra Sharma", "Abubakar", "NS soni", "Amit nine", "dalila rose", "Sita Ram dhayal", "Chirag gupta", "AMITA TAMRAKAR", "Babul Saikia", "Sharda varma", "Vinay kumar jha", "Sunil Kumar shah", "Vinay kumar jha", "Sumit kumar", "Ajit Kumar", "Randher Kumar", "Plaban Tarapdar", "MUKESH  KUMAR", "umesh rani", "Vinay kumar jha", "Gaurav rajput", "Satyendra kumar", "S k Peshivadia", "Kiran waghe", "Divyanshu", "Aaditya  Kumar srya", "suhan", "Ramnivassaini", "Ajay Vishvakarma", "Aryan k", "Suraj Singh", "Gunja gupta", "Mina Kumari Singh", "Mina Kumari y", "Hemraj Dangi", "Hemraj Dangi", "raj Maurya", "Sant Ram Yadava", "Saurabh sharma", "Jatin Sharma", "Saurabh sharma", "Kiisaan", "Oyesola Boluwarin olubori", "Devendra", "Vineet Kumar", "Sundargopal Bhatra", "Bharat Gaikwad", "Radhamoni bhatra", "Sanjeev Koraddi", "Pooja", "Pawan p", "Chirag gupta", "Saqlin Khan", "R k chauhan", "Tamrdhwaj Sahu", "Amit eight", "Narayan Chouhan", "Kishor Chandra Acharjee", "Manish Bhinde", "Manish Bhinde", "Kapil ji", "Chandra Prakash choyal", "Mohammad masuad", "Darshan", "Baniya", "Ravi Kumar", "MANISH GARG", "Ayan Awati", "BIKRAM SAINI", "Aditya", "Aditya", "Shiv Kumar Patel", "RUSHI KANT SINGH", "Hardevji", "gohilji mlm", "Ekam", "Mejet Trust", "Veenakumari Kumari", "HARSH", "lijihsagarliccom", "Hiren", "RAMSAHAY", "Sanjeev Koraddi", "Sanjeev Koraddi", "Vishambhar Mishra", "MLM", "Kuldeep kumar sahu", "Brijesh Kumar", "Datar bapu", "Dulal", "Bappa", "Sarba", "Sankar", "Bapan", "KPradnyesh", "Shubhasish", "Nandakumar", "Kpraket", "Gorakha chodhari", "Praveen Kumar", "SK RASHID AHMAD", "Balram Verma", "Rajendra Shigvan", "SUKRA GAGRAI", "Arif Awati", "priya Lath", "Kd yadav", "Priya Lath", "Priya Lath", "Priya Lath", "Priya Lath", "Rajesh Prasad", "Mukesh Kumar Bairwa", "Yagya X", "Sujit kumar", "Nurul Islam", "Yagya IX", "Nurul Islam", "Kamal Lal Kushwaha", "Atif sarwan", "Kailash Kumar", "Dawood shaikh", "Ankit kr", "Abhishek", "Saba sarwan", "Saba sarwan", "Ankit Gupta", "priya gupta", "PARTHA JYOTI KARMAKAR", "Pushpendra singh", "Bhakti", "Ramanand swami", "Khem Chand Sharma", "Manish Sharma", "Indu sahu", "Ritik Diwan", "Ainul Ansari", "Hamant godara", "Hamant godara", "Shahjahan ali", "Biswajit Bhar", "VIKESH MALI", "Awadhesh", "Anjan sarma", "Jagatnrayn", "Mandeep Kumar", "fghfgh", "Darshan", "Raju Badagi", "Raju Badagi", "Rajeev mishrw", "NAZIR AHMED", "NAZIR AHMED", "Bhoop singh", "Virendra Kumar Tailwal", "GAUTAM", "Devendra Singh", "pankaj patel", "Bhakti", "Bhakti", "Amarjit singh", "Devendra singh", "Lokesh kumar", "Lokesh kumar", "Satnam Singh", "Bhagat Singh", "AJMAIL SEIKH", "Virendra Kumar Tailwal", "SUNNY BANSAL", "Amio", "Uttam", "Yasvi", "Shyam sunder", "Gurudeo Das", "Yogesh Pandey", "Md Noori", "Sarita", "S Peshivadia", "Saroj Sharma", "vishu", "SK uddin", "Pinki", "Sindhu kumari", "Pinki", "Raushan Kumar", "Pinki", "Pinki", "Bijendra Kumar", "Satish Kumar", "Pinki", "Arjun kumar", "Pinki", "Ranjit kumar", "Kapil Sudhakar Vairagade", "GOOD MORNING", "Md Nizamuddin", "Sonam kumari", "Kedarnath Sahoo", "Ramkhelavan", "Sany", "Saqlin Khan", "Trilok Chand", "Trilok Chand", "Powerfull", "WINNERS", "Pancha Kumar", "Priyesh Kumar", "Priyesh Kumar", "Tannu jangid", "Dinesh Kumar", "Ram Kumar", "SIPRA JAGDEV", "Sandeep Kumar", "Rukbeda", "ganesh bheel", "Dharmendra Kumar", "Aiborlang kurbah", "Krishan Kumar", "Ramesh Modasia", "Shrikant Sharma", "Raj Partha", "Rajesh Kumar Verma", "Partha Raj", "Sarvjeet kaur", "Mohammad Karimullah", "Sanjay Kumar", "Madhu", "Dileep", "NANDKISHORE SAH", "Chandan Singh", "JITENDRA KUMAR", "Lalitaben parmar", "Suraj kumar", "Arvind Kumar", "Dhruv", "Riti", "Rishi", "Chandrakant hile", "Brajesh Gupta", "Mehul Patel", "Vasumati Kishorkumar Patel", "Rohit parjapti", "Naimuddin", "Arvind Kumar sharma", "VKN", "Shamarth Chauhan", "VKN", "Amayra", "Ravi singh", "Anjali", "Guddu verma", "Hassan", "Raj gaba", "Amar kashyap", "Tariq Mehmood", "Amit seventh", "yisahajsagar", "Rj ali seventh", "Rajesweri devi", "Rahul Yadav", "Jetan", "Md Nazimuddin", "Dilipsahani", "Rahul Diwan", "Santosh Chavan", "Pusha", "Omparkash Kumar", "Aftab", "Surendra Singh", "Hori lal", "Anita Devi", "Uttam Kumar", "Sanjay Kumar", "Dinesh singhal", "Ranjeet Kumar pal", "Govind Jangid", "Kamlesh Gatidhar", "Rohit thakor", "Khushi kumari", "Vijay Purti", "Sp singh ji", "Susanta Kumar Biswal", "Sagar sannakki", "DAYANAND KINEKAR", "Mahesh Jadhav", "Jayashri Jadhav", "SANDIP WAKALE", "Inna world", "SUSHEN DAS", "Inna cute", "Radha kushwah", "H b a", "Tajamul Hussain", "ANANDI RAUT", "Paro", "Saqlin Khan", "Nawab Ahmad", "Raja", "Manya", "Avnesh Kumar", "Lalita", "Ranjeet Gour", "Deepak Kandpal", "Babalu FG", "Deep Gupta", "Ashish B", "Bir Singh", "Suresh sahu", "Parsottam", "Kookie", "Sitaram Saini", "DASHARATHI PATRA", "GOVIND SINGH", "Rupesh palkar", "Rupesh sundar palkar", "Ananya Bharti", "Gaurav", "Jay shree krishna", "Raj kumar", "Mrinalini Samson Salve", "PRANAB KUMAR DUTTA", "PRANAB KUMAR DUTTA", "Sadashiv", "Shradha", "Rajendra Shigvan", "Ashok Kumar", "Himanchal", "Muskan", "Jagdish singh", "Rajat", "Yadunath Prasad Bhargaw", "Raju Kumar Singh", "Nand kishor", "RAKESH MADHUKAR CHOPADE", "Arshad", "Pramila Duria", "Nurul Islam", "Sonali chanak", "Dhannjoy chanak", "Karmullah ansari", "DAULAT RAM", "Shastri kushwaha", "Vinod Kumar Yadav", "Md firoj ansari", "sdsd", "Jang Bahadur", "Meem Yousuf", "JACKY TENYSON", "Saw Alphonse", "Dharmesh", "Diksha", "Simran Kumari", "Amarjeet Kumar anand", "Pratima Kumari", "Prerana Kumari", "Gama Prasad Nishad", "Rajeev", "Syed Farrukh Mehdi Naqvi", "Anmol Kumar", "Ayush Kumar", "Mina Kumari Singh", "Vijay Nair", "Mukesh Kumar", "Tariq Mehmood", "Ram Swaroop Bishnoi", "Suresh kumar", "Tariq Mehmood", "Yogesh gajendra", "Ganesh munda", "Hanzo", "Nemeechand sahu", "Rawinder", "Utkarsh Bharti", "MANOJ KUMAR GOSWAMI", "Harsh Bharti", "Zeeshan amin", "KUNWAR CHANDRA BHAN SINGH", "Pawan Nishad", "Pravibhai", "D Singh", "TEJVEER SINGH", "Sunil malooka", "Sunil malooka", "Chandan Paswan", "Rajkumar", "Suraj deo poddar", "PRITM", "Yadav", "Vaniya", "Tsahirou Yahaya", "TEJVEER SINGH", "Gayatri Sahu", "Siddharth kushwah", "Kanhaiya Lal sahu", "Rahul ganghi", "Narendra modi", "Pyare lal yadav", "Santosh daharwal", "Sarang Chendke", "Govind Babu", "Arvind Barai", "Aadi", "Shahid khan", "Suresh K Kamble", "Sanjay Nate", "Nikhil", "Jitendra munda", "Ramesh Divekar", "Anand Kishore", "Abdussalam Habibu", "Satish kumar Solanki", "Umesh Chand", "Priya", "Babli jaiswal", "Sai mahender", "Mahender venkata", "Harsh patel", "Sunita kanwar", "Rajendra", "Hamid Ali Siddique", "Nayan", "GIRIJA JAJOO", "Bikash Kumar", "Bikash Kumar", "Rohit sagar", "Sheela bai", "Amrit Suman", "Riyanshh Jindal", "Saqlin Khan", "Ram A", "Muna Prasad", "Parveen Kumar", "DILIP BHANDE", "FARZANA HOQUE ISHITA", "Shailesh kumar", "Sadanand Pandey", "Santosh Kumar gupta", "Vinod Kumar Jayswal", "MD Shams Shadab", "Deep", "Asad", "Sunita Pradhan", "Pooja", "Santosh Kumar Gupta", "Pushpendra Kumar", "Muhammad Imran", "Madan Paradkar", "Pravin Paradkar", "Shaheen parveen", "Kajikho Mao", "Vijay Kumar Sharma", "MD ZIYAULLAH", "Saqlin Khan", "Shanti Swaroop", "Chandra Duria", "Md Sajid ansari", "Varun", "Hussain", "RAMJEE SRIVASTAVA", "kamal koli", "Jayesh Patel", "SAHIL", "Khan", "Md Yusuf Hussain", "Bastav chetia", "Dileep Yadav", "Mohan Patel", "Rajkumar", "Rajan", "Binod Roy", "Sandhya jaiswal", "Ruma jaiswal", "GUDDU BAITHA", "Saurabh Kumar", "Kuldeep Kumar", "Meghraj suman", "Raju", "Ramesh nath", "Meghraj suman", "Lavlesh", "Homendra Singh", "Aas Mohammad", "Aas Mohammad", "Pramod Kumar", "Aas Mohammad", "Aas Mohammad", "Aas Mohammad", "Aas Mohammad", "Aas Mohammad", "Aas Mohammad", "Pratiman", "POORNANAND  MANDAVI", "Suyash", "Poonam Devi", "Prashant", "Abhinav Kumar", "Aviral Kumar", "AVINASH RAZA", "AVINASH SINGH", "Hussain", "rekha", "Kaushal kumar", "Yogita varma", "Parveen Kumar", "Keshav kumar Vishwakarma", "KAJAL MALI", "Santosh devi", "VIKESH MALI", "Keshav kumar", "Mdzakir Zakir", "Sahev kumar", "Hemant Kumar", "Madan Gopal", "Ratna kashyap", "SATYANARAYAN BEHERA", "Mahidul", "P N B", "P N V", "Chnndu chanak", "Subha chanak", "Dhiraj Raj official", "Shiv Kumar Patel", "Rajendra Ganjhu", "Animesh Sardar", "DHANAPAL C", "Jayesh Janardan Koli", "Rohit Sahani", "Mahesh Puriya", "Sunita", "Mahesh Kumar Jaiswal", "Sanjay Sing Kalah", "Rina devi", "Sandesh jain", "Manish", "Manish", "Saqlin Khan", "Manish Satpute", "Dharamshibhai", "Babulal kumar", "Laljee ram", "Dhramshibhai", "Laljee ram", "Ramdhan Gurjar", "Hemant Rathod", "Lilawati kumari", "DILIP KUMAR", "Naresh Verma", "Fuleshwari Sahu", "ML Patil", "Raj", "Manohar", "Radhe paliya", "Chandani Kumari", "Chandani Kumari", "Indrajeet Kumar anand", "Sunrise", "Lucky", "Aaisha Shaikh", "Jaykumar Gupta", "Jaykumar Gupta", "Monor malik", "Rihan Ahmed", "Manish Satpute", "Vinay kumar jha", "SUNIL KUMAR", "Hemapriya A", "Prashant Deshpande", "Raghvender", "Srinivasulu", "Ch karuna", "Shaikh Mohmedfaruk Gulammohmed", "Rajendra Shigvan", "Prerna saini", "Farzana Bano", "JANARDAN DHURIYA", "Muskan Kumari", "Manish Satpute", "Manish Satpute", "Aakash", "Manish Satpute", "Manish Satpute", "Anguri", "Manish Satpute", "Manish Satpute", "Manish Satpute", "Manish Satpute", "DEBENDRA DHAKADA", "Vishal Yadav", "Hemant Kumar", "Navin kumar", "Keyur", "Happy", "Amit", "Rajesh", "Trupti", "Isha", "Keyur", "Parth", "Navin Kumar", "RAJESH", "HAPPY", "Jayaben", "Maganbhai", "Rajesh", "HAPPY", "Rajesh", "Trupti", "Lalitaben parmar", "Isha", "Parth", "Pramod Kumar Sharma", "KAMLESH KUMAR MAURYA", "deepak kumar", "Krishna yadav", "Mahesh Goyal", "AJAY kumar YADAV", "Kumar ji", "Deepak ji", "Raju Kumar yadav", "Bldau janghel", "Khem Sahu", "Dev", "Tanu", "RANJEET KUMAR MAURIYA", "jatan munda", "Hiren", "Rakesh Gurjar", "Mohit", "Saqlin Khan", "jashodaben Maurya", "Rameshwar", "Lalit kumar Vishwakarma", "SHRIJAL MAURYA", "Sofiya", "MUNITA DEVI", "Sameer", "D k vaniya", "yashwant kaumarya", "Gopi Lal thakur", "Dharm vibhani", "DATTATRAY AARDE", "Ajay Sharma", "Hemapriya", "Shubh", "Pradipta Kumar Sahu", "SHUBH", "Jignasha", "Manish Kumar", "Rajendra Prasad Ram", "GOBIND KUMAR", "DILIP KHOBRAGADE", "AKSHAT HANDA", "Dr Ajit kumar", "ANEES KUMAR", "Yagya VIII", "Yagya VII", "Kuldeep kumar", "Kuldeep kumar", "Sudarshan", "Vikram Choudhary", "Tapaswini nayak", "Devakanta MJT second five hundred", "Devakanta MJT  first five hundred", "Priynshu sahu", "Kumkum sahu", "Vaibhav", "Ram", "Ram", "Samson Shaul Salve", "SHOBHIT KASHYAP", "Aman Sarwan", "Riyaz Bisti", "Asif Momin", "ANNIVERSARY GIFT", "PARMA Nand", "SSK", "L Losu", "Prabhu nath Kumar", "L SALEO", "Raju Badagi", "Big Boss", "Bifinance", "Renu sharma", "Pavan", "Amarjeet", "Pavan", "Sunil", "Manoj Kumar", "Sunil", "Manoj Kumar", "Rahit e", "Rohit d", "Mahima sahani", "Mahima sahani", "Rohit c", "Rohit", "Mahima sahani", "Ashok Gupta", "Hussain", "Mubarak Pathan", "Shree Vaishnavi", "Budhraj", "Sameer chaudhary", "RAMESH LAXMIKANT PATIL", "Sudhakar Nath shukla", "mukesh kushwah", "Hashim Pendari", "Anil kumar", "Swati", "Ruksana Pendari", "Dilip", "Naval Kishor Saini", "Santosh Ullagaddi", "Mohammad Gouspak Jamadar", "Vinit Kumar", "Hussain", "Saddam Hussain", "Haribabu Sen", "Kaya", "Manjunath Lokapur", "Mithi", "Babai", "Prvas", "Subhash Uikey", "Boloram", "Rabin pal", "Rabiya Jamadar", "Vinayak Badiger", "Malikrihan Jamadar", "Anshika", "Anamika", "Maruti kumar", "Thamina", "Anamika kumari", "AINEL", "NAGESHWAR KAPARDAR", "Ansika kumari", "Maruti", "Abdulhasan Jamadar", "Vashisht Muni Pandy", "Ramsingh", "Saqlin Khan", "VASHISTH MUNI PANDEY", "K raghu", "VASHISTH MUNI PANDEY", "Saqlin Khan", "AMIT ANAND", "Sathya Chauhan", "SANAD KUMAR TIRKEY", "MAMTA ANAND", "Chandan Saw", "PAIGAMBAR JAMADAR", "Kana Six", "Deepak Kumar", "Kana Five", "Kana Four", "Kana Three", "Kana Two", "Kana One", "MAHADEV POWAR", "Hardik", "mahendra singh dhakad", "Kana Main", "Mohammad Gufran Ansari", "Hardik", "Praveen bhajanatri", "Rina Patra", "Smmo", "Mehul Rajput", "Salman ali", "Farmane ali", "Devendra", "Arman ali", "CHANDRAKANT NEVREKAR", "Niraj Chaudhary", "Arvind Kumar Namdev", "Abinash Kumar", "Tilottama Pandey", "Bhavana Dhuri", "SITARA PARWEEN", "Kailash Kumar", "DHEERAJ KUMAR", "Kailash Kumar", "Kailash Kumar", "Saqlin Khan", "KULDEEP VARSHNEY", "Devanand Chaudhry", "ANUJ PRASAD", "Manoj Kumar Mall", "Shilpa Rynjah", "WAZID SHEIKH", "Jagriti sahu", "Mahesh Goyal", "Saqalin new intri", "Rahul Kumar", "Saqalin new", "Purvarshi sahu", "Hemant Varshney", "Deepak Kumar", "Deepak Kumar", "DIPTI DILIP KHOKARE", "Kusumraj", "majboot singh", "Gumansinh b ratthod", "Gumansinh b ratthod", "Saqlin Khan", "Saqlin Khan", "Rajesh kumar Kumar", "DILIP VISHARAM KHOKARE", "Rohit lodhi", "Suresh Biswas", "Snsjshssghs", "KAMLESH SINGH", "CHANDAN KUMAR", "KAMLESH SINGH", "Ranjit Singh", "jeetendra kumar", "KAVITA TIRKEY", "Shankar Prajapati", "Bhanderi Trupti", "MD Jahangir", "Swapnil", "Devendra Yadav", "Anmol yadav", "Deen Mohammad", "Deen Mohammad", "Vipin Pal", "Gurwinder Y", "Lakshay", "Sqlain Bhutta", "Saqlin Khan", "Vinod kumar Yadav", "Ramdev ji", "Aryan", "Manas MJT", "Chitta Babu MJT", "BHARAT KUMBHAR", "Dhirendra Kumar Thakur", "Sanjai Kumar Gaur", "Ram Bahal", "Ramkesh Saini", "Sanjeev Koraddi", "Sanjeev Koraddi", "Sanjeev Koeaddi", "Sanjeev Koeaddi", "Ramesh Kumar", "Prahlad", "Vikas", "Ashok Kumar", "Aryan Singh", "Devendra", "M gull", "Aryan Singh", "Dipkesh", "Kavita Verma", "Aastha Verma", "Dinesh pan", "Neeshu", "Tuku", "SANU", "Priti", "Vikas", "Ram Patil", "BINOY", "Saqlin Khan", "Shyam s radyaratti", "Arjun K", "Sneha Jadhav", "Krishna dubey", "Meena dubey", "Darshan", "Darshan", "Ram dandotiya", "Golu dubey", "Ritesh Kumar", "Hatim Khan", "Anil Sannakki", "Rupal Rajpara", "Rambhajan dubey", "Aarti bawane", "Aarti bawane", "Kulwant Singh", "Sahil Singh", "Anjana Jamwal", "Isha Jamwal", "Jatin Jamwal", "Ankit Jamwal", "BODHESHWAR YADAV", "Dinesh Kumar", "Aditya Raj", "Aditya", "Bhakti", "Adarsh kumar", "Adarsh", "Anjali kumari", "Anjali", "Sangeeta Rai", "Sangeeta Rai", "Sneha Jadhav", "Nagaraj Jadhav", "Manmohan Kumar", "Manmohan", "Shubham Kumar", "Subham", "Kajal kumari", "Kajal", "Manoj Kumar", "TISHA", "TISHA", "Birendra Kumar Yadav", "Raghav Sharma", "Bhakti", "Pushpa", "Abhishek", "VKN Eighth Second", "Suraj Kumar", "Abhishek", "Rajesh Kumar", "Leeleshwar Thakur", "Raj Kishor", "VKN Eighth First", "Rajesh Kumar", "Shalendra kumar sharma", "Aryan", "Kirorimal sharma", "Rajesh Kumar", "angur BL", "Seema bai sharma", "Nilesh Yadav", "Nilesh Yadav", "Parmila Devi", "Riyaz Sarwan", "Francis Onah", "Chandu", "VK Eighth Second", "Welcome", "Ram", "Tiger", "VK Eighth First", "Md ektikar", "Karunakar Mallick", "Rakesh kumar", "VK Seventh two", "Bipin kumar", "Govind maurya", "Pavan kumar", "M d Rehamtulla", "V K", "Nandkishor kumar", "Ranjan Kumar", "Sanjeev Koraddi", "Jaymala kumari", "BS YADAV", "Kamlesh Kumar Thakur", "Roshan", "Yash", "Kantilal Damahe", "Amardeep Kumar", "Pavan singh", "Anand", "Munna Kumar", "Rajendra Shigvan", "Uma Shankar Prajapati", "Muhammad Huzaifa", "Ghanshyam Gupta", "Anju", "Amarjeet", "NARENDRA KUMAR MAURYA", "Lalo", "Ansar Husain", "Rama", "Raj", "BHOLARAM SAHU", "Chotu", "Mumpy Puzari", "Reeta Barotia", "Gopal Badiger", "Lali", "Bablu Singh", "Jiokgf hij", "Snagita", "Deepchandra mourya", "SANTOSH GOPAL MODI", "Indrajeet kumar anand", "M Saqlain", "Kavya", "NarSingh", "M Saqalin", "M Saqalin", "Uma Shankar Prajapati", "Edelson dkhar", "Uma Shankar Prajapati", "Saqlin Khan", "Ramhari", "Dhirendra Kumar Thakur", "Saqlin Khan", "Mohan lal", "Md Shamsher Ali", "Joshi", "Lokesh", "Kamlesh phulwariya", "Ajeet singh jat", "anshuman kumar", "Harsh", "Basappa dobali", "Gayatri Devi", "Sarvesh Suman", "Ujala Kumari", "Chanchal Das", "Sanjay mani tripathi", "Chsnchal", "Sahil Khan", "Shalini Gupta", "Sevkram", "Dinesh maurya", "Pradeep rathoar", "Chandu MJT", "Aditya AHIRWAR", "Onah Francis Onah", "Tas", "SANJAY S KULKARNI", "Suman sahu", "Sanjay kumar", "JEETENDRA KHATIK", "SATISH PAWAR", "Priyesh Kumar", "Priyesh Kumar", "Satyam Kr", "Santoshi tailwal", "Jay deo kumar", "Santoshi tailwal", "Jain", "Deepakkumar Kumar", "Deepakkumar Kumar", "aman kanojiya", "Bhagat Singh", "Bhagat Singh", "Bhagat Singh", "Bhagat Singh", "Bhagat Singh", "Trilok Chand", "Trilok Chand", "Trilok Chand", "Trilok Chand", "Amarnath Srivastav", "Bhagat singh", "Saqlin Khan", "Anil Kumar Singh", "ANIL KUMAR", "Deepak Kumar", "Deepakkumar Kumar", "Anpalagan Arokiasamy", "Deepak Kumar", "Deepak Kumar", "MINKU SWARNKAR", "Fatima", "Anpalagan Arokiasamy", "Rishav RaJ", "Aas Mohammad", "Aas Mohammad", "Aas Mohammad", "Lachhendra Kurrey", "Trilok Chand", "VIJETA", "Gama Prasad Nishad", "Shivanagouda Nadagouda", "Neha baghel", "Pradnya Deotale", "SHRIMOHAN", "HITESH LATHIYA", "Amarnath", "krushna dukare", "krushna dukre", "Subedar Ali", "Rajkumar", "Kanwaljeet Kaur", "Saroj", "ABHISHEK PATHAK", "Vijay Kumar sain", "GANESH RAJPUT", "Ajay", "Brijesh Kumar", "Ravikiran Jagtap", "Harendra Yadav", "Gopal Badiger", "Vinayak Badiger", "Muttappa Balagannavar", "Rahul kashiram tayade", "Bikash Kumar", "Sita Ram", "Sudhip kumar", "JAGDISH ANANDVANI", "Devideen", "Nitin Madhukarrao Gadwe", "Ram", "Ram", "Dimple patel", "Bhagat singh", "Bhagat singh", "Saqlin Khan", "Rajeev Nayan prasad", "Bhagat singh", "Saqlin Khan", "Suresh Biswas", "Gursewak singh", "Shahid Ansari", "Arvind kumar patel", "Harjeet Saini", "Ankit kumar", "Rajeev Kumar Singh", "Rajeev Kumar Singh", "Rajeev kumar singh", "Anwar mohiuddin Shaik", "Narendra Jangid", "Kunjbihari", "Nirmala S L", "shreeya Singh", "Nirmala S L", "Nirmala  S L", "spriha singh", "Ajay Kumar", "Trilok Chand", "Vinay Chauhan", "Sada Shiv", "Subedar Ali", "Ritik Raj Singh", "Sankar kumar singh", "Nutan", "Yunus Shaik", "Drramswroop kushwah", "PINTU CHAUHAN", "Umesh Kumar Vishwakarma", "Janak singh", "dibyajyotibaruagmailcom", "Gobinda Behera", "MRUNAL MOHAPATRA", "Mukesh Khatreja", "B h a", "Bhavika h", "Amit Kumar", "Aashu", "Lalit Sharma", "NIMISHA TRIVEDI", "Sofiyan", "Akash saxena", "NAGMA SHAHIN", "Suresh paswan", "Dhanaji mane", "Sagar Mahto", "Sridhar Juluru", "Sahib", "Prabhat Gautam", "Manju sah", "Datta mane", "Deepak kumar", "Chaman lal", "Warndeep Kaur", "Sonam Yadav", "KAILASH", "Neelu", "MUBARAK ALI", "Mithlesh yadav", "Mithlesh yadav", "Keshan", "Kiishaan", "Manoj Kumar Jha", "Ajit Chandrakant Bandkar", "Rashid Sayyed", "Saqlin Khan", "Naim Fanan", "Hbderaiya", "Irfana patel", "Shabbir patel", "Check", "Ram ji Kumar", "Naushin Patel", "Saqlin Khan", "Saqlin Khan", "Siddappa Lagali", "Subedar Ali", "Sunita Maurya", "HANSRAJ NAGAR", "Sunil Agare", "Ravi Agare", "Rajat Deshmukh", "Kamal Kumar Das", "Dibyajyoti Baruah", "Saurabh Agare", "Dinesh Kumar yadav", "Mayur Agare", "Gurpreet Singh", "Parveen Kumar", "Bhawana pandey", "Abdullah", "Mahendra Mali", "Bikash Kumar", "Banshidhar Jaiswal", "Ramesh Justa", "BIMOLA PAN", "DIPALI PAN", "sohan   lal", "SAJAL PAN", "SOHINI", "SOUVIK", "SANAKA PAN", "Jai prakash yadav", "Mohammad Mustafa", "Mahendra kumar", "Manirul Islam", "Virendra Singh", "Kachan Gupta", "Kuldeep kumar", "Md Masud Rana", "Junaid", "Md Masud Rana", "Khatu Shyam Baba", "Jai shree shyam", "Rosnee", "Ruhun", "Aditya Priyadasini Mohanty", "Md mahi", "Aditya Priyadasini Mohanty", "Aditya Priyadasini Mohanty", "Srinath Yadav", "SUDIP KUMAR BHATTACHARJEE", "Garib Dass", "Aditya Priyadasini Mohanty", "Hashim", "Aditya Priyadasini Mohanty", "Vijay Kumar Ray", "Aditya Priyadasini Mohanty", "Ajay sahrma", "Rajesh Mishra", "Ravi Kant", "Israr Ahmad", "Prahlad Bhakta", "Bhuktu Murmu", "Sangeeta", "Akash Dalbehera", "JITENDER KUMAR", "Aasif", "SUBHASH  RAUT", "Addrs check", "Sweety gupta", "Abc", "Samir Hussain", "Chanakya sahu", "Satish kumar", "Mahantesh Naik", "Saqlin Khan", "MLMSPS", "Narayan Sahu", "Balraj Singh", "Arun", "Ketan sharma", "Rohit Yadav", "Anitjee", "Prayas", "MD FIROJ ANSARI", "Syed Huzaifa Saud", "Jagarnath pal", "Rajendra prasad kumawat", "Karisma", "Mr Ram Raj", "Topeshwar sahu", "Amit Kumar", "Amit Kumar", "Bilal Uddin Chowdhury", "Amit Kumar", "AMPU SAHA", "Sujeet Kumar", "Sujeet Kumar", "Bablu kumar Sharma", "Ajay", "guddu Giri", "Rohit Kumar", "UPEINDRA KUMMAR", "Rohit", "Teshu Ram Netam", "Rama kant", "Rohit Kumar", "PRAVIN VAIDYA", "Kakul", "Raj Kaushal", "Vikash Chauhan", "Neha parwin", "Raj Kaushal", "MANJUNATH Sannarangappa", "Sumit Ranjan", "Guddi", "Rockey Rajan", "Rohit", "Ashok kumar chauhan", "Md Ahmad Raza", "Ashok kumar chauhan", "Mukesh Sopan Kakane", "Mukesh Sopan Kakane", "MODIA SHREENA PARASHKUMAR", "MODIA PARASH RAMNIKBHAI", "Sanjay Bhaisare", "Priyanka", "KANCHAN KUMAR", "Vaibhav tt", "NNPADALIA", "JNPADALIYA", "MNPADALIYA", "VHPATEL", "PHPATEL", "Mamta kumari", "Anju singh", "Naveen Kumar", "Lochan das Mahilang", "Arun Kumar", "Ramchandra Balkrishna Warang", "Ashish Das", "Prashant Posture", "G Ramaiah", "B Ramchander Patro", "Deepak Kumar bind", "SANJEET KUMAR", "Seema", "HORJIT ROY", "RAJIB ROY", "Sanjoy mazumder", "Gourab KUMAR", "Santosh", "MOUSUMI  ROY", "Ansurali", "Manoj Kumar", "Nipul Chandra Bora", "Soni singh", "Soni singh", "Sandeep saini", "Rajniesh Kumar", "Rajendra Shigvan", "Chiranjit Bauri", "Jatin", "Lakhandar", "Mohit", "Rishi pal Singh", "Mukund palkar", "Aditya Priyadasini Mohanty", "Sakila", "SHUBHAM NARVEKAR", "Rajiv kumar singh", "ROHIT JN", "Kartika Maharana", "JKL", "Raushan Kumar Das", "Hriday kumar patar", "Maya gupta", "Dipak kumar mehta", "Saqlin Khan", "Raju Patel", "Chandresh", "Raushan Kumar", "Shankar chauhan", "Mummaji", "Rakshit Singh", "Rajendra prasad kumawat", "Rajendra prasad kumawat", "OMPRAKASH", "Bhabna Mahanand", "Lovekush sahu", "Rohit Kumar", "Rohit Kumar", "Debendra", "PAST FUTURE", "Rina Devi Sah", "Saqlin Khan", "Vansh Sharma", "Vansh Sharma", "Vansh Sharma", "Vansh Sharma", "Vansh Sharma", "Vansh Sharma", "Krishnamani Yadav", "Suresh", "Ishwar", "Sunil Kumar", "Iukerki sukhlain", "vinod katariya", "Rubeena Bano", "Chunni lal Kachhawa", "AKHILESH YADAV", "Raju Rajbhar", "Chunni lal Kachhawa", "Mannat", "Sharmila Deshpande", "Kaifiya Bano", "Sarvjeet kaur", "Vinod Kumar", "Amolak Singh", "Mafijul Pailan", "Kumari Sarita", "Ramnayan", "Nazir Ansari", "Saroj devi", "Chandrawati Devi", "Nayan", "Nayan", "Manisha Mahendra Sawant", "Prashant", "Vijay", "Pintu Kumar", "Vijay kumar", "Vijay Kumar Nair", "Vijay Nair", "Vijay Kumar", "Vijay Kumar Nair", "DHARMENDRA SINGH GANGWAR", "LAXMAN MANOHAR", "Dhan Singh", "Parbat Singh", "DILIP MALI", "SATISH RANE", "Pritiba m gohil", "IMAM", "Palviba c Chudasam", "Kamla Soni", "Rahul singh", "ASHOK JADHAO", "PUKH RAJ LILAR", "MAHESH MALI", "Shivmangal", "Parveen Kumar", "Wansame liwait", "Ashish Sharma", "Sannyasi pan", "Wansame liwait", "Anil Tripathi", "Yagya VI", "Satish Jawarkar", "Amit Lohar", "Sir", "Mohd hanif", "KAJAL MALI", "Hina parween", "Chand Ratan", "Dev kishan", "MOHD ASHFAQ", "Shravan Kumar", "PALANIYAPPAN", "Sandeep Chandel", "Deependra Singh bhati", "Rajesh Kumar Mishra", "Lochan das Mahilang", "Mahabir baitha", "Hemant Govind Ghanekar", "Bittu", "Dinesh Sah", "Samarendrade debata", "Radhakishan saini", "Satyanarain Soni", "ANAND JADHAV", "B singh", "Raj Kumar Ram", "Ranjeet kumar", "DINESH RAM", "Kanchan", "Ashish Sharma", "IMRAN SHAIKH", "Nashim Akhtar", "ALTAF SOLANKI", "Malik Awais", "SOHAN ORAON", "Alok Kumar", "Brajmohan Sharma", "Shubham Chaurasiya", "ABINASH BARDHAN", "Neeraj sharma", "Bakshu devnikar", "Pram sharma", "Ramesh Janjar", "Arti", "Sukadev Mohanta", "Ravinder Kumar", "Ravinder Kumar", "Ashish Sharma", "Aryan Suudhir Pandit", "Aryan Suudhir Pandit", "Suresh sahu", "Vikash Kumar", "Ashish Sharma", "Vikash kumar", "Vikram kumar Meghwal", "RAHUL AHIRE", "Sunita Agare", "Dilip Agare", "Sikta Goswami", "OLABODE OPEYEMI", "Syed Iqbal Hussain", "Pradeep Kumar", "Amita Kumari", "Manohar", "Ashok kumar six", "Ashok kumar five", "Ashish Shsrma", "Ashok kumar four", "Ashok kumar third", "Ashok kumar second", "Ashok kumar first", "Priya singh", "Ashok kumar Sharma", "Shaik mahaboob basha Shaik", "Keshav", "Keshav Vishwakarma", "Bharat kumar", "Suresh kumar", "Patel m", "Saileshkp", "M Peshivadia", "Dnyandev Gaikwad", "P patel", "Gurpreet Singh", "NILANJAN ROY", "SARWAR JAVED", "Puranmalbhushana", "KRISHAN KUMAR URAON", "KRISHAN KUMAR UTAON", "MODIYA SHIVALI SANTOSHKUMAR", "MODIYA SANTOSHKUMAR RAMNIKBHAI", "Narayanlal Bhagora", "Vilas More", "Khemraj koshre", "Mannu Koshare", "Mohd Mushfique", "Mannu Koshare", "Sandhya Chauhan", "Pandurang", "Devendra Kumar Meghwal", "Shni", "Parmod suthar", "Vikash Kumar", "GOVIND PAL", "Bablu kashyap", "Raviraj kumar", "Rajaram TL", "Radhesyam paswan TL", "Bablu kashyap", "RAMCHANDRA YADAV", "Nitu Dhande", "KABITA KUMARI JENA", "Ravindra Deshpande", "Singham", "GAURI SHANKAR MAHTO", "Rajesh D Patelia", "Ranjit Pradhan", "Rajesh D Patelia", "Lochan das mahilang", "Gauri shankar", "Titu Kumar", "Chaturbhuj Narwariya", "Tarun aggarwal", "Alok Nigam", "Kantilal Damahe", "Premlal Laitel", "RAJIV KUMAR", "Santosh Mehra", "Motiram bhatra", "Motiram bhatra", "Motiram bhatra", "Pramod Kumar Sagar", "Anshu", "Navin Kumar sah", "RkIndia", "Hardik", "Mahesh chand", "Nagina", "Gajendra Singh", "Gajendra Singh", "BIRENDRA KUMAR NANDA", "Jahul ansari", "Tanvir Saheb", "Kalpeshkumar dalpatbhai parmar", "TASLEEM AHMAD", "Shyam bihari chourasia", "Kumar Gourav", "Lochan das Mahilang", "abdur Rashid", "Ankit Sharma", "Ankit Sharma", "Md mikail", "Jay Mahaveer", "Latifur Rahaman", "Sadanand Prasad", "mintu ram", "Pandurang Vhalam", "Chaturbhuj Narwariya", "RAM PATIL", "Vijay Munda", "MLM KING", "Anu gupta", "Pandurang  Vhalam", "AVINASH SINGH", "AVINASH SINGH", "ARVIND KUMAR", "Jogender singh", "Lochan das Mahilang", "ANIL KUMAR SARASWAT", "Lochan das mahilang", "Rajesh Kumar", "Anil kumar", "Lochan Mahilange", "Sinu", "Sanjay Pagare", "jitendra Prasad", "Ramesh Kumar Vishwakarma", "Farhat khatoon", "MAXX", "Premlala Javarkar", "Dinesh kumar sharma", "SHAHBAZ ALAM", "Pramod Aroliya", "Sandeep  Rathore", "Anjali Rani", "RAVI DUTT SHARMA", "Rajendra Yadav", "Durgesh", "Durgesh", "Prem Singh", "Anita Devi", "Kamranshah Narre", "Vijay Vats", "Mahbub", "Chhotelal sahani", "Shankar Kumar", "MANHARAN LAL VERMA", "Ravindra Yadav", "Satpal Singh", "Kapil Kumar", "Dileep Kumar Maurya", "GOKUL CHAND SAINI", "kapil", "VASUDEVAN", "Kavita kumari", "Kavita kumari", "Goldy Mehra", "Zunaisha", "MLM KING", "Narayana Ganapati Hegde", "Akhilesh kumar", "Surendra pal", "Rakesh patle", "Haji Abba", "Manjeet kumar", "Rakesh kumar bairwa", "Lalata Prasad", "Haji Saheb", "Dipesh jain", "Dilshad Khan", "Dhaneshiya sahu", "Kuldeep kumar", "Vijay Pandya", "VISHAL VERMA", "Amandeep Singh", "SUNITA DEVI", "Savitri", "Kavita c pisat", "MDS Sadik", "Indrajeetkumar", "Durga kumari", "Puranmalbhushana", "Kanya Mori", "Usham Krishna Singha", "Harak lal mochi", "Vikas kumar", "Manu Lal kosare", "Manu Lal koshare", "TARUN TANEJA", "SHAHNAWAZ AHMAD", "PawanPandey", "Harivansh Singh", "Puranmalbhushana", "Puranmalbhushana", "Mohammad Shakil", "Lochandas", "Kapoor Chand", "G sathya Narayana", "DILIPMANDAL", "Dharmendra Ramchandra Goud", "Brijesh Kumar gourwa", "Vikas Shrivastava", "Harimohan Sahani", "OMPRAKASH KUJUR", "Naresh Kumar", "Gourav Anand", "suraj thakur", "narendra Kumar rinku", "Vinayak", "Mahendra singh", "Asjad Rja", "Asjad Rja", "Rohini Pisat", "Neeraj Singh", "Nilakshi", "Dhiraj kumar", "biroj kumar dalai", "Sagar Suman", "Sandeep Kumar", "Dharmendra mohite", "Narendra Singh", "Hariram sen", "Satyanarayan Soni", "Amar Bera", "Kamal Agarwal", "Raisuddin Ansari", "Anurag Mishra", "Ajeet Singh", "BHIKAJI DHURI", "Kavin Kumar", "Mdsirajuddin", "Priyam Das", "Rinki", "SUNITA AWATE", "Vikash Kumar Bharti", "Leela sahu", "Pankaj Singh Sikarwar", "Brijbhan", "Zia", "Zaki", "Sugan kanwar", "Wajhi", "Akhilesh", "djfbdj", "fjhdr", "gfsfdg", "csdkjnf", "fuhdui", "Farzi", "Pappu", "Usmaan Ansari", "Manoj Kumar Prajapati", "Manoj Kumar Prajapati", "Manoj Kumar Prajapati", "Manoj Kumar Prajapati", "Manoj Kumar Prajapati", "Manoj Kumar Prajapati", "Om Kumar", "Manoj Kumar Prajapati", "Ashok Rajbhar", "Nitu", "Nitu", "Manu Lal Koshare", "Preeti Rajput", "Rajendra", "Rajendra", "Rangel Fernandes", "Rangel Fernandes", "Manvi patel", "Shiv Yaduwanshi", "Satyendra Pratap", "Vishal Saini", "BHDERAIYA", "ROHIT STAKING", "Aas Mohammad", "Rohit staking", "Gulamraza", "Maruti", "Ramjiyavan", "Chaturbhuj Narwariya", "Chaturbhuj Narwariya", "Mahesh Chaudhary", "Chaturbhuj Narwariya", "Vinayak Pandey", "Chaturbhuj Narwariya", "Naina Sharma", "DHARMENDRA KUMAR", "Chhotu dhanraj", "Mohd Rashid", "SUMIT BANGAR", "MLM Partha", "Chaturbhuj Narwariya", "P Sinha", "Digvijay Singh", "Nihar Ranjan Das", "Nihar Ranjan Das", "Chaturbhuj Narwariya", "SASMITA SAHU", "Chaturbhuj Narwariya", "Nihar Ranjan Das", "Nagaraj Jadhav", "Nihar Ranjan Das", "Nihar Ranjan Das", "Chaturbhuj Narwariya", "Nihar Ranjan Das", "Nihar Ranjan Das", "Nihar Ranjan Das", "Alok Kumar", "Nihar Ranjan Das", "JITENDRA HARISHKUMAR", "Nihar Ranjan Das", "Nihar Ranjan Das", "Nihar Ranjan Das", "Nihar Ranjan Das", "Nihar Ranjan Das", "Nihar Ranjan Das", "balaram panwar", "Nihar Ranjan Das", "Piya", "Kashiram Yadav", "Vidhya", "Nihar Ranjan Das", "Arivend", "Nihar Ranjan Das", "Chaturbhuj Narwariya", "RITURAJ HATIKAKOTY", "Shyam Sunder", "Nihar Ranjan Das", "Raju Badagi", "Suresh Bhimappa Gadadan", "Chaturbhuj Narwariya", "Gulam rabbani", "Akber Khan", "Mamta", "balaram panwar", "Mukund Shirke", "Raj kumar urown", "Anil", "Manju", "Himmat singh", "Balveer", "sharad gole", "balaram panwar", "Jahul ansari", "Sahiram", "VIKASH KUMAR SAW", "VIKASH  KUMAR SAW", "Kumar Pramod", "VIKASH  KUMAR  SAW", "Raish Ali", "Mohit Chauhan", "RAMKUMAR BHAGAT", "Vinod Kumar", "Suraj mal", "Chetan Prajapat", "Pyngngad Suchiang", "Prasaad", "Balvant Shankar", "pawan prajapat", "Prasad", "VIKASH  KUMAR  SAW", "Jyotsana p Bansod", "Ranjeet Singh", "Deleep", "Ramesh ji six", "Mukesh ji five", "Bharav ji four", "Ali sixth", "Bala ji third", "Basudev Kumar Kewat", "Vipul kaushik", "Kanchan", "Radha Gopinath second", "Roshan", "Jai Mahakal first", "Rj ali fifth", "Husnara Khatun", "Jai Ganesh ji", "Mumtaz bano four", "Mahak khanam third", "Rampal singh", "Sarfaraz Riyaz khan second", "Maher khanam first", "Anil Sahani", "Vicky Saini", "Maher khanam", "Sanjay Kumar", "Mahfooz Khan", "Rahit sahani", "Pravindra Gupta", "Swarup bhowmik", "Yagya v", "Aman Pal", "VIVEK NAKKA", "Mahendra Choudhary", "Susan Ramesh Nair", "Pyngngad suchiang", "Pyngngad suchiang", "AJAY WAGMARE", "Satpal verma", "ANGAD", "Nanalal", "Chhaya Chandrashekhar pisat", "Ramu kumar", "Beenu", "sukanta ash", "Sumit Jadhav", "Shaikh Moinoddin Md Husain", "Sanjay Shrivatav", "Manish Jawarkar", "Ramesh Pal", "Ekta Raj", "Chandrashekhar shankar pisat", "Himanshu Nikhare", "Mehboob Ali", "Amit sixth", "Ranjana jha", "Amit fifth", "Ravindra kumar", "Anupama Jaiswal", "Amit fourth", "Amit third", "Amit second", "Dinesh Sharma", "Amit first", "Deepak Kumar", "Rajesh kumar", "Raamakant vyaas", "Sukhdev Singh", "SUMIT KUMAR", "rashid chauhan", "Mahesh", "Sandeep", "Bijayalaxmi Rath", "Deepa", "Mukesh Kumar", "Mohammad Faruq", "Durga", "Gita", "sikandra prasad", "Sarita", "Sita devi", "Mohd Parvez", "Tejas", "Harnek", "Mohd Parvez", "SUNIL KUMAR", "Ramesh Chand jain", "Bhakti", "Dhiraj kumar", "Nilam yadav", "Nisa", "Somveer Singh", "Darshan", "Deepak pushpak", "Parvez raza", "ANUJ GUPTA", "Ravindra Kumar Singh", "Lal bahadur pav", "Akash Gupta", "Darshan", "Ravindra Kumar Singh", "Sukanya Kampalli", "banny", "Ajoy Kumar Sahu", "Dhiraj Satpute", "Mohd Naseem", "Babban chauhan", "Arvind", "Niva", "Raj marskole", "Rosan", "Manish", "Mosam", "Pawan Tawar", "chanda kumari", "Renu nigam", "Naval kumar", "Shyam Thakur", "Pinku Chaudhri", "Ramchandrasinh zala", "Abhishek kumar", "Manoj soni", "Ajay Kumar", "Govind Gupta", "Bijas", "Shambhu das manikpuri", "Firoj Alam", "Shrikant kundlik dhage", "Sushanta kumar Rout", "BROJEN  HATIKAKOTY", "Tunu", "Birendra Kumar Nanda", "Yogesh kumar", "Muhammad saleem", "Paresh Patel", "MANOHAR SINGH", "MANOHAR SINGH", "MANOHAR SINGH", "Shankarrao chaudhari", "Bhawna Prajapat", "Katrina", "Diljit Singh", "Rabindra Sethi", "Motiram bhatra", "Motiram bhatra", "Dipendra Kumar", "Motiram bhatra", "Manohar Dashrath Thakur", "Sutam bhatra", "Md sarfraj ansari", "Basser Ansari", "Motiram bhatra", "URMILA lohiya", "Jayram Sharma", "Motiram bhatra", "Sukhdev yunati", "Rajesh mandavi", "Vattipally Niharika", "Vattipally Niharika", "Vattipally Niharika", "Vivek Kumar", "Abdullah", "anil kumar", "Ashok Kumar", "Rita Devi", "MD DILJAN ANSARI", "Irfan ansari", "Farjana khatun", "Anil Kumar", "Vishal Arya", "Yashwant Thakur", "Angura khatun bibi", "Pandya", "Mithun Kumar", "Karishma Kumari", "Krishna Kumar", "Raju", "Lakshman Kumar", "Shubham Bethekar", "Ramkumar", "Priyesh Kumar", "Priyesh Kumar", "Priyesh Kumar", "Roopal Rajpara", "Jony Kumar", "Bharat  Naik", "Shivam", "Saira Banu", "Vedika Vishnu Padval", "Farhan Chauhan", "Rajan Kumar", "Rajesh changdev Bhosale", "Praveen Tomar", "Yasoda devi", "Rubi devi", "Kiran devi", "Md ektikar", "SHEELA T", "Pappu kumar", "Lakavath MounikaBai", "Vijay Nair", "Dhiraj kumar", "Ignasius Baskey", "Ali Shan", "Mukesh Kumar", "Devansh dangi", "Pramila", "Bijayee Prasad", "Supriya pandey", "Bhawana pandey", "BASAVARAJ H", "Mo Azhar", "Vijay Kumar Nair", "Parshuram Ruhidas", "Kastur Singh", "Vijay Nair", "Ramesh kumar", "Vijay Kumar Nair", "Ganesh Thakur", "Vijay Nair", "Vinay Chik Baraik", "Sanjay jadhav", "Shiv Shankar Varnwal", "Hemanti Kumari", "Rajni", "NILESH", "PRASHANT", "Kartik bethekar", "Avanish", "Rajendra kumar", "Bhakti", "Ashutosh Kumar", "Lochan das", "Shuaib", "Vijay Kumar Nair", "Mukesh Kumar", "Vijay uikey", "Sorab vyas", "Surendra Prasad Tiwari", "Veerendra", "Dhal singh sahu", "Tarun kumar sahu", "Rajendra kumar", "Mukesh Singh dhapola", "Ashok Kumar Agrawal", "Shivam verma", "Ashok Kumar Agrawal", "Ashok Kumar Agrawal", "Rahul shivaji mane", "Shakti verma", "Meghrajsinh", "Lakavath Bhasker", "santosh", "Dharmendra kumar Verma", "Taufik", "Neetu Kushwah", "Kapendra Singh", "Malhari Kulkarni", "Rahi Abdul Rashid", "Kamlesh Rautel", "Amjad Ali", "Kamlesh Kumar rautel", "ANGAD PRASAD", "BABLOO SAHANI", "Rajnish Sharma", "Bharat vitthal vekhande", "Ramayan", "DEBU MAHALI", "Bhabna Mahanand", "ASISH DUTTA", "Hari Oraon", "SANJIB DUTTA", "RAJIB DUTTA", "ABHIJIT DUTTA", "SATYAJIT DUTTA", "BISWAJIT DUTTA", "Jay ravi farde", "Ibanjelin siangshai", "Raj Malik", "Manish Bhinde", "Manish Bhinde", "Vakil mandal", "Sinu Swami", "Ravikant Nagesh", "Narendra pandharinath padwal", "Mrigen ramchaiary", "Mrigen ramchaiary", "Savitadevi", "Vedanshi", "Mohammad Ahsan", "Kanhaiya Lal", "Rajkumari", "Siddik d", "Sunny", "Tikam Prajapat", "Arvind Kumar", "MD Rijwan", "Narendra Kumar Vaishnav", "Marwihi Syntem", "BASAVARAJ H", "Gupta Pradhani", "Marwihi Syntem", "Vinay Chauhan", "Mahadev Teli", "Ramesh chand", "Pradip arun jagtap", "Ramesh Kumar", "Anand Shastri", "Ramesh Vishwakarma", "Shital Chandrakant Jain", "HANSRAJ", "Swapnil", "Javed Khan", "DILIP MANDAL", "Manojkumar Maurya", "DINESH KUMAR SHESMA", "Jamshed Khan", "Sandeep Kumar", "Baliram Maurya", "MUKESH MEGHAWAL", "Sabir", "Shahina Bano", "SHIV PRAKASH", "Rijwana khan", "Vasim Khan", "Din Mohammad", "Narola Lerina", "Deen Mohammad", "Shanti prasad Sharma", "Rajusir", "Shiv Yaduwanshi", "KUMAR ADITYA", "RAM JATAN", "Chadalawada sumani", "Faor", "Umesh Kumar", "Poonam", "Akhlakh Ahmad", "Ashish kumar", "Raju nath", "Geetanjali", "Abdul waheed katoch", "Raghubeer prasad", "Hanjala Khan", "Bilash devi", "DEVENDRA B PANCHAL", "DEVENDRA B PANCHAL", "Ashish", "Salma", "Ravi Shankar", "Sunil kumar singh", "Kripal das sinha", "SHANKARAYYA HIREMATH", "Patel Shakuntlaben arunbhai", "Shashi kant Prasad", "Kamal Kumar", "Pooja devi", "Krishna Kumar Thakur", "Suraj Kumar", "Shambhu", "Sandip Suresh Pabye", "Akeel ahmad", "Punem Raju", "Suresh Kumar deshlahare", "Sajjan kanwar", "Sajjan kanwar", "L SALEO", "Navrang Singh", "Alkesh Panwar", "Satish kumar", "Navrang Singh", "Navrang Singh", "Uday Ghosalkar", "Vinod Sakpal", "Priti Yadav", "Ranjana jha", "Shokin", "AumsEnterprises", "Awadhesh narayan", "Awadhesh narayan", "SALMA FIRDOUS", "Dhurup Deo Prasad", "Prakash sahu", "KISHOR SUTAR", "MANOJ BHANDE", "PRITI KHAIRNAR", "Prince Dungrani", "Vijayakumar Halyal", "Vikash Mukati", "Akhilesh kumar", "Mohan yadav", "Rajendra", "RAJENDRA", "Narendra Mohan Mishra", "Dinesh Kumar", "Moti Dangi", "Bhoopender Kumar", "Tongjalun Doungel", "Kimneivah Hangshing", "Lhaineilhing Vaiphei", "Lunkhosei Singsit", "Veikhoneng Lhouvum", "Lamneilhing Singsit", "Rita Devi", "SAMUNDRA SINGH", "Debjyoti Das", "RAMCHANDRA AMBEKAR", "Ashish Sharma", "Ashish Sharma", "Ashish Sharma", "Chhavi", "Surinder", "Ashish Sharma", "Sarita Poddar", "Durga Lal", "Shubham", "Dakhansing Nepalsing Kalani", "Bhure chaudhary", "Rehan", "prabhakar more", "SHAILENDRA KUMAR BAJPAI", "Manoj Sah", "GIRISHA J", "Hemraj", "Aayan", "Arohi acharya", "Sikandar Patel", "Dnyandev Chorghe", "Arvind Javarkar", "Ravindra Deshpande", "FIROZA", "RAVINDRA ATMARAM JADHAV", "Milan Turi", "Milan Turi", "Anjali Das", "Veeravel", "Jay Vishwas Sane", "sodha sunil", "Nikhil Marathe", "Dm Zala", "Krishna sharma", "jayprakash parte", "Bharat", "Dheeraj Kumar", "Radha sharma", "B M Prasad", "Radha", "Pratima", "Pawan", "Anguri", "K SRIPRAKASH", "MOHD jabir", "Durgawati gupta", "Vinod Prajapati", "Dexter", "Dhruv Kumar Chaudhary", "DILIP KUMAR", "Laxman Prasad Kachhi", "ADARSH HANDA", "Narayan Varma", "Krishna Chandra sharma", "Arohi Shylla", "Anu Sahni", "Arohi Shylla", "Fabric", "Awez", "Sera", "Deva", "Bewar", "Devil Rathore", "Mohammad Yousuf", "Dashrath netam", "Harbhajan singh", "Nitin Mishra", "Krushna Shinde", "Mohammad Yousuf", "Kabita Das", "Wahab Ayub Manga", "Abdul Hameed Shaikh", "Rajesh Pradhan", "Dhaniram rathor", "Thakor Manu", "Sujata parida", "Thakor Manu", "Goutam Kumar", "Aditya pradhan", "A Bhai", "Prince Dungrani", "Prince Dungrani", "Priya patra", "Prince Dungrani", "Prince Dungrani", "Prince Dungrani", "Prince Dungrani", "anurag mangaraj", "Sudhir kumar paswan", "Prince Dungrani", "Balbir poddar", "Muskan", "Muskan", "Mithun Das", "Baldau Dubey", "renu anand", "Rajat", "KANAK GUPTA", "Surender Thakur", "Suman", "Muhammad Sadiq", "Aastha Gupta", "Butari Davidraju", "LUCKY", "Suresh Bapuji Khapane", "Ramdhani Prasad Verma", "Anurag Tamrakar", "anoop pandey", "Hoilangki Hoilangki", "Rajat", "Bhagwan singh lodhi", "Vijender", "Sunil dutt joshi", "Sunil dutt joshi", "Shreetam Routray", "Omkarlal agrhari", "Dipak Yeshwante", "Rajasekaran", "Santosh devi", "Nirmalya gonf", "Parveen Kumar", "Jasim Akhtar", "Jasim Akhtar", "Renu Verma", "Md jahangeer alam", "Rekha verma", "DILIP VISHARAM KHOKARE", "Omprakash Sahu", "Janardan Gavandi", "Pancham sikarwar", "Moshin gouri", "Sonu", "Sonu", "Arshad khan", "Sneha Jadhav", "Jeetander dhalwal", "Rohit", "Kaushal Kumar Sahu", "Namita Narendra Niwate", "PARDEEP", "Pradeep Mohan Shandil", "Omkar gandharw", "Kamlesh", "Bharat Lal Patel", "divya prakash", "Omkar gandharw", "Abhishek Gautam", "Fariyaj Ahmad", "Saloni Aliya", "Rocky Royal", "RAM BADAI PASWAN", "Paramjeet Singh", "Cumar laki", "Arjun koli", "Raj", "PAWAN KUMAR", "Kavita verma", "Ghulam Sabir", "Doman Chandrakar", "Sneha Jadhav", "Devendra LALCHAND Chandani", "VINOD BHANKHARIA", "SK RIAJUDDIN", "Sanjay kumar", "Rajesh sah", "Rajesh sah", "Balram", "Nikhil Gond", "Srinivas Dusa", "SK RIAJUDDIN", "Davki nandan Kumar", "Patel R", "Avdhesh", "Samta", "Davki nandan Kumar", "Reshma khatoon", "Kabir", "Tapesh Booj", "AXAY THAKKAR", "SURYA PRAKASH", "Surajeet Sahani", "Dhaneshwar Panchtilak", "Dhaneshwar Panchtilak", "Bharat", "Dhaneshwar Panchtilak", "Chandan Kumar", "Amit kumar", "Rahul singh", "Shivam Prajapati", "Sharada", "Suresh Bapuji Khapane", "Suresh Bapuji Khapane", "Yogeshwar kumar Sahu", "Arjun lal", "Pradeep kumar", "AHMED HUSSAIN BARBHUIYA", "Vasantben abhesang", "PABBATHIPRASHANTHKUMAR", "Amol", "Sujeet kumar", "Arjun Vishwakarma", "Rupesh Kumar", "Sk Sabir Ali", "Saurav", "Md Rizwan Ansari", "aman Kumar", "Vikram Kumar", "Mohammad mustaqeem", "Gulbahar", "AMARJEET KUMAR", "Omprakash", "Lisa bamon", "Chaturbhuj Narwariya", "Dhgdj", "Blushyuo paps", "Welcome", "Harsh Kumar", "Alam", "Kulwinder Singh", "Hemant mishra", "Priyanka yadav", "Nagaraj Jadhav", "Priti kumari", "Krishnawati kumari", "Amul tandel", "Kumari Anjali singh", "Dhirendra Kumar", "Megha", "Amar kishor bharti", "Hem bai gangber", "Sujeet Kumar", "Ravinder pawar", "Faiz", "USHABEN P BARIA", "Ramkishun kumar", "MONU VERMA", "ADARSH KUMAR", "bhaniram dagla", "Tomeshwari sahu", "Dheeraj Kumar", "antaram antaram", "hariom prajapati", "MANSARAM", "SUBODH MEGHWAL", "ANITA", "Inder Thakur", "Getaban j dabhi", "Monu", "Atul", "Arun Kumar", "Ranjana devi", "Sandeep Kumar", "Ajay singh", "Lokendra Singh", "Ramesh Chandra Parmar", "Shyama Devi", "Shahid ejaz", "Manoj Kumar", "Dildar Singh", "Lavkush", "Lavkush", "Md Yusuf khan", "Chena Ram", "Riyansh Soni", "Muhammad Usman", "Korotoum Cisse", "Subhash Kumar", "Israr Husain", "Bikash Kumar", "Bikash Kumar", "Sheo Nandan Prasad", "Shivanash Kumar", "Shamim Khan", "Prabhat Kumar", "Pahlad", "Tushi Kumari", "Ganesh Poddar", "Chandrika Prasad Gupta", "Akakpo Djelilou", "CHICHING FUCK", "CHHABI RANI SAHA", "Aryan Gupta", "K Nagesh", "Tash", "Roshan Lal", "Gita Devi", "Gita Devi", "Vinay Pratap Pratap", "Vinay Pratap Pratap", "Vinod g Chandarana", "Farwa", "Binod manjhi", "BRIJENDRA KUMAR SAHU", "Ladharam", "Jagdav", "Parvez", "Rimpa saha", "Satish", "Innus mohan shaikh", "Dhruv", "Sayed sekh", "Akash gawer", "BIREN TAMULY", "Trilok", "NEMI CHAND", "rakhi Sagaria", "Raj kiar", "Bharatsinh", "Mukesh", "Satish Tambavekar", "Piyush Joshi", "Piyush Joshi", "Absar Ahmad", "Md Noori", "Gourab kumar", "Satkarsh", "Sanjoy paul", "Saqlin Khan", "Adarsh Kumar", "Sanjai Kumar", "Arawaz kha", "Raj Kumar", "Sudhish Ranjan Mahato", "Avadhesh Kumar Mishra", "Kesan", "Innus mohan shaikh", "Katakam Sriprakash", "Nikit Kumar Meena", "Dolly kumari", "sameer gavnang", "PkMEENA", "vivek sharma", "vivek sharma", "Kishore kumar behera", "Iqra Hayat", "Bhupendra yadav", "Suwarna Chothe", "Hashem Ali", "Anita Repale", "Hashem Ali", "Anuj sagar", "Vijay Nair", "Junaid Khan", "Rakesh", "BHIL VENABHAI RATAJI", "Deshraj Pal", "Arshad Aslam Khatik", "Shyam Sunder", "Kiishan", "Kishaaan", "Parveen Kumar", "Parveen Kumar", "Makhan Patel", "Gaurav Rathaur", "Tabinda", "Sandeep Kumar Rajbhar", "YASIN babu pathan", "Anil Janawade", "AARIF SIDDIKI", "NARENDRA MAJHI", "Inder Thakur", "Anita Devi", "Padmo Devi", "Prem Singh", "Ashish Sharma", "Inder Thakur", "Sandeep", "Datta Chothe", "Suneelkumar Sky", "Abhi", "Shivam Kumar", "subhash lohiya", "Anwar hussain Chowdhury", "GUFRAN ahamad", "subhash lohiya", "Tarannum nisha", "Saqlin Khan", "Chandra Prakash", "Ramkishun", "Dollar king", "Pankaj kumar", "Rajneesh Yadav", "Radhakisan Ghule", "Ajit Kumar", "Supriya wankhede", "Zulfqar Ahmed", "Anil Kumar Verma", "Rajendra kumar", "Mallesh Yadav", "SNEHA MURUGAN", "subhash lohiya", "Mahendra Kumar Sao", "DEEPAK BHANDE", "Sudam Pansare", "Inamullah", "Bishnu Khatri", "Bishnu Khatri", "vattipallylakshminarsimha rao", "Anita Devi", "Ahmad", "SUDHIR KUMAR MAURYA", "Haris Ahamd", "vattipally Laxmi Narsimha Rao", "Sheikh Qasim", "Thakor Manu", "kcfanin", "Suthar Kamlesh", "Suthar Kamlesh", "Manuji", "Om Prakash", "Shivlal", "Gautam Haridas Mane", "Suthar Kamlesh", "Umesh Kumar", "Yogita", "Simran khan", "Priyam Gupta", "Vinod kumar singh", "Rishabh Jaiswal", "Sarita Devi", "Dimpal Patgiri", "Raj tamar", "SHIV JEE YADAV", "Ramesh", "Manoj Kumar", "Suman Kumar", "Devendra kumar", "Arijit Nayak", "Yogita", "DHARMENDRA kumar Bhardwaj", "RAJEEV KUMAR SINGH", "Brajender", "Ashish Sharma", "Durga Bai sahu", "Amitabh gautam", "Mahendra Kumar", "Basant Ram", "INDRAJEET", "BISWANATH DAS", "Alisha Chand", "Munna kumar prasad", "Rajendra prasad", "Rajesh Rathod", "GAURAV KUMAR", "Vinod Kalra", "PINKU KUMAR", "md akil ahmad", "Anil kumar", "Anil Bondre", "Harindra Gupta", "Sanju Saini", "Davinder singh", "Puja Kumari", "Ranjeet Sharma", "Manoj Dange", "SHRIKANT DHAGE", "Aarti", "Md Ayub Khan", "Ajay Kumar", "Dhruv Sagar", "Deepak verma", "Md Ayub Khan", "BALBIR SINGH JAMWAL", "Satish Kumar Rastogi", "Priyanka Gupta", "VAISHNAVI SANE", "Dinesh Dinakarrao Pawar", "Lokendra Singh", "GOVIND RAM", "Dinesh Dinkarrao Pawar", "DINESH PAL", "Vinaya Kumar", "SANJEEB BANERJEE", "Parwez Alam", "Ajay singh", "Pankaj kumar", "ARAYAN CHAND", "Amarnath Yadav", "Abhishek Kumar", "Gajendra Singh", "Rajesh Soni", "Sudip mandal", "Sawinder Kumar", "SABRAN HEMBRAM", "Ajad Rajbhar", "Narendra Kumar", "Brijraj Kumar", "Suhel Ahmad", "Dinesh Dinakarrao Awar", "Amit Kumar", "Haren Barman", "Shankar", "Dinesh Dinakarrao Pawar", "Suthar Kamlesh", "Dineshkumar chouhan", "Sandeep", "RAKESH MISHRA", "Suthar Kamlesh", "Sajanreja", "Ranjana Chavan", "Ram syam", "Uzma khan", "Touqeer Ahmad", "Ram", "Nadeem khan", "Mubassir khan", "Tajuddin", "Nagendra Yadav", "Mamta", "Nazir Anchari", "Saima bano", "Lakhan Khandekar", "Ranjana Chavan", "Haleema", "Mohammad Amin", "Dhirendra Kumar Thakur", "Kumari Pushpa", "Ramsingh Singad", "ASHOK BALSEKAR", "Arya Krishna", "Kishan", "SHALINEE", "Jane Ram patel", "Purvarshi sahu", "Lalu", "BABU LAL KUMAR", "Ronaq Amin", "SUMIT SAHA", "RMDAMOR", "Muhammad Ismail", "Shekhar Bawane", "Lotuskashmir", "Shriram Vishwakarma", "Hussain", "Ashish Mishra", "Bachchi Devi", "Harbans lal", "Laxmipriya Sahoo", "Nand Kishor", "Anil Kumar Verma", "Chamkaur Singh", "Hsderaiya", "AAKASH JANI", "Abdur Rahim", "Darshan", "Darshan", "Darshan", "Darshan", "Darshan", "Darshan", "Bhakti", "Vinay Kumar Pandey", "Abdur Rahim", "Tushar Kanta Lenka", "Bhakti", "Bhakti", "Bhakti", "Bhakti", "KRISHNA KUMAR SHAH", "Ashwarya Sharma", "Rubinakhan", "Shiv Kumar", "Pramod S Nahe", "Sanjay Bagul", "BADAL ROY", "RICHA KUMARI SHAH", "Reedam", "SATYA PRAKASH UPADHYAY", "Uday kumar", "Reedam", "Sahil isak girkar", "Kirpa", "ABHISHEK KUMAR GUPTA", "RAJESH KUMAR SAHU", "SHRAWAN KUMAR MANDAL", "KAILASH PRASAD GUPTA", "SHRAWAN KUMAR MANDAL", "SHRAWAN KUMAR MANDAL", "Basant Patel", "VIBHAV KUMAR GUPTA", "SHRAWAN KUMAR MANDAL", "SHRAWAN KUMAR MANDAL", "Anurag Kumar Gupta", "SHRAWAN KUMAR MANDAL", "SHRAWAN KUMAR MANDAL", "Suman devi", "Kanchan devi", "Vinit Kumar nishad", "Vinit Kumar nishad", "Vinit Kumar nishad", "Vijay Kumar Samal", "Sihab Uddin", "Dileep Kumar", "Shioprakash kumbhare", "Manoj Deshlahre", "Raju Prasad", "Pavan", "pyarelal jholta", "pyarelal jholta", "Rajnikant", "Kumar Pramod", "Praful Deshpande", "Rajendra Shigvan", "Pradeep Kumar", "Mohd Rashid", "LALMAN MEENA", "Rajwant Singh Gill", "SAHEB MUNDA", "vijay kumar", "Hemantkumar Ghodke", "Chhavi", "RAHUL KUMAR", "Kuldeep kumar", "Kuldeep kumar", "Kuldeep kumar", "Pratap Singh", "Anil Kumar Verma", "Kuldeep kumar", "Kuldeep kumar", "Gulasan Rajbhar", "Partha Mahali", "Kuldeep kumar", "Mohan kumar", "Johnson G", "YINAOCHA", "Sanjay Tudu", "YINAOCHA", "Johnson G", "Harshad m Vartak", "Ratnesh kumar rajak", "Hublal Sen", "Md Kimar hossain", "Surendra Kumar", "Akhilesh yadav", "Anil Kumar Verma", "Anil Kumar Verma", "Motiram bhatra", "Martha", "Rudan Prasad Mehta", "Durgesh Prasad kewat", "Rudan Prasad Mehta", "Dharmvir Singh", "Anil Kumar Verma", "Dileep kunar", "Abhay Pratap Singh Chauhan", "Harinder singh", "Anil Kumar Verma", "Laxmi Thakur", "Shashikala singh gond", "Daya nidhan kewat", "Golu Jatav", "Krishna Sharma", "Skylove", "Lallu singh gond", "Girja Prasad kewat", "Hardik", "Numaan Khan Madiwale", "Shanteshwar v himgire", "Rahamatun", "Ramesh Goyal", "Sachin Thakur", "Govardhan Banshi Ahirwar", "Dawood Youtuber", "Golu Jatav", "Kaluram Choudhary", "Magansing Mourya", "Mangilal Patel", "Harsh Dwivedi", "Abhishek", "Saminanaz khan", "Saminanaz khan", "Shishupal Thakur", "Nisha khatri", "Poonaram Barkade", "VIKESH MALI", "Vicky davariya", "KHURSHEED ANSARI", "Bhakti", "Deepak kumar", "Sajan Reja", "Hardik", "Maan Singh", "Mithun Kumar", "Suman Das", "Anu Sahni", "Sai", "Gajanan", "PAKYA", "Vaibhav Takale", "Lalit Vaghela", "Durga bai kewat", "bahagun G", "Pankaj Yadav", "ASHOK KUMAR SHARMA", "Anu Sahni", "Anu Sahni", "Around wprld", "BAHAGUN B I", "Gajendra Singh", "Madesh G", "Nadeem Ansari", "Chirag bhalala", "Bikash Kumar", "Abhesang devuji solanki", "Manohar Gujrati", "Kapil Dhaik", "Kuldeep Kumar", "Lachharam Prajapati", "Meenakshi", "Neelam Devi", "Darshita", "Satyendra Kushwaha", "Harshita", "PRAVAT KUMAR ROUT", "NAEEM MALIK", "Anku", "ANSAR HUSSAIN", "Santosh shergill", "Manasranjan Nayak", "HAMVEER SINGH", "Darshit Singh", "AKHIL VK", "HAMVEER SINGH", "Anusaya Pradhan", "SANDESH SHITAP", "Mukesh kumar Kewat", "Anu Sahni", "Anu Sahni", "Manas Kumar das", "Dvdhar sahu", "Rakesh Parida", "Sanatan Hati", "Rajeswari nayak", "Sudanshu", "Pradeep Babirwal", "Jaswinder kaur", "Charan Singh", "Vasant Bhagat", "Rajendra Kumar", "Mohan Chandel", "Anil kumar", "Lokesh kumar", "Gaurav Kumar", "KAUSHILYA", "Ankit", "Lokesh kumar", "Kaushilya Sahu", "FURQUAN ANSARI", "Lokesh kumar", "MANOJ BHANDE", "HARJEET SINGH", "SHRAWAN KUMAR MANDAL", "Lokesh kumar", "SURESH GAGARE", "Kranti", "SHRAWAN KUMAR MANDAL", "Reshma khan", "Khalid Ahmad", "SHRAWAN KUMAR MANDAL", "Abdul hai ansari", "ASHOK SHARMA", "SHRAWAN KUMAR MANDAL", "SHRAWAN KUMAR MANDAL", "Gourab kumar", "SHRAWAN KUMAR MANDAL", "Mukesh Bairagi", "Ashish Shah", "Tekram Sahu", "Tekram Sahu", "Vikash Rao", "Tekram Sahu", "Shriprakash Kharwar", "Rajendra Kumar Gupta", "Rajendra Shigvan", "Sagar", "Sufiya", "CHANDAN S SINGH", "Javed", "BALUBHAI MEHTA", "Manohar Singh", "Parth", "Kaushilya", "Prahlad Rajput", "Prahlad Rajput", "JAY PRAKASH", "Prahalad singh rajput", "Ranjan kumar", "Manjeet kumar", "Meenalk", "Dhirendra Kumar Thakur", "Tripurari Prasad", "Anoop kumar", "Sumit Kumar", "Abhishek Sahu", "Pyare Lal", "MITESH KUMAR", "Naresh Damor", "Prince pedru kartan", "Hananuddin khan", "Prince pedru kartan", "Mahesh Kumar Vyas", "Dinesh Kumar Keshri", "deepak dhakad", "Sanjay Kumar Namdeo", "Bichitra Borah", "Aastha Verma", "Kamran Saleem", "Bamti Ajmera", "Rujit", "Arvind urawn", "Limka", "Chandresh mishra", "Devendra", "Amit", "Vinay kumar", "Chandan kumar", "Fataji bhemaji dabhi", "Md Ismail", "Mohammad mustak", "Vivek kumar", "Rahul kumar", "Santosh Choraghe", "Laxmi kumari", "Murari Singh Chauhan", "Aryan Kumar", "Aman Kumar", "Balvant singh", "Jetha lakra", "Anju Rana", "K V Singh", "Firstjoyme shylla", "Firstjoyme shylla", "Rinku Kumar Pradhan", "Bhabna Mahanand", "Diptirekha Nayak", "Sumitra kumari", "Muni Kumar", "Ratnesh Kumar", "Ram", "PUSHPENDRA SHIVAJIRAO BHURE", "Kalideen", "Malik aftab", "Raj Verma", "Yogesh", "Shivnandan Ram", "Vitthal", "Vijay Kumar", "Prince Dungrani", "Prince Dungrani", "MUSTKEEM", "Prince Dungrani", "Guddu Kumar", "LADULAL MAHTO", "Ziddi Mewati", "DIPAYAN GHOSH", "Mukesh", "LIPIKA SAHOO", "BICHITRANANDA SAHOO", "Naresh Rajput", "MUSTKEEM", "Basanta Kumar Behera", "DHANESWAR SAHOO", "Parveen Kumar", "Sujit Kumar Mishra", "Subham Singh Gautam", "Shivam", "Banshilal patidar", "Gauri", "Roshan", "Omkar Nath Pandey", "Lokesh Soni", "Sunil Jadhav", "MANOJ KUMAR GUPTA", "Narinder Singh", "Dinesh Dinakarrao Pawar", "Somanagouda patil", "Fkff", "Dinesh Dinakarro Pawar", "Dkhgffg", "Sureshbhai Darji", "Virendra Kumar", "Mithilesh Gupta", "Rekha Mourya", "Nirmal Ruhidas", "Yash sharma", "Netrapal singh", "Arvind saini", "Binod Kumar", "Ayush singh", "Yogesh gujjar", "Durga Prasad", "Vishal Giri", "Nayan L Thaker", "Rajni", "Shiv shanker", "Peter", "Piyush Parasmode", "Sarika Badole", "DASAMI MAJHI", "Givenson kyndait", "Devendra singh", "Fulabhai Ramabhai Raval", "Riwandaka kyndait", "Riwandaka kyndait", "Riwandaka kyndait", "Kuldeep singh", "Kuldeep singh", "Vinod Kumar", "Santosh padmakar bhone", "Chandrakant Bankar", "Devendra Kumar", "Ditesh Singh", "Anusuiya meena", "Godstime rose", "Vinit Kumar nishad", "Harsh Singh", "Kishan", "Jafru khan", "Godtimrose nmemkiny egba", "Shanti devi", "Rohit Kumar", "Rohit Kumar", "Pankaj kumar", "Rajesh prajapati", "Rajesh prajapati", "Sajan Khande", "Bijoy Das", "Kanchan devi", "Moinuddin Luhar", "Sanatan Jena", "Md jabir husain", "Anjali", "Shweta", "Md shahid", "Sanatan Jena", "VIJAY PRATAP", "Gajendra PRAJAPATI", "Sanatan Jena", "Shivlal Kumar", "Milu Kumar", "Rahul", "Sanatan Jena", "Shivlal Prajapati", "Sanatan Jena", "Mohammad Khalil", "Shubham Agarwal", "Ram Naresh", "Kaur Ranjit", "Santosh Krishna Kashid", "Muzaffar Ali", "VIJAY PUNDLIK WARADE", "Nizamuddin", "Daveane Kudeshia", "Aayush joshi", "Nathu singh rathore", "Aayush joshi", "Mohin Khan", "Noothi Shashi Kiran", "FARUK KHAN", "KAMLESH BHANKHARIA", "riyaz beg", "riyaz beg", "Manish kumar", "Seema Amjire", "Seema Amjire", "Cooki", "Deepak Kumar", "Neeraj Katare", "Rajendra Bhagat", "Cooki", "Mukesh Kumar", "Pawan prakash", "Anil Singh", "Ramvtar", "Shivam kumar", "Jagdish Kumar", "Rizwan Anees Shaikh", "Niyant vyas", "SHAHIDA PERWEEN", "Deepak Ram", "Praveen Kumar", "MAHESH DANGI", "HEMANT KUMAR DEWANGAN", "Pancham", "Mahesh dangi", "Santosh Rane", "Yusuf ali", "SAJAL SHARMA", "Sunil Kumar", "Arshan", "Vipin kumar", "ANILSINH DILIPSINH PARMAR", "Harman Duhan", "Hardev Singh", "Rehan Ansari", "Seema Amjire", "Mohan Kumar", "Krish patel", "Ankit Kumar", "Jiya kumari", "Shubham phapale", "phulabai", "Riya Kumari", "Nayeem Ansari", "MILIND DHULDHULE", "PINKU KUMAR", "Rayan", "Sukkhanlal Soyam", "Shivaji Rajai", "NATUBHAI", "MEHUL", "ABHISHEK", "Santosh gupta", "Jayveer Singh", "Krishn kumar mahariya", "Harshit Garg", "Krishn kumar mahariya", "Sahil", "Mabud ali", "Shobha Shukla", "Ajay Kumar", "Subrrata Debnth", "Shokin", "Anzar ali Hashmi", "Ramesh Kadhia", "JIVANBHAI UKKADBHAI MACHHI", "Akhilesh Upadhyay", "Yuvraj Kumar", "Hariom Rana", "MUKESH", "Pushparaj Hari Mahale", "Pushparaj Hari Mahale", "Rajesh Kumar Verma", "jaybhai h parmar", "Baijnath Agarwal", "Shyam", "Hardiksinh a parmar", "Gulab singh", "Amankhan", "Janvi", "Aatika", "Arshan", "Aarti Patel", "Sapna", "Adil Asif", "Asif", "Rahul Kumar", "Ranveer kumar das", "Tejal Parekh", "Yagya IV", "Sandip Kumar", "Partha Raj", "Kamta Prasad kewat", "Raj Partha", "Hemant Pandey", "Ajay singh chouhan", "Chauhan yogesh kumar Bansi bhai", "Madan singh", "Ghanshyam", "Afroja Khatoon", "Aryan Kumar", "Md Azam", "Hathi singh sodha", "deepak kumar", "Rupesh Singh", "beena dadsena", "Gitanjaliadbang", "Basavaraj Kori", "Sandip Ghanshyambhai", "Mahesh", "NILESH PATIL", "Devendra", "Manisha", "Girdhari Yadav", "Anshul", "Shreyash", "Parvej khan", "Salam singh Sodha", "Jesus Lord", "Anisha Barai", "Vijender", "manish kumar", "Deb", "Nidhi patel", "saurabh dilip mashalkar", "Vishnu Padaval", "Umesh patel", "Ritu singh", "Gaurav", "Vishal Bhosale", "Zalak patel", "Mahesh community", "Amit Kumar", "Sandip Ghanshyambhai", "Tanu one", "Sandip Ghanshyambhai", "Rajan Kumar", "Asha Devi", "Tasleem", "Amit Kumar", "Vijay Dev Vashist", "Indrajeet Pal", "Vinay Pratap Pratap", "Vayunandan Mishra", "Dhruv patel", "Pitam pyare", "Sudhakar Singh", "RAKESH KUMAR", "vishal Joseph", "Guman singh chankya", "Hasnain Hedar", "RAMAWATAR SAINI", "Salman khan", "Ramu Singh", "Ranjeet Singh", "Rashmi Singh", "Jitender rana", "Ramesh", "Sachchida Nand Ram", "Pradeep Kumar", "Bhim singh Kesta", "Sahil Verma", "Bhim singh kesta", "Sandeep Kumar Chaudhary", "Sahil", "Chetan Chakradhari", "JANKI DEVI", "Chhotelal Murmu", "IRSHAD KHAN", "ajay shah", "Harish Lohra", "Abhishek Rajput", "Priya Pandey", "Mohaan Bhiide", "Ram Milan gaur", "Dipak kumar", "Sandeep Kumar Singh", "Safi Mohammad", "Mohd nadeem", "Liladhar Zope", "Swapnil rane", "Ramesh Nishad", "Laxmansinh Amarsinh zala", "RAKESH GODALA", "Kamar Deepak", "Arjun Thakur", "NATHURAM YADAV", "RAM BAHAL", "SANJAI KUMAR GAUR", "KHUSHBU SAHANI", "Manju devi", "DRUVDEV PRASAD", "RAMPREET NISHAD", "Ishwar", "Golu", "rajkumar sahani", "Bala Aihun kyndait", "Madhu", "narendra mohan mishra", "VIJAY KUMAR KORI", "Rajesh Kumar", "POONAM DEVI", "Chandrakant Panjabrao nagrale", "Ramprasad khortha b", "Ramprasad g nishad", "Maya kanwar", "Talah khan", "SUJIT MANDAL", "Koyla veer", "Anwar Shekh", "Farzana Bano", "SATYA NARAYAN KUMAR", "Sachin Kumar", "Avanish Rima", "Avanish Banvashi", "J Sivannarayana", "Ravikant", "Angel Gupta", "Shreya", "Pawan kumar", "Sanjeev Kumar", "Shanti devi", "Dhananjay Verma", "Rohit Kumar", "Rajender Prasad", "Narendra Mohan Mishra", "Shahid Riyaz Shaikh", "deepak", "Shaidh Riyaz Shaikh", "Asgar Ali", "Gajendra Kumar malav", "Ranjit Kaur", "Gajendra Kumar malav", "Rihii lyngdoh", "Ghanshyambhai radadiya", "Arvind kumar", "Vikram singh saini", "Kundan Singh", "Shanu", "Suraj shaikh", "Kanti Prasad", "Prachi Mithal", "Govind Renuse", "Ratnakar Dalei", "Ravi", "Raj", "Prakash Kumar Das", "Dipali gopal damle", "Chandra Sekhar Sahoo", "Anita", "Jitendra Maurya", "pankaj KUMAR", "Arman", "pradeep singh thakur", "A h r Khan", "Khan", "Raj kahon", "Sadik", "Sania Cowdary", "Leela Ram Swami", "Anwar Hussain Raj khan", "Tek singh", "PRAJAPATI KASTUR BEN", "Tabassum Shaid Shaikh", "Tabassum Shaid Shaikh", "Manoj Kumar Jha", "Vivek kaurav", "Ravindar", "HPATEL", "Vijendra prasad kushwaha", "Kamlesh Kumar Pandey", "Lalit kumar pandey", "Ashish Ashok Junghare", "Shashi Bhushan Suman", "MAHESH KUMAR", "Wakil Ansari", "Pramod Kumar maurya", "Kuldeep Singh", "Anis Akhtar", "Ramesh Chandra Nagar", "HARDIK", "JOGESH SINGH KAURAV", "Anil Kumar", "Jay patel", "Sagar Dorjee", "BANDLA MOHAN", "Imran", "MANOJ KUMAR SAH", "Dinesh Garg", "Saddam Ansari", "SUSHIL KUMAR JHA", "Are Ayush", "MOHD GULBAHAR", "Heera Man", "Ankit Nigam", "Manoj Kumar joshi", "Heera Man", "Shubh", "Jignasha", "Shubh", "Jignasha", "Nazrul H B", "Pawan suman", "Pappu davi", "Lakhvendra Singh", "Dm yadav", "Ram kesh", "Md Shadab", "Y RAVIKUMAR", "Md Shadab", "Md Shadab", "Prince kushwaha", "Major singh", "ABHINANDAN", "Priyanka Devi", "Sarita Devi", "Sunil Thakur", "Shiv Lal Meena", "Santanu pal", "Santanu pal", "Mahi", "Mohini Ray", "Mahi", "Bhagvatsinh M dabhi", "Ravi Kumar Prajapat", "Dilkhush Yadav", "Harshit Gupta", "Trudt", "Bhgwan", "Sanjeev Kumar", "ARIF AKHTAR", "MR JONE", "Priyesh Kumar", "FATIMA TAYABA", "priyesh Kumar", "VIJAY KUMAR SHARMA", "Rajendra Tadvi", "Bachan Singh", "Shashi Bhushan", "JASIM KHAN", "PAWAN KUMAR SUMAN", "ABON KUMAR SHARMA", "Dharmendra rawal", "MOHAMMED HAFEEZUDDIN", "SAHEB MUNDA", "Ankitraj", "Krishna Mohan Kumar", "Rajesh Kumar", "Mehul Mehta", "Ravinder Vashisht", "Sarvesh Kumar", "Mohd Aquib", "Priyanka Sharma", "Mdzakir Zakir", "SAHEB MUNDA", "Bodeddula Gajendra", "Shyam babu", "Sanjeev Kumar", "PITABAS MAJHI", "Premsingh Jurel", "Premsingh Jurel", "Premsingh Jurel", "Premsingh Jurel", "Kinjal prajapati", "Pappu sonkar", "Usha Wankhede", "Mohan Choudhary", "Hussain", "Raj Kumar", "Saurabh Yadav", "VILAS GAWADE", "Murugan", "Virendra nishad", "Deen Mohammad", "Pankaj Kumar", "GOPAL KAJALA", "Ranjisinh R Parmar", "Daya", "Shadab", "Gourab kumar", "Bharat", "Suraj Gupta", "Injamamul hoque", "Reena", "Shubham", "PAWAN KUMAR", "Narayan datt duvedi", "Pritam", "Rahul Dilip Mirgale", "Md Abdul Khalek", "Md Abdul Khalek", "Ashish Sharma", "Vikash", "Gopal", "Manojbhai Makanbhai Patel", "Rajesh F", "Manoj kumar Jha", "Bharat ram", "Sm Borhan", "Bhavesh ram", "Rajesh E", "Gaurav kumar", "Rajesh Kumar Singh", "Rajesh D", "Satish Kumar", "Rajesh C", "Haji Ahmed sb", "Rajesh B", "Haji Sagir sb", "Rajesh A", "Magansing Mourya", "Ganga singh Rathore", "Ganga singh Rathore", "Priyanka Sharma", "Jitendra", "Surendra karma", "Lochan ram sahu", "Malti janghel", "BkVlogs", "Jalandhar Singh", "Asha maurya", "Satyparksh", "Radheshyam Badole", "Arvind Kumar Patel", "Kumharuram dhruw", "Dilshad Raza", "Dilshad Raza", "PARMAR NARESHKUMAR KHODABHAI", "RADERAIYA", "Prem h", "NAGESH KUMAR", "Nasiruddin Dewan", "Raj Kumar", "Tarang tiwari", "Junaid Khan", "Shakil shaikh", "Vikas bind", "Tas", "Vindul Sharma", "Shivram dhakad", "Mallikarjun  S R", "AMIT VERMA", "Ganga prashad", "RAJANNA RAMLU KEMEKAR", "Gobind kumar", "Shadab", "Ram Bachan Sharma", "RAMABHAI CHAUHAN", "RADHA KUMARI", "Raghwendra khandelwal", "Pooja Rajbhar", "haja", "DALVEER SINGH", "Dillip Kumar Jena", "Abdul Kabir Hasan", "Parmar Sukhdev M", "Rajan chauhan", "Rajan chauhan", "Jayesh", "Daksh verma", "Kamleshkumar vaghsinh zala", "Akshay", "Khusboo Panchal", "ShofoluweShamsidee", "PREM KUMAR JAIN", "salim khan", "Satender Singh Nehra", "Sahil rajta", "vishal kumar", "Vijay Kumar Gupta", "Deoshree Arya", "Shaim", "Naveen", "SUNIL kumar", "Rekha", "Sarvesh Kumar Pathak", "Keshar Chand Mahant", "DINESH BADARBHAI MOLADIYA", "Vivek Kumar Sharma", "Tabrez Qureshi", "Gian Bhatti", "Gian bhatti", "Prem Kot", "Munna Kumar", "Prem Kot", "Prem Kot", "Prem Kot", "Prem Kot", "Prem Kot", "Prem Kot", "ATEEK AHMAD", "Ritesh kumar", "ANITA SHUKLA", "Vedant", "Saif", "Prem Kot", "Bandu Ukey", "Atul ranjan", "Rajendra Thapa", "YESWIN", "Mohammad Samim Siddiqui", "Vijay kumar poddar", "Deepak kumar", "Tahreem Awan", "Anita dubey", "RAKESH KUMAR Balmiki", "Anil Kumar Mahto", "Narendar kumar", "Saksham Ukey", "Kundan Viddayarthi", "MUKESH KUMAR", "Dashrath Saini", "Sita devi", "MD juman", "Maya devi", "CT MARKETING AND CONSULTANT", "Raj Kumar", "Chandan kumar", "Shravan", "Suraj kumar", "Vikram Singh ranawat", "Rinki chhuria", "Gagan Arora", "Raj Bhai", "Shaikh Annis Ahmad", "Haroon Rasheed", "Harshita dhaka", "Dinesh kumar guota", "Shambhu Kumar", "Rajwinder Kumar", "Hari om", "Hitesh Raj", "Vikram Choudhary", "Uday  Kumar", "Pankaj Pankaj", "KAJAL SAHA", "Coco", "Zeeshan", "Yadhavapriyan", "SANT VIJAY MAURYA", "Dkumar", "Satyaban bindhani", "Deepak Kumar Tiwari", "Nitesh Shrivastav", "Prahlad Bhuyan", "Ram Kumar", "Niranjan Kumar", "Panchanand Kumar", "Nisha gupta", "DEVLAL", "Nirmal lehwa", "Chaudhury Bhabani Shankar Barai", "Aamin Rafiq Shaikh", "Hussain", "Surendra Singh", "ROZA ISLAM", "NAIM AHMAD", "Chotulal Bairwa", "GULAM RASOOL", "MD SANAUWER ANSARI", "Bablu", "Kunal Vasava", "Sonkamble parikshit", "Chotulal Bairwa", "CHANDAN KUMAR MEHRA", "Ramprasad saini", "Sonkamble parikshit", "Sk Salim", "Naresh kumar", "Vakilkhan", "NADENDLA JAYARAM", "Nadeem Khawar", "Krishna", "Tushar dilipsing girase", "Sandhu Jasdeep", "garvit singh", "Shubhangi Swapnil Jadhav", "Md sohail", "Mabud sk", "Ashok Thakare", "SHELAR R", "Aniket", "Bablu Mondol", "DEVENDRA B PANCHAL", "DEVENDRA B PANCHAL", "Khurshid Alam", "Sidam Raju", "Upendar KUMAR Gupta", "Harishchand yadav", "Sandeep Kumar", "Seeadm Raju", "Sasanka sekhar dash", "Parminder", "Sanjay Kumar Singh", "Abhilasha", "Kapana devi", "Ajhar Ali", "Deepak kumar", "Mayaben Panchal", "Naresh kumar Rajput", "Ranjit Kaur", "Karan Ahirwar", "Vinita Ahirwar", "Ahaan kumar", "Akash Ahirwar", "Swetank sinha", "SUNNY DAS", "Akash Ahirwar", "Jitendra kumar", "PANCHAL SUBHASHCHANDRA", "JAGDEESHPRASAD VIJAYSINH BARIA", "Rashmi Gupta", "Avneesh kumar", "H B", "B R Sarkar", "Dinanath Kumar", "Virendra", "Muhammad gul", "Raushanmehra", "AJAB SINGH", "RAVINDER", "Arjun Tiwari", "Munshi Ram Verma", "Kathiriya hiren", "Dashrath Saini", "Dashrath Saini", "Noor", "Shailesh Bharati", "Rayan", "RANJIT MONDAL", "DHARMENDRA KUMAR GUPTA", "Gulbaz Khan", "Sayantani", "DEVESH PADALIYA", "Monalisa Pradhan", "AARYAN PADLIYA", "Kankotiya meet", "BISWAJIT NAYAK", "Sateshwar jaisal", "Shiv Shankar Kumar", "Anant", "Dashrath Saini", "Dashrath Saini", "Dinesh Tiwari", "MRITUNJAY SHASTRY", "Sushanta Kumar Biswal", "AKHTAR HUSSAIN", "AKHTAR HUSSAIN", "Gulshan Khurcha", "Binay kumar Giri", "RASMI RANJAN SAHOO", "Rajesh G", "Gaya prasad", "Sanjay Kumar", "Komude", "Nirmal", "Amar Kumar", "MLM KING", "G Singh", "PRAKASH KUMAR", "SANJAY KUMAR SHARMA", "ANJU", "Rana  bhai  B  bhut", "Kumar Ajit", "Anwar Hussain", "Umesh Kumar Vishwakarma", "jagdish nagar", "PRAFFUL MALAP", "Taj Mohammad", "Sitayadav", "Bharosa pal", "Rizwan Shaikh", "Vaibhav Mishra", "Mishti Mourya", "Kumar", "KISHOR N SUTAR", "Pratima", "Mohammad Alim", "Jaiprakash Jangid", "Aai Ekvira", "Bhabna Mahanand", "Bhabna Mahanand", "Brihaspati", "Bhabna Mahanand", "Bhabna Mahanand", "Sanjeev Kumar", "KHUSHI VISHWAKARMA", "Ajay nirmalkar", "Vankar Ramabhai Varsangbhai", "Anshu", "Vinod Patel", "Anshu", "Jaivir Singh", "Niranjan Niranjan", "Bhaskar Yadav", "Suresh nishad", "Gopal", "Gopal", "Dilip Kumar", "Ashok Gohil", "vamivx", "Karoona Thakur", "vami", "Vinod kumar Yadav", "Md Sultan Ansari", "Dinesh Dinakarrao Pawar", "Chhavi", "Parveen Kumar", "Rahul Roy", "Ram Charan", "Bhabna Mahanand", "Bhabna Mahanand", "ISHRAT", "Rijvan", "ANIMESH KIRTANIYA", "Harisingh meena", "Abhishek Kumar Singh", "Dashrath Saini", "Brijesh Kumar verma", "Iqbal", "Iqbal", "Imam Hossain Molla", "Madhuri Devi", "MD IMTIYAZ AHMAD", "Shofoluwe shamsideen", "Team Trendz", "Omparkash", "Omparkash", "brijesh chauhan", "Harish", "Balu Apparao Madne", "Ashok Kumar", "Rajkumar Yadav", "Piyush Sharma", "Nisha kumari Rajput", "Nisha kumari Rajput", "RAJIV RANJAN CHOUDHARY", "Anuj Vishwakarma", "Sadanand Pandey", "DASHARATH SAINI", "Shivlal meena", "Sodha Ripeshbhai Budhabhai", "Sandeep", "Sandeep", "Uma shankar", "Hadikul shekh", "Laxman Singh Lodhi", "Geeta patel", "GANAPATI SAHU", "Geeta patel", "Mr perfect", "Aanchal Vishwakarma", "Vinay kumar jha", "Teekaram Nishad", "Vinay kumar jha", "Ramjeet", "Rasid Khan", "Vishwanath", "Braj mohan maurya", "SANDHYA CHAHYA", "Teeka Ram Nishad", "Parvin shaikh", "Teekaram Nishad", "Kirti", "Kirti", "MKSaini", "Parwati", "Gourab kumar", "Tola Kumari Meena", "Rakhi", "Kamla choudhary", "Syam singh", "Nayak", "sudhir kumar srivastava", "MLML", "MLML", "Rajesh Kumar Meena", "Biswajit adhikary", "Usha devi", "Vinod gupta", "Umend sahu", "RAKESH KUMAR", "Ajit Singh", "Jaya maa Laxmi", "Sachin Roy", "SUBHASH CHANDER", "SUBHASH CHANDER", "Chirag rakholiya", "Naveen Joshi", "Amit kumar", "Setal rakholiya", "Rambhai patel", "Nitesh Wadibhasme", "Mahesh virani", "Sandeep", "Muneshwar Singh", "Hetal kanani", "Ajay kumar Gupta", "BABU SINGH", "Kedar Thakur", "Sandeep Singh", "Ajay Nath Yadav", "Aman", "NANHE Bhaskar", "KAMLESH SINGH", "Anjali Ingole", "Bikram kumar", "Manik mandal", "Sonu", "BISWAMOHINI NAYAK", "ANIL BASKEY", "rahul chheepa", "Lucky raaz", "Sunil Kumar Markande", "R s patel", "R s patel", "RAJESH KUMAR VERMA", "Seetaram", "Mayur", "Sukhdev Amjire", "Sukhdev Amjire", "Sukhdev Amjire", "RAJNISH KUMAR", "Vinit kumar", "JASBIR  SINGH", "Mukesh Kumar", "Lakshmi gowala", "Babuchand Pandit", "Ritumoni", "NEELAM DEVI", "Prem Kumar", "Ashfaaq Ahmed Khan", "Paojalam Lhouvum", "Ghanshyam Kumar yadav", "Suman Devi", "Ghanshyam Kumar yadav", "Lakshmi guwala", "Mukesh Kumar", "Sangram Keshari Das", "Raju Kumar Dubey", "Ashraf Ansari", "Yagya lll", "Ravindra", "Mahendra GANGARAM Sawant", "Pinki", "Gourab kumar", "Chandra shekhar", "Gourab kumar", "Kavita Verma", "Sumit Saxena", "Parmod Kumar", "Mahesh Kumar", "Gourab kumar", "Haidar Shaikh", "Kishan Chauhan", "Vinod Kumar Maury", "Devendra LALCHAND Chandani", "Ajaya kumar Agrawalla", "Parvin", "Parvin Shaikh", "Dipak Yashvantrao Raut", "Dipak Yashvantrao Raut", "AKASH VISHWAKARMA", "Dharmi Prajapati", "Raju Bhai", "Harsh Gupta", "RAZAR", "Saurabh Gupta", "Raza", "MLMINDIA", "Vedveer", "Vedveer", "yashpal singh", "Kamlesh Tahed", "Sunil Kumar", "Rajendra D", "RAMPRAVESH CHAUHAN", "MOHMMAD Irshad", "Gaurav nagar", "RAKESH AGRAWAL", "Aman", "Shish Pal", "Shish Pal", "Shish Pal", "Shish Pal", "TRIVEDI MUKESHKUMAR POPATLAL", "Rakesh Kumar", "Sushil Kumar", "shobhit Kumar bharti", "Md Ayub Ansari", "MdMUSHA ANSARI", "Sanjeet Kumar Yadav", "Vijay Arora", "Kamlesh Kumar", "Venkateshwar Bhimsen Mhetre", "BHUPATI THAkUR", "Andeep Buddh", "Sachin wankhede", "Rajeev Kumar", "Sandeep Kumar", "NEERAJ PANDEY", "Mohammad Sajid", "Rohit Kumar", "Ram", "Vikash yadav", "DEVI SRINIVAS RAO", "Raman", "Akash kumar", "Rupesh kumar padhi", "Rajesh kumar", "Arun Kumar Mathur", "Madan Lal Sansri", "Aniket", "Saurabh Verma", "Saurabh", "Santosh Sanap", "Rambir Sharma", "Vimalesh Kumar", "Mohit Rathi", "Mohit rathi", "Aftab alam E", "Motilal kand", "Mehul Mehta", "Payal", "DEEPAK KUMAR MAHTO", "Raj", "Sangita kumari", "Roshan", "Shubham", "Mamta", "Vikram Kumar", "Ratni devi", "Abhishek kumar singh", "Lakshman ram", "Anand", "Yuvrajsinh parmar", "Shiva", "Dua", "Surya kant", "Sukhdev Amjire", "Shish Pal", "Shish Pal", "Shashi kant", "Rohit Sharma", "Gayatri Singh", "MD Jahangir", "SHINDE GANESH", "Mjkesh Kumar Vishwkarma", "Rahul Patidar", "Govinda", "Arman", "Gungun", "DHIRAJ RAJARAM TEMKAR", "Mahendra Pratap Saroj", "Vijay kumar", "Rajendra pratap singh", "Bhabatosh Mandal", "Duwarika sahu", "Santosh Kumar Soni", "Dutibahan Bag", "Ashok kumar Markam", "vinod Kumar", "Raj kumar Divakar", "Surendra Singh", "Abhay", "Bachchan Sahu", "Tohid husaain", "Rising Star", "Surojit Das", "Akram", "Kaleem Ansari", "Ritesh jaiswal", "Arvind Kumar", "VijaySinh prakash borade", "Surabhi", "Lakhan Lal sahu", "Manju bai sahu", "BABURAM SAHANI", "Manoj Sagar", "Shaikh Mumtaz", "Kamlesh Kumar Gupta", "Subhash Ramdour Jaiswar", "Ishant", "Kamlesh Kumar Gupta", "Kashfa Shehejad", "MOHAMMED AZAM ALI", "RamNiwas Yadav", "Pravin Prajapati", "SAJJAN KUMAAR", "Kashfa Shehejad", "UJJWAL TIRKEY", "Bishal Das", "Bhawana pandey", "Naveen yadav", "Plaban Tarapdar", "BANDLA MOHAN", "Manish Singh", "Kedar singh Thakur", "Rinara Afroz", "Shambhu Ram Agrawal", "Mohim Sekh", "Shambhu Ram Agrawal", "ANANTA CHARAN BARIK", "Ramkrishna Gourkhede", "Sushmitha joy", "DURGA BAI GUPTA", "HRIDAY RAM", "Sumani", "Nikhil thorat", "Archana Devi", "Naresh Verma", "Nikhil thorat", "hazrat al masud", "Vishnu Kumar Nigam", "Putturu Praveen", "Vikrant sagar", "Pravin Labana", "Putturu Praveen", "DHANESWAR MOHANTA", "Vijay kumar yadav", "Anant sadashiv Vichare", "Bodeddula Gajendra", "Anant sadashiv Vichare", "Bodeddula Gajendra", "Abdul Subhan Laskar", "JOHN DEBASISH DAS", "Shish Pal", "Dattatray Shivaji Nikam", "MOHD Shamim", "Madan Lal", "PRATHAP R", "Amritpal Singh", "Ravikumar raj", "MOHAMMAD ZAMIULLAH", "Manoj Kumar Gautam", "Ravikumar raj", "Talib", "Munna kumar", "Talib", "Anand kumar", "Pardeep Kumar", "Sultana Khatoon", "Dattatray Shivaji Nikam", "Shiv Prasad Mishra", "Amritpal Singh", "Ananad kumar", "MD MARGUB ILMI", "Devesh chaudhary", "Hrisikesh sharma", "VIRENDRA PRAKASH", "INDER VIR SINGH", "Sakil Ahmed", "Chadalavada Ravikishore", "Nirakar Biswal", "Amresh kumar", "ABHISHEK kumar", "Divya", "Pushpa kumari p", "Ashok Kumar", "Lokesh kumar", "Pradeep Kapoor", "Manoj Kumar", "Surinder Singh", "JESMINA KHATUN", "Dilbag Singh", "Vasantrao Pawase", "Hari Singh Rathore", "Rupali Patil", "Shravani Patil", "Shawez", "Bharti", "Usha tapre", "MD SONARUL ISLAM", "Babul Saikia", "Mukesh dodiyar", "BL CHOUDHARI", "Mr mukesh Dodiyar", "Ilasaram Naveen", "Pawan Kumar", "Mr mukesh Dodiyar", "Karoona Thakur", "Somveer", "Rajesh sharma", "Babajan Dhile", "Bhima Sekhar", "Achintya kumar Sarkar", "Jagdish Mali", "Shyam sharma", "Sameer", "Hemant Sinha", "SATISH CHAND GUPTA", "Amol Kadu", "Abhay", "Jagdish Mali", "Kiran sharma", "RMDamor", "Sunil Saini", "Poonam Sharma", "Prem Kumar", "Beena Bharat", "Karan Bharat", "Bedudhuri ANIL KUMAR Reddy", "Rekha Verma", "Bedudhuri ANIL KUMAR Reddy", "Angad", "Johan Lal Jangade", "Yasvant Kumar", "PRAVEEN KUMAR", "Tanaji Babanrao Nailkar", "Ravi suman", "Rakesh kumar", "Mohd anas Qureshi", "rajendra meher", "Manaranjan Behera", "Naresh kumar mewara", "Aakash kumar", "Sam shukla", "Pratima shankar", "Aakash kumar", "Thahir khan", "rishi chaudhry", "Shankar Pardale", "Ismailkhan", "Sushila kumari", "Sanjay Jadhav", "Rajbahadur Maurya", "Manak", "Rajesh Kumar", "Mahesh global", "Kanhaiya singh", "Tanu", "Singhania", "Prince Dungrani", "Dinesh Dinkarrao Pawar", "A Singh", "Jaivir Singh", "Rajniesh Kumar", "Babuli Khuntia", "SATPRAKASH", "Yogesh Kashyap", "Bhagawati Solanki", "amit manchanda", "Shaikh Gulab Shaikh Musa", "Aditya Jaiswal", "N Gupta", "SARVESH KUMAR", "Raju Singh", "Vridhi Welling", "Farid deraiya", "Rameshwar Das mahant", "Salim deraiya", "K Nagesh", "SLderaiya", "Tarani Bag", "Avderaiya", "Mkderaiya", "Jaya maa Laxmi", "Har har mahadev", "Vijay Kumar", "Md Masadul Haque", "Avinash Singh", "MOHD ADNAN", "Prayagraj", "Chandra Bhushan", "AVINASH SINGH", "Balram bhai", "Alok Kumar Singh Chauhan", "Raja Yahoo", "Amar Pattnaik", "Kaledhon P", "Kaledhon", "Anla Duria", "Shiv Karad", "Damna Duria", "Vilas chaudhari", "Kamlesh kumar", "Bhavana Nagarkar", "Madan lal jangid", "Sonakshi Duria", "Kirti Totade", "Kirti R Totade", "Deepanjali Duria", "Rakesh Totade", "Rakesh Totade", "Daroga kumar", "Daroga kumar", "RAM LAKHAN SINGH", "Prem akbari", "Md Nasim Uddin", "Uday Kumar", "Kapilendra Sahu", "Sureshbhai manilal vankar", "UMAKANTA SWAIN", "SK PATRA", "Suresh Ravat", "Pawan Kumar Sah", "Sikandar Nafis", "Manjay Kumar Yadav", "Manjay Yadav", "Manjay Kumar Yadav", "Akhilesh kumar", "MULUKA Sadhanandam", "Manjay Kumar Yadav", "Anita chitare", "Mancy maman", "SANTOSH", "Paresh Nayak", "SRIRAMA REDDY", "HR BEHURIA", "Manish Bhinde", "HARSHIL ANAND", "roma", "SONU ANAND", "Farwa", "Farwa", "Moradhwaj Singh", "Shiva", "Tarun", "Manvi", "Sushama", "Ram Narayan", "suaib ahmad", "GYANA RANJAN NAIK", "Ajeet Kumar", "suaib ahmad", "Johnny Tomar", "RCB", "Babu", "Tej singh Gusai", "FaHiM", "Archana Handa", "Shamim Shah", "Pankaj Kumar Lakhera", "Rahul Kumar", "Chhavi", "Brajesh", "Kamal Kishor", "Ramniwas Yadav", "Himanshu sharma", "Bishnu kumar pasi", "Ramniwas Yadav", "Utkarsh Yadav", "Akash Tiwari", "Manish Rai", "MONU", "ARVIND BISHT", "Ashok Kumar", "vishal sharma", "Sanjay Kumar Gahir", "Mamta yadav", "Arvind Kumar Mishra", "Sloni kewat", "SAMSUDEEN KHATRI", "Parvin Shaikh", "Dr Subhadarsini Devi", "Shubham", "Parvin Shaikh", "Devendra parmar", "Mukesh jatav", "Akhilesh", "Aftab alam D", "Manish Bhinde", "Ugarsen singh", "Omprakash parmar", "Abhishek dhakad", "Birendra Kumar Sah", "AMIT SINGH RANA", "Narayan Singh", "Anju verma", "Aftab alam C", "Gandi suryanarayana", "Kukkoo Miss", "Anil Kumar Pandey", "sushila mudras", "Vandna Parmar", "MLM", "PRITI DUMDEO CHOURAGADE", "Atyadeep Gautam", "SHRAWAN KUMAR MANDAL", "DUMDEO  CHHOTELAL CHOURAGADE", "Rajbhan singroul", "Devendra parmar", "Arun Kumar Yadav", "Balkishan bamniya", "Sudheer kumar singh", "RAJENDRA SHANTILAL PATEL", "shashikant parmar", "SANDEEP KUMAR", "Pravin Mehta", "Shilpi kumari", "Surendra yadav", "Surendra Yadav", "Magannath Hukamnath Siddh", "JAY prakash paswan", "Bablu Kumar", "Pramod kumar", "Pramod kumar", "Raja ram singh", "Suresh Gowala", "Ahmed Ali", "Rahul", "MANOJ KUMAR MAURYA", "Rshul", "Yadvendra", "Kavitha", "Suresh Gowala", "Rambilash Choudhary", "Samir Kumar Solanki", "Aman Dhruw", "Suchit kumar", "dharmendra pandey", "Mukesh Kumar Sharma", "Shyam Kumar", "dharmendra pandey", "Alaudin ansaree", "Aashu", "Jitendra purani", "Mithun Gassia", "Lokesh", "DREAM ASSET", "Dhruvkumarpatel", "Lokesh Kumar Sahu", "Rajesh Chauhan", "Imran Ahmed", "Imran Ahmed", "Imran Ahmed", "Arun kumar", "Afroz Ahmed", "Afroz Ahmed", "Dinesh Dinakarrao Pawar", "Farwa", "Rajwant Singh Gill", "Vinaykumar Maheshbhai Patel", "Ankita singh", "MD PHOOL BABU", "DUDHNATH SINGH", "AmarNath", "ISHWAR", "Darmin Singh", "MD MEHEDI HASAN", "Iqbal cc", "BIKRAM SARKAR", "PritamSingh", "ABHIJIT BORAH", "Bansidhar", "Naresh Kumar", "Naresh Kumar", "Mahadev Kumar", "Rabindra Patra", "Vridhi Welling", "Aftab alam B", "Hemananda chhatria", "Hemananda chhatria", "Pintu", "Kalpesh", "Rajendra Shigvan", "Rajendra Shigvan", "Ranjeet", "Rakesh Sharma", "Sandeep Kumar", "Chetanbhi", "Hirabhai makvana", "Kishorbhai makvana", "Bhojsahu", "Dimpalben", "Bimal kumar", "Bhanabhai", "Bhaviniben jani", "Lokal  Vokal", "Prvianbhai", "Muktaben k suvaliya", "Manbhai bhatt", "Sraghbhai pavder", "Parekhbhi", "Hetal shah", "Nirmish achariy", "Bhavnaben", "Ashraf bloach", "Shiba prashad kumra", "Paras rajyaguru", "Sushil mule", "SHYAM VISHWAKARMA", "Bhatidada", "A d sarvaya", "Bablu kumar yadaw", "Vinit More", "Chittaranjan Kar", "Chittaranjan Kar", "Chittaranjan Kar", "Chittaranjan Kar", "Chittaranjan Kar", "Chittaranjan Kar", "Kuldeep singh", "Hemant Govind Ghanekar", "Bimal Shil", "Kamlesh Kumar Patel", "Kamlesh Kumar Patel", "Gajanand kumawat", "RAJBEER SINGH MEENA", "Ali Harda", "Tarun Choudhary", "Senama suresh bhai lavajibhai", "DEVENDRA B PANCHAL", "DEVENDRA B PANCHAL", "DEVENDRA B PANCHAL", "Chandrakant Bhikaji Adavade", "DEVENDRA B PANCHAL", "Devendra panchal", "DEVENDRA B PANCHAL", "Devansh dangi", "Rajlaxmi dangi", "Shankar k", "Rajalbai dangi", "Suresh Ravat", "Vignesh", "Mahesh Gupta", "Ankit kumar", "Rupesh sahu", "Tanishk Gehlot", "Dharmendra kaurav", "Mohammad Halim", "Lakhan mukati", "MAMINUR ISLAM", "MANHARAN LAL VERMA", "Arif mulla", "Asim  modal", "Ramesh labana", "Shrikant Govardhan Lohiya", "Fareed", "Mohan Kumar", "Ramavthar sharma", "Malti janghel", "Nakul vyas", "Angad ram janghel", "ORWELL PETER", "Shailesh", "Rajesh", "Chetan", "Gajya", "Bawlya", "ANKIT KUMAR", "BHABNA MAHANAND", "KALINDI PRASAD TANDI", "KALINDI PRASAD TANDI", "Manoj Kumar Prajapati", "Harendra Arya", "Suresh Ravat", "Ch Rajesh", "Ch Rajesh", "Meena Devi", "Mahendra panwar", "Ali Harda", "Thakurdas", "Ali Harda", "Ali Harda", "Kaluram Ninama", "Ali Harda", "Amit Kumar meena", "Bilal", "Bilal", "Bilal", "Bilal", "Bilal", "Adeela", "Bilal", "Khadija Shahzadi", "Ayush pal", "M P AHIRWAR", "Vinayak Pandey", "Veerendra sikarwar", "Arun saini", "Haidar Shaikh", "Ram", "Mohd atiullah", "Haidar Shaikh", "Hariom  giri", "Gautamlal Maida", "Ramu", "pankaj chaudhari", "Sanabil Maryam", "Shahzaib Hashmi", "Bahajaj", "Asif", "Amiinaman", "Zoya", "pankaj chaudhari", "Sadashiv", "Hariom Manik", "Zoya", "Mini Das", "Kalyan Kadam", "KIRAN KUMAR MAHAJAN", "Ashok Kumar saini", "Ajay", "Suresh Dawar", "Rahul", "Nagendra Prasad", "Rita", "Dinesh Kumar Gupta", "Ashish Shukla", "ANKIT SINGH KT", "AMAR FG", "RAJESH B KALAVADIA", "Amal Dakua", "Manuja Bs", "Sandeep Kumar DD", "Pampanaik L", "Suraj Singh  Rajpoot", "Suraj Singh  Rajpoot", "Xeque Muzafor", "Dhirendra Kumar Thakur", "Anuradha Goswami", "Abhinesh Goswami", "Sanvi goswami", "Ahan goswami", "Bhupendra", "Erum Muhammad ali", "Ganesh prasad jena", "SANJU LATA", "Kissan", "Kisan", "Sandy", "Vikas Satras", "Meena sharma", "Arman khan", "Raj Choudhary", "SINGH JI", "Ajay Tatikonda", "Aakash Potter", "AJIT YADAV FG", "Aakash Potter", "Yatharth Ravatole", "Om Ravatole", "Rukbeda Patel", "Sujeet Kumar", "Anchal jha", "AJAY fg", "Iqbal Inna", "Ranjana jha", "Suman kumar jha", "Adarsh kumar jha", "Muhammad saleem", "Umesh chand", "Mahadeb Nayak", "Anish Kumar", "DAMAYANTI", "Shivchandra Ram", "Dhiraj Singh", "Samrat Maghi", "Devki ku saw", "PRADEEP KUMAR", "Raju amrute", "Amber Muhammad Ali", "RAMSHIV", "Narender Saneja", "Mani", "Gourab KUMAR", "MAHESH KUMAR", "Bijay Kumar Pattanayak", "Mohd Zaib", "Arjun Parekh", "Lav kush Thri", "Naresh Kumar", "AMIT SAHANI", "Balesh Tripathi", "AMIT SAHANI", "Newal Kumari", "Virendra Pratap Singh", "AMIT SAHANI", "Kishor Kasekar", "AMIT SAHANI", "ASHISH KUMAR BHARTI", "AMIT SAHANI", "Muharram", "SANJAY RAO", "Ajay kumay", "Ranjeeta", "Rajkumar", "Deewan singh", "Divan Singh", "serg grasse", "Divan singh", "Monu saini", "Jagan lal Bairwa", "Rinku saini", "Mamta Soni", "Divan singh", "Divan singh", "Narayan purbiya", "Divan singh", "Divan singh", "Dogla", "Manish Nagnath Dhawle", "Ravi Yadav", "Bharat Tanna", "Bijaya Kumar Das", "Pawar", "Gourab kumar", "Kiran", "Mahesh virani", "Priyes Gi", "Priyes kumar", "Laxmi kumari", "Narayan panwar", "Priyes", "Babarali", "MD jiyaul Ansari", "Bhanuben Panchal", "Rammilan", "Malik haris", "SURYANARAYAN BEHERA", "WaqarPathan", "Keshab Das", "Vinayak Gadge", "Vinayak Gadge", "Pankaj tiwari", "Shweta Thakur", "Raj verma", "Amit Kumar pathak", "Sandhya devi", "Rizwana Younas", "Rizwana Younas", "CHUNENA MONDAL", "Anjali", "Taranum", "Ravalbhai k s", "Bhikhubha j Sarvaya", "Deepak Desai", "REENA ENTERPRISES", "Karma Singh", "Keje", "Shivam Kumar", "Dreamland", "Neel Duria", "Zaman", "Ajay Rai", "Dhirendra Kumar Mohanta", "Ghulam Muhammad", "OBAIDUR RAHAMAN", "Muhammad Zeeshan", "Birendra Kumar Yadav", "MKK", "Arun kumar", "Mirza Kamruzzaman", "Noor", "Noor", "Kolekar Jay", "Gourav k", "Govind Chaurasiya", "Shoaib", "Amit Kumar Singh", "KUNJBIHARI VISHWAKARMA", "Wahajnoor", "Noorfatika", "Humera Arshad", "Ramkesh Meena", "Santilata Singh", "Jasmina Begom", "Muhammad Asad", "Muhammad Ahmed", "Topeshwar Dewangan Topesh", "Krutikaji", "Aas Mohammad", "Aas Mohammad", "Virendra", "Prakash TM", "DEBOJIT SARMAH", "Bhavana Paresh Ravatole", "Chitra Shen Sharma", "S Parab", "Rajesh Kumar", "Ashok Kumar", "Bhavika akbari", "Anup Welling", "Shashank Singh", "Deepanjali Chauhan", "Ramu meena", "Amit Kumar", "Dk meena", "Rajesh Meena", "Mankhush Meena", "Mankhush Meena", "Kamal Chandra Shukla", "Dilkush meena", "Dilkush meena", "RAJKISHOR CHOUDHARY", "Sukveersingh", "Raju lal", "Raja", "Harish Kumar Sharma", "ANCHAL VISHWAKARMA", "Rajaji", "Muhammad Ibrar Rashid", "PATEL ARUNBHAI BHAGVANDAS", "ASHRAFUL HOQUE", "Bikash Kumar", "Prashant kumar", "Jites", "Ganesh Munda", "Babu Lal", "Dinkar Baburao Burkul", "Ramkishor Nayak", "Pintu sharma", "Mishti Mourya", "Raju raj", "Rajesh kumar pradhan", "Baleshwar Paswan", "Rakesh Totade", "Rama Narayan Das", "Mdmukhtar", "Shankaragoud Biradar", "Hania", "Shah Zaib Nadeem", "Aliha", "Muhammad Faisal nadeem", "Mohtashim khan", "Amit Sahani", "Prabhakar Kalyankar", "LaLa Ramzan", "Chittaranjan Kar", "Manjunath K V", "Mdmukhtar", "mahi prajapat", "RAMKARAN  VISHWAKARMA", "Manzoor ulhassan", "Anandha Anthony Arputha Kumar", "Vijay kumar S", "Fahim mer Mer", "Arunkumar K", "SUMIT KUAMR", "Dayanand Modi", "Anushka026", "Praveen SIngh", "Sk Md Sanirsa", "Rose D costa", "Rose D Costa", "Raisa Khatun", "Satyam", "Ramkesh", "Kabir Ahammed Mondal", "NILESH MANOHAR PARSAMODE", "Sartaj Ansari", "Sumit Saxena", "RAJU", "Gazi abdul hannna", "HASIBUR RAHAMAN MONDAL", "Khushal Singh Bisht", "K K", "Yogesh G D", "Manjul Rawat", "Virendra", "Virendra", "Firdos khan", "Sanjay kumar sahu", "Kanubhai kabhaibhai prajapati", "Devilal", "muhammad usman", "Ganga Paswan", "Anupam", "Shubham paswan", "Azizur Rhaman", "Sharad vithal raorane", "Kamal khan", "Deepak kumar Kumar", "Around World", "Gandu", "SV verma", "Sayed", "Arifuddin", "MD ANESUR RAHAMAN", "Boss", "Himansu Das", "Pawan Kumar Yadav", "Pramod Singh", "SHIKHA SHARMA", "Ekrar ahmed", "Ashutosh Singh", "B Gopika", "Yagya", "Manotosh Gangopadhyay", "Jeshika Singh", "Ramu", "Ramu", "Iqbal  kaur", "RAM ASHISH", "GADADHAR SETHI", "Babu", "MLM Partha", "Sharmistha", "Muhammad zeeshan", "Ruplata sahu", "Abdul Waheed", "Sushil Kumar Patra", "KANCHAN", "Ahsan Raza", "Manoj kumar Jha", "Aman", "Manzoor ulhassan", "Yogendra kumar", "Shivam kumar", "Johnny Tomar", "Shan haider Haider", "C b patel", "Ghulam Mustafa", "B patel", "B K R", "Kabii", "Bhushan jahire", "Vikram Kumar", "Muhammad Bilal", "Pinku Raj", "ROASAHEB MAHAJAN", "Sohan Singh", "Amit Kumar", "Ghulam Mustafa", "Satyendra Maurya", "Dhaval pandya", "Amanullah Rahaman", "Ekrar ahmed", "Rakesh Pandey", "Rahul sain", "Lakhan", "Manisha", "Manisha", "Indrajit Das", "Awpl Adesh Kumar", "ARUN BORKAR", "Manoj Ravidas", "Nagendra Jevoor", "Mary shamili s", "habibi", "lincon", "habibi", "MANISH MOURYA", "GULSHAN KUMAR", "Nitesh Dharmik", "GULSHAN KUMAR", "Dharmendra sharma", "Saukar khan", "V raj", "Binesh kumar", "Divyanshu Singh", "SSK", "Amit Singh", "Sandeep chauhan", "Satyabati pandey", "Sanjeet Singh", "PRAVEEN SINGH", "Pankaj Singh", "Manoj Singh", "Dilip Kumar Tamang", "Adity Mirekhor", "Debendra Behuria", "Debendra Behuria", "Debendra Behuria", "Debendra Behuria", "Debendra Behuria", "Debendra Behuria", "Debendra Behuria", "Debendra Behuria", "G GOPAKUMAR", "Hamza", "Dhaneswaran", "Jitendra Kumar", "land raj", "Kanhaiyalal", "Santosh tiwari", "Anil sen", "Shiv kumar singh", "NETAJI BHANGE", "Premkumar MK", "Devendra Meshram", "Nand Kumar", "Mrinal Kanti Chaudhuri", "Azlan", "Rakesh Kumar", "Durgesh r mauraya", "Duonoor", "Arvind kumar sharma", "Joytiprakash Sahu", "Virendra Kumar", "Amarjeet Sahani", "Dalla Ram Patel", "Joyteshwari Sahu", "Amarsingh sahu", "Baldau janghel", "Anil chowbey", "Puran das manikpuri", "Randi", "Ashfaq Ahmad", "Chhatar Singh", "Surbhi Pandey", "MD MUJTABA NAZISH", "MD MURTAZA NAZISH", "Mehvish Tariq", "BASHEER UNISA BEGUM", "Jaya Hanuman", "Pappu Goswami", "Sobia", "Hania", "Ahsan Profit Lab", "Muhammad imran", "Muzamil Ansaari", "Amarjeet singh", "Alime", "Sitara Qadeer", "Tahir", "Farhan khan", "Muhammad Bilal", "Allah", "Geeta", "Tahir", "Imran ali", "Purnima Tandan", "Pooja Devi", "Mavji", "Vikram Singh", "Partha Sinha", "Santosh Kumar Singh", "VIJENDER DALAL", "Ikbalkhan", "Meenu kapoor", "Muhammad imran", "Amritpal Singh", "Radhika singh", "Bhakti", "Raghubar", "NEELAM", "Gorelal", "Suleman sah", "Juna Moni Bora", "Prakash katara", "Vikas goyal", "Dipak Gujale", "Ravi Kumar", "Landur", "Sriram kumar", "Ramkesh meena", "Jagruti gosrani", "PRADEEP PANDEY", "H H", "C S", "Parth h parmy", "Manwendra", "Govind kumar", "Kiranben h parmar", "Chiman N", "Bhavesh P T", "Moradhwaj Singh Sisodiya", "Moradhwaj Singh Sisodiya", "Vinayaka G", "Sanjana Jain", "NAGENDRA LAL", "Laxman patil", "Rajjak Hossein", "Aman Singh", "Balu bharati", "YOGENDRA KUMAR", "Renu Rana", "Rahul kumar", "Kamal ch Sarmah", "Maheshwari sahu", "Pritam Verma", "Topeshwar Dewangan", "Tarik", "Sasmita Duria", "VILAS GAVALI", "Love", "Mishu", "Madhu", "pawan kumar nishad", "Rupendra kumar dhruw", "pitaman das kurre", "Teman lal dhruw", "SANTOSH KUMAR DHRUW", "Sikha roy", "Rajesh", "Mohan lal sahu", "Rustom", "Kamal ch Sarmah", "Kamal ch Sarmah", "JAYA SRI RADHE", "Kamal ch Sarmah", "Saravanakumar", "Rizwan", "Dinesh dodiyar", "Jaya Sriram", "Jay Jagannath", "Trilok Singh", "KKM", "Dhananjaya Meher", "Varun Yadav", "SHAIK KHADEER", "Amit Pandey", "Umakant Ganesh Tambe", "SUBAS KUMAR DAS", "Sanjana jain", "SUNIL KUMAR GAUTAM", "Surjo Das", "Surjo das", "Arvind Kumar", "PURNIMA BASAK", "Sahil Ahamad", "Manisha Kachchhap", "Javed Iqbal", "Rahul", "Kamlesh Kumar roy", "Rohitash", "Suresh Chordia", "Amit", "Gopal", "Gopal", "DAGESHWAR", "Prakash ninama", "SUNIL VIJAYKUMAR MANEKAR", "Rajesh Kumar Kapoor", "PRABHANJAN TRIPATHY", "Sadashiv", "Ankita kumari", "PRASANTIRAM TRIPATHY", "sonu kumar burnwal", "Raj kumar pal", "Sunil Kumar", "Vishnu raj Rahoria", "Raju katara", "Manoj kumar dhruw", "Mira kumari", "Anita Dhruw", "Mukesh Chand", "Musham Ramesh", "Sanjay Thareja", "Anand Vardhan Singh", "Rabindra Kumar Sahoo", "Neha Jain", "Prateek sahu", "Shashi Bhushan Bharti", "Kachari bai sahu", "Khushika sahu", "Kuni Das", "Ghosh", "Sonamu Samantaray", "Laxmipriya Sahoo", "Himansu Das", "Shefali", "Narayan Bhai Gandhi", "Narayan Bhai Gandhi", "Bhavik Makwana", "Sumit kumar", "Moradhwaj Singh Sisodiya", "MOHAN DAS Maurya", "Prabha devi", "Awesome", "Mohd shahil", "Priyanshi", "Sumit Aggarwal", "Rasmita Dalei", "KHADEER AHAMED", "Arajit Debnath", "JAKKULA RAJU", "Mohammad Asphak", "Ahsan faridi", "ram verma", "Raju Masih", "Parmal Singh", "TEEKARAM MARKAM", "Rajkumar Shrivastava", "Anoop kumar", "BR patel", "Bhara", "Jagbeer singh", "jagbeer singh", "jagbeer singh", "SAHDEVSiNH RATHOD", "SAHDEVSiNH RATHOD", "Tibrat pandey", "Rattan Kumar", "VARSHA LOKHANDE", "Kuldeep", "Nirmla Rani", "Shriram Vishwakarma", "Manikya Kushwaha", "Sudhakar", "Rekha", "Manish Kumar Dubey", "Harihar Giri", "AjarIshan Pathak", "ABHAYA KUMAR PADHI", "Sukanta Kumar maharana", "Ashwani Jangal", "Kalendri Janghel", "Satairam", "Satairam", "Sunil", "Vimlesh", "Veerndra", "Dhiraj", "Dhiraj", "Dhiraj", "MD Jahangir", "abhishek ashok kt", "KarunakarGoud Gandu", "Vindhyachal Yadav", "prashad nath", "Nardh Ram Kurry", "Rajver Verma", "Pappu Saini", "Pappu Saini", "Pappu saini", "LOKESH KUMAR MAURYA", "Rakesh", "Pratima", "CHANDRAKANT KADAM", "Chatur Meravi", "Junaid", "Anil Vaishnav", "Pawan Kumar", "Suresh vyas", "Devendra kumar", "Poonam agrawal", "DAULAT RAM", "Brijedra Verma", "Someshwar Pal", "Brijedra Verma", "Hema bhuarya", "Gobinda Das", "Anjan Sarma", "KANHU CHARAN BEHERA", "Anjan Sarmah", "Lakshita Meena", "Ajay Singh", "Vinod Singh", "Minakhi Mondal", "Divya", "AARHYADHYA P MALAP", "AMIT SHARMA", "Madhu Bala", "Rajendra singh", "Kalpataru Pradhan", "Aakash Potter", "Dhanmati Munda", "Dhanmati Munda", "Dipen Mandal", "Vishnu Dhakar", "Vishnu Dhakar", "PURANMAL", "Ram karan Mishra", "Ravi Nayak", "Ram karan Mishra", "Asha jha", "Mohit gupta", "Ashish jha", "Ram Ashish parsad", "Akash Manik Sonwane", "Akash Manik Sonwane", "Sandeep Paraye", "Sampat lal kosariya", "AMAR BHARTI", "Ashish Kumar", "Vinod Kumar", "Chetan Kumar", "Kabita Das", "Aisha Adil", "Amrendra kumar", "Prashant Kumar Gaur", "Aisha Adil", "ABDULRAHEMAN PATHAN", "Narayan pathak", "DEEPAK B WASKAR", "Umesh Chandra Pal", "RUDRAKSH ANAND", "MAHENDRA SINGH", "Dileep rin", "Prakash Singh Chaprana", "Baljeet Singh", "Manish seth", "basankumarsahu", "Sunita malav", "Pushpendra Kaurav", "Trilok", "Raghavendra Kumar", "Mohammad Idris", "Amit kumar", "Dipti salve", "singh", "Manmohan singh", "Janardan Kumar", "Rupesh s palkar", "Nitin Kusumbe", "KHANT JEET", "Vishal Vaishnav", "Dinesh Saini", "PATEL PREET", "Dinesh Saini", "K M Saini", "Aisha adil", "Inna oct", "Santvna Singh", "Krishna Devi", "Ayush Kumar kasaudhan", "Aditya", "Aditya", "MD JUYEL SK", "MAHESH KUMAR DAS", "Aditya", "Aditya", "Aditya", "Sathish Babu", "Aryan", "Dalbir", "ARIDA KHATUN", "PARAMARTHA GUPTA", "Raj", "Vinay patel", "Prem akbari", "Toshan Singh", "Karmajeet", "Monika", "Sanjay Kumar", "Shweta maurya", "Satyam Kr", "Bhanupratap singh", "SAHDEO PRASAD VISHWAKARMA", "prashad nishad", "Raman kumar", "Rajendra P Shigvan", "Rajendra Shigvan", "Sanjay Kumar", "Lizandro Moreno", "Lizandro Moreno", "Joginder Sharma", "AJEET SINGH", "MAHENDRA KHATRI", "Manoj", "Rishikumar", "OM PRAKASH SAMANTARAY", "Raj", "OM PRAKASH SAMANTARAY", "OM PRAKASH SAMANTARAY", "OM PRAKASH SAMANTARAY", "OM PRAKASH SAMANTARAY", "OM PRAKASH SAMANTARAY", "RENUKA PALATASINGH", "RENUKA PALATASINGH", "RENUKA PALATASINGH", "RENUKA PALATASINGH", "RENUKA PALATASINGH", "PRAVAKAR SAMANTARAY", "PRAVAKAR SAMANTARAY", "PRAVAKAR SAMANTARAY", "PRAVAKAR SAMANTARAY", "PRAVAKAR SAMANTARAY", "PRAVAKAR SAMANTARAY", "Piyush bhimani", "Ghanshyam Paswan", "Mohd Akhlak", "Anil kumar", "Barman", "Barman", "Indra Prajapati", "PURANMAL", "Mujssim Ali Khan", "Gunnu Yadav", "Crypto Ali", "Shahnaz Bano", "Armaan khan", "JALALUDDIN ANSARI", "Ritik kumar", "RAJU KORDE", "Samim Eusuf", "Harshraj Behuria", "Suresh Gothwal", "Nand Kishor", "Narayan prasad mahipal", "SAPNA CHAUHAN", "Anwar Ahmad", "Nand Kumar", "Bhueshwarsahu", "Shamkant Tharval", "Kamlesh Kumar saini", "DREAM LAND", "Sahil saini", "Rohit Saini", "Ganesh Ramvilas Gupta", "PRK III", "PRK II", "Prince mann", "Kamlesh sahani", "Crypto Adnan", "Crypto Addy", "Harsiddhi", "AKS", "Adnan", "Addy", "Adnan Shaikh", "Arti ch", "Savitri Devi", "Aminur Rahaman Molla", "Lalta Prasad", "Arohi", "Harish Chandra Soni", "Shivani Chaurasiya", "Kirat", "Rahul Kumar", "Kirat", "DEVI SHANKAR BAIRWA", "Pankaj kumar das", "Pankaj kumar das", "Munna Lal saini Saini", "Cid", "Tarique Kamal", "ASHA RANI", "Nikita Kankotiya", "Pankaj kumar das", "Abdul Kalam", "Sanjaya Kumar Sahoo", "Abdul Kalam", "Saroj Singh", "Vikas Rane", "Suvash Chaudhari", "Rajni Tiwari", "ARJUN KUMAR", "Bhanesh Nagar", "Haribhai", "Harish kumar", "Sanjay nath", "Barnad Gaudi", "Jitendra kumar singh Chauhan", "Suresh Saini", "Abhay dangi", "SANJAY SAINI", "Nandani Janghel", "Lav kumar", "Kishans", "Sonam Jayswal", "narender kumar", "narender kumar", "Dobranand Nag", "Gulshan kapoor", "Bhanu dewangan", "Jitendar yadav", "Arjun Singh", "Rinku nigam", "Laldhar parsad", "Ranjit", "Satyam nigam", "TAPASH ROY", "Manohar shah", "Ashish Deshpande", "Pankaj verma", "Vikas", "Mofijul islam", "Atta Mohd", "gyan shankar gupta", "Shiv  prasad", "Umesh shah", "Grisha Gawade", "Murari lal", "ISHTIAQUE AHMAD", "Raju punem", "B Lokandasai", "Dharmesh kachhadya", "OM PRAKASH", "Keshav kumar", "Vikas kumar", "Sejal Gawade", "Harikesh kumar", "Suresh Kumar", "Brijesh maurya", "Shashank Kumar Thakur", "Santosh Kumar Vishwakarma", "Inna crypto", "sadhu singh bhiti", "shital", "Anand Shastri", "Khelawan kumar Janghel", "SUHASINI MOHITE", "KESHAV SINGH", "Aasad khan", "SAMEER PATIL", "Bachan sahu", "Hemant Govind Ghanekar", "Hemant Govind Ghanekar", "Dev Narayan Mahto", "Abdul Kalam", "Jaiveer Singh", "Anil Darade", "Adi", "Pawan Janardhan Sawarkar", "Neelam Negi", "Rishi pal Singh", "Kavesh Singh", "Ahmad Raza", "Laksh Gawade", "Babulal", "NAVEEN", "Muthu", "SITA DEVI", "Nilkhanth panika", "Basant sahu", "Rajinder kaur", "Rajinder kaur", "MANGE RAM", "SUSHIL KUMAR", "Pankaj damor", "MINTU KUMAR", "Balram patel", "AJAY SINGH", "Praveen Pandey", "Sanjaya Kumar Dalei", "Bheenesh Sahu", "Lokesh Kumar", "Mithhu lal", "Malti janghel", "Capri kumar", "Mithun gassia", "Hemraj Thakur", "Shankarlal Damor", "Rajneesh Singh", "Suraj Kumar Bishwas", "Malti janghel", "Shashank Kumar Thakur", "Radha Vaishnav", "BHUPENDER SINGH", "BABLU KUMAR", "Basant Pant", "Prashant Singh", "Prashant Singh", "DURGA BAI DHURVE", "Rajinder kaur", "Payal chauhan", "SHAKUN BAI SAHU", "Khushaboo chhipa", "Arelli Ramesh", "Mohit Prasad Pandey", "Abdul Waheed", "MAHALAXMI", "Kapil Duria", "Aas Mohammad", "KANHAIYA CHOUHAN", "MOHAN RAM SAHU", "PRATAP SINGH YADAV", "Prasant Kumar", "Ritesh", "Lave kus a", "Priti kherde", "Virendra Kumar Tailwal", "ANUPAMA MALLA", "Prakash Kulkarni", "Avinash Balkrishna Jadhav", "babai", "Crypto Future", "Same here Khan", "Crypto", "Iqbal", "Jitubhai vyas", "VASUDEVAN B C", "Vandnaben u bhatt", "Khant Bharatsinh", "PRATAP SINGH YADAV", "Satyabrata Malla", "Sanjay Singh", "Kanhaiya Lal sahu", "Om bai sahu", "Dheeraj", "Jairam prasad", "Veerndra", "Ashik parihar", "Hanumant Singh", "Sateesh Parihar", "Kishan", "Madhvendra Kumar Chaturvedi", "Ishwar lal", "Hashem Ali", "Hashem Ali", "Humaid iftekhar", "Suraj Singh", "Jaya sri ram", "Babaeni", "Shailendra Saini", "Prem Saini", "Ishwari Prasad Daharwal", "Gopal Chandra puzari", "NUR ALOM", "Gopal Chandra Puzari", "Rahil", "Gopal Chandra Puzari", "Sanju Fondu Gawade", "Gopal Chandra Puzari", "Sk Gupta", "Ram", "Anand Kumar", "mahendra kumar", "Love", "Vishu", "RAJESH KUMAR JHA", "Anurag", "Tushal pandav", "Ram choudhary", "Rohan Mehta", "Arjun Sharma", "Anjani devi", "Dilip Kumar", "Sangeeta", "Rahman Rind", "Vishnu Prasad Sahu", "Rita Rani", "SUDHIR  MESHRAM", "Asha Devi", "MILIND NAMDEO VAIDYA", "Hemant Govind Ghanekar", "Rakesh Kumar malov", "Kailash Choudhary", "Aditya", "Lainendra kumar", "Pradeep Yadav", "Harimohan saini", "Tahir Khan", "paras machhsr", "Sahejad", "Janvi", "Ajij Shah", "Aftab alam", "Rajesh Takle", "Jayesh bendal", "Manoj singh", "SardarJi", "Bhavika akbari", "GNANAPRAKASH K", "Sanju Fondu Gawade", "Kavita Bangale", "Kalpesh Gawade", "SAKTHIVEL P", "Sambhaji Rewale", "Puspalata mohanty", "Jaishankar mishra", "Prashant Ghatbandhe", "Raju Kumar Singh", "Raju Kumar Singh", "CHATAR SINGH JHALA", "Sambhaji Rewale", "Abhishek Lakra", "Abhijit Ghosh", "Hemanta majhi", "Rupesh Deotale", "Manatosh Gangopadhyay", "Mustafa", "Y patel", "Abdul Rauf", "Shashikaka", "Darsana", "Ubaid Ansari", "KHANT RAJESH", "KHANT JINKAL", "Raju bhai", "Mahesh", "Sandeep Singh", "Rajkumari", "Manoj Das", "Sushma kumari", "Suchita Pradeep Pardhi", "Sambhunath sethi", "FIRAT DAS MAHANT", "Vivek Jagannath Raste", "RAJU LANSING PAWARA", "Krishna Kumar swain", "Sunil kumar singh", "Shrihari Naik", "Pradip Anant Pardhi", "A K Jain", "Ram kumar", "Gazi abdul hannan", "Anmol", "Anmol", "Anmol", "Dagdu Bodkhe", "Hemant", "Sahabuddin Ali", "Suresh Gothwal", "Saroj", "Yugmpatel", "Rakesh Tiwari", "Rahul Singh Rao", "Falguniben mahendrabhai patel", "Falguniben mahendrabhai patel", "Subhash Saini", "Pranesh Pradeep Pardhi", "rajnath", "Amrita Ahari", "Karamshi Desai", "Subham", "Himanshu", "sarif rajesh", "Priyes kumar", "PRATAP BHAGAT", "AJAY SINGH", "Mishti Mourya", "PRIYANKA ANAND", "Pakaj kumar", "Piyush Banjara", "Puja devi", "RAMA RANI", "MD OBAIDUR RAHAMAN", "MAHAVIR ANAND", "Chhotu pal", "JANHVI ANAND", "Kamlesh Kumar", "Ramniwas", "Chinu", "Satender kumar", "PRIYANSH ANAND", "Sarvan Kumar", "Shitalananad", "Shankari Gain", "Nilesh", "Kanchan VAIRAGADE", "Vishu vairagade", "Nijwra boro", "Ashwini Dattatray Bagal", "Rajesh Kumar", "Rajesh Kumar", "Inna Iqbal", "Rinku kumar meena", "Nitu Thapa", "Lotus", "Harshal Anantrao Dharashivkar", "Lochan ram sahu", "MONTY", "Ankush Pagade", "Rahul Chaursiya", "Sandeep", "Pankaj Vaidya", "Kamlesh Kumar mishra", "Ajay Padole", "Ashish Kumar mishra", "Dilip Mohanty", "Mohammed Shahab Uddin", "Alimkhan", "Anay Labhe", "Dipak Deshpande", "Sandeep", "Parag Labhe", "Akhlaque Ahmed Shaikh", "Zaheer Alam", "Govind Ram", "Khandelwal  s", "Ansh shiv", "Sandeep Kumar", "Grace khojol", "Arvind Gupta", "Rajesh Bharti", "MANISH KUMAR SINGH", "Mohd Mush fique", "SANTOSH GUPTA", "Jaykumar Baghel", "Swatantra Sharma", "Savi", "Swatantra Sharma", "Sukhram sahu", "Akash Samal", "Manisha Samal", "Yash singh", "Ajaz Sheikh", "Devyansh khadse", "Lucky", "Omkar Sahu", "Laybha Bora", "Ganesh K", "Ashok Mirekhor", "Vinod devi", "Inna", "Balu Ramraoji Gawande", "Sudhir shinde", "Manish Bhinde", "Amol Pramodrao Oholkar", "Rajendra sharma", "Chinmay Rathod", "Ganesh kajari", "Chinta Rajesh", "Rakesh yadav", "Narsingh Bharti", "Vijay Kumar Samal", "BASUDEB GAIN", "Pradip  Anant Pardhi", "JEETRAM JAT", "Dusmanta Kar", "SHABREENA", "PRAFULLA KUMAR MOHANTY", "JAMAL HOQUE", "Ashok Kumar Verma", "Vijay Jankar", "SHABREENA", "Geeta Salunkhe", "Raction Fernandes", "Sudesh Bhuran", "Ishwar Chandra Prasad", "Rajnandan Kumar", "Kanchan kumari", "Krisspun", "Ashok Lokhande", "Vishwas Shidi Divilkar", "Riya jhalani", "Deepak kumar", "Kavya", "Yogesh meena", "Chandrakant Dhotre", "Yogendra Yadav", "Shailesh Ambare", "Raction", "Sudhir kumar paswan", "Rajesh Bagul", "Ritesh Pramod Salunkhe", "Kishor b hile", "Liladhar keshav zope", "Subhan allah", "Ishwar lal", "Yashavant kumar Yadav", "mahamad shaikh", "Kalpesh Gaonkar", "uttam kumar dhruw", "Bhagirath", "Bhagirath", "Bhagirath", "Harisingh mali", "MD AFTAB", "Deepak kumar bhuarya", "Girdharbhai Padaya", "Harmender Sharma", "Ruchika", "INDRA", "Sahil", "kamlesh wairagade", "Manoj Chauhan", "Kassa Kashinath", "Firoz Bagwan", "Nandini khadse", "Mohan", "Varalakshmi", "Satish Janyaram", "Vijendra Kumar Meena", "Dipak Rajaram Shirke", "Dishant Nyaykhor", "Raja Pal", "Tannushree Hansda", "UMESH SARVGOD", "Kiran Pandurang Gorivale", "mahesh kumbhar", "Dave", "Rajesh Shantaram kasekar", "Ashish rana", "Fetama khatun", "Vishal Dattatray Dhobale", "Vinay kumar chauhan", "Yogendra yadav", "Tulsi", "Shubham yadav", "HARDEV PARMAR", "Nakul singh", "Lakhan", "Yogendra", "Dharmendra Singh", "Jignaben trivedi", "kamala prasad kushwaha", "Satyanarayan", "NAVEEN NEGI", "DayaramYadav", "Harindra", "Devendra Singh", "Abhay kumar patra", "Mamata", "Bharati Puzari", "CRYPTO INDUSTRIES", "MAYANK RAJ SHARMA", "Evelyn Flores", "SKS B", "SKS A", "Jageshwari Rana", "Amit bhaiya", "HUNGRY BOY", "Gurcharan Singh", "Sunita Devi", "Kalpesh Gaonkar", "Gaurav dubey", "Jayesh Ratilal Gosrani", "Lucky", "Dharmendra kumar dubey", "Sudhir Kumar Jaiswal", "KEYUR", "ISHA", "sandeval singh", "Kanhaiya Lal", "Dinesh Parsad", "Kuldeep singh", "Jasbir Tomar", "Jasbir singh tomar", "Devkishaan", "Prasanta", "SHARWAN SINGH", "Rajesh", "SADDAM HOSSAIN", "Raakesh Vaishnav", "laxman rajesh nishad", "Dharmendra Kumar", "MD YOUSUF ALI", "SUYEL SK", "Kaju Saini", "Elijah", "Maksoodan Chaturvedi", "Hariom", "Banti thakur", "Kavita bangale", "Ganesh kavre", "SAMRAAT", "Sona Nishad", "Arshed mehmood", "Ajneesh Singh Rana", "Dhirajbhai laljibhai chanchiya", "Pitambar rajak", "GOVIND SINGH", "Nelson  Lobo", "Dipak Dewangan", "NOORHASAN Ali", "Yogesh Dhingra", "Arjun Dasharth sonawane", "umashankar sahu", "Amit Singh Rana", "Sangeeta Himmatlala mansatar", "Ramjan Ali", "Gopal Patidar", "Gopal Patidar", "Devendra Pal", "Kapil Vairagade", "Kapil Vairagade", "NASIR HUSSAIN MALIK", "S khandelwal", "chand", "Rojikulislam", "Chand", "Rachana Pravin Jadhav", "Abhi yadav", "Chhavi", "Amol Meshram", "Mukesh sahani", "naginbhai", "Raju", "Lalbahadur", "NITESH PATEL", "Abhishek", "NITIN CHANDRE", "Kamlesh kumar Saini", "Jayprakash Parab", "Rajiv Ranjan Yadav", "VIVEK GOKHALE", "Meerhasan ansari", "PRASAD THANGE", "Gulab verma", "PRASAD D", "LAXMI SAINI", "Gulab Varma", "Sushil Kolhe", "PRIYANKA", "Panalal kumar", "Sumit Kumar", "BISWAMOHINI NAYAK", "Chhuttan Lal Saini", "Vishnu Kumar", "Vijay Rawat", "Gopal", "Kavita kumari", "Tameshwar sahu", "Hans Raj Das", "Meraj Ali", "Debjit Singha", "RIYAZUDDIN ANSARI", "Satrudhan Bharti", "S k patel", "Tara chand", "Piyushbhai", "Bhagwati lal Dabi", "Navrtan saini", "Chandrashekhar", "SMITA KUMARI MANDAL", "Rakesh Saini", "KAILASH KUMAR NISHAD", "Rakesh Saini", "Ranjit", "Rakesh Saini", "Rakesh Saini", "Rakesh Saini", "Rakesh Saini", "Rakesh Saini", "Rakesh Saini", "Rakesh saini", "Rakesh saini", "Robin Singh", "Rakesh kumar", "Parm kumar", "Rajnandan Kumar", "Manoj sen", "Pyarelalyadav", "Devesh singh", "Pyare lal yadav", "karan singh rajpurohit", "Shiv kumar", "Sangita Verma", "AKHAND PRATAP SINGH", "Imran Molla", "Bablu sani", "Imran Molla", "HAPPY", "Archit", "AAFA NETWORK", "OM SAI RAM", "N KUMAR Bandewar", "Rajal rajpurohit", "Sonauram dhurwe", "Bhimraj nirala", "Bhimraj nirala", "Darshan", "Akbari bhavikaben", "Anand Singh", "Kanchan Devi", "Kirti Nath jha", "YEAKUB SK", "Mahendra Deshmukh", "Mahesh kumar", "Chandani kumari", "Awadhesh prasad Yadav", "Kalyan raikwar", "Mukesh Kumar", "Vijay singh", "Aman Singh", "Aman Singh", "Monu Sharma", "Motiram Bhatra", "MD ISMAIL SEKH", "Munna Kumar", "Rinku parsad", "Harendra parsad", "Md Hasan Akter", "Krishna Kumari", "Bappa ghosh", "Ishaiya", "KUBER YADAV", "SAVITA Devi", "RAJ KUMAR PAL", "Manoj kumar panigrahi", "Zahidali Dalvi", "Liladhar Zope", "SURENDRA CHOWDHARY", "Mithun Kumar Shastri", "Chandrayeen", "Satish kumar mehta", "Kishor Bhiva Sawant", "Chandrayeen", "Nirmal kumar Patel", "Kishor Sawant", "ZAHID KHAN", "Jyoti Singh", "Pushpa", "Anil", "Poonam Rani", "Kedar verma", "Bharat kaluram chatase", "Ajeet Pal", "Anil yadav", "Laldhar Prasad", "Brahma Nand", "Arjun Dasharth sonawane", "Dhara sing", "Dara sing", "Awdheshwari", "Amrendra Kumar", "Amol", "NIRANJAN SAHU", "suraj bihar", "Anit Meshram", "HIRALAL NIAL", "Ranit Paul", "NIRANJAN BEHERA", "Md juned", "OMENDRA SINGH", "Raj kishor", "Sushil Gupta", "Ravi nagar", "Sushil Gupta", "manish nishad", "Raj verma", "Rinku nagar", "KISHORKUMAR MANGALBHAI PATEL", "VIMLESH KUMAR", "Namit kumar ray", "Bibin varghese", "Sheikh Abdul wasim", "Karan Kumbhar", "Naveena Devi", "Ashutosh Mishra", "Pramod Kumar", "Bhupinder", "Morena Evans", "Anushri jain", "Rama", "Jai shree", "Komal soni", "Suraj soni", "Aditya", "Aditya", "Aditya", "ANS NISHAD", "Aditya", "Ravi Kumar Kesarwani", "Chander Rekha Thakur", "KESHAB BEHERA", "Piyushbhai", "Raj Narayan singh", "Bharat Singh", "Vivek kumar singh", "URMILA", "Arun Dutta", "Rupal jain", "PRABHAT KUMAR", "GEETA NISHAD", "BANITA NAYAK", "Amit Kumar Jain", "Amit Kumar Jain", "Gokul singh paraste", "Amit Patel", "Bisikeshan Lahanal", "Trisha vermah", "Wasim hashmi", "Atulkumar", "Vinod kumar", "Sachindra Shetty", "Pintu Singh", "Hari Sutradhar", "BISAHU SINGH MARKO", "Ritik", "Augustine Ossai", "Rishabh Kumar", "Aas Mohammad", "GL VERMA", "Aas Mohammad", "Aas Mohammad", "Aas Mohammad", "Aas Mohammad", "Ramesh Maida", "Manoj Kumar Gupta", "Ramesh maida", "Arvind Kumar Rao", "Ramesh maida", "Rameshmaida", "Bobili Damburu", "Ramesh Maida", "SANAT KUMAR SAHU", "Ramesh Maida", "Ramesh Maida", "AMIT KUMAR", "RAMA NISHAD", "Mohd Asif", "Rakesh Vaishnav", "Dinesh Kumar", "Pramod sahu", "Mukesh", "Aman murmu", "Deepak", "Mukesh Kumar", "Roshan Kumar", "Mohammad Imran Khan", "Maheshwari", "Abhishek Kushawaha", "Madesh G", "Awadhesh Jha", "Anil Kumar", "Nevil", "Akshay Kumar Rav", "Shivam paswan", "Brijesh", "Rajesh kumar Sahu", "MANOJ KUMAR JHA", "Chunni Yadav", "UTTAM PATIL", "GANESH MASTUD", "Asha Patel", "Am singh rathore", "Babita Sharma", "Narsingh chauhan", "Manas Kumar Das", "Madesh G", "Madesh g", "Madesh G", "Bachan sahu", "RajKumar", "MACHA MOG", "Khushil pnj", "Sadik", "Ramlakhan yadav", "Prabhat Deka", "Bina Das", "Rina Das", "SEMRUL ISLAM", "Sohan lal", "Sabita Das", "Kabita Patowary", "Jay mata di", "Lucky sahani", "Bandita Patowary", "Vrijesh Sahani", "Rohan Das", "Jimly Das", "Akanksha Mund", "Omkar sahu", "Nujrul Ali", "Maksoodan Chaturvedi", "Usha yadav", "Bhajo ram ratre", "Tejbhan saket", "VASUDEVAN SIR", "Braham dutt", "Pratap kumar mandal", "BHAVESH PATEL", "Anita Dhruw", "Tirupathi Aithu", "ch suhani", "Sarang Chendke", "Raction Fernandes", "Jitankan Paul", "Uttam Das", "Lalit kumar kumawat", "Ashish Tripathi", "RABI MODAK", "Naresh kumar sahu", "Durga Prasad Tandiya", "Farhana", "Sonu", "Buddhi prakash nagar", "Shankar lal dewangan", "Shankar lal devangen", "Shankar lal dewangan", "Shankar lal devangen", "Shankar lal dewangan", "Shashi Kant Srivastava", "Shankar lal devangen", "Yogeshkumar", "Bhavika akbari", "Meena kumari", "Ahmad jamal", "Durgu bai", "Battu Sambasivarao", "Tajamul Hussain l", "Sanjeev MLM", "Dinesh Hirekar", "Raj verma", "Garima", "Sadhan Dey", "RADHA RANI", "Gopal", "Biplab Shil", "Pappu yadav", "Tikam Vaishnav", "Kundan Choudhary", "VINOD KUMAR SAINI", "Jeevan singh", "Abdul Razak", "Ranjit Kumar Jha", "Apasana Khatun", "Rekha Devi", "Sohadra bai Thakur", "Md Yakub Ali", "Reeta Devi", "Bablu Yadav", "Rinku Devi", "Satyendra Sharm", "Niraj Kumar", "Bhawesh Kumar Das", "Alkesh v Dave bharet", "Neeshu", "Balram Verma", "Raction Fernandes", "Balram Verma", "MD NAZISH SHAMIM", "Kiran", "Balram Verma", "Kavita", "Vimal Kumar Gupta", "Balram Verma", "Akki", "Mahesh Daulat Ayare", "Monu", "Rajesh", "Kanta kawar", "DImple", "Nelson sarkar", "Sanjay singh", "Dhanesh Arya", "Shaikh akbar", "Priyanka Raut", "RAVINDRA ANAVKAR", "Nayanjyoti Bezbaruah", "MD Jahangir", "RAVINDRA MAHAMUNI", "Dhirendra Kumar Thakur", "Divakar", "SUSANTA KUMAR SAHOO", "manisha dhakar", "Muhammad Rehan", "Pankaj Warghat", "Rajesh Kumar", "Ashok Bagaria", "Shiroman kaurav", "Anku BMW", "AKSHAYA KUMAR ROUT", "Raju Dayal", "P khant", "UDAY CHAND", "Sumitra Vishnu Vasava", "Tochi Tochi", "Abushad Ahamad", "Pakaj kumar", "SAYBAL SHOME", "Santosh Singh", "Arjun", "Aradhya", "Anita verma", "Okeke Jacinta", "Okeke Chinecherem", "Suresh Gothwal", "Chukwuemeka Emmanuel Nwodo", "EMMANUEL KELECHI", "EMMANUEL KELECHI", "Riyasat Ali", "Gulfishan Anjum", "AKSHAYA KUMAR ROUT", "HARDIK KAPOOR", "Maya Markam", "Pramod Ramchandra Salunkhe", "Ujala rani", "Oseni Rasheed", "Ujala Rani", "Narayan Bhai Gandhi", "GKAN MLM", "Soni kumari", "AmiLal Janghel", "AmiLal Janghel", "PRANAB KUMAR DUTTA", "Yogesh Kumar", "Mohammad Shamshad", "Mintesh Ram Meena", "AKSHAYA KUMAR ROUT", "Anchal Kumari", "Sunita Bathina", "Jitendra Kumar Das", "Ranjana Jha", "Mukesh Kumar", "Vinay Kumar Jha", "Anurag Saini", "Dipak Phukan", "Dipesh", "Karima Khatun", "Mahesh Reddy", "Keshav", "Prabhash kumar Pravakar", "Kamlesh sahani", "Rajesh Patel", "Vishnu Swami", "Bhanesh Nagar", "Buddhi prakash nagar", "Buddhi prakash nagar", "Shekhar kushwah", "Jitendra Kumar Maurya", "Kabita Pradhan", "Yaduveer kaurav", "Akramullah Ansari", "Buddhi prakash nagar", "Buddhi prakash nagar", "Mamta", "Bhanesh Nagar", "Niloy Biswas", "Niloy Biswas", "Singh", "NAGNATH TRYMBAK DHAVALE", "Ruchi p", "Jitendra c patel", "Gopi", "hemant nagar", "Sita singh", "Yogesh Kumar Gautam", "Mahipat Kumar Gupta", "Balwant Kumar", "Sabir Ali", "Rajesh kumar meena", "Sunil Thakur", "Yogini Yogesh Dudhasagare", "Vinay", "Nancy verma", "Sarika verma", "Naresh Verma", "Sabir", "Mohan lal", "Subhash Chand Rapta", "Ravindra", "Akshit Suman", "Afzal Rehman", "Umashankar Vaishnav", "Basan kumar sahu", "Ajay", "Rupesh jadhav", "Pratibha Bandkar", "Kabir Shaikh", "Hitendra", "Jitendra Gupta", "Bishram Lomga", "Shubhangi S Warghat", "PRK A", "PRK", "Bishram Lomga", "Amit Pal", "Monti kumar", "Tanzeem", "Kamlesh Prasad rathour", "Vijaykatariya", "Shamim Ahmad", "Manju", "Manju", "Manju", "minal kanadia", "Manju", "Manju", "Manju", "Aditya", "Aditya", "Baljeet kumar", "Aditya", "Puran ram sahu", "Aditya", "Chotu das graiya", "Parmod ram", "Bhanesh Nagar", "Savitri devi", "Balkrishna Damodhar Rampurkar", "Sanni kumar", "Ram", "Rajan kumar", "Sulekha devi", "Ram", "Ram", "Ram", "Areena Pardeshi", "Ram", "Gunjan kumar", "Raju Ram", "Rahul kumar", "Manish kumar", "Nitish kumar", "Dhananjai kumar bharti", "Munna ram", "Karan kumar", "Siva kumar", "Rajeev kali", "Suraj kumar", "Motiram kumar", "Muhammad Waseem", "Sumit kumar", "Golu kumar", "Parmit kumar", "Aditya kumar mishra", "Anku raj", "GANESH MAYEKAR", "HAPPY", "GANESH NAIK", "Gopal Palav", "Ashok Kumar", "Jitendra", "Sanjay kumar challan", "keshav", "SANDEEP B", "Jitendra kumar", "Jitendra kumar", "Jitendar kumar", "Dilesh Lohra", "pawan bhargav", "RAMESH GUJAR", "Rahas Bihari Mahant", "Mamta", "Parvind kumar sant", "Keshav sahu", "Deepak Kumar", "ASHISH SAHU", "Kalyan Singh", "Akul", "Vidyasagar Srivastava", "Pushpendra Rajput", "Rita Rani", "Sanatan Murmu", "SAMADHAN ANKUSH GUJALE", "Pushpendra Rajput", "Deepak Pradhan", "Shyam Sharma", "PRINCE PAUL", "Ramchandra Taral", "swdeshiminimall", "Rakesh Kumar", "Shyamsundar awasthi", "RAJENDRA CHAURASIA", "Jetharam jakhar", "Sanjaybhai pandav", "Balram", "ANIL KUMAR SINGH", "Balram", "Mehta", "Feroza Shaheen", "Chandan Singh", "Yagya", "K arun", "Deepak Deshlahre", "Rizwana", "MAHESH KUMAR", "ARVIND  BARAI", "Sunadei bhatra", "Sadasiba pujari", "Sunita", "SARVESH SHARMA", "Vipin kumar sisaudiya", "Sanjana Jain", "lokesh NAGAR", "MUKESH KUMAR SAINI", "SUJATANJALI JOSHI", "Rahul shingade", "UPASANA MUND", "Vikram singh", "Sunita Chauhan", "Bindeshwar Mahto", "Nagamohan", "sanjay chauhan", "Ajay Kumar Rai", "Laxman Deep", "Kamlesh sahani", "pankaj narayan houkadhara", "Satyam", "Anilkumar", "Asha vl V", "D k Singh", "Anilkumar", "Sonu", "Amit Chand Sonkar", "priyanka", "Umesh Chandra bind", "Sudarshanjaiswal", "Raja Ram", "Badal sahani", "Sumit Kumar", "Vijay Malpani", "Anil Rajoriya", "MAHARAJ SINGH", "Rulesh R Patil", "RUKMANI DEVI MEENA", "Parween", "Mohd monis farooqui", "Ashutosh kumar kandu", "Akhi", "Roopa Ram", "Nisar Ahmed", "MD RIZWAN ALAM", "Tanmay Biswas", "Faizan", "Raju", "Ram", "HARINDER KUMAR", "Biswajit Debnath", "Sunil Kumar Varma", "Tirupati", "Kalpeshkumar Radadiya", "Lokesh kumar saini", "Shitaljit Laishram", "Sunil kumar", "Bhagwnata kumari", "HEMANT NAGLE", "Prabhaker", "Swamy", "Hemant kumar", "Pankaj kumar", "Kajod saini", "Annu Anand", "Pintu harijan", "Deepak Sharma", "ANJI GATTU", "Dhanjee Singh", "BOSS", "Rajesh Kumar", "Pooja", "Rajendra Pandurang Shigvan", "Mukesh Kumar", "Ramakant Kosandal", "Jyoti", "Ramakant Kosandal", "Ganesh Munda", "DEEPAK DHOLE", "RABI MODAK", "Krishna Singh", "Faheem Amjad", "Bhure chaudhary", "Abhoy Narjinary", "ANURADHA SAHANI", "Swapnil Arjun Rane", "HEMLATA", "Rupesh palkar", "Kiran", "Sonali Yadav", "INDIRA", "Sonali Yadav", "Abhishek dadhich", "Shantilal Bhaskar Sathe", "Mahesh nishad", "Mayadhar Sahoo", "Santosh Yadav", "Sachin jangid", "Raghuvendra Singh", "Padam Negi", "Raghuvendra Singh", "Raghuvendra Singh", "Balram", "Raghuvendra Singh", "Tinku Das", "avinash", "Dinesh Yadav", "R patel", "Abhash Kumar", "Tiger k", "CRYPTO COMMUNITY USDT", "Amit kumar", "ANIL KUMAR", "Mansarovar Bhuarya", "Sagar saikia", "Biswanath Hansdah", "Naresh kumar sahu", "Sitaram", "Radheshyam", "Nisha", "Parveen Kumar", "Jaylal nagar", "Sourabh Phadke", "Vishnu R Vasava", "ALI AKBAR", "BEHULA BWUA", "Balram Verma", "SUMAYA KHATUN", "SURMIN KHATUN", "Naresh kumar sahu", "SANIYA KHATUN", "WONIL ISLAM", "ANISA KHATUN", "NILAS ISLAM", "Kashish Singh", "Chirag Nandan", "Rashmi Singh", "Rulesh R Patil", "Jibon Sarkar", "Vijendra Sharma", "Vijendra Sharma", "Vijay  khandagale", "Satish Malviya", "Rajesh kumar", "Sureswari Meher", "Aisha", "Arayan kumar", "Tusarkanta Meher", "Bhavesh Korsa", "Aaryan kumar", "Raju kumar", "Manmohan Singh Sosta", "Kabita Rana", "Sanjeev Kumar Singh", "Kailash rao", "Devksha", "DEVENDRA KUMAR TOMAR", "Dusmanti Gahir", "Pradeep malav", "KAVITA", "Bhupendra pal Singh", "Sagar Shinde", "Ogunmoroti Tosin", "Manoj", "Rajib kumar A", "Gangaram Saini", "santosh sarika", "Jagdish kumar", "Muhammad Khalid Khan", "Asmat Ali", "Dr vishvash", "Km Rinku", "Govinda Kumar Rao", "Bheekhchand Rana", "Umesh Chandra bind", "Riyajuddin Shaikh", "PARMESHWAR PRASAD SAHU", "MOHAMMAD HASEEB", "Umashankar Vaishnav", "Umashankar Vaishnav", "Umashankar Vaishnav", "JASHODA roat", "MINTU KUMAR", "Pravin Janardan Jadhav", "HARI", "Chetan Singh", "MUKUL KAPOOR", "Lukesh Kumar Kutare", "Ramrao Nagnath Dhawle", "Sanjay Kumar kuldip", "Wasim Ahmed", "Ajay kumar jagat", "Phuman", "Opeyemi", "Vishnu R Vasava", "Bashir deraiya abdulbhai", "Harishchandra", "Sandeep Parmar", "Sandeep Parmar", "Pandurang  Vhalam", "Rahul Nagar", "B Murali Krishna", "Vijayluxmi", "GOKULA RANA", "Dinesh Dawar", "MAHESH JADHAV", "SINGH", "VBC", "HareshBhai variya", "Lalji", "Singh", "Muthukumar", "Robiul Islam", "Abass Raheem", "RAMA ANIL JADHAV", "Sanjay Hanumant Choraghe", "SBLMPL", "Keshab Meher", "Mahendra rathore", "Gitimoni gogoi chetia", "Shivam Dattatray pande", "Crypto expert", "Anil", "Anil Kumar Rathor", "LALSINGH BUNDELA", "Govind babulal suthar", "Andeep Buddh", "Hanumant Pawar", "Ishwar b meena", "Mayur", "Susant Kumar", "Kanhaiya lal", "Vaishnavi singh", "Krishna", "M K PANDIT", "RENUKA PALATASINGH", "Anwar Qureshi", "Rakib sk", "Amandeep Singh", "Raju Haldar", "Priya Lath", "Priya Lath", "Gabriel boluwatife", "MOFOGOFOLUWA DOMINION", "Samuel Adebayo", "Rajendra prasad Kharadi", "Jyoti Yadav", "Mukesh kumar Singh", "AJAO AYOBAMI ADEOLU", "Rotan Singh", "Vakil Khan", "Jitendra Kumar barnwal", "AJAO GBENGA BABATUNDE", "Nalanda Warghat", "HEMU BOSS", "Devksa", "Sujit Saw", "Poonam Tiwari", "Chetna", "Narendra Kumar soni", "PAVANPUTRA", "K Ajay", "SANTOSH KUMAR DAS A", "Karan sharma", "Ekramul sekh", "Yogesh kumar", "Laxmena devi", "Shyam bihari Agraharai", "PARAMESWAR JENA", "Bharat kumar sharma", "Kamal", "Ganesh Naik", "KAIBALYA DAS", "Dilipkumar Mandal", "Anastasia Charan Pradhan", "MIR ANSAR ALI", "Babulal Patel", "Dharm Raj Jat", "AVDHESH KUMAR", "Vinod Sharma", "ARUN KUMAR", "PHULMANI LAKRA", "B K Thakur", "pooja kumari", "inder singh", "Baliram Nikhate", "Benadi Munda", "SACHIN JANGME", "Arjun Bheel", "Dineshwari Bhuarya", "Arjun Prasad", "Girijaprasad Mahanty", "ROCKX", "ADELAJA ADESANYA", "CRYPTO COMMUNITY WORLD", "SANTOSH KUMAR DAS", "Umashankar Vaishnav", "Laxman yadav", "YASH Navale", "Mahendra yadav", "Veenesh", "Munnalal Chaudhari", "Ayoub shah", "Dinesh lodha", "Aslam ali", "Shree swami samarth", "RAMESH SAI PAINKRA", "Hari Shanker", "Sandeep Kumar", "Anu kumari", "Supiya devi", "Anand kumar", "Mantu Kumar", "Himansu khatua", "TARACHAND", "sanjeev kumar", "Riya devi", "JACKY TENYSON", "Balwant Kumar", "Saw Alphonse", "Koshal Kumar Meher", "Badar Uddin Ali Ahmad", "Raghunath", "Chetna Prajapat", "Veer Bahadur", "Dheeraj khare", "Pritam", "Devsk", "Sanjay Kumar yadav", "Kamlesh Makode", "RAGHUNATH PRASAD", "Sundar Palkar", "Jogandra", "Rajesh Kumar", "Devks", "Narayan Lal purbiya", "Madhulika Rajpurohit", "Harshita rajpurohit", "ram sagar", "Sunil Rathod", "Shatrughan kumar", "Devk", "Jitu", "Jitendra Kumar Behera", "Rahul kumar", "Udham Singh Rana", "Rajdev kumar", "Pinky kumari", "Mohan Kumar", "Suman devi", "Dasari ramesh", "C D Raut", "Pratibha Jain", "Rakesh Kumar", "httpscryptocommunityliveregisterref", "Ch Bhimaraju", "Adeyemo Olufemi Adetayo", "Augustina Anashi Ossai", "UPENDRA KUMAR GUPTA", "Sunil Yadav", "TARANA YEASMIN", "Papu kumar", "Rajesh kumar", "Dilip kumar", "Upendra Yadav", "Rural Charan Routray", "Niraj Kumar", "Rupa kumari", "Alok kumar", "Rajkumar parsad", "Muna kumar", "David head", "Gaurav Kumar sonkar", "Ajaysharma", "Gaurav Kumar sonkar", "Ajay sharma", "Shrabani Dey", "Oluwalade Mary Tosin", "Rebecca Opeyemi", "Suraj", "Pushpendra Kumar", "samuel Dairo", "Abass Raheem", "ADEWUMI OWOMOYELA", "Kishor Gulabrao Jadhav", "DHAKATE VISHAL", "Kishor Gulabrao Jadhav", "Naresh Kumar", "Ramesh kumar", "Amit Kumar", "Deepak kumar", "Riya Kumari", "FATOYINBO SIMILOLUWA ADEOLA", "rahul kumar", "Bechan parsad", "Y S Peshivadia", "FATOYINBO BAMIDELE TUNJI", "Ajay Gupta", "Vitthal Dnyandeo Kahandal", "MITHU ROY", "MITHU ROY", "Mohammed Fiyazudeen", "Anas Sir", "Sampurna Mohapatra", "NaveeN GhujtA", "Divya santosh jadhav", "Dharmendra Kumar Singh", "Mesh", "MD Gufran", "Palak yadav", "Farid Shaikh", "MITHU ROY", "Bhavishya", "AJAO REBECCA OLUBUKOLA", "Ankit", "Kamal Anand", "Poonam Yadav", "Abhinay Kumar Mishra", "Jay Kumar Singh", "Ashok", "YOGENDRA PANDIT", "Bhanwarlal", "Janardan Prasad", "Bheru bheel", "RAM KHILADI SHARMA", "Virendra Yadav", "Gopal rathore", "Purshottam Sharma", "Saket Kaurav", "Tirthram dabi", "Subhash Chandra Shukla", "Sanjay Kumar", "Pardeshi", "Annuji", "Parveen Kumar", "Mukesh makavana", "Devkishan", "Archit Kumar Srivastava", "Anay Kumar Srivastava", "Shikha Srivastava", "Rahul Kumar Srivastava", "Saroj Srivastava", "ADARSH SETH", "Nitu Seth", "Renu Kumari", "HAPPY", "Ramesh kumar", "puja devi", "Harendra Kumar", "Puran kashyap", "Niraj kumar", "Surendra kumar", "Pankaj patel", "RamPoojan Verma", "Diamond  sir", "Bharat", "SABIR ALI SHAH", "Bhonu Singh", "RAM GULAM", "Pradip ghorai", "Manish Kumar Navik", "Nagen Sawtal", "PARSHURAM PANDEY", "Ayush Kumar", "Parshuram Pandey", "Daxa meghpara", "Anil Kumar yadav", "Gurpreet Singh", "Bhupendra Yadav", "Indrajit Ram", "Sanjay parsad", "Pakaj kumar", "Suresh kumar", "parwati devi", "Manish kumar", "CHHOTE LAL SETH", "Pradeep Kumar", "Rakesh kumar", "Rupa kumari", "Divya kumari", "Suresh Gothwal", "Guriya kumari", "Bimal Shil", "Puja devi", "Ashish kumar", "RAM SAMUJH", "Lokpal singh", "BABLU KUMAR", "Liladhar Zope", "PRAHLAD KASHYAP", "Rahul Nagar", "vartika tripathi", "Rambharosh Lodha", "Gohilji", "Mncedisi Simelane", "Mncedisi Simelane", "Sheeraz", "Shivanand", "Asif Ali Mirani", "Darag singh", "Sudhanshu", "Veta", "Singham", "Jantaraja", "Saheb", "Sir", "Sandeep kumar Chaudhary", "Suman kumar", "Raj", "Bhawana pandey", "Kalsoom Begum", "Bhawana pandey", "Ashok Bhikaji Anerao", "Ajay Chowdhary", "Javid Iqbal", "MANISH SADASHIV PANCHAL", "Neeraj Kumar", "Alyas Ahmed", "mahesh", "Manisha", "Yogendra", "Kailash Dhayal", "KMM", "Kailash Choudhary", "paramr", "Mohit Rajput", "Ashok  Bhikaji Anerao", "Varun yadav", "Ateeq Ahmad", "Ramu Vishwakarma Vishwakarma", "Bhalodiya Nayan", "Gagan Sonkar", "Renuk Gupta", "Mukesh Saw", "Sanjay Kumar", "Bipul khaund", "Annu", "Iqbal kaur", "Mohit Rajput", "SANJAY SHARMA", "Manish", "Ashishkumar", "Ashish kumar", "King", "Deva", "Manisha", "Sanjay Gaikwad", "Nidhi", "Hitesh", "INDRA KUMAR DUGGA", "Ghansyam chauhan", "Rajib kumar", "Reania", "Devideen raikwar", "Rajib kumar pandey", "Princess", "Jyotish kumar", "Om sharma", "Lalaram Prajapat", "Suneel kumar", "SUPERMAN INDIA", "Om Prakash Shaw", "GANGA RAM SHAYTONDEY", "Surendra kumar maurya", "Pramod kumar vishwakarma", "Mamta Devi", "Md Sarif Alam", "Suvash Kumar", "Dinesh Pandey", "Happy  Shukla", "Pankaj Kumar Das", "Dilip Kumar", "SANJAY KUMAR", "Rajendra Sharma", "Purshottam Sharma", "VASUDEVA P MOOLYA", "Sima Kumari", "Sakshi Kumari", "Dipesh pottar", "Babita Devi", "Mujahid ali", "Plover waza", "RUPRATAN SINGH TANWAR", "Pramod Das", "Prashant Choudhary", "AKHTAR ALI", "Purshottam Sharma", "Purshottam Sharma", "Garesh Gupta", "Omkar", "Khushbu Kumari", "Maharaja", "Atul kumar gond", "Asha", "Purshottam Sharma", "pashaaslam", "V T", "Rajendra Singh Rao", "Kamlesh Kumar mishra", "Sona raj", "Jagbahadur yadav", "Ajay kumar dheeman", "DERAIYA BASHIR ABDULBHAI", "Balram Ji Ji", "Nazim ali", "Narayan Lal purbiya", "Kishan jat", "HASNAIN JAHANGIR", "Om prakash shahu", "Suresh Gothwal", "VIJAY GHODKE", "Fanan Sir", "Ajaya kumar Gahir", "Padmini devi", "raj prajapati", "Imdadul Hussain", "Sanjay Warghat", "Mlm", "Rajendra kumar saxena", "Saroj", "Ramjeet Yadav", "Vanarajan", "Manit Arora", "Krushna Samal", "RAJENDRA KUMAR JENA", "Vijander Kakkar", "Ankush Bansal", "SONAL CHAKLASIYA", "NILESH PADALIA", "JIGNASHA PADALIA", "Swalemohamad Abdulbari Bagwan", "Harikesh Kumar", "Harikesh Kumar", "Indrajit Barman", "Gohil V S", "Kamlesh yadav", "Tushar Nikam", "Maksudan Parsad", "Kavita devi", "Ram", "KMPATEL", "KHPATEL", "shaikh tanzeer", "HKPATEL", "Chandravadan Panchal", "Afzal ahmad", "Sujit Kumar Singh", "PUSHPENDRA SINGH", "Arun Kumar Karn", "Bibhisan Nag", "Satyam", "Robina", "Prachi", "Kapil", "khubiram Prajapati", "Suresh Yadav", "Shivesh Singh", "Gangadeen Nishad", "Amit", "Chandra kesh", "Mahendra partap verma", "Kamlesh Devi", "Madhu Pandey", "SATISH", "Shaantkumar Belam", "Ram Kumar", "PRINCE KUMAR", "Shanu", "PRADEEP KUMAR JAISWAL", "Ramniwaj", "Vandana Singh", "Rangel Fernandes", "Rangel Fernandes", "Anil kumar Singh", "Narayan Lal purbiya", "Rajendra Thapa", "Sushil shukla", "Narayan Lal purbiya", "VIJAY KUMAR P", "VIJAY Kumar", "anjali p", "Ramesh Kumar yadav", "Akul", "Simon Njoroge", "Mahendra partap verma", "Krishna kumar singh", "Vinod", "Akul", "Akul", "ARUN KUMAR SETHI", "Jogendra kumar", "Gnash Yadav", "Crypto lover", "anwar syed", "Sujit Kumar Das", "Gopal Patidar", "Wahedul", "Gopal Patidar", "Sumon sk", "Sabina bibi", "Syed anwar", "Dillip", "DINESH S HALDANKAR", "Ansari", "ANIK KUMAR", "GOBINDA DAS", "Kamal jit", "Raju", "Raju", "Kamaljeet kaur", "Yuglanand kushwaha", "Vaibhav sharma", "Vaibhav sharma", "Sukhdev singh", "Vaibhav Sharma", "DAULAT RAM", "Manohar", "Satyanarayan pal", "Md Nazrul islam", "Ilesh Patel", "PRANTSINI BARIK", "Gnash Yadav", "Gnash Yadav", "Gnash Yadav", "Monty", "Evelny Shavi", "Sonu Patel", "SIRAJ MIAH", "SIRAJ MIAH", "Naman Naman Choudhary", "RAM SHARAN YADAV", "Aynal hoque", "Raghu Chauhan", "Liladhar Zope", "Sitaram Yadav  Basti", "Mukesh bhai kalsariya", "Vimala devi M", "tanish saini", "Sahab", "RAJ KUMAR THAKUR", "Ramesh Pal", "Rabul sk", "zaifshark", "Liladhar Zope", "Akbar khan", "Liladhar Zope", "Raj Kumar", "Sonu Jaiswal", "Balu", "Karsan Prajapat", "BS Rawat", "Bholu Yadav", "Narayan Lal purbiya", "Narayan Lal purbiya", "Narayan Lal purbiya", "Ram Singh Shekhawat", "JANE ALAM", "Lahraram", "Mohamed Thowfek", "Mohanram", "Shivkaran", "Shubham Kumar", "MANTHAN PADALIA", "Dattatray Uttamrao Bagal", "Naresh Kumar", "lalitsingh pawar", "Rohit Kumar", "BISAHU SINGH MARKO", "Satya narayan biswal", "Anwar hussain", "Pradeep Kumar Ghosh", "Durgavti Singh", "Rina sahu", "Dambarudhar Mohanta", "Umair", "Vikas kumar", "Avdhraj Upadhyay", "Shreya Shree", "Vijay Kumar Samal", "Zakir Hussain", "Ravi chander", "Johirul Islam", "Naim Ahmad", "Meganet", "Rajesh", "Ritu Gaur", "Lalmani", "SUBHADRA SAHU", "RAJPAL SINGH", "Sarvesh Naik", "Shailesh Kumar Mahobia", "Surendra Pal", "Manohar laxman patil", "Mahendra Paswan", "kalpesh patil", "Rishav RaJ", "Rishav RaJ", "Satya narayan biswal", "Thakarda Rajubhai dineshbhai", "Yash sharad bendale", "Chinmay", "Sanjoy Das", "Tara", "Kuldeep Kaushik", "NORAT MEGHWAL", "SUNIL KUMAR", "Karnail Singh", "Tuman Thakur", "Ranjit sarkar", "Rumina Kumari", "Rumina Kumari", "Kalpesh manohar patil", "sanjay varma", "LALLAN NISHAD", "Sushil kumar Lko", "Deelip yadav", "Satish kar", "Dhiraj Deshmukh", "V Ashok Kumar", "Praveen Kumar R", "Anthonyraj", "AMIRUL SK", "Sonu Sharma", "Kaleshwar Singh", "Kedarnath Sahoo", "Bhasker Yadav", "Taraq iqbal", "Md Shahinul Hasan", "Raj Kumar mumby", "swapnil rane", "Nausad Alam", "Gurdev singh", "Gurdev singh", "Rakesh Justa", "Aman Ram", "Hridayanand Kumar", "SURAJ Ram", "Ansh", "gdfgdfgd", "Ratnesh kumar", "Sakhile", "Rudra pratap singh", "PRAPRI", "Subhash Kumar Suman", "Aditya raj", "Madhukar  Bhagwan Lad", "Sujal Aryan", "Sujal Aryan", "TARUN KUMAR ARYA", "Ashit Kumar Giri", "Bhavika akbari", "Bajrang", "Hitesh akbari", "Jai sri ram", "APURBA LILA DAS", "Sandeep", "Rakesh Justa", "Sanjay Sahani", "Pankaj nagar", "Gitanjali kar", "Vijay Kumar", "Sanatana pradhan", "Sanatana behera", "Narayan purbiya Narayan purbiya", "Narayan purbiya Narayan purbiya", "Sonaraj", "Sonaraj", "Nemaram Parjapat", "Sonaraj", "SHEIK AZHARUDDIN", "AWADHESH SINGH", "Inder Thakur", "Amol Dnyaneshwar Raut", "SANATAN BEHERA", "Anil kumar sawana", "India", "vali mohamad", "SEJAL S PASTE", "Dinesh kumar", "Tuku", "SKP", "Aditya Singh", "Tridave", "BIBHUTI BHUSAN JENA", "Rayasat Ali", "Salman Mansuri", "Mujawar Mahemood riyazoodin", "ANAND SHARMA", "Ravinder Kumar", "VASUDEVAN B CHIRUKANDAT", "Pappu", "Dhanlal", "Lizandro Moreno", "Sitaram yadav", "Lizandro Moreno", "tikeshwari banjare", "Lalm", "Girja", "mamta dhakar", "Akhand pratap", "Rajesh Kumar", "avinash jaiswal", "Komal J", "Hitesh Raval", "Ghanshyam kalsariya", "DILRUBA KHAN", "Brijesh Kumar kushwaha", "ROCKY BHAI", "jagdish nagar", "jagdish nagar", "Lakshy Kumar", "Rakesh sahu", "SURENDRA BARIK", "Arsh", "Mithilesh Kumar", "Akbari bhavikaben", "Reena", "Madan kumar", "Akbari bhavikaben", "Chaman Baba", "Renu bala", "Akhilesh kumar", "Padam singh malviya", "Niranjan singh", "Vivan Sonkar", "Pawan kumar", "Muhammad Sahil", "Mlal", "Surendra Barik", "Digvijay Singh", "Ravinder Kumar", "ARUN KUMAR", "Vishnu Kumar", "inder lal", "Seema devi", "Parth Choudhary", "Jethusinh vaghusinh rathod", "Mahesh Chandra Gupta", "Om Singh", "Spandan", "Dipti noval kishore nayak", "Kailash chandra Behera", "Krishna Mohanty", "Writam Dafadar", "Writam Dafadar", "Jagtar Singh", "Ame", "Amar Nath", "Surendra kumar", "Kevin Mayani", "Prakash chand", "RAJESH KUMAR SAHU", "Kuldeep Pandey", "DHIRESWAR DAS", "Ramfal Lodh", "Ajoy Kumar Chaturvedi", "Aashish Sharma", "Mohemmed Zakir", "Bhaps", "Nishant Raaj", "Kishan singh rathore", "Dharmraj", "Omprakash Mali", "Jayanta Paul", "Mohd shahjahan", "Manoj Kumar", "Omprakash Singh", "Divesh solankey", "Babulal Sharma", "Baranda Himatsinh Jalamji", "Dipak Ch Bora", "Ramesh Rajput", "Hemant Kumar", "Nandani soni", "Kumari kaushlya", "Maruti Govind Shigvan", "Deva soni", "KundanBMW", "Rekha Devi H", "Yasmeen Sayyad", "SANJAY YERAM", "Ambaram Chaudhari", "rodi bai", "Nikhil Thakur", "Md Asif", "Santosh Kadam", "SACHIN GANPAT LENDE", "Shailesh Peshivadia", "MANOJ KUMAR BARUAH", "Santosh kadam", "Santosh kadam", "Santosh kadam", "Pandit guru", "Madhu", "Shahid Pathan", "Mlm Raj", "SHYAM KADAM", "Manish", "Brajkishor Singh Kaurav", "Karan", "Sangeeta Himmatlala mansatar", "Prakash bhai", "Parkashbhai", "DILLIP KUMAR MISHRA", "Santosh Annam", "Ganesh G Tokala", "Devendra Sagar", "Roger Fernandes", "Devendra Sagar", "Satendra Kumar", "Bhaskar tudu", "Jayant Shantilal Waghela", "Jayant Shantilal Waghela", "Gyan chandr", "Gyan chandr", "Rameshan Nair", "Jisan", "Pravin Waghmare", "RAMJEET PRAJAPATI", "Kailash Ahari", "Bijay Poi", "Satyanarayana Bonthu", "UJJWAL KUMAR MONDAL", "Baranda Himatsinh Jalamji", "Shashi das", "Manu Vyas", "Hemant Kumar", "SASMITA GOUDA", "PRATIK KUMAR GOUDA", "Manoj", "Disha Bimal Dave", "OHAJIANYA EMMANUEL KELECHI", "Shiv Shankar Kumar", "Sujal Aryan", "Datta", "Praful", "HEERA KHANDEKAR", "Ganesh", "Hemlata", "Bhawana pandey", "Peter Fernandes", "Dhore shrikant Shrikrushana", "MUNENDRA", "Titan", "Saumya Shree", "Gyan Verma", "Rajeev Kumar Srivastava", "SEKH SAEED ALAM", "Waseem niaz", "Pradeep sharma", "SUBIN VISWAKARMA", "Vijay Purti", "Naveena Devi", "Dhirendra Kumar Thakur", "Anil Verma", "Dhirendra Kumar Thakur", "Kishor Handa", "SATEESH SHARMA", "Sadguru", "Ajay Kumar", "Ajay Kumar", "Barun Kumar Singh", "ATUL KHANDEKAR", "Jaylal nagar", "AJAO AYOBAMI ADEOLU", "Younis", "Mukesh hangat", "Madhu Sikarwar", "Mukesh hangat", "UMESH SHARMA", "Vishal Mahawar", "Vikas Ghodake", "Parmesh Kumar", "Biju Podiami", "nil", "Sanjiv sharma", "LALlA yadav", "Muruganantham g", "Gopal raj", "AWADHESH KUMAR SINGH", "SEKH SAEED ALAM", "Kumari Pammi Gupta", "Bhati Anwarkhan", "Vedansh", "YOGESH K H", "Sangeeta", "Birappa Dodamani", "Mishti Mourya", "Sailesh patel", "Sujit Kumar", "Pradeep", "Pinki kumari", "ANIL KUMAR SINGH", "Harsha dabi", "BANTU BHARTI", "MANOHAR KHANDEKAR", "RAMESH CHANDRA MALLICK", "kamlesh chaoudhry", "Rahul", "Santosh kumar ram", "Cheni Devi", "Sunil sharam", "Shubhada", "Gian Chand", "Sanjay Kumar", "Deelip yadav", "Kuldeep kaur", "Raju nishad", "Milan biswas", "Shivani milan Msv", "Shivani milan Msv", "Sanjay Kumar", "Satish singh", "Mahendra Prasad Pandey", "Subedar Saroj", "BASUDEV KUMHAR", "Punam Devi", "PARMESHWAR PRASAD SAHU", "Umashankar Vaishnav", "Gohil S M", "Pankaj Vaishnav", "Saguna D thimmar", "Soni r sharma", "Suraj chaudhary", "Jayshree Katyare", "Suresh Kumar Chauhan", "Tarun Joshi", "Tarun Joshi", "ANKIT MAURYA", "ATUL ROSHAN", "Imla Kannojiya", "Siddharth kumar", "CH DHARAHASINI", "MADHAV KAMTHANKAR", "Somnath Samanta", "Tirth Patel", "Shailesh raval", "Md riton Ali", "Pankaj Vaishnav", "Navneetsinh Solanki", "Sharwan kumar yadav", "Sharwan kumar yadav", "Chhaya harish sonawane", "Suneela Chauhan", "Mohit Srivastava", "Rahul Gupta", "Rajeev Gupta", "Shita", "Ram Agrwal", "Ram Agrwal", "Bhakti", "Apurba Kumar Bose", "SMITA JHA", "Manish", "Vishal Khoiwal", "SHUBHAM AGRAWAL", "Faruk Ali Ahmed", "Geeta Bisht", "vijay Bangale", "ARUNA KUMAR PATRA", "vijay Bangale", "Gouravva Vibhuti", "Savithri", "Chetan Thumar", "Vijay Bangale", "Mohammad TABREZ", "Asmi", "Tradewithsksahani", "Reena", "Kiran", "Dinesh Gaikwad", "Peter Fernandes", "Labanya Padhi", "Ankur yadav", "Labanya Padhi", "Bhuvansingh uikey", "BINDRA PRASAD", "M Miyan", "MD PIARUL SAIKH", "M Miyan", "Abdul monnaf pramanik", "Anjana nayak", "Kishan Tiwari", "Himanshu", "KAMAL SAHA", "Pradnyesh", "JAHID HASAN", "MST ARIDA KHATUN", "Rinny", "AJOY Roy", "Praket K", "Manik Bauri", "Jadav varaprasad", "Ramsewak Mahato", "Vijay Kumar", "Vinay Chik Baraik", "SURESH", "MADHAV", "SACHIN BURSE", "SANDEEP KADAM", "Ripalkumar doshi", "Manoj", "Suresh Hansda", "Chavda utpal", "Md Abdul Majid", "Mohit Kumar", "Ankit Kumar Agrawal", "Nitin Kesare", "ASHOK", "Brindaban Sharma", "Bhavesh singh", "Shivalal Kumar", "Bhuthamyadagiri", "Prem Chandra", "SINGH", "Ravindra Dhakde", "Shaileshbhai Raval", "Najrana bano", "Maimuddin sheikh", "Mahendra Parmar", "SUREKHA MORE", "Jitendra Kumar Mahto", "Priti chaudhari", "SAILAXMI POI", "Vaishaliben Parmar", "Rina Ravindra Dhakde", "MEGHRAJ BAIRWA", "Dipendu Manna", "kalpesh parmar", "Mera mahobiya", "Adv Aarti Malhotra", "RAJ MALHOTRA", "Shri Ganesh India", "SHRI G INDIA", "Vinod Rajput", "SHRI G INDIA", "Piyush khant", "Haridutt Sharma", "Johiruddin", "Nihar ranjan Behera", "Nitin Bihari", "Md Jahagir", "SHRI G INDIA", "Ravindra Koyande", "Paresh kumar sethi", "hero", "Rajender Chauhan", "kamlesh patel", "JASHBHAI  k  PARMAR", "SWARAJ MOHAPATRA", "Harimohan", "Govinda", "Bala Yashwant Khaire", "Govinda", "JADHAV APPARAO", "Chetan nagar", "PRADHYA PATEL", "Ignatius Menezes", "Jisan Ali", "ALAMIN sk", "krushna chandra Jena", "Priyanka K", "Yogesh sonawane", "SUDHIR KUMBHAR", "Parshuram Lokhande", "Ganesh Shinde", "Dharmendra Singh", "Sanjiv Kumar", "Dharmendra Singh", "Dharmendra Singh", "Amarnath", "Akhtar Raza", "Rajesh prasad", "Nirbhaynath Yadav", "Shrikant Gajapure", "MR RAJA", "Firoj Pasa", "S C Kashyap", "Harlaldabi", "PRATIK KUMAR GOUDA", "Radaben", "Geetarani Behuria", "Vijayadashami", "Anupam Rajput", "Kaviyaben patel", "Chetan nagar", "Nitesh Ganesh Durale", "Rangel Fernandes", "RANJEET RAJARAM JADHAV", "Pankaj", "Imla Kannojiya", "Sageeta", "Vikas Talukdar", "Singh", "Singh", "Muzammil Waqas", "Hantokdabi", "Vijay B Patel", "Ranabir sharma", "ROHIM BADSHA", "Mayur patel", "Rekha vyas", "Bhola", "Radha Krishna", "Praticha Rajput", "Rekha vyas", "Radha krishna", "Satynarayan Rajput", "KAPILENDRA DAS", "Shyam Sundar", "Ajay Rajput", "Pushpendra Rajput", "Rekha vyas", "Keshav Rajput", "Jitendra Rajput", "MULUKA Sadhanandam", "Narayan Rajput", "Rekha vyas", "Narayan Rajput", "Fool Shri Devi", "Bir Biradakshya Chetia", "Fool Shri Devi", "Deepak Chourtiya", "BHAGAT SINGH", "DILIP kumar", "Ghanshyam", "Shrikrushna khandare", "RAM BHAWAN YADAV", "Jigar kumar", "Prasad K", "SANKAR PAGADA", "Abhi challan", "ANIL KUMAR GUPTA", "DINESH GUPTA", "yashashree deshmukh", "DEVENDRA YADAV", "Mitansh", "Tapas pal", "Ch Rajesh", "MOHAMMAD ARIF PATHAN", "Vidhya Sagar", "Ashwani Chitransh", "KHADALA BEHERA", "Chandra sekhar Majhi", "Bappa Debnath", "Shiv kumar yadav", "Akash Gautam", "Divakar nath shukla", "sumit Verma", "LAXMAN BARIK", "Ram Gopal", "Raj kour", "Siddharth Shinde", "Siddharth Shinde", "Bharat parjapati", "BHARAT R PARJAPATI", "Shivanshu yadav", "GULABAHMAD", "Prajapati Bharat Bhai", "Shahrukh Hussain", "Raman Lal Damor", "ramdular yadav", "PRASANNA KUMAR MISHRA", "Mahesh Puriya", "P N Vyas", "Ranju singh", "Mulayam Singh yadav", "Peter Fernandes", "FUZAIN", "VASUDEVAN", "Kanak jain", "Kailash rao", "Md Ali Akbar", "pawan kumar Srivastava", "Girimallayya Mathapati", "Kailash Ahari", "Jagdish Gurjar", "Hariram Dendor", "Arvind Kumar Sharma", "SUNIL KUMAR", "Manjula kumari", "SAMPAT RAI", "IRSHAD AHAMAD", "Xeque Muzafor", "RADHE SHYAM PATEL", "Sonu Kumar", "SACHIDA NAND PRASAD", "Xeque Muzafor", "Bashir Khan", "Shanker Lal", "Anil Kumar Agrawal", "Selvaraj S", "ANIL KUMAR", "Pintu Kumar", "BRIJESH KUMAR", "Kiran Bokoliya", "AKP", "Yerramsetty", "Anil kushwah", "JITENDRA KUMAR BEHERA", "Lalitmohan Selma", "GAJENDRA KUMAR SAHU", "Bablu Mali", "Bala Yashwant Khaire", "Akshaya", "PRAMOD KUMAR SINGH", "Sushil Khadse", "Ajaz Mohammad Sheikh", "Bharat Lal Nath", "RAKESH KUMAR SINGH", "Sippy Kumar", "Mamta Yadav", "Hemant Govind Ghanekar", "Sippy Kumar", "Pratik DOdha", "THAKOR SURESHJI BABUJI", "Chandrakant Gaikwad", "Harlal  dabi", "deepak Chandrashekhar gonde", "NGPARMAR", "SIMANCHALA PRADHAN", "Simran Sahani", "Prince Kumar", "Arvendra", "D N CHandra", "raj kumar", "raj kumar", "AADARSH KUMAR SINGH", "Rishabh", "Jayes samuel", "Kamlesh bariya", "Chaitali Kosare", "Tara chand Verma", "Chaitali Kosare", "SANJANA KUMARI SINGH", "Rampukar Yadav", "Rajeev Kushwaha", "Barun kumar kar", "AAKANSHA KUMARI SINGH", "Dhaneswar Mahalik", "pushpa pateria", "Indrasingh", "Jitendra Kumar Sahu", "ANURAG KUMAR SINGH", "Akashji Manuji Thakor", "Spardha Thakur", "Rudra", "Ajay kumar Mehta", "Manuji D Thakor", "NITU SINGH", "Manoj kumar singh", "Shri Ganesh India", "RAJKUMAR MAURYA", "Shri Ganesh India", "Shri Ganesh India", "ANMOL KUMAR SINGH", "RUCHI PESHIVADIA", "Pramod Aroliya", "Pawan Kumar Sharma", "DAXABEN R MEGHPARA", "Mohan saini", "Anita Verma", "Mahesh kumar kumawat", "Ram chandra sah", "ZAIQ KHAN", "Swetank kumar", "Sunita devi", "Thakor Aryansinh Vinodsinh", "Sunita Kumari", "Surya Dev Singh", "Rohit Garg", "Riyanshh", "Mukul", "Baljit Kaur", "Jagdish Subhash shinde", "SHIVRAJ NAGAR", "MANUJI DIVANJI THAKOR", "Anupam Kumar", "Suman devi", "Mintu Mangoliya", "ABDUL MANNAN DEWAN", "Archana Sharma", "Archana Sharma", "Ram Milan", "Chandan Kumar", "Ashutosh Bhardvaj", "Sushant", "Ravindra Chaudhary", "Prmod Patil", "Rahul Kumar", "Raj kumar", "DHIRENDR KUMAR", "Dilkhush Shende", "mangesh kshirsagar", "SHAMBHU SENGUPTA", "Arun Singh", "lalitsingh pawar", "Juwelur Rahman", "Meshu m kuber", "Jignesh r rathod", "Pravin s darji", "Him N patel", "SAIFUL ISLAM", "Jitendra Kumar", "Prashant kumar", "Swetank kumar", "RAJANI KANTA NAYAK", "Prashant Srivastava", "Kamlesh Kumar Arolia", "Kamlesh Kumar Arolia", "Kamlesh Kumar Arolia", "Lokman Dewan", "Kamlesh Kumar Arolia", "Kamlesh Kumar Arolia", "Kamlesh Kumar Arolia", "Kamlesh Kumar Aroliya", "om prakash", "om prakash", "Anant Gupta", "Sushma Gupta", "LILIRANI MALLICK", "R G Sharma", "ASHOK KUMAR", "Sandhya Patel", "Akku", "Manjula kumari", "SUBHASH KUMAR", "RAKHI", "SANATAN DAS", "K Bhuvanesh", "Siya Ram Maurya", "SUSHIL KUMAR DEY", "MrSachin Kumar", "Milind Ghumre", "Karamveer singh", "Gajendra sharma", "Girimallayya Mathapati", "VIDHAN PATEL", "Karmaveer singh", "Yashvi Peshivadia", "SANJAY KUMAR SHRIVASTAVA", "Gajendra Sharma", "Dharmender singh", "Apurba Kumar Bose", "SANJAY KUMAR SHRIVASTAVA", "Neelu kumar sahuu", "Virendra Singh Bisht", "Rita devi", "BAKAJI TARSANGJI THAKOR", "Dinesh Mundra", "Sippy verma", "Dinesh Mundra", "Rajesh singh", "Rakesh kumar", "VENKATESH NARASAIAH VADICHERLA", "KISTAIAH KARRE", "Devendra", "Aakash", "Kuldeep shrivastva", "Arvind Kumar", "Bhagwan Singh", "SANJU KUMAR", "Vijaya", "RAMAUDESH PASWAN", "Shreedhar Appasaheb Satavekar", "Parshant kumar", "Ravi Arora", "Moazzam Miyan", "Ramdhani Singh Rajput", "VASUDEVAN", "Vasudevan", "Manoj sen", "Munna Kumar", "Rohit Thakur", "Bhagwan Devi", "suresh gupta", "Bhagwan Devi", "Omprakash Barupal", "Robiul Islam", "Robiul Islam", "Raju ahamed", "SAMAYA BASKEY", "Ramesh", "Ravi Kumar", "Lubna Anwar Amani", "R GG Sharma", "Kiran", "S P KULKARNI", "Ajay kumar", "Rishab singh", "Raju kumar", "MAHNAZ", "Asma Parveen", "Vikerambhai kotadiya", "Sejalben patidar", "MD ARHAN BABU", "Manoj sen", "Varushbhai patel", "hamiben patel", "Manoj sen", "MLM leaders Kotadiya", "CHETAN BHAUSAHEB PATAHDE", "Manoj sen", "Mamta", "Gita vasvs", "Vishal", "V B C", "Ajay Kumar", "nitin patil", "TARKESHWAR SINGH", "Manoj sen", "Vijay Kumar", "Kiran", "Manju", "Sayed Sajidur Raheman", "PURUSHOTTAM LAL MARKANDAY", "Mahender", "Nisha aggarwal", "Gurpal Singh", "Gurpal Singh", "J K Shaikh", "Prashant Yerne", "A K Shaikh", "K B Shaikh", "Harveer Singh", "YASH KUMAR", "AbdulMustafa", "Rahul", "SHIVRAJ BAIRWA", "MUKESH KUMAR", "SHIVRAJ BAIRWA", "Neetu Singh", "Dinesh dhobi", "ANAIZA", "Khurshid ahamad", "Arun Kumar", "PRADYOT KUMAR SAHOO", "SANDEEP KUMAR", "Ajay Singh", "Y Moses Singha", "Suraj Gupta", "Suresh Gothwal", "Pator Timung", "Suresh Gothwal", "NARWADE LAXMAN DILIP", "Prasun kumar", "Vijay Kumar", "Jugal Ashokbhai Dalal", "Shaikh Moinoddin", "Tarnnam", "Kher Natubha k", "Khurshid", "Avinash khadke", "Hariram Prajapati", "Prabhat Ranjan", "Suresh Gothwal", "Mahendr Singh", "Mandar", "Nilanjan Misra", "Santosh", "Suresh Gothwal", "Manoj Sen", "Maruti Eknath Chakane", "RIBHA KUMARI", "Manjeet kumar", "Deepak lodhi", "Dinesh More", "Ravi Kadam", "Suresh Chandra", "prabhat kumar sinha", "Tikmaram", "DATTARAM LIGAM", "Ashish kumar choudhary", "sudipbiswas", "Amin Ali", "Kamar Ahmad", "BabuBhai Kotadiya", "SHARAD KUMAR AGRAWAL", "Vaibhav Sharma", "Mohd Asphak", "Danish Raza", "PARTHA SINHA", "Vinod Kumar Vishwakarma", "Manoj sen", "Dinesh Meena", "Kayam khan", "Manoj sen", "PRADEEP KUMAR MALLICK", "Dhyey Panchali", "Bhima Sekhar", "Md Khan", "Nilesh Dattatrey Bhoir", "Sohan lal kaler", "Parmar mayur", "Ramdas Gaikwad", "CHANDUBHAI PARMAR", "Puran kumar meghwal", "Akhilesh kumar Gupta", "Puran kumar meghwal", "DEVENDRA SURYAVANSHI", "Niyamat khan", "Raju Dhusia", "Brajkishor Kaurav", "Pawan Kumar Mishra", "Omprakash", "Parmal Singh", "Sonu", "SALIM AHMAD", "Mohit Meena", "RAMPRAVESH CHAUHAN", "Ramsingh", "Dhanu Patel", "Sanjeev Gupta", "RISING SUN", "VIJAY P", "Ashok Sharma", "Sanjeev Gupta", "Sandeep waghmare", "Raju Kumar", "Raza Khan", "Bhagwati Shankar Gayari", "Bhagwati Shankar Gayari", "Vishal Tomar", "Jaykush Tiwari", "PRADEEP KUMAR JAISWAL", "J K Tiwari", "Niraj Kumar Chauhan", "VIKRAM", "Kiran Kumar Dsouza", "Dilip Kumar", "DIMPLE Fernandes", "Ravi kumar solanki", "Brijesh", "Lokesh kumar", "Zainoddin karnataka", "Shivam singh", "SAROJ KUMAR PATRA", "YOGESH KUMAR SONI", "Prince sisodiya", "kanchan kumari", "VILAS TATOBA PATIL", "Dhananjay Kumar", "RITESH AJGAONKAR", "Pradeep malav", "Purushottam Bhagat", "Yasin Kha", "Mamata Sharma", "Sadhana", "Manorma", "Arvind sharma", "Reshama", "Ahsan Faridi", "Abhay Dangi", "Bajrang Toshniwal", "Sambhaji Lingayat", "MANOJKUMAR JHA", "Deependra Singh", "Prince Dungrani", "Abhishek Puri", "Pankaj Dubey", "Sujit Mondal", "Gopal Garg", "Mohan lal kumawat", "Rajat Rajyaguru", "Pradip Kumar", "Mahesh malav", "GOPESH SHAH", "Ajmail Seikh", "F K Kumar", "Brajesh Kumar", "AJAY KUMAR", "Kepriya Gautam", "Md zafar", "Talha", "Dambruajhi", "Crystal world", "Padlam pujari", "Nikil challan", "Daya bhatra", "Munesh war Bind", "Nila Challan", "Sulekha Devi", "Mangalsay Bhatra", "Parmit Kumar Priyansu", "Rambati Chalan", "Mangala Challan", "Sanadhar majhi", "Kripa Shankar Prasad", "Jogendra Bhatra", "Mithlesh Kumar", "Sriram majhi", "Bhagaban Bhatra", "Shankhi Devi", "Dilip Majhi", "Sadan challan", "Binaya kumar Mund", "Nirmala challan", "Nexo", "Manmati Bhatra", "Raju", "Mahesh Sarvaiya", "Yogesh Muliyana", "VIKAS TUKARAM BELGUNDKAR", "Santanu Kumar Hotta", "Pankaj Mishra", "Md Shaifuddin", "ARYAN JADHAV", "Kamal Kishor Bind", "Hemnarayan Nagesh", "Mukesh kumar Kewat", "Dipti", "Pranita Kalita", "Amit Kumar Jain", "V M Patel", "P A patel", "K N patel", "N Patel", "Niksh patel", "Boodan Singh", "ranveer singh", "chandan gupta", "Nikhil Patel", "Sajid Khan", "Vipeni", "Nandaua Rathour", "SEJAL MAURIYA", "Ramkishor raidas", "SATYAM MAURYA", "UTTAM MAURYA", "KAJAL MAURYA", "Mahesh", "Ashok Kumar Patel", "Jeetu Pujari", "Haresh", "Jay", "Kiranbhai", "Jagdish Bhai", "Narayan", "Mahesh", "Mahesh paswan", "Mathalu", "Dharmendra", "Ram kumar", "Suresh Gupta", "Vashisht Kumar", "Ragahav mishra", "Vashisht Kumar", "Vashisht Kumar", "Vashisht Kumar", "Shriram", "Abdul Motallab ksa", "Fathima sajidha", "Mohamed Infas", "Rames", "Suresh Agrahari", "Yash  verma", "Santosh yadav", "Prem lal", "Sures", "Ramjanam Patel", "Naras", "Arvind kumar", "Pawan kumar", "Renu", "NARESH", "Vinay Pratap", "Manoj sen", "Mandeep Kumar", "Amardeep chauhan", "Sudhir jirobe", "Shruti jirobe", "Lucky", "Manoj lodha", "Shivu kumar", "Manoj lodha", "Aarti", "Sarvati jirobe", "Parvati jirobe", "Swati jirobe", "Swati jirobe", "Pinku singh", "Shoba jirobe", "Sunita jirobe", "Elena", "ANCHAL MAURYA", "Darmu jirobe", "Nagendra jirobe", "Vijay jirobe", "Shyampal Singh", "Vijay jirobe", "Gaurav soni", "Sanjay Chauhan", "Kalpana Atnure", "Vaishnavi jirobe", "Roushan kumar", "Sima kumari", "SitaRam dhayal", "Amit jirobe", "Nikhil jirobe", "SUNITA DEVI", "Sai Kiran", "Balwant singh", "Rohit jirobe", "Kedar jirobe", "Ajay Kumar", "Chetan Raut", "Santosh Kumar Das", "Vijay bosale", "Kalpana Atnure", "Durgesh sahu", "Shalini Gupta", "Sanjay chauhan", "DEVAKANTA SAHU", "Bhupendra pal Singh", "Shivendra atnure", "Shivendra atnure", "Shivendra atnure", "Shivendra atnure", "Hridesh Pandey", "Imla kannojiya", "Indu Devi", "Harsh", "Amar Pattnaik", "Narendra Singh sisodiya", "Gopinath Rajak", "MRM Rasadh", "Pankaj Kumar Mishra", "PRAMOD KUMAR", "Narendra Singh sisodiya", "Jeetu Pujari", "gujrati devi", "Sandesh Gangaram Diwale", "Avdhesh shaw", "akhilesh yadav", "Saurbh sharma", "Saurbh sharma", "UTPAL KUMAR DAS", "Mominur Rahman", "Rani", "Niranjan Nayak", "Crypto Lover", "SUNIL KUMAR", "MAHAVEER MAURYA", "Surendra Chopra", "Sandradeva sageesan", "Santosh Kumar", "Abhishek yadav", "Radhe Krisana", "Vijaypurti", "Fathimafarhana", "RABINDRA KUMAR SWAIN", "RABINDRA KUMAR SWAIN", "RUPAM BHARTI", "Chunnilal Sisodiya", "JURI MANI DAS", "Shailendra Kumar", "Ramesh chandra", "Abinash Prusty", "Veenesh", "Raju mourya", "Deepak Kumar", "Veenesh", "Alok chauhan", "Babban Sharma", "Rambachan Chauhan", "SONU KUMAR SHARMA", "Sunil", "sanjay pandit", "Sandeep Sangwan", "Hello", "Sihab Uddin", "Meenakshi Sundaram", "Rajagopal A", "Shiv prasad", "Rohit Choudhari", "Prashant Kumar", "Aakash Ahirwar", "MANJU DEVI", "Rishi Raj Markande", "Fathimafarhana", "Rupali Dharma Jadhav", "Hari", "Somanath Challan", "Tukaram S Katyare", "Niraj Kumar", "Vinod Kumar Saini", "Papinder Singh", "SUNIL RATHOD", "Munendra singh", "Munita devi", "SIBALABHA SAHOO", "Anjan kumar panda", "Uma bsndhe", "Shitala sahaya verma", "Nusra", "Susheel kumar Pal", "SACHIN KUMAR KASHYAP", "AKHILESH KUMAR", "SACHIDANAND SHUKLA", "Hardik", "Rajesh Kishore Pandit", "KISHOR SHINGE", "Anitha KJ", "Janhvi pathak", "Ponnaiah Thiyagarajah Alexander", "JAYARAM GOUDA", "Laxmi Kumari", "Ram Anuj Mishra", "V Gopinath", "Linda Niroshan Jean Paul", "Rajendra Kudave", "VIVEK V SAWANT", "Manan k ram", "Sagar Rattia", "Sujay kumar", "Shahid khan", "Thiyagarajah Alexander Niroshan jean paul", "Sanjay Songara news", "Mohammed Nisan", "SATYADEV", "Naresh", "Kathiresh Rathiswary", "Panchal ramesh", "Ankit garg", "Kathiresh Rathiswary", "Santhosh Kumar KJ", "Girish Kumar", "RAMROOP SHARMA", "Sujal Aryan", "KISHORKUMAR PATEL", "Manish Bhinde", "Manjeet Singh", "Roshani Markande", "KINJAL PATEL", "Kaleel Mohamed Nawas", "Vasudevan B Chirukandat", "Ayub Ali", "PRADEEP KUMAR JAISWAL", "Sudhanshu Kumar Singh", "Natthulal chaudhari", "BHAGARATHI KUMAR", "Rajaram yadav", "Hari Prasad Yadav", "Maharaj singh", "Dharmendra Kumar", "Sunil Kumar", "THALESH KUMAR DHIWAR", "Vijay kumar", "P N MAURYA", "Krishanpal Saini", "Sanjay Tiwari", "Sanjay Tiwari", "Purushottam Sharma", "Nagendra Patel", "Satendra Singh Yadav", "vinay kumar", "Debendra Behuria", "vinay", "VASUDEVAN B Chirukandat", "VASUDEVAN B Chirukandat", "Harsha", "RRR", "Swetank kumar", "Chirag Jhariya", "Shubham Singh", "MD ZAHID ANSARI", "Gautam Bhai kanubhai aalagiya", "Khalil Shaikh", "Suraj Kumar Top Leader", "jagdish yadav", "Hardik Sharma", "Sunil Kumar", "M K", "Vinod kumar booj", "Dharmendra Kumar", "Sameer Usman Bedade", "Sisir Kumar Das", "Umesh Jhariya", "Ananya S", "Shashi Kant Mishra", "VASUDEVAN B CHIRUKANDAT", "Jitender Kumar", "Nirpend Kumar Sharma", "Kaif Salmani", "Rashidur Islam", "babulal meena", "Rajendra singh", "Dev Kumar", "rajendra dabi", "Vipin mehta", "VIMAL", "Lakshman Kumar", "Mool chand saini", "Bhanwarlal", "Vinod Kumar Sharma", "Hariommeena", "Shailendra kumar", "Kaif Salmani", "Rajat kumar", "Deepak Kumar Sah", "Keshaba chandra sahoo", "Deepak", "Kishor Kumar Rawlani", "Vikas Rajbhar", "Ramkaran Prajapati", "Warndeep Kaur", "THALESH KUMAR DHIWAR", "Mukesh Makwana", "Hansraj", "Kiran devi", "Ram Lal", "amar singh", "THALESH KUMAR DHIWAR", "Avdhesh shaw", "Mahira", "Onkar sarjerao kumbhar", "Jatin Baraiya", "Suraj Kumar", "Kassi", "Shailendra kumar", "Ashok Kumar Chauhan", "Ram Kanji", "SHAILESHKUMAR PESHIVADIA", "Papiya singh", "Komal Verma", "Mahendra Singh Paliwal", "RAMDAS MANIKPURI", "Manish", "Meera mohideen Mohamed shiyam", "Shiv verma", "Aziz Ali", "Soni Devi", "Amit Kumar", "ANISH KUMAR", "TULASI PRASAD SINGH", "Satnam Singh", "Meghraj suman", "Sanjay Singhania", "Elliott obaro", "Sheikh Nabi", "Sunil Kumar Markande", "Babulal nagar", "Babulal nagar", "Krishna Dhakad", "Susanta Maity", "S k Sharma", "Ritu Jha", "Yugraj Nagar", "Satish Aher", "Satish Aher", "Satish Aher", "PREMCHAND", "Alok yadav", "Hanumant Singh", "Mahendra B Patel", "SUNIL KHANNA", "RAVINDRA KUMAR SINGH", "Pramod kumar rajbhar", "Ragavi", "Neelam Jaiswal", "SURESH PRASAD", "Priyanshu Raj", "Tilakdhari ravidas", "Hitesh Raval", "Rafi", "Awesome", "Vijay kumar Gupta", "Afreen", "JOSHI VIJAYAKUMAR C", "Ballabh Dutt Gaur", "Ratnakant Vishnu Patil", "Shree Ram", "Shankar", "Kamal Thakur", "MAGUNI NAYAK", "Aastha Verma", "DILIP S DEULKAR", "HARSHADA K SATAM", "SURESH S MOHITE", "Asif Ahmed Ashraf", "Ranjitha", "JOSHI VIJAYAKUMAR C", "Pankaj jumar", "PRAHLAD KASHYAP", "Kiran prakash rede", "Jegadeesan KL", "Anil Jadhav", "Sharukh", "ALOK MAURYA", "Lakshya sahu", "R K bloch", "Anmol", "KANHAIYA LAL RAHI", "Gazi abdul hannan", "Vivek Dixit", "Alina", "Kalpesh Malu Nagotkar", "Dileep kumar nagar", "Suresh kumar", "Sk Chauhan", "Rameshbhai Menat", "Lovely payel", "hareram sharma", "Shivaji Rinjad", "Dattatray J Parave", "Mf Shaifuddin", "BABUBHAI", "BABUBHAI", "Aaron", "VWINN", "NISHA KUMARI", "Sifuddin manik", "TEJPRATAP", "Sathik", "LAKSHMI NARAYAN PRASAD", "Deven Sharma", "Jai Ganesh DUBEY", "Devkishan", "Nagendra Yadav", "Manisha maladhari", "Dheeraj", "Daulat Ram", "Daulat Ram", "Daulat Ram", "Vishwajeet Pandey", "Kamal Singh", "Shivjee Sharma", "Shishram kumawat", "Neha j wyas", "Soni p duseja", "Ajay Kumar rastogi", "modi", "Priya s rajae", "Modi", "Krutika s patel", "M s gohil", "Fool Shri Devi", "Surendra tiwari", "Ajit Deshmukh", "Arun Upadhyay", "Prashant", "ARJUN YADAV", "Gulam moinuddin", "EJAZ AHMED", "Amrita maurya", "Vallisaheb Koti", "Vallisaheb Koti", "Palash Bodak", "Dipak kumar", "Rajinder kumar", "Kumkum Sahu", "Tularam Rajput", "Tularam Rajput", "Rakesh kumar verma", "Santosh Gupta", "Rajan maurya", "Jay prakash Dubey", "Ranveer kushwaha", "Ratan chaubey", "Love Kus", "Valli koti", "Ashok Kumar", "Nikunj Parmar", "VIJAYKUMAR CHANDULAL KANSARA", "Akhilesh Kumar", "Raj kumar singh", "Satish Aher", "Ramanuj Mishra", "ALKESH SINGH", "Mungal", "amitbhai", "Imtiyaz Ahmed", "Cockroach", "Vikram kumar", "Vikram kumar", "PRIYA DINDA", "Thirugnanam D", "Suman gupta", "Varshaba s gohil", "Shahid", "RAMBABU PASWAN", "YUVRAJ DEVIDAS KHAMBAYAT", "Komal", "Javed", "Javed", "Ankush choudhary", "Jagdish Chandra Bhatt", "Gopal parab", "Seema Amjire", "Seema Amjire", "Shashi kant Tripathi", "THAKOR AJAY RAMESHJI", "Shashi kant Tripathi", "Haradhan Dinda", "Vinayak Tanaji Yadav", "Paresh Kalyani", "Sunil Kumar", "Manish Nishad", "Hira Sahu", "Dipikaben Yogeshbhai Modi", "Genius", "Sopiara Begum", "Prahalad Singh kuntal", "praveen kumar", "Raj", "Manohar laxman patil", "kalpesh patil", "Dilip Dutta", "Dilip Dutta", "ANUPRIYA GOSWAMI", "Sumitra giri", "Sumitra devi", "Priya giri", "Yash Pratap", "Pushpendra Gaur", "OMPRAKASH SINGH", "SUDHA", "Jishan", "SOMENDRA KUMAR PACHAURI", "Vinodkummar", "Dinesh deshlahre", "Harsha", "Dinesh", "Nilesh Eadake", "Meena Devi", "Sitara Bage", "Umesh Rana", "ANKITA", "Chiranjeev Kumar", "Hamid Deshmukh", "Natwar singh", "BHUSHANT KUMAR GUPTA", "Goswami Anoopkumar", "Priyanka Boipai", "Govind prasad", "Praveen", "Ajay Kumar", "RITU LAL MAHTO", "Honey kumar", "Nas", "Alina Ansari", "TARA VISHWAKARMA", "Rakesh kumar", "Pradeep Kumar", "Naseem Ahmad", "Mijing Brahma", "JAY PRAKASH GUPTA", "Ashok kumar", "Kali Ram Sahu", "Neetu Gupta", "Radhey radhey", "Rohit Kumar Oti", "Anit Bhardwaj", "Manoj Bisht", "Raj kumar kewat", "Vijay kumar", "Shobhit yadav", "Santosh Sharma", "Md Mobinul hoque", "Arun Kumar Bharti", "Chotu", "Pradeep Kumar Rathaore", "Sk arif Mohammad", "Pradeep vishwakarma", "Tiwari", "Mahesh chandra", "Nitin Patel", "Ashok kumar", "Narendra", "Suresh Chandra Jha", "Narendra", "P vinay Kumar", "Radheshyam Goswami", "Surendra Singh", "Akanshu kurrey", "RAHIM ANSARI", "Kanhu charan dalbehera", "RamPoojan Verma", "Arjit Kumar", "Satyendra gurjar", "Satyendra gurjar", "Chanchal nigam", "Saad Aiyub Kadival", "Bittu", "Chanchal nigam", "MOHD ASHFAQ", "Manas Kumar Roy", "Akash srivastav", "Ashok Kumar", "Radha singh", "Ramdev yadav", "DHARMENDRA KUMAR MARSKOLE", "Pawan Sharma", "Radheshyam", "Mohd Gufran Ansari", "lalit babbar", "lalit babbar", "Manjula kumari", "Ashish Kumar", "Sultan patel", "Shahrukh", "Sushanta Naik", "Shiv kumar Suman", "Shivnandan Prasad", "CRIPTO", "Randheer Singh", "Shahrukh qureshi", "Akshat Kumar", "Ankit Chaudhary", "Chamrusidar", "Ankit Chaudhary", "Sudhir Chaudhary", "Parminder Singh", "Dinesh kumar", "Yaswanth", "Chamru sidar", "Vipin kumar", "SUBHASMITA PATRO", "KRISHAN KUMAR WARKADE", "Vikas", "Himanshu Rathour", "Sindha Vikramsinh D", "Ranveer Singh", "Akanshu Kumar", "Gurmohan", "Rajni", "Ranveer Singh", "Raja", "Shailesh maladhari", "Deepak Agrawal", "Binayak sahoo", "MAYANK DHAWAN", "Ramshankar H Varma", "Binayak sahoo", "Kishor makwana", "Shashikant yallapa jadhav", "Bapu Ajaysinh", "Umar Ali", "Santosh ram", "Mohammedrafiq Pathan", "Royal bloch", "Shobharam Gurjar", "nilesh mehta", "nilesh mehta", "Kamil Ahmad mansuri", "Pooja", "GOVIND KUMAR RAJABHAR", "Gaurav Nitin  CHANDRATRE", "Arshad pathan", "Radha Krishan Razdan", "Ankur soni", "Ankur soni", "Radha Krishan Razdan", "Sunny kumar", "Md ishan", "Shashikant Bhar", "Ram Ganesh Kumar", "Anuj Kumar", "Mohammad Rehan", "Vt rap", "Kumar", "Arayn tiwari", "Mahendra kumar", "Manoj Kumar", "Moksedur Rahman", "Aahan", "GOTAM KUMAR", "Ripal Rinkesh Ghadiali", "Virendra Patel", "Rinkesh Jigneshkumar Ghadiali", "ZAHID KHAN", "Anil Nale", "GAURAV sharma", "Shashikant bhar", "GAURAV Sharma", "Ashok Kumar", "Lalitbhai parmar", "ASHISH SAHU", "Ghanshyam Rajbhar", "Vinayaka G", "Shamlata b", "Girisha J", "Yogesh Dudhasagare", "Shweta dham", "Shweta dham", "Yadram Chandrakar", "Navin Raut", "khilanand jaspal", "Ajen Das Banjare", "Sanjay gupta", "Vijay Kumar", "Rahul kumar", "Rahul Kumar", "Rahul Kumar", "Rahul Kumar", "Vishanpal Bairwa", "Rafiqul Islam", "Abdul", "Sonam Gautam", "Rajesh Kumar Gautam", "Sonal chauhan", "Ajay Mandal", "Maneesh Kumar saini", "Bablu", "Zaid Shaikh", "Vivek Kumar", "Rajesh", "RAKESH MOURYA", "SHIVPUJAN M GUPTA", "Meera", "Mantosh kumar ram", "Sanjay kumar Gupta", "Dharmendra vijay", "Sourav Guha", "Niraj Kumar", "UTTAM CHANDRA DAS", "Rohit kumar", "Rohit kumar", "Venkatesh", "Shweta dham", "Hariom misra", "Shweta dham", "Hirandar kumar singh", "Raaj Singh", "Ashok Kumar", "Niranjan Kumar Saini", "Tusar pdv", "Pankaj Sahani", "A K  MISHRA", "Yogeshwar gavnaji kale", "Aman sahani", "Yogeshwar gavnaji kale", "Sujeet Kumar", "Jafar shaikh", "VINOD KUMAR YADAV", "Khushnuma", "Narendra kumar Nagar", "Rajesh Kumar sonkar", "YOGESH CHAUDHARY", "Jayanta Nath", "Suresh Kumar", "Udayabhanu dhalsamanta", "Rajendra Prasad", "Deshraj", "Sonu Nigam", "Sikander", "Shiven Netam", "Rakesh kumar Prajapati", "Anurag", "Rahul Kumar", "Damor pratik", "Iimudin Badi", "Asif Hingora", "JAIKARAN", "Kiran Bokoliya", "Daveshbhai", "Ketan kumar", "Tomesh", "Narendra Damor", "Rajesh kumar", "Nareshkuar", "Vinodkummar", "Shiven netam", "Vinod bhai", "Vinod kumar vaishnav", "Girish m solanki", "Rupa Ram", "Rakesh Kumar", "Mehulbhai", "Sonu", "Bharat", "Mithlesh Ray", "Amratlal ahari", "Vinod victor", "Anis Birami", "Vinod victor", "Omkar Nath Dubey", "MD TARIQUE", "Narasingha Rana", "Saifee Taiyabi", "Abhishek", "Saifee Taiyabi", "Pankajbhai Dhulabhai Parmar", "Seshasai", "Ajay Singh", "Prem", "Soni", "Mohd Javed", "Prem", "Shakir Ali Khan", "Gyan ji", "Rajan Kumar Tiwari", "Arun singh", "Islam pathan", "Jayanth Jai", "Dadiprasadarao", "Pramod Kumar", "DIPANKAR Debnath", "Vikash Aggarwal", "Hemant Kumar Ravi", "Rekha Devi", "Ravan", "Cool boy", "ammu", "Raghavendra", "Raja", "Shakir Ali Khan", "Chena Khatun", "Aditya", "Golu muradiya", "Santosh Mahure", "Ravi Dutt", "Ravi Dutt", "Sunny Garg", "Akash Kapare", "Pulula Ananda Raju", "Ibrahim husen Shaikh", "Shyonarayan Meena", "Shyonarayan Meena", "PAWAN KUMAR", "Sanjay kumar", "Rahul Kumar", "Rahul kumae", "Shyonarayan Meena", "Raj Abhishek", "Subendra Lodhi", "Amit Morabiya.", "Rohit Kumar", "Krishna Kumar", "Shiva nand", "Subendra Lodhi", "Pawan Kumar", "Ramjan Khan", "Anil Kumar", "SUJIT BARMAN", "Dev Basistha", "Sushil Kumar Patwa", "PRAGNESH PATEL", "Alok Lugun", "Subhash arya", "Ankaj Singh", "Ramjan Khan", "soni", "Pradeep Gangurde", "Arvind Narte", "GHANSHYAM SINGH", "Kartik sahu", "Parmeshwar Korram", "Ajay dabhade", "Najma Begum", "RAJESH KUMAR", "Ramdas Gopaldas Vaishnav", "Parmeshwar Korram", "8865009334", "Navin  kumar", "Pramod Gupta", "Atul Shivaji Waditake", "Ratan Lal", "Mithilesh Kumar yadav", "MEHTAB ALI", "Bhawani datt", "Akbari bhavikaben hiteshbhai", "Atul yadav", "Bhawani datt", "NISHA KUMARI", "M P AHIRWAR", "Ramabhai ambalal gambhava", "Sanjay prsad gupta", "subash chander", "BISWAJIT MOHANTY", "RAJENDRA SOMNATH MHATRE", "RAMKESHWAR SINGH", "TARA SINGH", "Harsha Vardhan Singh", "Yash Pal", "Dipak", "RAJBIR kaur", "Suman", "Anna Liza Alvares", "Ashish Kumar", "Vala pravin", "Jatindriya Mahapatra", "Mohd Shalik", "Mohd Shalik", "Around world", "Khushabu Chaubey", "Sekh Sajid Hussain", "Sonu Jaiswal", "Manohar Singh", "BHAVESH  A. VAGHASIYY", "Vishal Uttam kanodje", "KIRANKUMAR M PARMAR", "Alok Tripathi", "Rahul seel", "Ajaib singh", "Rahul seel", "AJIT", "Hakamsigh ahirwar", "Arjun Pramanick", "Surya Prakash Jaiswal", "Surya Prakash Jaiswal", "Mantesh Hiremath", "Jay Kumar Patel", "Radha Krishan Razdan", "Chetan", "Yogita Thakur", "Ravi Kumar Bairava", "Pappu singh rathore", "Bhupendra prabhunath pandey", "Nitesh kumar yadav", "Shiv Prakash", "YASHPAL SINGH", "Surya Prakash Jaiswal", "Rina machhoya", "Narayan Singh Meena", "Sohan singh Pushp", "Jayesh bhingarkar", "MFaruk Aktarul Ahmed", "AVINASH YADAV", "Roshan Lal", "Rahul", "Kalpesh Yadav", "Javed", "Pappu Kumar sah", "VINAY KUMAR", "ARVIND KUMAR DIXIT", "CHANDRIKA PRASAD", "Dharmesh", "Jitendra chitare", "YASH Kumar", "Abhay Kumar Patra", "Prem Chand Yadav", "Abinash Sahoo", "Sunil Kumar Vindal", "Sunil Kumar Vindal", "Devender", "Mainul Hoque", "Seema Aslam", "Aryan Tiwari", "Aryan", "RAVI KUMAR GUPTA", "RAKESH KUMAR", "Vikas singh", "Arvind Singh", "Arvind kumar", "Anil Kumar jaiswal", "Nilesh Banduji Mankar", "ASHOK KUMAR KABRA", "Machhoya jatin", "USHA PARMAR", "Sonalal kumar", "Shrawan Singh Rawat", "Haripad Mandal", "MuktikantaSingha", "Vinod sharma", "Sandeep Gujar", "Neetu", "Dharmendra Kumar Gond", "SEEMA SHARMA", "Sanjay Kumar yadav", "SEEMA SHARMA", "Namdev mane", "deve kumar", "Meena Atmaram walawalkar", "Ansar", "Abhishek Mahanta", "Avnish Kumar", "kassim ikharo", "Kalpeshkumar Mohanbhai Joshi", "Juber Khan", "Pankaj kumar mishra", "Juber Khan", "Prasanta Kumar Gogoi", "Vinod Pal", "Jogiyani Shailesh", "Debojit Goswami", "Sailesh solanki", "Vinod Patel", "Sarvesh Yadav", "Hanuman Patel", "Sumit", "Navneet Raj", "Zaheer Alam", "Yogeshwar gavnaji kale", "Priyanka Devi", "Rinky sharma", "Santosh jha", "Nitesh namdev mardhekar", "SHRAWAN KUMAR", "Geeta Devi", "Prabhat pandey", "Santosh Kulkarni", "MD JAHID", "Sanjeev", "Pradeep Kumar singh", "Akhilesh Kumar", "Keshav singh Goyal", "Mukesh kumar Kewat", "Md Zakir Hussain", "Prashant Golam", "Santosh devi", "Yuvraj Rastogi", "Ganesh Parmar", "Shankar kumar", "Narendra Malav", "Ravindra Kumar", "Ramkumar sharma", "Aklesh Chopda", "MANOJ KUMAR NISHAD", "Harivansh Pratap Singh", "Sandeep Singh", "Rajak Luhar", "Akbar Hussain", "AYUSH", "Vikas", "Pravakar Samantaray", "Millad", "Bittu Kumar", "Dinesh Anant Payer", "Lokman Dewan", "MaazGull", "DILLIP KUMAR MISHRA", "VINOD KUMAR SHARMA", "Mahesh Shrivastava", "Parvez Ahmed", "Vinayak", "Chunni Lal kewat", "Indrajit singh", "Priti sah", "Linux", "Niharika Kumari", "Sabirbhai", "Hardik Sharma", "Amit Kumar", "Hiteshkumar bhayabhai akbari", "Soni", "Sumit", "Sanika patankar", "Shashi Tandan", "Shailesh kamal bahuriya", "Tapan Ghosh", "Debasish Patra", "Krish", "Malek rizwan", "Uday Neogi", "Rajan Kumar", "Ritu mina", "Nirmal mehata", "Nisha kumari", "Brndra fule", "Falguni verma", "Full mani yadav", "SHILPA", "Ram singh pal", "Janardan singh", "Mahendra kumar", "Ashish Kumar", "Ramdas Dasrao Dongare", "Ramdas Dasrao Dongare", "Shri Prakash", "Kundan Choudhary", "GULAM RABBANI", "Harish Pandurang Sonawane", "Ashwani Kumar Dubey", "bapusaheb jadhav", "Ragini Nishad", "Buta Singh", "Premkumar", "ARYAN2026", "Pradeep Kumar", "ABANI  BAGH", "Shalini Raina", "Pradeep Kumar", "Rankita Rani Kanta", "Ankit lanjewar", "Pavabhai", "Saniya raj", "MR MAHI SINGH", "Sunny Thange", "Raje Chouhan", "Adnan Shaikh", "Atif Shaikh", "Dinesh k Dasadiya", "Lisa", "Lisa", "Jitendra Kabiraj", "Ulkatai Yadav", "Surekha M", "Sunny kumar", "Abdul Sattar", "Nitesh namdev mardhekar", "Ashish Kumar", "Vivek Kumar", "Siya Ram", "Sunil ram", "Kiran Kumari", "Rekha devi", "Umakant ram", "Shashikant ram", "Shanti kuvar", "Nilesh Mahajan", "Dhuna kunvar", "Rakesh Kumar", "Ashok bhai Patel", "Chiranjibee bishi", "Kajalsaini", "Subhash sahu", "RAJARAM GANPAT NARVEKAR", "BITU KUMAR", "Manoj Kumar Sahu", "Suman Siyak", "Ajay Kumar", "Suraj Kumar", "FULESHVARI SAHU", "Basant Kumar", "Arvind Kumar", "Ritesh Kumar", "Payalsaini", "ANIL YADAV", "Dageshwar Sahu", "Sahu", "Ramapati", "Pratap Chandra Naik", "Shrikant sutar", "Harvinder Singh", "KAMAL KISHORE", "Pankaj Kumar Mishra", "Elizabeth Jeff", "fatehsingh", "Dinabandhu Baitharu", "Sheela devi", "RAKESH KUMAR", "Fiza", "Ayan Das", "suraj Jaiswal", "Aneesa", "Prem Devi", "Kunwarpal Singh", "OM PRAKASH JAISWAL", "Rajeev Ranjan", "Suman devi", "OM PRAKASH JAISWAL", "Gopallalsaini", "Ramesh Gupta", "Madan Maurya", "Iftekhar Ahmed", "Raju kumar", "Ramanlal damor", "Rajesh Kumar", "Aqa Husnan", "Saroj Bajiya", "Dr.Deepak Shinde", "Md golam sarwar", "Surendra Dhaka", "Avinash Singh", "Sushant jal", "RAGHUNATH PRASAD", "NIRMALA GEDAM", "Shrikant Gabhane", "Revendra Kumar Mandan", "SANJAY KUMAR GEDAM", "Ramesh Chandra Parmar", "Satya sahu", "Rajan Kumar", "Jaswant kumar khande", "Harikesh verma", "Arvind Tiwari", "Arvind Godara", "Ritesh Sahu", "Deepak Singh mayla", "Karam Chand", "Ansari hasan", "Mota Ram Godara", "Pradeep kumar Ghosh", "Jignesh", "Ram", "AMULYA KUMAR SINGH", "RAJAT SHARMA", "Rohit Kumar", "Amisha devi", "avadhesh thakur", "Chandrkant Kharat", "Rajan kumar", "SACHALA SUSHANT MAHARANA", "Prabhakar", "ram nath Yadav", "Vijendra Pratap Singh", "Shahane Alam", "Bhikaji Atmaram walawalkar", "Shahid khan", "Manoj Sagar", "Subhash Sahu", "Parveen Choudhary", "Sourab Chanda", "Mohd azaz", "Sourab Chanda", "Muard khan", "Vikas Tiwari", "Vikas Bahadur Sonkar", "Vinod Anddhale", "MAITALI NARANG", "AYUSH KUMAR", "Vikash", "Aryan My Id", "Namdev Pandit Pawale", "Ramchandra Yadav", "Saroj", "Ritik vaish", "Subhash chandra", "Monit Sharma", "Anjana nayak", "AMBRISH KABIRAJ", "vijayaraghavan", "Chandra Shekhar Saroj", "Ajay Sahani", "sunil vishwakarma", "Ram prtap Yadav", "Amit Edward", "Jagruti A Valand", "Vijay Purti", "Vijay Vishwakarma", "Shubhangi Deshmukh", "Shivanand Choudhary", "Shobha Ukale", "Kishan Pal", "Punit", "Brijesh Kumar", "Jeet Pal", "Vivek", "D Siganiya", "KANTI PRASAD", "Ramjeet Prajapati", "anurag saxena", "HITENPATEL", "Praveen Singh", "PRAMOD RAGHUNATH PATIL", "Chetankumar Bosiya", "Usha", "Fulmati devi", "Alaudin Khan", "Farooq Ahmed Malla", "rishi gupta", "Idrees Mansoori", "Syed Farrukh Mehdi", "Amir Khan", "Ravi kumar", "Amir khan", "Rakesh Gautam", "RadheyShyam Raut", "Atul Roshan", "Dilip kumar kurre", "Rajendra Thapa", "Laxman kumar", "Bhanu Prakash Srivastava", "Rashi", "Gaurav Gupta", "Rajanikanta Mahapatra", "Archana kumari", "Gajendra Sharma", "KUMBA CHANIKYA", "Rajendra Kumar", "Radhika", "Ravinder shah", "Md Gulam Hyder", "Satyam Kumar", "LAXMI MAYA SUBBA", "DOLMA LAMA", "DEEP KR NATH", "Pradeep Kumar", "Sumithra p", "Suresh yadav", "PARMAR VINOD", "Omprakash. Pandey", "Siddhnath tiwari", "Amarjeet Kumar Dubey", "Dheeraj gurjar", "Bikash debnath", "Rajkishor chaurasiya", "Sahdevdinh m gohil", "Md Babar Khan", "Seema Amjire", "Seema Amjire", "Seema Amjire", "Liladhar Zope", "Harishankar Nishad", "Sahejad", "Mithilesh kumar yadav", "Eshvar rathod", "MLM RAJ", "Bhanwari", "Ravishankar ram", "JAISHANKAR PRASAD", "Farzana", "Ratan Gurjar", "PURNA CHANDRA SAHOO", "Sanjeet Kumar Yadav", "JAISHANKAR PRASAD", "MD MUBARAK", "NANDKISHORE", "Mohd Alam", "Sachin sutar", "SANJAY KUMAR RAI", "Rama Shankar", "Sidramappa S Langer", "Ranjeet Yadav", "Ajay Kumar Hajarilal Gupta", "Maya Chaudhary", "SUJIT MONDAL", "Nitesh Yadav", "DIPAK CHAKLASIYA", "Girjashankar", "Divyesh Patel", "Sisodiya Anilbhai champaklal", "Arman Khan", "D P Singh", "Sohan kushwah", "Kuldeep Azad", "RAJAT KUMAR", "Banshidhar Jaiswal", "Usman Khan", "Ahemad Khakhi", "Gyasuddin", "aparnesh mandal", "harjeet singh", "MD Tahir", "Abdul Wakar", "Moni khatoon", "GANGADHAR RAM", "Balbir Singh", "DineshChand saini", "Kelly Jenny Smith", "OMPRAKASH KUSHWAH", "Mahi", "Poonam", "Junaid Qureshi", "Sanjay kumar", "Diwakar kumar", "Narmada Verma", "Ramapati sahu", "Priya digha", "ISHWARI KUMAR SAHU", "K Y MALAK", "Budhiram singh", "raj prajapati", "Tradewithsksahani", "Pravesh Kumar", "Rahul Kaushal", "Sham", "Neha Verma", "Raj Dev", "Sunil Kumar", "Anil Masagi", "AzizAli", "Karamjit", "Solanki gajendra", "Tarlochan Pal singh", "Gk", "Rupesh singh", "OM PRAKASH YADAV", "RAKESH KUMAR", "Mananjay Sarkar", "Kedar singh Thakur", "KRISHAN KUMAR", "Gadadhar Sarkar", "Mukesh Kumar", "Sarojmakwana", "Sanjay Sarkar", "Sadanand Pandey", "S SURYANARAYAN DORA", "RENU GUPTA", "EDEM NARENDRA KUMAR", "Hanuman", "KRISHNA VAMSI KASUVU", "MDKHAN", "Mdkasim", "Manjula kumari", "kaju gupta", "Rahman", "kaju gupta", "Jamila Shaikh", "Pavan Kumar", "Rajat Dutta", "Sambit priyadarsak mohanty", "Anam", "Chander Boss", "Gulzar Ahmed Ganaie", "CHANDRA SEKHAR KASUVU", "Sandeep Kumar", "DINESH KUMAR", "AAKASH", "Sanjay gupta", "Manoj Kumar", "Surendra Yadav", "Sahista", "Jaihind Nishad", "CHHAYANK KUMAR", "Raju Gurjar", "Pandurang Dhondiram Mane", "Sanjay prasad gupta", "HAPPY", "BHARATJI VASHRAMJI KAPDI", "Surendra yadav", "Sunil Kumar", "Manjula Kumari", "SUNIL MISHRA", "Ankush bansal", "Rajatrajyaguru", "LAKHAN", "Swetank kumar", "Pavan Singh", "RAJU", "Sunny", "Shabbeer Hussain", "Shyam Kumar", "Mun King", "Dev Mahendar", "Djdjej", "J Singaniya", "Madhu", "SUBIN VISWAKARMA", "Rajesh Bhanderi", "GULSHAN KUMAR SINGH", "SUBIN VISWAKARMA", "Sudip Sinha", "Maninderjeet singh Wadhwa", "Deeksha sharma", "Ramkumsr", "Norang", "Sarbjeet Singh", "Noor Ahmed", "ANIL SONDKAR", "Girisha J", "Leader pro", "Sushmitha", "Akshay jagdale", "ASHRAFKHAN", "Sharad Mokale", "Girish Patil", "Vinay Chik Baraik", "Sonu kalwar", "Raushan kumar", "Sukhdev Amjire", "B singaniya", "A Singaniya", "Singaniyaa", "Saloni nimawat", "Khalil Shaikh", "SURENDRA KUMAR KAKODIYA", "Bhada Kumbhar", "Dinesh chandra Roy", "Sunil Kumar", "Aashik Patel", "Taiyebi mahir", "Pradeep Kumar", "KAMALESH DEY", "Maniknath", "PradeepKumar", "Prem Kumar", "aansu", "aansu", "Raju Sitaram Talekar", "Ankit", "Manoj Babu lal dube", "Kavita Verma", "Jeetander dhalwal", "PRANAB BORUAH", "Durga Sarkar", "Md Ayub Khan", "Rahul Kumar Saini", "Bajrang Kumar", "Sahil Kashyap", "Ishan", "Suresh Singh", "Dipa Kanta", "Mukesh Verma", "Shyamkar", "Anil yadav", "Rishikesh Pandey", "Pardeep", "Umesh Rana", "Dikshit Dhiman", "Khimaram", "Arvind Kumar Namdev", "Kaushal kishor", "SandeepKumar Niranjan", "Dilip Ghalot", "poonam devi", "Luckey Jangir", "DIXITKUMAR VASANTBHAI", "Anita Maravi", "Khandhar laxmi", "Rohit Kumar", "JOGENDRA MOHANTA", "Arvind Kumar", "UTKARSH SINGH BAIS", "Suraj Patidar", "Sushil kumar Shrivastava", "Gopalrao", "Sahil girkar", "FURQUAN ANSARI", "Pawan Prakash", "SURYAKANT", "Mantu Kumar", "Sumit Pahiwal", "Paramjot Singh", "Rahul", "Shahvez Ansari", "Preeti Vaid", "NUKESH KUMAR", "Honey singh", "LAL KISHOR MAHTO", "Kanu Parmar", "Bushra Khan", "Sanjay Kumar", "Deepak Kumar", "Varinder Pal Singh", "Anup solanki", "Yogita Verma", "Ramesh Parmar", "Jyotish Singh", "Padam chand nahar", "Abanarayan Pathak", "Sandeep Yadav", "Pammi Kaur", "Aba Narayan pathak", "Singh", "Jitendra gujarwadiya", "Rajendra Deshmukh", "Hadfa Matin", "MAYANK DHAWAN", "SalmaBanu Saiyad", "Amrit", "Gippy Raikoti", "Satpaul kumar", "Shiva seba suna", "Ritik", "Satnam Singh", "Avinash Yadav", "Manoj Kumar", "Manpreet Singh", "Anurad Yadavha", "Montu Bharti", "Prashant Singh", "SHIVNANDAN PRASAD", "Shivaka pal", "Manoj Nathaji Babar", "Abhay Arvind Sirdeshpande", "Atul Roshan", "Nutan kumari", "chandan kumar", "Parveen Kumar", "Nasib Singh", "Prakashbhai", "Chetan Malik", "Payal", "Amol Arun Lakule", "Dhiraj Kumar", "Muneshwar Singh", "Sukhdev", "Sanjeev Sharma", "RANBIR SINGH", "Jyoti Namdev", "Neelam vaid", "Khem shankar", "Arun Chaudhary", "Santosh Barman", "Mohammad Ayyub Ansari", "Rajendra Maravi", "Bantysharma", "KISHAN KUMAR MAURYA", "BHARATSINGH", "Digambar Thakur", "Vipin", "Santosh Sahu", "Gagan deep B n suhag chura", "Tanvi vaid", "Rajesh", "DAHYABHAI R BARIYA", "Sumeet Kar", "Shabana", "Dnyaneshwar Rathod", "RAMPHAL", "Naresh kumar saini", "Manoj Kumar", "Varinder Singh", "Aman shukla", "Soni Khatoon", "Pankaj", "Manoj", "Samir Rana", "Mihir valand", "Manish kumar", "Abhishek Kumar", "rajesh", "Mohammad Ayyub Ansari", "Rajesh Kumar", "MUKESH kumar agrawal", "RAJESH", "Ajay", "Ramesh Kumar Prajapati", "Sarita Chhawsaria", "Radheshyam", "MUKESH KUMAR", "Neeraj kumar vaid", "SUNIL MOUJILAL MOREY", "AshutoshBiswas", "Manoj Kumar Prajapati", "Sharda Gedam", "Ram Lakhan Singh", "Shiv Kumar Patel", "rohit arora", "Mohyudeen Abdulgafar Hamdani", "Rahul Narang", "Ganpat Parmar Anand", "Karani Singh Kavia", "Hrisikesh sharma", "Mo Vahid", "Naiemkhan", "Ranjan Kumar Nayak", "Prakash Bhuia", "Aloknath Ramchandra Patole", "Dhiraj", "Sushil Arora", "Vimal Yadav", "Dinesh Kumar Sarwa", "SUDHIR KUMAR TRIPATHY", "Yes saini", "amritpal Singh", "Govind Chhawsaria", "Dhirubhai Manubhai Bajariya", "Ratan Gurjar", "NEERAJ SHARMA", "Shital chandrakant jain", "Girish Kumawat", "Samir Idrishi", "Dekesh", "Satyam Kumar", "Naveen Kumar N", "Nawal", "Anand Ratan Sharma", "Atul Mishra", "Piyush Verma", "Pardeep", "Pradipta Saha", "Bidesh Das", "Uday Kumar N", "Poonam", "SAJJA JAYARAM", "Vinod kumar Pandey", "Arvind kumar Namdev", "Cripto lover", "Solanki Ghanshyam", "Sandeep Parihar", "Tanweer iqubal", "Aryan Tiwari", "Dynamic Leader", "Rohit Rathi", "Piyush sahu", "One time", "Mail Check", "Mlm king", "Max", "Kavin", "Fab", "James", "Dino", "Lord", "Peter", "Moddy", "Alex", "Steven",
      "Aryan Gupta",
      "Krish Verma",
      "Laksh Yadav",
      "Kiara Gupta",
      "Myra Singh",
      "Meher Sharma",
      "Aarohi Verma",
      "Suresh Naidu",
      "Vinod Reddy",
      "Prakash Rao",
      "Mahesh Gowda",
      "Gurpreet Singh"
    ];

    const randomName =
      indianNames[Math.floor(Math.random() * indianNames.length)];

    // 6. Load DummyTransaction model
    const DummyTransaction = require("../models/DummyTransaction");

    // 7. Generate unique NEXG ID
    let randomFakeId = null;

    for (let attempt = 0; attempt < 50; attempt++) {
      const randomNumber = Math.floor(
        1000000 + Math.random() * 9000000
      );

      const candidateId = "NEXG" + randomNumber;

      const [existingUser, existingTransaction] = await Promise.all([
        User.exists({ userId: candidateId }),
        DummyTransaction.exists({ generatedId: candidateId })
      ]);

      if (!existingUser && !existingTransaction) {
        randomFakeId = candidateId;
        break;
      }
    }

    if (!randomFakeId) {
      return res.status(500).json({
        success: false,
        message: "Unable to generate unique NEXG ID. Please try again."
      });
    }

    // 8. Save ONLY dummy promo withdrawal transaction
    await DummyTransaction.create({
      userId: randomFakeId,
      generatedId: randomFakeId,
      name: randomName,
      amount: totalAmt,
      type: "promo_withdraw",
      promoUserId: String(currentUser.userId),
      isPromo: true,
      isDemo: true,
      country: "India",
      countryCode: "IN",
      status: "DEMO",
      description:
        `DEMO/PROMO WITHDRAWAL - No real payment or balance deduction. Amount: $${totalAmt.toFixed(4)} | ID: ${randomFakeId}`,
      createdAt: new Date()
    });

    // 9. Demo report calculation
    const totalFee = Number((totalAmt * 0.10).toFixed(4));
    const netAmountAfterFee = Number((totalAmt - totalFee).toFixed(4));

    const finalReport = {
      totalRequested: totalAmt,
      totalFeeDeducted: totalFee,
      totalNetUSDT: netAmountAfterFee,
      totalToTopupWallet: 0,
      teamSizeTracked: 1000,
      communityPercentage: 100
    };

    // 10. Success response
    return res.status(200).json({
      success: true,
      generatedId: randomFakeId,
      name: randomName,
      message: "Promo withdrawal simulation created successfully.",
      report: finalReport
    });

  } catch (err) {
    console.error("Promo Withdraw Simulation Error:", err);

    return res.status(500).json({
      success: false,
      message: "Server processing error."
    });
  }
});


router.get('/withdrawals/:userId', async (req, res) => {
  try {
    const rawUserId = req.params.userId;
    
    // Agar ID nahi bheji toh error dedo
    if (!rawUserId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    // 🔥 FIX 1: 'WF' ya koi bhi alphabets ko hata kar sirf number nikal lo (Purane users ke liye)
    const numericIdString = String(rawUserId).replace(/\D/g, ''); 
    const userIdNum = Number(numericIdString);

    // 🔥 FIX 2: Bulletproof Query (String "WF..." aur Number dono check karega)
    const query = {
      $or: [
        { userId: rawUserId } // Naye string format ("WF1234567") ke liye
      ]
    };

    // Agar ID me number hai toh usko bhi query me daal do (Purane format ke liye)
    if (numericIdString && !isNaN(userIdNum)) {
      query.$or.push({ userId: userIdNum });
    }

    // 🔥 FIX 3: Sorting 'createdAt' se karni chahiye (Kyunki model mein timestamps true hai)
    const withdrawals = await Withdrawal.find(query).sort({ createdAt: -1, date: -1 });
    
    res.json({ success: true, withdrawals });

  } catch (err) {
    console.error("Withdrawal history error:", err);
    res.status(500).json({ success: false, message: 'Server error fetching withdrawals' });
  }
});

 

  
 

router.get('/history/:userId', async (req, res) => {
  try {
    const rawUserId = req.params.userId; 
    
    // 🔥 FIX 1: 'WF' ya koi bhi alphabets ko hata kar sirf number nikalo
    const numericIdString = String(rawUserId).replace(/\D/g, ''); 
    const userIdNum = Number(numericIdString);

    // Agar ID bilkul galat hai toh 400 bhejo, warna aage badho
    if (!numericIdString || isNaN(userIdNum)) {
      return res.status(400).json({ success: false, history: [], balances: null });
    }

    // 🌟 NAYA LOGIC: Bulletproof Database Query (String aur Number dono match karega)
    const userData = await User.findOne({ 
        $or: [{ userId: userIdNum }, { userId: rawUserId }] 
    }).select('walletBalance usdtBep20Balance').lean();

    // 🚀 ALLOWED TYPES
    const allowedTypes = [
      "deposit",
      "credit_to_wallet",
      "credit",        
      "transfer",
      "usdt_bep20_transfer", 
      "topup",         
      "debit_topup",
      "package_activation",       // 🔥 SENDER KO DEDUCTION DIKHEGA
      // "withdrawal", 
      "manual_credit",
      "manual_debit",
      "fast_track",
      "convert_to_cct", 
      "cct_stake_send",  
      "cct_transfer",
      "fund_transfer_sent",       
      "fund_transfer_received"    
    ];

    // ✨ 2. FAST DATABASE QUERY 
    // 🔥 FIX: Yahan se `fromUserId` aur `toUserId` hata diya! 
    // Ab dusre ki history kisi aur ko nahi dikhegi. Jisne pay kiya hai sirf usko dikhega.
    let txs = await Transaction.find({
      $and: [
        {
          $or: [
            { userId: userIdNum },       
            { userId: rawUserId }
          ]
        },
        { type: { $in: allowedTypes } },
        { description: { $not: /PROMOTION/i } },
        { description: { $not: /auto-pool/i } } 
      ]
    }).sort({ date: -1, createdAt: -1 }).lean();

    // 🛡️ 3. CLEANUP & DECIMAL128 FIX 
    const cleanHistory = txs
      .filter(t => {
        if (t.type === 'fast_track') {
            return String(t.userId) === String(rawUserId) || String(t.userId) === String(userIdNum);
        }
        return true;
      })
      .map(t => {
        let safeAmount = 0;
        let safeGross = 0;

        if (t.amount && t.amount.$numberDecimal) {
            safeAmount = parseFloat(t.amount.$numberDecimal);
        } else {
            safeAmount = parseFloat(t.amount) || 0;
        }

        if (t.grossAmount && t.grossAmount.$numberDecimal) {
            safeGross = parseFloat(t.grossAmount.$numberDecimal);
        } else {
            safeGross = parseFloat(t.grossAmount) || 0;
        }

        return {
          ...t,
          amount: safeAmount,
          grossAmount: safeGross
        };
      });

    // 🌟 4. FINAL RESPONSE
    res.json({ 
        success: true, 
        history: cleanHistory,
        balances: {
            walletBalance: userData?.walletBalance || 0,
            usdtBep20Balance: userData?.usdtBep20Balance || 0
        }
    });

  } catch (err) {
    console.error("Wallet history error:", err);
    res.status(500).json({ success: false, history: [], balances: null });
  }
});

 


const PackageActivation = require("../models/PackageActivation");
const AutoCompoundV2 = require("../models/AutoCompoundV2");


router.get("/topup-history/:userId", async (req, res) => {
  try {
    const rawUserId = String(req.params.userId || "").trim();

    if (!rawUserId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }

    // String aur numeric IDs dono support karo.
    const digits = rawUserId.replace(/\D/g, "");
    const numericId = digits ? Number(digits) : NaN;

    const possibleIds = [rawUserId];

    if (digits && Number.isFinite(numericId)) {
      possibleIds.push(digits, numericId);
    }

    const uniqueIds = [
      ...new Map(
        possibleIds.map((id) => [String(id), id])
      ).values()
    ];

    const toSafeNumber = (value) => {
      if (value == null) return 0;

      if (
        typeof value === "object" &&
        value.$numberDecimal
      ) {
        value = value.$numberDecimal;
      }

      const number = Number(value);
      return Number.isFinite(number) ? number : 0;
    };

    const getRecordDate = (record) =>
      record.startDate ||
      record.createdAt ||
      record.date ||
      null;

    const normaliseId = (value) =>
      String(value || "").trim().toUpperCase();

    // =========================================
    // 1. NORMAL PACKAGE HISTORY
    // =========================================

    const normalPackages = await PackageActivation.find({
      $or: [
        { userId: { $in: uniqueIds } },
        { memberId: { $in: uniqueIds } },
        { purchasedBy: { $in: uniqueIds } }
      ]
    }).lean();

    const normalHistory = normalPackages.map((pkg) => {
      const receiverId = String(
        pkg.memberId || pkg.userId || ""
      ).trim();

      const buyerId = String(
        pkg.purchasedBy ||
        pkg.activatedBy ||
        pkg.fromUserId ||
        ""
      ).trim();

      return {
        _id: String(pkg._id),

        historyType: "package_activation",
        packageType: "Normal Package",

        userId: receiverId,
        memberId: receiverId,
        purchasedBy: buyerId,

        fromUserId: buyerId,
        toUserId: receiverId,

        amount: toSafeNumber(pkg.packageAmount),
        grossAmount: toSafeNumber(pkg.packageAmount),
        packageAmount: toSafeNumber(pkg.packageAmount),

        dailyRoi: toSafeNumber(pkg.dailyRoi),
        totalDays: toSafeNumber(pkg.totalDays),
        daysCompleted: toSafeNumber(pkg.daysCompleted),

        status: pkg.status || "",

        description: "Normal Package Activation",

        date: getRecordDate(pkg),
        createdAt: getRecordDate(pkg)
      };
    });

    // =========================================
    // 2. AUTO COMPOUND HISTORY
    // =========================================

    const autoCompoundPackages = await AutoCompoundV2.find({
      $or: [
        { userId: { $in: uniqueIds } },
        { memberId: { $in: uniqueIds } },
        { purchasedBy: { $in: uniqueIds } },
        { activatedBy: { $in: uniqueIds } },
        { fromUserId: { $in: uniqueIds } }
      ]
    }).lean();

    const autoCompoundHistory = autoCompoundPackages.map((pkg) => {
      // Jisne activate kiya.
      const buyerId = String(
        pkg.purchasedBy ||
        pkg.activatedBy ||
        pkg.fromUserId ||
        ""
      ).trim();

      // Jiske naam par package activate hua.
      const receiverId = String(
        pkg.memberId ||
        pkg.userId ||
        ""
      ).trim();

      return {
        _id: String(pkg._id),

        historyType: "auto_compound_v2",
        packageType: "Auto Compound",

        userId: receiverId,
        memberId: receiverId,
        purchasedBy: buyerId,

        fromUserId: buyerId,
        toUserId: receiverId,

        amount: toSafeNumber(pkg.packageAmount),
        grossAmount: toSafeNumber(pkg.packageAmount),
        packageAmount: toSafeNumber(pkg.packageAmount),

        selectedDays: toSafeNumber(pkg.selectedDays),
        demoDailyRate: toSafeNumber(pkg.demoDailyRate),

        currentBalance: toSafeNumber(pkg.currentBalance),
        daysCompleted: toSafeNumber(pkg.daysCompleted),

        remainingAmount: toSafeNumber(pkg.remainingAmount),
        dailyInstallment: toSafeNumber(pkg.dailyInstallment),

        distributionDays: toSafeNumber(pkg.distributionDays),

        distributionDaysCompleted: toSafeNumber(
          pkg.distributionDaysCompleted
        ),

        status: pkg.status || "",

        description: "Auto Compound Activation",

        date: getRecordDate(pkg),
        createdAt: getRecordDate(pkg)
      };
    });

    // Package collections are the primary activation records.
    const packageHistory = [
      ...normalHistory,
      ...autoCompoundHistory
    ];

    // =========================================
    // 3. TRANSACTION HISTORY
    // =========================================

    const transactions = await Transaction.find({
      $and: [
        {
          $or: [
            { userId: { $in: uniqueIds } },
            { fromUserId: { $in: uniqueIds } },
            { toUserId: { $in: uniqueIds } }
          ]
        },
        {
          $or: [
            { type: { $regex: /topup|activation|package/i } },
            { source: { $regex: /topup|activation|package/i } }
          ]
        },
        {
          description: { $not: /PROMOTION/i }
        }
      ]
    })
      .sort({ createdAt: -1, date: -1 })
      .lean();

    const transactionHistory = transactions.map((tx) => ({
      ...tx,

      _id: String(tx._id),

      historyType: "transaction",

      packageType:
        tx.packageType ||
        tx.plan ||
        "Package Transaction",

      amount: toSafeNumber(tx.amount),
      grossAmount: toSafeNumber(tx.grossAmount),

      purchasedBy: String(
        tx.purchasedBy ||
        tx.fromUserId ||
        ""
      ),

      memberId: String(
        tx.memberId ||
        tx.toUserId ||
        ""
      ),

      fromUserId: String(
        tx.fromUserId ||
        tx.purchasedBy ||
        ""
      ),

      toUserId: String(
        tx.toUserId ||
        tx.memberId ||
        ""
      ),

      createdAt: getRecordDate(tx),
      date: getRecordDate(tx)
    }));

    // =========================================
    // 4. REMOVE DUPLICATE TRANSACTIONS
    // =========================================

    const filteredTransactions = transactionHistory.filter((tx) => {
      const txSender = normaliseId(
        tx.purchasedBy ||
        tx.fromUserId ||
        tx.userId
      );

      const txReceiver = normaliseId(
        tx.memberId ||
        tx.toUserId ||
        tx.userId
      );

      const txAmount = Math.abs(
        toSafeNumber(tx.amount || tx.grossAmount)
      );

      const txDate = tx.createdAt
        ? new Date(tx.createdAt).getTime()
        : NaN;

      const isDuplicate = packageHistory.some((pkg) => {
        const pkgSender = normaliseId(
          pkg.purchasedBy ||
          pkg.fromUserId
        );

        const pkgReceiver = normaliseId(
          pkg.memberId ||
          pkg.toUserId ||
          pkg.userId
        );

        const pkgAmount = Math.abs(
          toSafeNumber(pkg.amount)
        );

        const pkgDate = pkg.createdAt
          ? new Date(pkg.createdAt).getTime()
          : NaN;

        const sameParties =
          txSender &&
          txReceiver &&
          pkgSender &&
          pkgReceiver &&
          txSender === pkgSender &&
          txReceiver === pkgReceiver;

        const sameAmount =
          Math.abs(txAmount - pkgAmount) < 0.000001;

        const closeDate =
          !Number.isFinite(txDate) ||
          !Number.isFinite(pkgDate) ||
          Math.abs(txDate - pkgDate) <= 10 * 60 * 1000;

        return (
          sameParties &&
          sameAmount &&
          closeDate
        );
      });

      return !isDuplicate;
    });

    // =========================================
    // 5. COMBINE HISTORY
    // =========================================

    const combinedHistory = [
      ...packageHistory,
      ...filteredTransactions
    ];

    // =========================================
    // 6. REMOVE SAME COLLECTION DUPLICATES
    // =========================================

    const seen = new Set();

    const uniqueHistory = combinedHistory.filter((record) => {
      const key = `${record.historyType}:${record._id}`;

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });

    // =========================================
    // 7. LATEST FIRST
    // =========================================

    uniqueHistory.sort((a, b) => {
      const dateA = new Date(
        a.createdAt || a.date || 0
      ).getTime();

      const dateB = new Date(
        b.createdAt || b.date || 0
      ).getTime();

      return (
        (Number.isFinite(dateB) ? dateB : 0) -
        (Number.isFinite(dateA) ? dateA : 0)
      );
    });

    return res.json(uniqueHistory);

  } catch (err) {
    console.error("Top-up history error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch top-up history"
    });
  }
});

 
// router.get("/topup-history/:userId", async (req, res) => {
//   try {
//     const rawUserId = req.params.userId; 
    
//     // 🔥 FIX 1: String me se sirf numbers nikalo
//     const numericIdString = String(rawUserId).replace(/\D/g, ''); 
//     const userIdNum = Number(numericIdString);

//     const possibleIds = [rawUserId];
//     if (numericIdString && !isNaN(userIdNum)) {
//       possibleIds.push(userIdNum);
//       possibleIds.push(numericIdString);
//     }

//     let topups = await Transaction.find({ 
//       $and: [
//         {
//           $or: [
//             { userId: { $in: possibleIds } },
//             { fromUserId: { $in: possibleIds } },
//             { toUserId: { $in: possibleIds } }
//           ]
//         },
//         {
//           $or: [
//             { type: { $regex: /topup|activation|package/i } },
//             { source: { $regex: /topup|activation|package/i } }
//           ]
//         }
//       ]
//     }).sort({ createdAt: -1, date: -1 }).lean();

//     // 🔥 FIX 2: amount object ($numberDecimal) ko safe number mein convert karke frontend bhejo
//     const safeTopups = topups.map(t => {
//         let safeAmount = 0;
//         let safeGross = 0;
        
//         if (t.amount && t.amount.$numberDecimal) safeAmount = parseFloat(t.amount.$numberDecimal);
//         else safeAmount = parseFloat(t.amount) || 0;

//         if (t.grossAmount && t.grossAmount.$numberDecimal) safeGross = parseFloat(t.grossAmount.$numberDecimal);
//         else safeGross = parseFloat(t.grossAmount) || 0;

//         return {
//             ...t,
//             amount: safeAmount,
//             grossAmount: safeGross
//         };
//     });

//     res.json(safeTopups); 
//   } catch (err) {
//     console.error("Top-up history error:", err);
//     res.status(500).json({ message: "Failed to fetch top-up history" });
//   }
// });


router.get("/:userId", authMiddleware, async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const loggedInUserId = Number(req.user.userId); 

    // 🔥 SECURITY LOCK
    if (req.user.role !== 'admin' && userId !== loggedInUserId) {
      return res.status(403).json({ success: false, message: "Unauthorized access: You can only view your own profile." });
    }
    
    // 1. User validation 
    const user = await User.findOne({ userId }).select('-password -txnPassword -__v');
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // 🔥 FIX FOR OLD DATA: Reward Income update
    if (!user.totalRewardIncome && user.rewardIncome > 0) {
        user.totalRewardIncome = user.rewardIncome;
        await user.save(); 
    }

    // 2. Lifetime incomes nikalna 
    const life = await getLifetimeIncomes(userId);

    // 3. Current Plan Income calculation
    const planKeys = ["plan1", "plan2", "plan3", "plan4", "plan5", "plan6"];
    let currentTotalPlanIncome = 0;

    planKeys.forEach(key => {
      currentTotalPlanIncome += calculatePackageEarnings(user.packages, key);
    });

    // =========================================================
    // 🔥 NAYA: ACTIVE DOWNLINE TEAM CALCULATION (For Dashboard)
    // =========================================================
    const allUsersForTeam = await User.find({}, 'userId sponsorId isToppedUp').lean();
    const directMap = new Map();
    for (let u of allUsersForTeam) {
        if (u.sponsorId) {
            if (!directMap.has(u.sponsorId)) directMap.set(u.sponsorId, []);
            directMap.get(u.sponsorId).push(u);
        }
    }
    
    let totalPaidTeam = 0;
    let paidDirects = 0;
    let queue = [...(directMap.get(user.userId) || [])];
    
    for (let d of queue) {
        if (d.isToppedUp) paidDirects++;
    }

    while (queue.length > 0) {
        const current = queue.shift();
        if (current.isToppedUp) totalPaidTeam++; 
        const children = directMap.get(current.userId) || [];
        for (let child of children) queue.push(child);
    }

    // Withdrawal ke logic ke hisaab se directs ko minus kar rahe hain
    let validTeamSize = Math.max(0, totalPaidTeam - paidDirects);

    // 🔥 VIP ID Ke Liye Custom Boost
    if (user.userId === "1054948" || user.userId === 1054948) { 
        validTeamSize += 10000; 
    }

    // 4. Final Response 
    res.json({
      success: true,
      user: user, 
      walletBalance: user.walletBalance || 0,
      
      // 🔥 YAHAN ACTIVE DOWNLINE COUNT BHEJ DIYA FRONTEND KE LIYE
      activeDownlineCount: validTeamSize,
      
      // ✅ DASHBOARD LIFETIME TOTALS (Inka data box me dikhta hai)
      income: {
         totalDirectIncome: life.direct || user.totalDirectIncome || user.directIncome || 0,
         totalLevelIncome:  life.level  || user.totalLevelIncome || user.levelIncome || 0,
         totalRewardIncome: life.reward || user.totalRewardIncome || user.rewardIncome || 0,
         totalSpinIncome:   life.spin   || user.totalSpinIncome || user.spinIncome || 0,
         totalFastTrackIncome: user.totalFastTrackIncome || user.fastTrackIncome || 0,
         planIncome: currentTotalPlanIncome || 0,
         
    
      },

      // ✅ CURRENT WITHDRAWABLE BALANCES
      directIncome: user.directIncome || 0,
      levelIncome:  user.levelIncome || 0,
      spinIncome:   user.spinIncome || 0,
      rewardIncome: user.rewardIncome || 0, 
      fastTrackIncome: user.fastTrackIncome || 0, 

      // Sabka total (Staking isme alag rakha hai dashboard design ke hisaab se)
      totalLifetimeIncome: (
        (life.direct || 0) + 
        (life.level || 0) + 
        (currentTotalPlanIncome || 0) + 
        (life.spin || 0) + 
        (life.reward || 0) + 
        (user.totalFastTrackIncome || 0)
      )
    });

  } catch (err) {
    console.error("Fetch Wallet Error:", err);
    res.status(500).json({ success: false, message: "Server error while fetching wallet" });
  }
});

module.exports = router;
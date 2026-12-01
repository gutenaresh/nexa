
const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');

// Normal package controller
const {
    activatePackage,
    getUserPackages
} = require('../controllers/packageController');

const {
    leaderActivateDirect
} = require('../controllers/leaderDirectActivationController');


// Auto Compound V2 model
 
// Normal package activation
router.post('/activate', authMiddleware, activatePackage);

router.post(
  '/leader-activate-direct',
  authMiddleware,
  leaderActivateDirect
);

// User ke normal packages
router.get('/user/:userId', authMiddleware, getUserPackages);

 

module.exports = router;

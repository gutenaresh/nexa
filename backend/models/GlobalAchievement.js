
const mongoose = require("mongoose");

const globalAchievementLevelSchema = new mongoose.Schema(
  {
    level: {
      type: Number,
      required: true,
      min: 1,
      max: 20
    },

    requiredGlobalTeam: {
      type: Number,
      required: true,
      min: 1
    },

    requiredDirects: {
      type: Number,
      required: true,
      min: 0
    },
teamProgressUnlocked: {
  type: Boolean,
  default: false
},

// Per-level saved Team progress
teamProgressCount: {
  type: Number,
  default: 0,
  min: 0
},

// Overall Global Team count at the last progress sync
teamProgressLastGlobalCount: {
  type: Number,
  default: null,
  min: 0
},


 

    teamQualified: {
      type: Boolean,
      default: false
    },

    teamQualifiedAt: {
      type: Date,
      default: null
    },

    qualifyingDirectCount: {
      type: Number,
      default: 0
    },

    qualifyingDirectIds: {
      type: [String],
      default: []
    },

    directQualified: {
      type: Boolean,
      default: false
    },

    directQualifiedAt: {
      type: Date,
      default: null
    },

    payoutStartAt: {
      type: Date,
      default: null
    },

    dailyAmount: {
      type: Number,
      required: true,
      min: 0
    },

    totalReward: {
      type: Number,
      required: true,
      min: 0
    },

    payoutDays: {
      type: Number,
      required: true,
      min: 1
    },

    installmentsPaid: {
      type: Number,
      default: 0
    },

    lastCreditedDate: {
      type: String,
      default: null
    },

    creditedBalance: {
      type: Number,
      default: 0
    },

    totalCredited: {
      type: Number,
      default: 0
    },

    completed: {
      type: Boolean,
      default: false
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

const globalAchievementSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },

       globalTeamCount: {
      type: Number,
      default: 0,
      min: 0
    },

    // Raw Global Team count at the last synchronization
    lastRawGlobalTeamCount: {
      type: Number,
      default: null,
      min: 0
    },

    // True when Global Team count is frozen due to Direct requirement
    globalTeamCountFrozen: {
      type: Boolean,
      default: false
    },

    qualifyingDirectCount: {
      type: Number,
      default: 0,
      min: 0
    },

    // Background Global Team Sync Baseline
backgroundSyncBaselineAt: {
    type: Date,
    default: null
},

    // =====================================================
// ROI BATCH CONTROL
// =====================================================

// Existing batches allowed to continue under old rules.
// Example: [1, 2, 3]
grandfatheredBatches: {
  type: [Number],
  default: []
},

// Indicates that this user's old/new batch status
// has been initialized.
roiBatchMigrationCompleted: {
  type: Boolean,
  default: false
},

    levels: {
      type: [globalAchievementLevelSchema],
      default: []
    },

    totalCreditedBalance: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true,
    minimize: false
  }
);

// Additional indexes
globalAchievementSchema.index({
  "levels.level": 1
});

globalAchievementSchema.index({
  "levels.payoutStartAt": 1
});

module.exports =
  mongoose.models.GlobalAchievement ||
  mongoose.model("GlobalAchievement", globalAchievementSchema);


const mongoose = require("mongoose");

const DummyUserSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    packageType: {
      type: String,
      enum: ["Normal", "Auto Compound V2"],
      default: null
    },

    package: {
      type: Number,
      default: 31,
      min: 0
    },

    durationDays: {
      type: Number,
      default: 0
    },

    promoUserId: {
      type: String,
      trim: true,
      default: null,
      index: true
    },

    country: {
      type: String,
      default: "India"
    },

    countryCode: {
      type: String,
      default: "IN"
    },

    isDummy: {
      type: Boolean,
      default: true,
      immutable: true
    },

    isToppedUp: {
      type: Boolean,
      default: true,
      index: true
    },

    globalPlacementSequence: {
      type: Number,
      default: null,
      unique: true,
      sparse: true
    },

    globalPlacementParentId: {
      type: String,
      default: null,
      index: true
    },

    // Exact Global Placement timestamp
    globalPlacementAt: {
      type: Date,
      default: null,
      index: true
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: false
  }
);

module.exports =
  mongoose.models.DummyUser ||
  mongoose.model("DummyUser", DummyUserSchema);

const mongoose = require("mongoose");

const GlobalTeamCountEventSchema = new mongoose.Schema({
    placementSequence: {
        type: Number,
        required: true,
        unique: true,
        index: true
    },
    userId: {
        type: String,
        required: true,
        index: true
    },
    userType: {
        type: String,
        enum: ["real", "dummy"],
        required: true
    },
    processedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports =
    mongoose.models.GlobalTeamCountEvent ||
    mongoose.model("GlobalTeamCountEvent", GlobalTeamCountEventSchema);
const mongoose = require("mongoose");

const GlobalDailyStatsSchema = new mongoose.Schema({
    date: {
        type: String,
        required: true,
        unique: true
    },

    realUsers: {
        type: Number,
        default: 0
    },

    dummyUsers: {
        type: Number,
        default: 0
    },

    totalUsers: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

module.exports =
    mongoose.models.GlobalDailyStats ||
    mongoose.model("GlobalDailyStats", GlobalDailyStatsSchema);
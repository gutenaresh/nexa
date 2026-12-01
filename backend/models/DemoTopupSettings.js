
const mongoose = require("mongoose");

const DemoTopupSettingsSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "DEMO_TOPUP_SETTINGS",
            unique: true,
            required: true
        },

        dailyDummyTarget: {
            type: Number,
            default: 50,
            min: 0
        },

        intervalMinutes: {
            type: Number,
            default: 10,
            min: 1
        },

        idsPerInterval: {
            type: Number,
            default: 2,
            min: 1
        },

        automationEnabled: {
            type: Boolean,
            default: false
        },

        lastRunAt: {
            type: Date,
            default: null
        },

        updatedBy: {
            type: String,
            default: null
        }
    },
    { timestamps: true }
);

module.exports =
    mongoose.models.DemoTopupSettings ||
    mongoose.model("DemoTopupSettings", DemoTopupSettingsSchema);

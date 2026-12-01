
const mongoose = require('mongoose');

const adminDemoSettingsSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            required: true,
            unique: true,
            default: 'DEMO_TOPUP_SETTINGS',
            index: true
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
    {
        timestamps: true,
        collection: 'admindemosettings'
    }
);

module.exports =
    mongoose.models.AdminDemoSettings ||
    mongoose.model('AdminDemoSettings', adminDemoSettingsSchema);

const mongoose = require("mongoose");

const GlobalPlacementCounterSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        default: "GLOBAL_SINGLE_LEG"
    },
    lastSequence: {
        type: Number,
        default: 0
    },
    initialized: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

module.exports =
    mongoose.models.GlobalPlacementCounter ||
    mongoose.model("GlobalPlacementCounter", GlobalPlacementCounterSchema);
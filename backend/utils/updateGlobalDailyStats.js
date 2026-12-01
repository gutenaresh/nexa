
const GlobalDailyStats = require("../models/GlobalDailyStats");

const updateGlobalDailyStats = async (userType) => {
    const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

    const field =
        userType === "real" ? "realUsers" :
        userType === "dummy" ? "dummyUsers" :
        null;

    if (!field) {
        throw new Error("Invalid global user type");
    }

    return GlobalDailyStats.findOneAndUpdate(
        { date },
        {
            $inc: {
                [field]: 1,
                totalUsers: 1
            }
        },
        {
            upsert: true,
returnDocument: "after",
            setDefaultsOnInsert: true
        }
    );
};

module.exports = updateGlobalDailyStats;

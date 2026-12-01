
// const mongoose = require("mongoose");
// const crypto = require("crypto");
// const GlobalPlacementCounter = require("../models/GlobalPlacementCounter");

// const LOCK_ID = "GLOBAL_SINGLE_LEG_PLACEMENT";
// const LOCK_COLLECTION = "cron_locks";
// const LOCK_TTL_MS = 5 * 60 * 1000;

// const sleep = (ms) =>
//     new Promise(resolve => setTimeout(resolve, ms));

// const acquireGlobalPlacementLock = async (timeoutMs = 30000) => {
//     if (mongoose.connection.readyState !== 1) {
//         throw new Error("MongoDB is not connected");
//     }

//     const collection = mongoose.connection.collection(LOCK_COLLECTION);
//     const owner = `${process.pid}-${crypto.randomUUID()}`;
//     const startedAt = Date.now();

//     while (Date.now() - startedAt < timeoutMs) {
//         const now = new Date();

//         try {
//             const result = await collection.updateOne(
//                 {
//                     _id: LOCK_ID,
//                     $or: [
//                         { expiresAt: { $lte: now } },
//                         { owner }
//                     ]
//                 },
//                 {
//                     $set: {
//                         owner,
//                         expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
//                         updatedAt: now
//                     },
//                     $setOnInsert: {
//                         createdAt: now
//                     }
//                 },
//                 { upsert: true }
//             );

//             if (result.matchedCount === 1 || result.upsertedCount === 1) {
//                 return owner;
//             }
//         } catch (error) {
//             if (error.code !== 11000) {
//                 throw error;
//             }
//         }

//         await sleep(150);
//     }

//     throw new Error("GLOBAL_PLACEMENT_LOCK_TIMEOUT");
// };

// const releaseGlobalPlacementLock = async (owner) => {
//     if (!owner) return;

//     await mongoose.connection
//         .collection(LOCK_COLLECTION)
//         .deleteOne({
//             _id: LOCK_ID,
//             owner
//         });
// };

// const withGlobalPlacementLock = async (callback) => {
//     const owner = await acquireGlobalPlacementLock();

//     try {
//         return await callback();
//     } finally {
//         await releaseGlobalPlacementLock(owner);
//     }
// };

// // Call only while holding the common placement lock.
// const getNextGlobalPlacementSequence = async () => {
//     const counter = await GlobalPlacementCounter.findOneAndUpdate(
//         {
//             key: "GLOBAL_SINGLE_LEG",
//             initialized: true
//         },
//         {
//             $inc: { lastSequence: 1 }
//         },
//         {
//     returnDocument: "after"
// }
//     );

//     if (!counter) {
//         throw new Error("GLOBAL_PLACEMENT_MIGRATION_REQUIRED");
//     }

//     return counter.lastSequence;
// };

// // If saving the user fails, safely return the unused sequence.
// // Call only while still holding the common placement lock.
// const rollbackGlobalPlacementSequence = async (sequence) => {
//     if (!Number.isSafeInteger(sequence)) return;

//     await GlobalPlacementCounter.updateOne(
//         {
//             key: "GLOBAL_SINGLE_LEG",
//             initialized: true,
//             lastSequence: sequence
//         },
//         {
//             $inc: { lastSequence: -1 }
//         }
//     );
// };

// const getPreviousGlobalPlacementUser = async (sequence) => {
//     if (sequence <= 1) return null;

//     const previousSequence = sequence - 1;
//     const User = require("../models/User");
//     const DummyUser = require("../models/DummyUser");

//     const [realUser, dummyUser] = await Promise.all([
//         User.findOne({
//             globalPlacementSequence: previousSequence
//         }).lean(),

//         DummyUser.findOne({
//             globalPlacementSequence: previousSequence
//         }).lean()
//     ]);

//     const previousUser = realUser || dummyUser;

//     if (!previousUser) {
//         throw new Error(
//             `FIFO sequence ${previousSequence} missing`
//         );
//     }

//     return previousUser;
// };

// module.exports = {
//     withGlobalPlacementLock,
//     getNextGlobalPlacementSequence,
//     rollbackGlobalPlacementSequence,
//     getPreviousGlobalPlacementUser
// };



const mongoose = require("mongoose");
const crypto = require("crypto");
const GlobalPlacementCounter = require("../models/GlobalPlacementCounter");

const LOCK_ID = "GLOBAL_SINGLE_LEG_PLACEMENT";
const LOCK_COLLECTION = "cron_locks";
const LOCK_TTL_MS = 5 * 60 * 1000;

const sleep = (ms) =>
  new Promise(resolve => setTimeout(resolve, ms));

const acquireGlobalPlacementLock = async (timeoutMs = 30000) => {
  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB is not connected");
  }

  const collection = mongoose.connection.collection(LOCK_COLLECTION);
  const owner = `${process.pid}-${crypto.randomUUID()}`;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const now = new Date();

    try {
      const result = await collection.updateOne(
        {
          _id: LOCK_ID,
          $or: [
            { expiresAt: { $lte: now } },
            { owner }
          ]
        },
        {
          $set: {
            owner,
            expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
            updatedAt: now
          },
          $setOnInsert: {
            createdAt: now
          }
        },
        { upsert: true }
      );

      if (result.matchedCount === 1 || result.upsertedCount === 1) {
        return owner;
      }
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }

    await sleep(150);
  }

  throw new Error("GLOBAL_PLACEMENT_LOCK_TIMEOUT");
};

const releaseGlobalPlacementLock = async (owner) => {
  if (!owner) return;

  await mongoose.connection
    .collection(LOCK_COLLECTION)
    .deleteOne({
      _id: LOCK_ID,
      owner
    });
};

const withGlobalPlacementLock = async (callback) => {
  const owner = await acquireGlobalPlacementLock();

  try {
    return await callback();
  } finally {
    await releaseGlobalPlacementLock(owner);
  }
};

// Call only while holding the common placement lock.
// Pass the active MongoDB session when using a transaction.
const getNextGlobalPlacementSequence = async (session = null) => {
  const options = {
    returnDocument: "after"
  };

  if (session) {
    options.session = session;
  }

  const counter = await GlobalPlacementCounter.findOneAndUpdate(
    {
      key: "GLOBAL_SINGLE_LEG",
      initialized: true
    },
    {
      $inc: { lastSequence: 1 }
    },
    options
  );

  if (!counter) {
    throw new Error("GLOBAL_PLACEMENT_MIGRATION_REQUIRED");
  }

  return counter.lastSequence;
};

// Normally not needed when sequence increment is inside a transaction.
// Transaction abort automatically rolls back the counter increment.
const rollbackGlobalPlacementSequence = async (
  sequence,
  session = null
) => {
  if (!Number.isSafeInteger(sequence)) return;

  const options = {};

  if (session) {
    options.session = session;
  }

  await GlobalPlacementCounter.updateOne(
    {
      key: "GLOBAL_SINGLE_LEG",
      initialized: true,
      lastSequence: sequence
    },
    {
      $inc: { lastSequence: -1 }
    },
    options
  );
};

// Call only while holding the common placement lock.
const getPreviousGlobalPlacementUser = async (
  sequence,
  session = null
) => {
  if (sequence <= 1) return null;

  const previousSequence = sequence - 1;

  const User = require("../models/User");
  const DummyUser = require("../models/DummyUser");

  let realUserQuery = User.findOne({
    globalPlacementSequence: previousSequence
  }).lean();

  let dummyUserQuery = DummyUser.findOne({
    globalPlacementSequence: previousSequence
  }).lean();

  if (session) {
    realUserQuery = realUserQuery.session(session);
    dummyUserQuery = dummyUserQuery.session(session);
  }

  const [realUser, dummyUser] = await Promise.all([
    realUserQuery,
    dummyUserQuery
  ]);

  const previousUser = realUser || dummyUser;

  if (!previousUser) {
    throw new Error(
      `FIFO sequence ${previousSequence} missing`
    );
  }

  return previousUser;
};

module.exports = {
  withGlobalPlacementLock,
  getNextGlobalPlacementSequence,
  rollbackGlobalPlacementSequence,
  getPreviousGlobalPlacementUser
};

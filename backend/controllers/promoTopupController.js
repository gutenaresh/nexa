
const crypto = require("crypto");

const DummyUser = require("../models/DummyUser");
const DummyTransaction = require("../models/DummyTransaction");

const { countryNames, countriesProbability } = require("../utils/fakeData");

const {
  withGlobalPlacementLock,
  getNextGlobalPlacementSequence,
  rollbackGlobalPlacementSequence,
  getPreviousGlobalPlacementUser
} = require("../utils/globalPlacement");

const updateGlobalDailyStats =
  require("../utils/updateGlobalDailyStats");

const PACKAGE_AMOUNT = 31;

const COUNTRY_LABELS = {
  IN: "India",
  ZA: "South Africa",
  NG: "Nigeria",
  PK: "Pakistan",
  BD: "Bangladesh",
  LK: "Sri Lanka",
  MY: "Malaysia",
  VN: "Vietnam",
  GH: "Ghana",
  KE: "Kenya"
};

const AVAILABLE_COUNTRIES = [
  ...new Set(countriesProbability || [])
].filter((code) =>
  Array.isArray(countryNames[code]) &&
  countryNames[code].some((name) => String(name || "").trim())
);

// ==========================================
// GENERATE UNIQUE NEXG USER ID
// ==========================================

const generateUniqueUserId = async () => {
  for (let i = 0; i < 50; i++) {
    const id = `NEXG${crypto.randomInt(1000000, 10000000)}`;

    const [dummyExists, transactionExists] = await Promise.all([
      DummyUser.exists({ userId: id }),
      DummyTransaction.exists({
        $or: [
          { userId: id },
          { generatedId: id }
        ]
      })
    ]);

    if (!dummyExists && !transactionExists) {
      return id;
    }
  }

  throw new Error("Unable to generate unique NEXG ID");
};

// ==========================================
// GENERATE UNIQUE RANDOM NAME
// ==========================================

const generateUniqueName = async () => {
  const existingUsers = await DummyUser.find(
    {},
    { name: 1, _id: 0 }
  ).lean();

  const usedNames = new Set(
    existingUsers.map((user) =>
      String(user.name || "").trim().toLowerCase()
    )
  );

  const candidates = [];

  for (const countryCode of AVAILABLE_COUNTRIES) {
    for (const rawName of countryNames[countryCode] || []) {
      const name = String(rawName || "").trim();

      if (!name || usedNames.has(name.toLowerCase())) {
        continue;
      }

      candidates.push({
        name,
        countryCode,
        country: COUNTRY_LABELS[countryCode] || countryCode
      });
    }
  }

  const uniqueCandidates = [
    ...new Map(
      candidates.map((item) => [
        item.name.toLowerCase(),
        item
      ])
    ).values()
  ];

  if (!uniqueCandidates.length) {
    throw new Error("No unused names available in fakeData.js");
  }

  return uniqueCandidates[
    crypto.randomInt(0, uniqueCandidates.length)
  ];
};

// ==========================================
// MANUAL PROMO TOPUP
// FIXED $31
// NO REAL WALLET DEDUCTION
// NO MONGODB TRANSACTION
// ==========================================

exports.manualPromoTopup = async (req, res) => {
  try {
    // 1. PROMO ROLE CHECK
    if (String(req.user?.role || "").toLowerCase() !== "promo") {
      return res.status(403).json({
        success: false,
        message: "Only Promo users can create manual topups"
      });
    }

    const promoUserId = String(req.user?.userId || "").trim();

    if (!promoUserId) {
      return res.status(401).json({
        success: false,
        message: "Promo authentication required"
      });
    }

    // 2. USE SAME GLOBAL PLACEMENT LOCK AS AUTOMATIC CRON
    const result = await withGlobalPlacementLock(async () => {
      let sequence = null;
      let dummyUserSaved = false;
      let transactionSaved = false;

      let generatedId = null;

      try {
        // 3. GENERATE ID AND NAME
        generatedId = await generateUniqueUserId();

        const person = await generateUniqueName();

        const generatedName = person.name;
        const country = person.country;
        const countryCode = person.countryCode;

        // 4. GET NEXT FIFO SEQUENCE
        sequence = await getNextGlobalPlacementSequence();

        // 5. FIND PREVIOUS USER FOR PARENT
        const previousUser =
          await getPreviousGlobalPlacementUser(sequence);

        const parentUserId =
          previousUser ? previousUser.userId : null;

        const placementTime = new Date();

        // 6. CREATE DUMMY USER
        const dummyUser = new DummyUser({
          userId: generatedId,
          name: generatedName,
          packageType: "Normal",
          package: PACKAGE_AMOUNT,
          durationDays: 0,
          promoUserId,
          country,
          countryCode,
          isDummy: true,
          isToppedUp: true,
          globalPlacementSequence: sequence,
          globalPlacementParentId: parentUserId,
          globalPlacementAt: placementTime,
          createdAt: placementTime
        });

        await dummyUser.save();
        dummyUserSaved = true;

        // 7. CREATE DUMMY TRANSACTION
        const transaction = new DummyTransaction({
          userId: generatedId,
          generatedId,
          name: generatedName,
          amount: PACKAGE_AMOUNT,
          type: "demo_topup",
          packageType: "Normal",
          promoUserId,
          isPromo: true,
          isDemo: true,
          durationDays: 0,
          country,
          countryCode,
          status: "DEMO",
          description:
            `MANUAL PROMO TOPUP - $${PACKAGE_AMOUNT} - Generated ID: ${generatedId} - No real wallet deduction.`,
          createdAt: placementTime
        });

        await transaction.save();
        transactionSaved = true;

        // 8. UPDATE DAILY STATS
        // Same behavior as automatic Dummy User Cron.
        try {
          await updateGlobalDailyStats("dummy");
        } catch (statsError) {
          console.error(
            "[MANUAL PROMO TOPUP STATS ERROR]",
            statsError.message
          );
        }

        console.log(
          `[MANUAL PROMO TOPUP CREATED] ${generatedId} | ${generatedName} | Package: ${PACKAGE_AMOUNT} | FIFO: ${sequence} | Parent: ${parentUserId || "ROOT"}`
        );

        return {
          userId: generatedId,
          name: generatedName,
          amount: PACKAGE_AMOUNT,
          packageAmount: PACKAGE_AMOUNT,
          packageType: "Normal",
          country,
          countryCode,
          promoUserId,
          globalPlacementSequence: sequence,
          globalPlacementParentId: parentUserId,
          status: "DEMO",
          isPromo: true,
          isDemo: true,
          createdAt: placementTime
        };

      } catch (error) {
        // 9. CLEAN UP PARTIAL RECORDS
        if (generatedId) {
          try {
            await DummyTransaction.deleteMany({
              $or: [
                { userId: generatedId },
                { generatedId }
              ]
            });
          } catch (cleanupError) {
            console.error(
              "[PROMO TOPUP TRANSACTION CLEANUP ERROR]",
              cleanupError.message
            );
          }

          if (dummyUserSaved) {
            try {
              await DummyUser.deleteOne({
                userId: generatedId
              });
            } catch (cleanupError) {
              console.error(
                "[PROMO TOPUP USER CLEANUP ERROR]",
                cleanupError.message
              );
            }
          }
        }

        // 10. ROLLBACK FIFO SEQUENCE IF POSSIBLE
        if (sequence !== null) {
          try {
            await rollbackGlobalPlacementSequence(sequence);
          } catch (rollbackError) {
            console.error(
              "[PROMO TOPUP SEQUENCE ROLLBACK ERROR]",
              rollbackError.message
            );
          }
        }

        throw error;
      }
    });

    // 11. SUCCESS RESPONSE
    return res.status(201).json({
      success: true,
      message: "Manual Promo TopUp created successfully",
      data: result
    });

  } catch (error) {
    console.error("Manual Promo TopUp Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create Manual Promo TopUp",
      error: error.message
    });
  }
};

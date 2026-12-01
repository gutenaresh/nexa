
const User = require("../models/User");
const DummyUser = require("../models/DummyUser");

const {
  countryNames,
  countriesProbability
} = require("./fakeData");

// ==========================================
// UNIQUE DUMMY USER ID: GW + 7 DIGITS
// ==========================================

const generateUniqueDummyId = async () => {
  const MAX_ATTEMPTS = 50;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const random7Digit = Math.floor(
      1000000 + Math.random() * 9000000
    );

    const newUserId = `NEXG${random7Digit}`;

    const [realUser, dummyUser] = await Promise.all([
      User.exists({ userId: newUserId }),
      DummyUser.exists({ userId: newUserId })
    ]);

    if (!realUser && !dummyUser) {
      return newUserId;
    }
  }

  throw new Error("Unable to generate unique GW dummy ID");
};

// ==========================================
// RANDOM DUMMY NAME
// ==========================================

const generateName = () => {
  if (
    !countryNames ||
    !countriesProbability ||
    !Array.isArray(countriesProbability) ||
    countriesProbability.length === 0
  ) {
    return `DemoUser${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const selectedCountry =
    countriesProbability[
      Math.floor(Math.random() * countriesProbability.length)
    ];

  const names = countryNames[selectedCountry];

  if (!Array.isArray(names) || names.length === 0) {
    return `DemoUser${Math.floor(1000 + Math.random() * 9000)}`;
  }

  return names[
    Math.floor(Math.random() * names.length)
  ];
};

module.exports = {
  generateUniqueDummyId,
  generateName
};

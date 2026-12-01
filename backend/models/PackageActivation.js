
const mongoose = require('mongoose');

const packageActivationSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true
    },

    memberId: {
      type: String,
      required: true
    },

    purchasedBy: {
      type: String,
      required: true
    },

    packageAmount: {
      type: Number,
      required: true,
      validate: {
        validator: value => Number(value) === 31,
        message: 'Only the $31 package is allowed.'
      }
    },

    startDate: {
      type: Date,
      default: Date.now
    },

    status: {
      type: String,
      enum: ['active', 'inactive', 'completed'],
      default: 'active',
      index: true
    }
  },
  { timestamps: true }
);

packageActivationSchema.index({
  userId: 1,
  status: 1
});

module.exports = mongoose.model(
  'PackageActivation',
  packageActivationSchema
);

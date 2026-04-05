const mongoose = require('mongoose');

const financialRecordSchema = new mongoose.Schema(
  {
    
    amount: {
      type: mongoose.Schema.Types.Decimal128,
      required: [true, 'Amount is required'],
      validate: {
        validator(val) {
          return parseFloat(val.toString()) > 0;
        },
        message: 'Amount must be greater than 0',
      },
    },
    type: {
      type: String,
      enum: {
        values: ['income', 'expense'],
        message: 'Type must be either income or expense',
      },
      required: [true, 'Type is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
   
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    
    toJSON: {
      transform(_doc, ret) {
        if (ret.amount) ret.amount = parseFloat(ret.amount.toString());
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        if (ret.amount) ret.amount = parseFloat(ret.amount.toString());
        return ret;
      },
    },
  }
);

financialRecordSchema.index({ date: 1 });
financialRecordSchema.index({ category: 1 });
financialRecordSchema.index({ type: 1 });
financialRecordSchema.index({ createdBy: 1 });
financialRecordSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('FinancialRecord', financialRecordSchema);

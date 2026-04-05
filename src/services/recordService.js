const mongoose = require('mongoose');
const FinancialRecord = require('../models/FinancialRecord');


const buildFilter = ({ type, category, startDate, endDate }) => {
  const filter = { isDeleted: false };
  if (type) filter.type = type;
  if (category) filter.category = { $regex: new RegExp(category, 'i') };
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }
  return filter;
};

const createRecord = async (data, userId) => {
  return FinancialRecord.create({
    ...data,
    amount: mongoose.Types.Decimal128.fromString(String(data.amount)),
    createdBy: userId,
  });
};

const getRecords = async (query) => {
  const { type, category, startDate, endDate, page = 1, limit = 10 } = query;
  const filter = buildFilter({ type, category, startDate, endDate });
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [records, total] = await Promise.all([
    FinancialRecord.find(filter)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limitNum),
    FinancialRecord.countDocuments(filter),
  ]);

  return {
    records,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

const getRecordById = async (id) => {
  const record = await FinancialRecord.findOne({ _id: id, isDeleted: false })
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

  if (!record) {
    const err = new Error('Financial record not found.');
    err.statusCode = 404;
    throw err;
  }
  return record;
};

const updateRecord = async (id, data, userId) => {
  const updateData = { ...data, updatedBy: userId };
  if (data.amount !== undefined) {
    updateData.amount = mongoose.Types.Decimal128.fromString(String(data.amount));
  }

  const record = await FinancialRecord.findOneAndUpdate(
    { _id: id, isDeleted: false },
    updateData,
    { new: true, runValidators: true }
  )
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

  if (!record) {
    const err = new Error('Financial record not found.');
    err.statusCode = 404;
    throw err;
  }
  return record;
};

const deleteRecord = async (id, userId) => {
  const record = await FinancialRecord.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, updatedBy: userId },
    { new: true }
  );
  if (!record) {
    const err = new Error('Financial record not found.');
    err.statusCode = 404;
    throw err;
  }
  return record;
};

module.exports = { createRecord, getRecords, getRecordById, updateRecord, deleteRecord };

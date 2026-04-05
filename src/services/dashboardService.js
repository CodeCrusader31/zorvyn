const FinancialRecord = require('../models/FinancialRecord');

const BASE_FILTER = { isDeleted: false };

/**
 * Returns total income, total expenses, and net balance.
 */
const getSummary = async () => {
  const result = await FinancialRecord.aggregate([
    { $match: BASE_FILTER },
    {
      $group: {
        _id: '$type',
        total: { $sum: { $toDouble: '$amount' } },
      },
    },
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;
  result.forEach((r) => {
    if (r._id === 'income') totalIncome = r.total;
    if (r._id === 'expense') totalExpenses = r.total;
  });

  return {
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
  };
};

/**
 * Returns totals grouped by category and type.
 */
const getCategoryTotals = async () =>
  FinancialRecord.aggregate([
    { $match: BASE_FILTER },
    {
      $group: {
        _id: { category: '$category', type: '$type' },
        total: { $sum: { $toDouble: '$amount' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },
    {
      $project: {
        _id: 0,
        category: '$_id.category',
        type: '$_id.type',
        total: 1,
        count: 1,
      },
    },
  ]);


const getMonthlyTrends = async () =>
  FinancialRecord.aggregate([
    { $match: BASE_FILTER },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          type: '$type',
        },
        total: { $sum: { $toDouble: '$amount' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } },
    {
      $project: {
        _id: 0,
        year: '$_id.year',
        month: '$_id.month',
        type: '$_id.type',
        total: 1,
        count: 1,
      },
    },
  ]);


const getRecentActivity = async (limit = 10) =>
  FinancialRecord.find(BASE_FILTER)
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(limit);

module.exports = { getSummary, getCategoryTotals, getMonthlyTrends, getRecentActivity };

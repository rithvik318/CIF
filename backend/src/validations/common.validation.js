import { param, query } from 'express-validator'

// Reusable :id path param validator (positive integer).
export const idParam = [param('id').isInt({ min: 1 }).withMessage('Invalid id.')]

// :docId path param for result-document downloads (Q-7).
export const docIdParam = [param('docId').isInt({ min: 1 }).withMessage('Invalid document id.')]

// Reusable list-query validator: pagination + sorting + search.
export const listQuery = [
  query('page').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('page must be a positive integer.'),
  query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).withMessage('limit must be 1–100.'),
  query('order').optional({ checkFalsy: true }).isIn(['asc', 'desc', 'ASC', 'DESC']).withMessage('order must be asc or desc.'),
  query('search').optional().isString().trim().isLength({ max: 150 }),
]

export default { idParam, listQuery }

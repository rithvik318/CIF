import { body } from 'express-validator'

export const formValidators = {
  create: [
    body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 200 }),
    body('description').optional({ nullable: true }).trim().isLength({ max: 65535 }),
    body('uploadDate').exists().withMessage('Upload date is required.').bail().isISO8601().withMessage('Upload date must be a valid date.'),
  ],
  update: [
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional({ nullable: true }).trim(),
    body('uploadDate').optional({ checkFalsy: true }).isISO8601().withMessage('Upload date must be a valid date.'),
  ],
}

export default formValidators

import { body, param } from 'express-validator'

const keyRule = param('key').isString().trim().notEmpty().isLength({ max: 100 }).withMessage('Invalid setting key.')

export const settingsValidators = {
  keyParam: [keyRule],

  upsertOne: [
    keyRule,
    body('value').exists().withMessage('value is required.').bail().isString().isLength({ max: 65535 }),
    body('description').optional({ nullable: true }).isString().isLength({ max: 255 }),
  ],

  upsertMany: [
    body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array.'),
    body('items.*.key').isString().trim().notEmpty().isLength({ max: 100 }),
    body('items.*.value').exists().withMessage('value is required.').bail().isString(),
    body('items.*.description').optional({ nullable: true }).isString().isLength({ max: 255 }),
  ],
}

export default settingsValidators

import { body } from 'express-validator'

const dateRule = (field, label, optional = false) => {
  const chain = body(field)
  return (optional ? chain.optional({ checkFalsy: true }) : chain.exists().withMessage(`${label} is required.`).bail())
    .isISO8601()
    .withMessage(`${label} must be a valid date (YYYY-MM-DD).`)
}

export const announcementValidators = {
  create: [
    body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 200 }),
    body('description').trim().notEmpty().withMessage('Description is required.'),
    dateRule('publicationDate', 'Publication date'),
    dateRule('expiryDate', 'Expiry date'),
  ],
  update: [
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim().notEmpty(),
    dateRule('publicationDate', 'Publication date', true),
    dateRule('expiryDate', 'Expiry date', true),
  ],
}

export default announcementValidators

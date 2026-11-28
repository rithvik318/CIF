import { body } from 'express-validator'

export const eventValidators = {
  create: [
    body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 200 }),
    body('description').trim().notEmpty().withMessage('Description is required.'),
    body('publishedDate').exists().withMessage('Published date is required.').bail().isISO8601(),
    body('eventDate').exists().withMessage('Event date is required.').bail().isISO8601(),
    body('location').optional({ nullable: true }).trim().isLength({ max: 200 }),
    body('eventType').optional({ nullable: true }).trim().isLength({ max: 100 }),
  ],
  update: [
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim().notEmpty(),
    body('publishedDate').optional({ checkFalsy: true }).isISO8601(),
    body('eventDate').optional({ checkFalsy: true }).isISO8601(),
    body('location').optional({ nullable: true }).trim().isLength({ max: 200 }),
    body('eventType').optional({ nullable: true }).trim().isLength({ max: 100 }),
  ],
}

export default eventValidators

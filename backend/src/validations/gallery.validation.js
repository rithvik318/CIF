import { body } from 'express-validator'

export const galleryValidators = {
  create: [
    body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 200 }),
    body('description').optional({ nullable: true }).trim().isLength({ max: 255 }),
    body('displayOrder').optional({ checkFalsy: true }).isInt({ min: 0 }).withMessage('displayOrder must be a non-negative integer.'),
  ],
  update: [
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional({ nullable: true }).trim().isLength({ max: 255 }),
    body('displayOrder').optional({ checkFalsy: true }).isInt({ min: 0 }),
  ],
}

export default galleryValidators

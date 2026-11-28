import { body } from 'express-validator'
import { PEOPLE_CATEGORIES } from '../utils/constants.js'

export const peopleValidators = {
  create: [
    body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 150 }),
    body('designation').trim().notEmpty().withMessage('Designation is required.').isLength({ max: 150 }),
    body('category').isIn(PEOPLE_CATEGORIES).withMessage(`category must be one of: ${PEOPLE_CATEGORIES.join(', ')}`),
    body('email').optional({ nullable: true, checkFalsy: true }).trim().isEmail().withMessage('A valid email is required.'),
    body('officePhone').optional({ nullable: true }).trim().isLength({ max: 20 }),
    body('officeAddress').optional({ nullable: true }).trim().isLength({ max: 255 }),
    body('website').optional({ nullable: true }).trim().isLength({ max: 255 }),
    body('linkedInstrumentServiceId').optional({ nullable: true, checkFalsy: true }).isInt({ min: 1 }),
    body('displayOrder').optional({ checkFalsy: true }).isInt({ min: 0 }),
  ],
  update: [
    body('name').optional().trim().notEmpty().isLength({ max: 150 }),
    body('designation').optional().trim().notEmpty().isLength({ max: 150 }),
    body('category').optional({ checkFalsy: true }).isIn(PEOPLE_CATEGORIES),
    body('email').optional({ nullable: true, checkFalsy: true }).trim().isEmail(),
    body('officePhone').optional({ nullable: true }).trim().isLength({ max: 20 }),
    body('officeAddress').optional({ nullable: true }).trim().isLength({ max: 255 }),
    body('website').optional({ nullable: true }).trim().isLength({ max: 255 }),
    body('linkedInstrumentServiceId').optional({ nullable: true, checkFalsy: true }).isInt({ min: 1 }),
    body('displayOrder').optional({ checkFalsy: true }).isInt({ min: 0 }),
  ],
}

export default peopleValidators

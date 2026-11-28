import { body, param } from 'express-validator'
import { AVAILABILITY } from '../utils/constants.js'

export const instrumentValidators = {
  create: [
    body('code').trim().notEmpty().withMessage('Service code is required.').isLength({ max: 50 }),
    body('name').trim().notEmpty().withMessage('Service name is required.').isLength({ max: 200 }),
    body('typeId').notEmpty().withMessage('Instrument type is required.').bail().isInt({ min: 1 }),
    body('description').optional({ nullable: true }).trim(),
    body('availability').optional({ checkFalsy: true }).isIn(AVAILABILITY).withMessage(`availability must be one of: ${AVAILABILITY.join(', ')}`),
    body('restorationDate').optional({ checkFalsy: true }).isISO8601().withMessage('A valid estimated resolution date is required.'),
    body('boundaryDays').optional({ checkFalsy: true }).isInt({ min: 0 }).withMessage('Application status boundary (days) must be zero or more.'),
    body('reason').optional({ nullable: true }).isString(),
    body('specifications').optional(),
    body('prices').optional(),
    body('jobOrder').optional(),
    body('technicalStaffId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  ],
  update: [
    body('code').optional().trim().notEmpty().isLength({ max: 50 }),
    body('name').optional().trim().notEmpty().isLength({ max: 200 }),
    body('typeId').optional({ checkFalsy: true }).isInt({ min: 1 }),
    body('description').optional({ nullable: true }).trim(),
    body('availability').optional({ checkFalsy: true }).isIn(AVAILABILITY),
    body('restorationDate').optional({ checkFalsy: true }).isISO8601().withMessage('A valid estimated resolution date is required.'),
    body('boundaryDays').optional({ checkFalsy: true }).isInt({ min: 0 }).withMessage('Application status boundary (days) must be zero or more.'),
    body('reason').optional({ nullable: true }).isString(),
    body('specifications').optional(),
    body('prices').optional(),
    body('jobOrder').optional(),
    body('technicalStaffId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  ],
  imageParam: [
    param('id').isInt({ min: 1 }).withMessage('Invalid id.'),
    param('imageId').isInt({ min: 1 }).withMessage('Invalid image id.'),
  ],
}

export default instrumentValidators

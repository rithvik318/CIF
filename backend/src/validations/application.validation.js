import { body, param } from 'express-validator'

export const applicationValidators = {
  instrumentIdParam: [
    param('instrumentId')
      .isInt({ min: 1 })
      .withMessage('Invalid instrument id.'),
  ],

  // Application submission no longer collects payment.
  // The application charge is calculated server-side and frozen into
  // applications.charge_amount.
  submit: [
    body('instrumentServiceId')
      .notEmpty()
      .withMessage('instrumentServiceId is required.')
      .bail()
      .isInt({ min: 1 })
      .withMessage('Invalid instrument service id.'),
  ],

  // Deferred payment:
  // POST /applications/:id/pay
  //
  // IMPORTANT:
  // There is intentionally NO `amount` field here.
  // The payable amount is taken from the application's frozen
  // `charge_amount` by the backend service.
  pay: [
    body('paymentDate')
      .notEmpty()
      .withMessage('paymentDate is required.')
      .bail()
      .isISO8601()
      .withMessage('paymentDate must be a valid date.'),

    body('utrNumber')
      .trim()
      .notEmpty()
      .withMessage('utrNumber is required.')
      .bail()
      .matches(/^[A-Z0-9]{8,30}$/)
      .withMessage(
        'UTR number must contain only letters and numbers and be 8–30 characters long.'
      ),
  ],
}

export default applicationValidators
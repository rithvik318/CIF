import { body, param } from 'express-validator'
const ADMIN_SETTABLE = ['Sample Received', 'Testing Started', 'Testing Completed']

const DOC_TYPES = ['job_order_pdf', 'payment_summary_pdf', 'result_file', 'payment_receipt']

export const adminApplicationValidators = {
  updateStatus: [
    body('status').isIn(ADMIN_SETTABLE).withMessage(`status must be one of: ${ADMIN_SETTABLE.join(', ')}`),
    body('adminRemarks').optional({ nullable: true }).isString().isLength({ max: 65535 }),
  ],
  docTypeParam: [
    param('docType')
      .custom((v) => DOC_TYPES.includes(v) || /^response_\d+$/.test(v))
      .withMessage('Invalid document type.'),
  ],
}

export default adminApplicationValidators

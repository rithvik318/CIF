// Invoke the real central error handler with a non-operational 500 and print the
// JSON body, so a test can assert prod hides the stack and dev exposes it.
import { errorHandler } from '../../src/middleware/errorHandler.js'

const err = Object.assign(new Error('secret-internal-detail'), { statusCode: 500 })
const req = { method: 'GET', originalUrl: '/x', headers: {} }
let payload = null
const res = { status() { return this }, json(b) { payload = b } }
errorHandler(err, req, res, () => {})
process.stdout.write(JSON.stringify(payload))

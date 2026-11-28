// Wraps async route handlers so rejected promises are forwarded to the central
// error handler instead of crashing the process. Keeps controllers free of
// repetitive try/catch blocks.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

export default asyncHandler

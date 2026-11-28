import env from '../config/env.js'

// Minimal dependency-free logger. Can be swapped for winston/pino later without
// changing call sites. Honours a simple level threshold.
const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 }
const threshold = env.isProd ? LEVELS.info : LEVELS.debug

const stamp = () => new Date().toISOString()

function log(level, args) {
  if (LEVELS[level] > threshold) return
  const prefix = `[${stamp()}] ${level.toUpperCase()}`
  const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log
  fn(prefix, ...args)
}

export const logger = {
  error: (...args) => log('error', args),
  warn: (...args) => log('warn', args),
  info: (...args) => log('info', args),
  debug: (...args) => log('debug', args),
}

export default logger

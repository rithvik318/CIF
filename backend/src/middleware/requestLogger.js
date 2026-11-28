import morgan from 'morgan'
import env from '../config/env.js'
import logger from '../utils/logger.js'

// HTTP request logging. Uses concise output in dev and pipes through the app
// logger so all output shares one format/stream.
const format = env.isProd ? 'combined' : 'dev'

export const requestLogger = morgan(format, {
  stream: { write: (msg) => logger.info(msg.trim()) },
})

export default requestLogger

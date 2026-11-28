// PM2 process definition for the CIF Portal API.
// Usage:  pm2 start ecosystem.config.cjs  (run `npm run migrate` first)
//
// IMPORTANT: fork mode with a single instance. The rate limiter keeps its
// counters in memory, so running multiple instances would split the buckets.
// Use a shared store (e.g. Redis) before scaling to cluster mode.
module.exports = {
  apps: [
    {
      name: 'cif-api',
      script: 'server.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      // Give the graceful shutdown (server.close + pool.end) time to finish
      // before PM2 sends SIGKILL.
      kill_timeout: 10000,
      max_restarts: 10,
      env: {
        NODE_ENV: 'production',
      },
      // Real secrets come from backend/.env (loaded by the app), never from here.
    },
  ],
}

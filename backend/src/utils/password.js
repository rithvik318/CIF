import bcrypt from 'bcryptjs'

// NOTE: using `bcryptjs` (pure-JS, drop-in API-compatible with `bcrypt`) to keep
// the project free of native build steps. Swap the import for `bcrypt` if a
// native build is preferred — the calls below are identical.
const SALT_ROUNDS = 12

export const hashPassword = (plain) => bcrypt.hash(plain, SALT_ROUNDS)

export const comparePassword = (plain, hash) =>
  hash ? bcrypt.compare(plain, hash) : Promise.resolve(false)

export default { hashPassword, comparePassword }

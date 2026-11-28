// Convert snake_case DB rows to camelCase DTOs for the API/frontend.
const toCamelKey = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())

export function toCamel(value) {
  if (Array.isArray(value)) return value.map(toCamel)
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[toCamelKey(k)] = v
    return out
  }
  return value
}

export default toCamel

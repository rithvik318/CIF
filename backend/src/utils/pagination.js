// Shared list-query parsing: pagination, sorting, and search keyword.
// `sortable` is a whitelist of column names so `sort` can be interpolated safely.
export function parseListQuery(query = {}, { sortable = ['id'], defaultSort = 'id', defaultOrder = 'desc', maxLimit = 100, defaultLimit = 20 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit))
  const offset = (page - 1) * limit
  const sort = sortable.includes(query.sort) ? query.sort : defaultSort
  const order = String(query.order || defaultOrder).toLowerCase() === 'asc' ? 'ASC' : 'DESC'
  const search = (query.search || '').trim()
  return { page, limit, offset, sort, order, search }
}

// Build the pagination meta block returned alongside list data.
export function buildMeta(page, limit, total) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
}

export default { parseListQuery, buildMeta }

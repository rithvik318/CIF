import { pool } from '../config/database.js'

// Data access for the optional charge-category pricing layer.
// (charge_categories -> charge_options -> charge_option_prices) plus the
// per-application historical snapshot (application_charge_selections).
export const chargeCategoryModel = {
  // Does this instrument use configurable (charge-category) pricing?
  async hasCategories(instrumentServiceId, conn = pool) {
    const [rows] = await conn.query(
      'SELECT COUNT(*) AS n FROM charge_categories WHERE instrument_service_id = ?',
      [instrumentServiceId]
    )
    return rows[0].n > 0
  },

  // Full nested config for an instrument: categories -> options -> prices.
  async getConfig(instrumentServiceId, conn = pool) {
    const [cats] = await conn.query(
      `SELECT id, name, selection_type, is_required, display_order
         FROM charge_categories WHERE instrument_service_id = ?
        ORDER BY display_order, id`,
      [instrumentServiceId]
    )
    if (cats.length === 0) return []
    const catIds = cats.map((c) => c.id)
    const [opts] = await conn.query(
      `SELECT id, charge_category_id, name, display_order
         FROM charge_options WHERE charge_category_id IN (?)
        ORDER BY display_order, id`,
      [catIds]
    )
    const optIds = opts.map((o) => o.id)
    let prices = []
    if (optIds.length) {
      const [pr] = await conn.query(
        `SELECT charge_option_id, institute_type_id, price
           FROM charge_option_prices WHERE charge_option_id IN (?)`,
        [optIds]
      )
      prices = pr
    }
    const pricesByOption = {}
    for (const p of prices) {
      ;(pricesByOption[p.charge_option_id] ||= []).push({
        instituteTypeId: Number(p.institute_type_id),
        price: Number(p.price),
      })
    }
    const optsByCat = {}
    for (const o of opts) {
      ;(optsByCat[o.charge_category_id] ||= []).push({
        id: o.id,
        name: o.name,
        displayOrder: o.display_order,
        prices: pricesByOption[o.id] || [],
      })
    }
    return cats.map((c) => ({
      id: c.id,
      name: c.name,
      selectionType: c.selection_type,
      isRequired: !!c.is_required,
      displayOrder: c.display_order,
      options: optsByCat[c.id] || [],
    }))
  },

  // Selected options joined with their category + the price for one institute
  // type. Used for authoritative calculation + validation at submission.
  async getOptionsForCalc(optionIds, instituteTypeId, conn = pool) {
    if (!optionIds.length) return []
    const [rows] = await conn.query(
      `SELECT o.id AS option_id, o.name AS option_name,
              c.id AS category_id, c.name AS category_name,
              c.selection_type, c.is_required, c.instrument_service_id,
              p.price
         FROM charge_options o
         JOIN charge_categories c ON c.id = o.charge_category_id
         LEFT JOIN charge_option_prices p
                ON p.charge_option_id = o.id AND p.institute_type_id = ?
        WHERE o.id IN (?)`,
      [instituteTypeId, optionIds]
    )
    return rows
  },

  // Replace an instrument's entire charge-category config in one transaction.
  // Passing an empty array removes configurable pricing (reverts to base price).
  async replaceConfig(instrumentServiceId, categories, conn = pool) {
    await conn.query('DELETE FROM charge_categories WHERE instrument_service_id = ?', [instrumentServiceId])
    for (let ci = 0; ci < categories.length; ci++) {
      const cat = categories[ci]
      const [cr] = await conn.query(
        `INSERT INTO charge_categories (instrument_service_id, name, selection_type, is_required, display_order)
         VALUES (?, ?, ?, ?, ?)`,
        [instrumentServiceId, cat.name, cat.selectionType === 'multiple' ? 'multiple' : 'single', cat.isRequired ? 1 : 0, ci]
      )
      const categoryId = cr.insertId
      const options = Array.isArray(cat.options) ? cat.options : []
      for (let oi = 0; oi < options.length; oi++) {
        const opt = options[oi]
        const [or] = await conn.query(
          `INSERT INTO charge_options (charge_category_id, name, display_order) VALUES (?, ?, ?)`,
          [categoryId, opt.name, oi]
        )
        const optionId = or.insertId
        const prices = Array.isArray(opt.prices) ? opt.prices : []
        for (const pr of prices) {
          if (pr.instituteTypeId == null || pr.price == null || pr.price === '') continue
          await conn.query(
            `INSERT INTO charge_option_prices (charge_option_id, institute_type_id, price) VALUES (?, ?, ?)`,
            [optionId, Number(pr.instituteTypeId), Number(pr.price)]
          )
        }
      }
    }
  },

  // Historical snapshot for an application.
  async insertSelections(applicationId, selections, conn = pool) {
    for (const sel of selections) {
      await conn.query(
        `INSERT INTO application_charge_selections
           (application_id, charge_category_id, charge_option_id, category_name, option_name, unit_price)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [applicationId, sel.categoryId ?? null, sel.optionId ?? null, sel.categoryName, sel.optionName, sel.unitPrice]
      )
    }
  },

  async getSelectionsByApplication(applicationId, conn = pool) {
    const [rows] = await conn.query(
      `SELECT charge_category_id, charge_option_id, category_name, option_name, unit_price
         FROM application_charge_selections WHERE application_id = ? ORDER BY id`,
      [applicationId]
    )
    return rows.map((r) => ({
      categoryId: r.charge_category_id,
      optionId: r.charge_option_id,
      categoryName: r.category_name,
      optionName: r.option_name,
      unitPrice: Number(r.unit_price),
    }))
  },
}

export default chargeCategoryModel

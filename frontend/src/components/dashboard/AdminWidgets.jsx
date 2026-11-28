import { Plus, Pencil, Trash2 } from 'lucide-react'

export function AdminPageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-navy">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, trend, accent = 'iitblue' }) {
  const accents = {
    iitblue: 'bg-iitblue-light text-iitblue',
    gold: 'bg-amber-50 text-gold-dark',
    emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600',
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <span className={`grid h-11 w-11 place-items-center rounded-lg ${accents[accent]}`}>
          <Icon className="h-5 w-5" />
        </span>
        {trend && <span className="text-xs font-semibold text-emerald-600">{trend}</span>}
      </div>
      <p className="mt-4 text-2xl font-bold text-navy">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  )
}

// Generic admin table. Pass onEdit(row)/onDelete(row) to enable row actions.
export function DataTable({ columns, rows, onAdd, addLabel = 'Add new', title, onEdit, onDelete, emptyMessage }) {
  const showActions = onEdit || onDelete
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {(title || onAdd) && (
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          {title && <h3 className="font-semibold text-navy">{title}</h3>}
          {onAdd && (
            <button
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-iitblue-dark"
            >
              <Plus className="h-4 w-4" /> {addLabel}
            </button>
          )}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              {columns.map((c) => (
                <th key={c.key} className="px-5 py-3 font-semibold">
                  {c.label}
                </th>
              ))}
              {showActions && <th className="px-5 py-3 text-right font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, i) => (
              <tr key={row.id ?? i} className="transition hover:bg-slate-50/70">
                {columns.map((c) => (
                  <td key={c.key} className="px-5 py-3.5 text-slate-700">
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
                {showActions && (
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(row)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-iitblue-light hover:text-iitblue"
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(row)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + (showActions ? 1 : 0)} className="px-5 py-12 text-center text-sm text-slate-400">
                  {emptyMessage || `Nothing here yet. Use “${addLabel}” to add the first entry.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

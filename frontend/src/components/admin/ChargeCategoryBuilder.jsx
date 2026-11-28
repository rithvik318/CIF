import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import { Input, Select } from '@/components/forms/Input'

// Builder for optional configurable pricing on an instrument.
// value: [{ name, selectionType, isRequired, options:[{ name, prices:{[tid]:val} }] }]
// Leaving it empty means the instrument keeps its base price.
export default function ChargeCategoryBuilder({ value = [], onChange, instituteTypes = [] }) {
  const cats = value

  const update = (next) => onChange(next)
  const patchCat = (ci, patch) => update(cats.map((c, i) => (i === ci ? { ...c, ...patch } : c)))
  const move = (ci, dir) => {
    const j = ci + dir
    if (j < 0 || j >= cats.length) return
    const next = [...cats]
    ;[next[ci], next[j]] = [next[j], next[ci]]
    update(next)
  }

  const addCategory = () =>
    update([...cats, { name: '', selectionType: 'single', isRequired: true, options: [{ name: '', prices: {} }] }])
  const removeCategory = (ci) => update(cats.filter((_, i) => i !== ci))

  const addOption = (ci) => patchCat(ci, { options: [...cats[ci].options, { name: '', prices: {} }] })
  const removeOption = (ci, oi) => patchCat(ci, { options: cats[ci].options.filter((_, i) => i !== oi) })
  const patchOption = (ci, oi, patch) =>
    patchCat(ci, { options: cats[ci].options.map((o, i) => (i === oi ? { ...o, ...patch } : o)) })
  const setOptionPrice = (ci, oi, tid, val) => {
    const opt = cats[ci].options[oi]
    patchOption(ci, oi, { prices: { ...opt.prices, [tid]: val } })
  }

  return (
    <div className="space-y-4">
      {cats.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No charge categories. This instrument uses its <span className="font-medium text-slate-700">base price</span> above.
          Add a category only if pricing depends on selectable options.
        </p>
      )}

      {cats.map((cat, ci) => (
        <div key={ci} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          {/* category header */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-500">Category name</label>
              <Input
                value={cat.name}
                onChange={(e) => patchCat(ci, { name: e.target.value })}
                placeholder="e.g. Analysis"
              />
            </div>
            <div className="w-40">
              <label className="mb-1 block text-xs font-semibold text-slate-500">Selection</label>
              <Select value={cat.selectionType} onChange={(e) => patchCat(ci, { selectionType: e.target.value })}>
                <option value="single">Single choice</option>
                <option value="multiple">Multiple choice</option>
              </Select>
            </div>
            <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={cat.isRequired}
                onChange={(e) => patchCat(ci, { isRequired: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-iitblue"
              />
              Required
            </label>
            <div className="flex gap-1">
              <button type="button" onClick={() => move(ci, -1)} disabled={ci === 0} title="Move up"
                className="grid h-10 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 disabled:opacity-40 hover:text-navy">
                <ChevronUp className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => move(ci, 1)} disabled={ci === cats.length - 1} title="Move down"
                className="grid h-10 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 disabled:opacity-40 hover:text-navy">
                <ChevronDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => removeCategory(ci)} title="Delete category"
                className="grid h-10 w-9 place-items-center rounded-lg border border-rose-200 bg-white text-rose-500 hover:bg-rose-50">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* options */}
          <div className="mt-4 space-y-3">
            {cat.options.map((opt, oi) => (
              <div key={oi} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-2">
                  <Input
                    value={opt.name}
                    onChange={(e) => patchOption(ci, oi, { name: e.target.value })}
                    placeholder="Option name (e.g. Imaging)"
                    className="flex-1"
                  />
                  <button type="button" onClick={() => removeOption(ci, oi)} title="Remove option"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:text-rose-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {/* institution-wise prices */}
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {instituteTypes.map((it) => (
                    <div key={it.id}>
                      <label className="mb-0.5 block text-[11px] leading-tight text-slate-500">{it.name}</label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">₹</span>
                        <Input
                          type="number" min="0" step="0.01"
                          value={opt.prices?.[it.id] ?? ''}
                          onChange={(e) => setOptionPrice(ci, oi, it.id, e.target.value)}
                          placeholder="0.00"
                          className="pl-6"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <button type="button" onClick={() => addOption(ci)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-iitblue hover:text-iitblue-dark">
              <Plus className="h-4 w-4" /> Add Option
            </button>
          </div>
        </div>
      ))}

      <button type="button" onClick={addCategory}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-iitblue/40 bg-iitblue-50 px-4 py-2 text-sm font-semibold text-iitblue hover:bg-iitblue-light">
        <Plus className="h-4 w-4" /> Add Charge Category
      </button>
    </div>
  )
}

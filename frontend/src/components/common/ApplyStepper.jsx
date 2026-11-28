import { Check } from 'lucide-react'

const steps = ['Job Order', 'Pricing', 'Payment', 'Confirmation']

// current: 0-based index of the active step
export default function ApplyStepper({ current }) {
  return (
    <div className="mx-auto mb-10 max-w-3xl">
      <ol className="flex items-center">
        {steps.map((label, i) => {
          const done = i < current
          const active = i === current
          return (
            <li key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center">
                <span
                  className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold transition ${
                    done
                      ? 'bg-emerald-500 text-white'
                      : active
                      ? 'bg-iitblue text-white ring-4 ring-iitblue-light'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <span
                  className={`mt-2 hidden text-xs font-medium sm:block ${
                    active ? 'text-iitblue' : 'text-slate-400'
                  }`}
                >
                  {label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`mx-2 h-0.5 flex-1 rounded-full transition ${
                    done ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

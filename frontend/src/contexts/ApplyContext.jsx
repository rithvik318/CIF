import { createContext, useContext, useState, useMemo } from 'react'
import { useParams, Outlet } from 'react-router-dom'
import { applicationService } from '@/services'

// Holds the in-progress application across the multi-step apply wizard
// (Job Order → Pricing → Payment) and performs the single multipart submit.
const ApplyCtx = createContext(null)

export function ApplyProvider() {
  const { slug: instrumentId } = useParams() // route param carries the instrument id
  const [instrument, setInstrument] = useState(null)
  const [responses, setResponses] = useState({}) // { [fieldId]: value | string[] }
  const [files, setFiles] = useState({}) // { [fieldId]: File }
  const [price, setPrice] = useState(null)
  const [chargeOptionIds, setChargeOptionIds] = useState([]) // selected charge-option ids (if any)
  const [ready, setReady] = useState(false) // job-order step completed
  const [result, setResult] = useState(null) // { id, applicationCode, ... }

  const setResponse = (fieldId, value) => setResponses((r) => ({ ...r, [fieldId]: value }))
  const setFile = (fieldId, file) => setFiles((f) => ({ ...f, [fieldId]: file }))

  const submit = async () => {
    // The new workflow takes NO payment at submission. Only job-order responses,
    // files and the selected charge options are sent.
    const fd = new FormData()
    fd.append('instrumentServiceId', instrumentId)
    const payload = Object.entries(responses)
      .filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0))
      .map(([fieldId, value]) => ({ fieldId: Number(fieldId), value }))
    fd.append('responses', JSON.stringify(payload))
    for (const [fieldId, file] of Object.entries(files)) if (file) fd.append(`file_${fieldId}`, file)
    if (chargeOptionIds.length) fd.append('chargeOptionIds', JSON.stringify(chargeOptionIds))

    const res = await applicationService.submit(fd)
    setResult(res)
    return res
  }

  const value = useMemo(
    () => ({
      instrumentId,
      instrument,
      setInstrument,
      responses,
      setResponse,
      files,
      setFile,
      price,
      setPrice,
      chargeOptionIds,
      setChargeOptionIds,
      ready,
      setReady,
      result,
      submit,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [instrumentId, instrument, responses, files, price, chargeOptionIds, ready, result]
  )

  return (
    <ApplyCtx.Provider value={value}>
      <Outlet />
    </ApplyCtx.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApply() {
  const ctx = useContext(ApplyCtx)
  if (!ctx) throw new Error('useApply must be used within an ApplyProvider')
  return ctx
}

import { SECCIONES_CIP, NORMAS_AREA_RURAL, CampoCip } from './cipCampos'

const inputCls = 'w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dom-navy/30'

interface Props {
  detalle: Record<string, string>
  onChange: (d: Record<string, string>) => void
}

export function DatosCip({ detalle, onChange }: Props) {
  const set = (k: string, v: string) => onChange({ ...detalle, [k]: v })

  const campo = (c: CampoCip) => {
    const v = detalle[c.k] ?? ''
    if (c.tipo === 'check') {
      return (
        <label key={c.k} className="flex items-center gap-2 text-sm px-3 py-2 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
          <input type="checkbox" checked={v === 'Si'} onChange={e => set(c.k, e.target.checked ? 'Si' : '')} />
          {c.label}
        </label>
      )
    }
    return (
      <div key={c.k} className={c.tipo === 'area' ? 'col-span-2' : ''}>
        <label className="block text-xs font-medium text-gray-600 mb-1">{c.label}</label>
        {c.tipo === 'sino' ? (
          <select className={inputCls} value={v} onChange={e => set(c.k, e.target.value)}>
            <option value="">—</option>
            <option value="SI">Sí</option>
            <option value="NO">No</option>
          </select>
        ) : c.tipo === 'area_terreno' ? (
          <select className={inputCls} value={v} onChange={e => set(c.k, e.target.value)}>
            <option value="">—</option>
            <option value="URBANA">Urbana</option>
            <option value="EXTENSION_URBANA">Extensión urbana</option>
            <option value="RURAL">Rural</option>
          </select>
        ) : c.tipo === 'area' ? (
          <textarea rows={3} className={`${inputCls} resize-none`} value={v} onChange={e => set(c.k, e.target.value)} />
        ) : (
          <input className={inputCls} placeholder={c.placeholder} value={v} onChange={e => set(c.k, e.target.value)} />
        )}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wide">Datos del Informe Previo (Formulario 5.2 MINVU)</h2>
        <button type="button" onClick={() => onChange({ ...detalle, ...NORMAS_AREA_RURAL })}
          className="text-[11px] font-semibold text-dom-navy border border-dom-navy/30 rounded-full px-3 py-1 hover:bg-dom-navy/5">
          Cargar normas del Área Rural
        </button>
      </div>

      <div className="space-y-2">
        {SECCIONES_CIP.map((s, i) => (
          <details key={s.titulo} open={i === 0} className="border border-gray-200 rounded-xl">
            <summary className="cursor-pointer select-none px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 rounded-xl">
              {s.titulo}
            </summary>
            <div className="grid grid-cols-2 gap-3 p-4 pt-2">{s.campos.map(campo)}</div>
          </details>
        ))}
      </div>
    </div>
  )
}

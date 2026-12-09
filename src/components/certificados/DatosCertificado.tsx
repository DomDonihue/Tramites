import { TipoCertificado } from '../../types'

type Campo = {
  k: string
  label: string
  tipo?: 'texto' | 'sino' | 'fecha' | 'area'
  placeholder?: string
}

// Datos propios de cada tipo de certificado; se guardan en `detalle` y se usan al imprimir.
const CAMPOS: Partial<Record<TipoCertificado, Campo[]>> = {
  URBANIZACION: [
    { k: 'pavimentada', label: 'Vía pavimentada', tipo: 'sino' },
    { k: 'agua', label: 'Red de agua potable', tipo: 'sino' },
    { k: 'alcantarillado', label: 'Alcantarillado', tipo: 'sino' },
    { k: 'alumbrado', label: 'Alumbrado público', tipo: 'sino' },
  ],
  RURALIDAD: [
    { k: 'sector', label: 'Sector (opcional)', placeholder: 'Sector Rinconada de Doñihue' },
    { k: 'anio_plano', label: 'Plano Regulador vigente desde el año', placeholder: '1988' },
  ],
  VIVIENDA_SOCIAL: [
    { k: 'superficie', label: 'Superficie total (m²)', placeholder: '50,00' },
    { k: 'permiso_n', label: 'Permiso de Edificación N°', placeholder: '094/2010' },
    { k: 'permiso_fecha', label: 'Fecha del permiso', tipo: 'fecha' },
    { k: 'recepcion_n', label: 'Recepción Definitiva N°', placeholder: '094/2010' },
    { k: 'recepcion_fecha', label: 'Fecha de la recepción', tipo: 'fecha' },
  ],
  ZONIFICACION: [
    { k: 'area', label: 'Área donde se emplaza', placeholder: 'ÁREA RURAL' },
    { k: 'prc_anio', label: 'Plan Regulador Comunal vigente desde el año', placeholder: '1988' },
    { k: 'usos', label: 'Usos de suelo permitidos', tipo: 'area' },
    { k: 'altura', label: 'Altura máxima edificación', placeholder: 'Aislada/Rasante.' },
    { k: 'agrupamiento', label: 'Sistema de agrupamiento', placeholder: 'Aislado.' },
    { k: 'coef_constructibilidad', label: 'Coef. de constructibilidad', placeholder: '1' },
    { k: 'rasante', label: 'Rasante', placeholder: '70°.' },
    { k: 'distanciamientos', label: 'Distanciamientos', placeholder: 'Art. 2.6.3. DS 47' },
    { k: 'cierros_altura', label: 'Cierros: altura (mts)', placeholder: '1,8' },
    { k: 'cierros_transparencia', label: 'Cierros: transparencia (%)', placeholder: '65' },
    { k: 'ochavos', label: 'Ochavos', placeholder: '4 Mts.' },
  ],
}

const AREA_RURAL: Record<string, string> = {
  area: 'ÁREA RURAL',
  prc_anio: '1988',
  usos: 'Vivienda Unifamiliar y actividades agrícolas, Equipamiento y otros usos acogidos al Art. 55 LGUC con IFC.',
  altura: 'Aislada/Rasante.',
  agrupamiento: 'Aislado.',
  coef_constructibilidad: '1',
  rasante: '70°.',
  distanciamientos: 'Art. 2.6.3. DS 47',
  cierros_altura: '1,8',
  cierros_transparencia: '65',
  ochavos: '4 Mts.',
}

export const TIPOS_CON_DATOS: TipoCertificado[] = ['NUMERO', 'URBANIZACION', 'RURALIDAD', 'VIVIENDA_SOCIAL', 'ZONIFICACION']

const inputCls = 'w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dom-navy/30'

interface Props {
  tipo: TipoCertificado
  detalle: Record<string, string>
  onChange: (d: Record<string, string>) => void
}

export function DatosCertificado({ tipo, detalle, onChange }: Props) {
  const campos = CAMPOS[tipo] ?? []
  const set = (k: string, v: string) => onChange({ ...detalle, [k]: v })

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wide">Datos del certificado</h2>
        {tipo === 'ZONIFICACION' && (
          <button type="button" onClick={() => onChange({ ...detalle, ...AREA_RURAL })}
            className="text-[11px] font-semibold text-dom-navy border border-dom-navy/30 rounded-full px-3 py-1 hover:bg-dom-navy/5">
            Cargar condiciones de Área Rural
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {campos.map(c => (
          <div key={c.k} className={c.tipo === 'area' ? 'col-span-2' : ''}>
            <label className="block text-xs font-medium text-gray-600 mb-1">{c.label}</label>
            {c.tipo === 'sino' ? (
              <select className={inputCls} value={detalle[c.k] || 'Si'} onChange={e => set(c.k, e.target.value)}>
                <option value="Si">Sí</option>
                <option value="No">No</option>
              </select>
            ) : c.tipo === 'area' ? (
              <textarea rows={2} className={`${inputCls} resize-none`} value={detalle[c.k] ?? ''} onChange={e => set(c.k, e.target.value)} />
            ) : (
              <input type={c.tipo === 'fecha' ? 'date' : 'text'} className={inputCls} placeholder={c.placeholder}
                value={detalle[c.k] ?? ''} onChange={e => set(c.k, e.target.value)} />
            )}
          </div>
        ))}

        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">Firma el certificado</label>
          <select className={inputCls} value={detalle.firmante || 'matias'} onChange={e => set('firmante', e.target.value)}>
            <option value="matias">Matias Espinoza Brizuela — Director de obras (s)</option>
            <option value="douglas">Douglas Seguel Cisterna — Director de obras</option>
          </select>
        </div>
      </div>
    </div>
  )
}

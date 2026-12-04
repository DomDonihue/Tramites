import { useState, useEffect, useMemo, useRef, FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Save, ArrowLeft, Upload, X, FileText, CheckCircle, Loader2, AlertCircle, Plus } from 'lucide-react'
import { db } from '../lib/data'
import { useAuth } from '../lib/auth'
import { Expediente, Categoria, Etapa, TIPOS_POR_CATEGORIA, CATEGORIA_LABELS, ETAPA_LABELS, ESTADO_CONFIG } from '../types'
import { useToast } from '../hooks/useToast'
import { ToastContainer } from '../components/ui/Toast'
import { generarRutaRepositorio } from '../lib/repositorio'
import { ArchivoRepositorio, spListarArchivosRepositorio, spMoverCarpetaRepositorio, spSubirArchivoRepositorio } from '../lib/sharepoint'
import { getChecklist, ItemChecklist } from '../lib/checklistDocs'
import { registrosPorRol } from '../lib/rol'

const CAMPOS_PROPIEDAD = ['propietario', 'direccion', 'profesional', 'patente_profesional'] as const

interface ArchivoEnCola {
  itemId:   string   // id del ItemChecklist al que pertenece (o 'extra' para adicionales)
  file:     File
  tipo_doc: string
  estado:   'pendiente' | 'subiendo' | 'ok' | 'error'
  url?:     string
}

const EMPTY: Omit<Expediente, 'id' | 'created_at' | 'updated_at' | 'documentos'> = {
  ano:                 new Date().getFullYear(),
  numero:              '',
  propietario:         '',
  rol_avaluo:          '',
  direccion:           '',
  profesional:         '',
  patente_profesional: '',
  categoria:           'PERMISOS_EDIFICACION',
  tipo_tramite:        'OBRA_NUEVA',
  etapa:               'PERMISO',
  estado:              'en_revision',
  superficie_m2:       undefined,
  total_pesos:         undefined,
  caja:                undefined,
  num_permiso:         '',
  observaciones:       '',
  fuente:              'manual',
}

// Debe vivir fuera de ExpedienteFormPage: si se define adentro, React lo trata como
// un componente nuevo en cada render y los campos pierden el foco al escribir.
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1.5">{label}</label>
      {children}
    </div>
  )
}

export function ExpedienteFormPage() {
  const { id }     = useParams<{ id?: string }>()
  const isEdit     = !!id
  const navigate   = useNavigate()
  const { user, can } = useAuth()
  const { toasts, addToast, removeToast } = useToast()

  const [form, setForm]               = useState({ ...EMPTY })
  // Documentos ya guardados en la carpeta del expediente en SharePoint
  const [docs, setDocs]               = useState<ArchivoRepositorio[]>([])
  const [cargandoDocs, setCargandoDocs] = useState(false)
  const [rutaOriginal, setRutaOriginal] = useState<string | null>(null)
  const [cola, setCola]               = useState<ArchivoEnCola[]>([])
  const [dragOver, setDragOver]       = useState(false)
  const [saving, setSaving]           = useState(false)

  useEffect(() => {
    if (isEdit && id) {
      const exp = db.getExpediente(id)
      if (exp) {
        const { id: _id, created_at, updated_at, documentos, ...rest } = exp
        setForm(rest)
        const ruta = generarRutaRepositorio(exp)
        setRutaOriginal(ruta)
        setCargandoDocs(true)
        spListarArchivosRepositorio(ruta)
          .then(setDocs)
          .catch(() => addToast('No se pudieron leer los documentos del expediente.', 'error'))
          .finally(() => setCargandoDocs(false))
      }
    }
  }, [id, isEdit])

  const set = (key: string, val: unknown) => {
    setForm(prev => {
      const next = { ...prev, [key]: val }
      if (key === 'categoria') {
        const tipos = TIPOS_POR_CATEGORIA[val as Categoria]
        next.tipo_tramite = tipos[0]
      }
      return next
    })
  }

  // Lo que el sistema ya tiene registrado para el ROL escrito (expedientes y certificados)
  const registrosRol = useMemo(() => registrosPorRol(form.rol_avaluo, id), [form.rol_avaluo, id])
  const autoRelleno = useRef<Partial<Record<typeof CAMPOS_PROPIEDAD[number], string>> | null>(null)
  const [precargadoDe, setPrecargadoDe] = useState('')

  // Al escribir el ROL de un expediente nuevo se precargan propietario, dirección y
  // profesional del trámite más reciente de ese ROL (ampliaciones, regularizaciones, etc.),
  // solo en casillas vacías. Si el ROL sigue cambiando, se quita lo que se había precargado.
  const cambiarRol = (val: string) => {
    const base = { ...form, rol_avaluo: val }
    if (!isEdit) {
      const previo = autoRelleno.current
      if (previo) {
        CAMPOS_PROPIEDAD.forEach(k => { if (previo[k] !== undefined && (base[k] ?? '') === previo[k]) base[k] = '' })
        autoRelleno.current = null
      }
      const ultimo = registrosPorRol(val).expedientes[0]
      if (ultimo) {
        const puesto: Partial<Record<typeof CAMPOS_PROPIEDAD[number], string>> = {}
        CAMPOS_PROPIEDAD.forEach(k => {
          const dato = ultimo[k] ?? ''
          if (!base[k] && dato) { base[k] = dato; puesto[k] = dato }
        })
        autoRelleno.current = puesto
        setPrecargadoDe(Object.keys(puesto).length ? `Expediente ${ultimo.numero}` : '')
      } else {
        setPrecargadoDe('')
      }
    }
    setForm(base)
  }

  // Adjunta un archivo a un ítem del checklist
  const adjuntarAItem = (item: ItemChecklist, files: FileList | null) => {
    if (!files || files.length === 0) return
    const file = files[0]
    setCola(prev => {
      // Reemplaza si ya había uno para ese ítem
      const sinEste = prev.filter(a => a.itemId !== item.id)
      return [...sinEste, { itemId: item.id, file, tipo_doc: item.tipo_doc, estado: 'pendiente' }]
    })
  }

  // Archivo adicional libre (no asociado al checklist)
  const agregarAdicional = (files: FileList | null) => {
    if (!files) return
    Array.from(files).forEach(file => {
      setCola(prev => [...prev, { itemId: 'extra', file, tipo_doc: 'OTRO', estado: 'pendiente' }])
    })
  }

  const quitarDeCola = (itemId: string, idx?: number) => {
    if (idx !== undefined) {
      setCola(prev => prev.filter((_, i) => i !== idx))
    } else {
      setCola(prev => prev.filter(a => a.itemId !== itemId))
    }
  }

  // Guarda el expediente y sube los archivos a SharePoint
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)

    let expedienteId = id

    try {
      if (isEdit && id) {
        db.updateExpediente(id, form)
      } else {
        // El nombre y no el id, para que sea legible también en SharePoint
        const nuevo = db.createExpediente({ ...form, created_by: user?.nombre })
        expedienteId = nuevo.id
      }

      const expCompleto = expedienteId ? db.getExpediente(expedienteId) : undefined
      const ruta = expCompleto ? generarRutaRepositorio(expCompleto) : null

      // Si cambiaron los datos que forman la carpeta, los documentos ya guardados se mueven con ella
      if (ruta && rutaOriginal && rutaOriginal !== ruta) {
        try { await spMoverCarpetaRepositorio(rutaOriginal, ruta); setRutaOriginal(ruta) }
        catch { addToast('No se pudo mover la carpeta de documentos a la nueva ubicación.', 'error') }
      }

      // Subir archivos en cola a la carpeta del expediente
      let errores = 0
      if (cola.length > 0 && ruta) {
        for (let i = 0; i < cola.length; i++) {
          const archivo = cola[i]
          if (archivo.estado === 'ok') continue
          setCola(prev => prev.map((a, idx) => idx === i ? { ...a, estado: 'subiendo' } : a))
          try {
            const subido = await spSubirArchivoRepositorio(archivo.file, ruta, archivo.itemId)
            setDocs(prev => [...prev, subido])
            setCola(prev => prev.map((a, idx) => idx === i ? { ...a, estado: 'ok', url: subido.url } : a))
          } catch {
            errores++
            setCola(prev => prev.map((a, idx) => idx === i ? { ...a, estado: 'error' } : a))
          }
        }
      }

      if (errores) {
        // No se sale del formulario: el funcionario ve qué archivos fallaron y puede reintentar
        addToast(`El expediente se guardó, pero ${errores} archivo(s) no se pudieron subir. Presiona guardar para reintentar.`, 'error')
        return
      }
      addToast(isEdit ? 'Expediente actualizado.' : 'Expediente registrado.', 'success')
      setTimeout(() => navigate('/buscar'), 1500)
    } catch (err) {
      addToast('Error al guardar. Intenta de nuevo.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const tipos = TIPOS_POR_CATEGORIA[form.categoria as Categoria] || []
  const esDJ = form.categoria === 'DECLARACION_JURADA'

  const inputCls = "w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dom-navy/30 focus:border-dom-navy"

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-xl text-gray-500">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">{isEdit ? 'Editar expediente' : 'Nuevo expediente'}</h1>
          <p className="text-sm text-gray-500">{isEdit ? `Expediente ${form.numero}` : 'Registrar nuevo trámite DOM'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* ── Datos principales ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">Datos del expediente</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Field label="N° Expediente">
              <input className={inputCls} value={form.numero} onChange={e => set('numero', e.target.value)} placeholder="2025-0001" />
            </Field>
            <Field label="Año">
              <input className={inputCls} type="number" value={form.ano} onChange={e => set('ano', +e.target.value)} min={1980} max={2099} />
            </Field>
            <Field label="N° Permiso">
              <input className={inputCls} value={form.num_permiso || ''} onChange={e => set('num_permiso', e.target.value)} placeholder="01/2025" />
            </Field>
            <Field label="Categoría">
              <select className={inputCls} value={form.categoria} onChange={e => set('categoria', e.target.value)}>
                {Object.entries(CATEGORIA_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Tipo de trámite">
              <select className={inputCls} value={form.tipo_tramite} onChange={e => set('tipo_tramite', e.target.value)}>
                {tipos.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
              </select>
            </Field>
            <Field label="Etapa">
              <select className={inputCls} value={form.etapa} onChange={e => set('etapa', e.target.value as Etapa)}>
                {Object.entries(ETAPA_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <div className="col-span-2 md:col-span-3">
              <Field label="Estado">
                <div className="flex gap-2 flex-wrap">
                  {Object.entries(ESTADO_CONFIG).map(([k, v]) => (
                    <button key={k} type="button"
                      onClick={() => set('estado', k)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all"
                      style={form.estado === k ? { background: v.bg, color: v.color, borderColor: v.color } : { borderColor: '#e5e7eb', color: '#6b7280' }}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          </div>
        </div>

        {/* ── Propietario ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">
            {esDJ ? 'Datos del declarante' : 'Propietario y ubicación'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label={esDJ ? 'Declarante *' : 'Propietario *'}>
              <input className={inputCls} value={form.propietario} onChange={e => set('propietario', e.target.value)} placeholder="Nombre completo" required />
            </Field>
            <Field label="Rol de avalúo *">
              <input className={inputCls} value={form.rol_avaluo} onChange={e => cambiarRol(e.target.value)} placeholder="113-19" required />
            </Field>
            {(registrosRol.expedientes.length > 0 || registrosRol.certificados.length > 0) && (
              <div className="md:col-span-2 rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-900">
                <p className="font-semibold">
                  Este ROL ya tiene {registrosRol.expedientes.length} expediente{registrosRol.expedientes.length !== 1 ? 's' : ''}
                  {' '}y {registrosRol.certificados.length} certificado{registrosRol.certificados.length !== 1 ? 's' : ''} registrado{registrosRol.certificados.length !== 1 ? 's' : ''}.
                </p>
                {registrosRol.expedientes.length > 0 && (
                  <ul className="mt-1.5 space-y-0.5">
                    {registrosRol.expedientes.slice(0, 5).map(e => (
                      <li key={e.id}>
                        <span className="font-mono">{e.numero}</span> · {e.tipo_tramite.replace(/_/g, ' ')} · {e.ano} · {ESTADO_CONFIG[e.estado]?.label ?? e.estado} · {e.propietario}
                      </li>
                    ))}
                    {registrosRol.expedientes.length > 5 && <li>… y {registrosRol.expedientes.length - 5} más</li>}
                  </ul>
                )}
                {precargadoDe && (
                  <p className="mt-1.5 text-green-700">
                    Se precargaron los datos vacíos (propietario, dirección, profesional) desde el {precargadoDe}. Puedes corregirlos.
                  </p>
                )}
              </div>
            )}
            <div className="md:col-span-2">
              <Field label="Dirección">
                <input className={inputCls} value={form.direccion} onChange={e => set('direccion', e.target.value)} placeholder="Calle y número" />
              </Field>
            </div>
            {!esDJ && (
              <>
                <Field label="Profesional responsable">
                  <input className={inputCls} value={form.profesional} onChange={e => set('profesional', e.target.value)} placeholder="Nombre del arquitecto o ingeniero" />
                </Field>
                <Field label="Patente profesional">
                  <input className={inputCls} value={form.patente_profesional || ''} onChange={e => set('patente_profesional', e.target.value)} placeholder="Ej: 12.345" />
                </Field>
              </>
            )}
          </div>
        </div>

        {/* ── Valores (solo para trámites no-DJ) ── */}
        {!esDJ && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">Valores y medidas</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <Field label="Superficie (m²)">
                <input className={inputCls} type="number" step="0.01" value={form.superficie_m2 || ''} onChange={e => set('superficie_m2', e.target.value ? +e.target.value : undefined)} placeholder="0.00" />
              </Field>
              <Field label="Total ($)">
                <input className={inputCls} type="number" value={form.total_pesos || ''} onChange={e => set('total_pesos', e.target.value ? +e.target.value : undefined)} placeholder="0" />
              </Field>
              <Field label="Caja">
                <input className={inputCls} type="number" value={form.caja || ''} onChange={e => set('caja', e.target.value ? +e.target.value : undefined)} placeholder="1" />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Observaciones">
                <textarea className={`${inputCls} resize-none`} rows={3} value={form.observaciones || ''} onChange={e => set('observaciones', e.target.value)} placeholder="Notas adicionales…" />
              </Field>
            </div>
          </div>
        )}

        {/* ── Observaciones para DJ ── */}
        {esDJ && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">Contenido de la declaración</h2>
            <Field label="Descripción / Motivo de la declaración">
              <textarea className={`${inputCls} resize-none`} rows={4} value={form.observaciones || ''} onChange={e => set('observaciones', e.target.value)} placeholder="Describa el objeto de la declaración jurada…" />
            </Field>
          </div>
        )}

        {/* ── Checklist de documentos ── */}
        {(() => {
          const checklist: ItemChecklist[] = getChecklist(form.categoria, form.etapa)
          const extras = cola.filter(a => a.itemId === 'extra')
          // Guardados que no corresponden a un ítem del checklist actual (adicionales o de otra etapa)
          const otrosGuardados = docs.filter(d => !checklist.some(item => item.id === d.item))

          return (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
                <FileText size={15} className="text-dom-navy" /> Documentos del trámite
              </h2>
              <p className="text-xs text-gray-400 mb-4">Adjunta un archivo por cada documento. Los requeridos están marcados con <span className="text-red-400">*</span></p>

              <div className="space-y-3">
                {checklist.map(item => {
                  const enCola  = cola.find(a => a.itemId === item.id)
                  // El más reciente de ese ítem (si se reemplazó, el anterior queda guardado como historial)
                  const guardado = [...docs].reverse().find(d => d.item === item.id)

                  return (
                    <div key={item.id} className={`rounded-xl border px-4 py-3 flex items-center gap-3 transition-colors ${
                      enCola?.estado === 'ok' || guardado ? 'bg-green-50 border-green-200' :
                      enCola                              ? 'bg-blue-50 border-blue-200' :
                                                            'bg-gray-50 border-gray-200'
                    }`}>
                      {/* Estado */}
                      <div className="shrink-0">
                        {enCola?.estado === 'ok' || guardado
                          ? <CheckCircle size={18} className="text-green-600" />
                          : enCola?.estado === 'subiendo'
                          ? <Loader2 size={18} className="animate-spin text-blue-500" />
                          : enCola?.estado === 'error'
                          ? <AlertCircle size={18} className="text-red-500" />
                          : enCola
                          ? <FileText size={18} className="text-blue-500" />
                          : <div className={`w-4.5 h-4.5 rounded-full border-2 ${item.requerido ? 'border-red-300' : 'border-gray-300'}`} />
                        }
                      </div>

                      {/* Nombre */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800">
                          {item.label}
                          {item.requerido && <span className="text-red-400 ml-1">*</span>}
                        </p>
                        {enCola && (
                          <p className="text-xs text-gray-500 truncate">{enCola.file.name}</p>
                        )}
                        {guardado && !enCola && (
                          <p className="text-xs text-green-600 truncate">{guardado.nombre}</p>
                        )}
                      </div>

                      {/* Acciones */}
                      <div className="shrink-0 flex items-center gap-2">
                        {guardado && !enCola && (
                          <a href={guardado.url} target="_blank" rel="noreferrer"
                            className="text-xs text-dom-navy hover:underline px-2 py-1 rounded-lg hover:bg-white">
                            Ver
                          </a>
                        )}
                        {enCola && enCola.estado === 'pendiente' && (
                          <button type="button" onClick={() => quitarDeCola(item.id)}
                            className="text-xs text-red-400 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-white">
                            Quitar
                          </button>
                        )}
                        {!enCola && (
                          <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-1.5 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-600">
                            <Upload size={12} /> {guardado ? 'Reemplazar' : 'Adjuntar'}
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.dwg,.doc,.docx" className="hidden"
                              onChange={e => adjuntarAItem(item, e.target.files)} />
                          </label>
                        )}
                      </div>
                    </div>
                  )
                })}

                {/* Documentos ya guardados fuera del checklist */}
                {otrosGuardados.map(doc => (
                  <div key={doc.rutaServidor} className="rounded-xl border px-4 py-3 flex items-center gap-3 bg-green-50 border-green-200">
                    <CheckCircle size={18} className="text-green-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{doc.nombre}</p>
                      <p className="text-xs text-green-600">Documento adicional guardado</p>
                    </div>
                    <a href={doc.url} target="_blank" rel="noreferrer"
                      className="text-xs text-dom-navy hover:underline px-2 py-1 rounded-lg hover:bg-white">Ver</a>
                  </div>
                ))}

                {/* Documentos adicionales */}
                {extras.map((archivo, i) => (
                  <div key={`extra-${i}`} className="rounded-xl border px-4 py-3 flex items-center gap-3 bg-amber-50 border-amber-200">
                    <FileText size={18} className="text-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-amber-700 font-medium truncate">{archivo.file.name}</p>
                      <p className="text-xs text-amber-500">Documento adicional</p>
                    </div>
                    <button type="button" onClick={() => quitarDeCola('extra', cola.findIndex((a, idx) => a.itemId === 'extra' && idx === cola.indexOf(archivo)))}
                      className="text-gray-400 hover:text-red-500"><X size={13} /></button>
                  </div>
                ))}

                {/* Botón agregar adicional */}
                <label className="cursor-pointer flex items-center gap-2 px-4 py-2.5 border border-dashed border-gray-300 rounded-xl hover:border-dom-navy hover:bg-blue-50 transition-colors text-sm text-gray-500 hover:text-dom-navy">
                  <Plus size={15} /> Agregar otro documento
                  <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.dwg,.doc,.docx" className="hidden"
                    onChange={e => agregarAdicional(e.target.files)} />
                </label>
              </div>

              <p className="text-xs text-gray-400 mt-4">
                {cargandoDocs
                  ? 'Buscando documentos guardados…'
                  : 'Los archivos se suben a la carpeta del expediente en SharePoint al guardar.'}
              </p>
            </div>
          )
        })()}

        {/* ── Acciones ── */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-dom-navy text-white text-sm font-medium rounded-xl hover:bg-dom-navy-dark transition-colors disabled:opacity-60"
          >
            {saving
              ? <><Loader2 size={15} className="animate-spin" /> Guardando…</>
              : <><Save size={16} /> {isEdit ? 'Guardar cambios' : 'Registrar expediente'}</>
            }
          </button>
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2.5 text-sm border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}

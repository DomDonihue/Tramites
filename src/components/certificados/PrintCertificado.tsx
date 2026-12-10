import { Certificado, TIPO_CERT_LABELS } from '../../types'
import { Fragment } from 'react'
import { OBRAS_URBANIZACION } from './cipCampos'

const MUNICIPALIDAD = 'Doñihue'
const REGION = 'O\'Higgins'
const DOM_DIRECTOR = 'Director de Obras Municipales'

function fmtDate(s?: string) {
  if (!s) return ''
  const [y, m, d] = s.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

interface Props { cert: Certificado }

function certificadoSegunTipo(cert: Certificado) {
  if (cert.tipo === 'NUMERO') return <CertNumero cert={cert} />
  if (cert.tipo === 'URBANIZACION') return <CertUrbanizacion cert={cert} />
  if (cert.tipo === 'ZONIFICACION') return <CertZonificacion cert={cert} />
  if (cert.tipo === 'RURALIDAD') return <CertRuralidad cert={cert} />
  if (cert.tipo === 'VIVIENDA_SOCIAL') return <CertViviendaSocial cert={cert} />
  if (cert.tipo === 'AFECTACION_UTILIDAD_PUBLICA') return <CertAfectacion cert={cert} />
  if (cert.tipo === 'INFORMACIONES_PREVIAS') return <CertInfoPrevias cert={cert} />
  return <CertGenerico cert={cert} />
}

export function PrintCertificado({ cert }: Props) {
  const contenido = certificadoSegunTipo(cert)
  if (cert.estado !== 'BORRADOR') return contenido
  // Borrador: se puede imprimir para revisión, con la marca de agua sobre todo el documento.
  return (
    <div className="relative overflow-hidden">
      {contenido}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" aria-hidden="true">
        <span className="select-none font-bold tracking-[0.2em] text-[110px] text-red-600/20 -rotate-[35deg] border-[10px] border-red-600/20 px-8 rounded-2xl">
          BORRADOR
        </span>
      </div>
    </div>
  )
}

/* ── Estilos comunes ── */
const headerBox = 'border border-gray-400 text-[10px] px-1.5 py-0.5'
const tdCell = 'border border-gray-400 px-1.5 py-1 text-[10px]'
const thCell = 'border border-gray-400 px-1.5 py-1 text-[10px] font-bold bg-amber-100'

/* ══════════════════════════════════════════════
   CERTIFICADOS EN FORMATO CARTA (los que se entregan en la Dirección de Obras)
   Número, Urbanización, Zonificación, Ruralidad y Vivienda Social
══════════════════════════════════════════════ */
const SIGNERS = {
  douglas: { nombre: 'Douglas Seguel Cisterna', cargo: 'Director de obras', intro: 'Constructor Civil, Director de Obras de la I. Municipalidad de Doñihue', iniciales: 'DSC' },
  matias:  { nombre: 'Matias Espinoza Brizuela', cargo: 'Director de obras (s)', intro: 'Director de Obras (s) de la I. Municipalidad de Doñihue', iniciales: 'MEB' },
}
const firmanteDe = (cert: Certificado) => cert.detalle?.firmante === 'douglas' ? SIGNERS.douglas : SIGNERS.matias

const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
const UNIDADES = ['','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve']
const DECENAS = ['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa']

function palabras(n: number): string {
  if (n < 30) return UNIDADES[n]
  const d = Math.floor(n / 10), u = n % 10
  return u ? `${DECENAS[d]} y ${UNIDADES[u]}` : DECENAS[d]
}

// "2026-12-07" → "siete días del mes de diciembre del año dos mil veintiséis"
function fechaEnLetras(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  const dia = palabras(d).replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un')
  const anio = y >= 2000 && y < 2100 ? `dos mil${y > 2000 ? ' ' + palabras(y - 2000) : ''}` : String(y)
  return `${dia} ${d === 1 ? 'día' : 'días'} del mes de ${MESES[m - 1]} del año ${anio}`
}

// "2010-12-22" → "22 de diciembre del 2010"
function fechaLarga(iso?: string): string {
  if (!iso) return '****'
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} de ${MESES[m - 1]} del ${y}`
}

const titleCase = (t: string) => t.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())
const iniciales = (nombre?: string) => (nombre ?? '').split(/\s+/).filter(Boolean).map(p => p[0]).join('')
const calleDe = (c: Certificado) => [c.direccion, c.numero_domicilio ? `N°${c.numero_domicilio}` : ''].filter(Boolean).join(' ')

function fechaEmision(cert: Certificado): string {
  const h = new Date()
  const hoy = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`
  // Si ya se entregó, la fecha de emisión es la de entrega; si no, la de hoy.
  return cert.estado === 'ENTREGADO' && cert.fecha_entrega ? cert.fecha_entrega : hoy
}

const PARRAFO = 'text-[15px] leading-[1.7] text-justify indent-[14mm]'
const FUENTE_CARTA = { fontFamily: '"Times New Roman", Times, serif' }
const MARCO_CARTA = 'bg-white mx-auto text-black font-serif max-w-[210mm] min-h-[297mm] px-[18mm] py-[14mm] flex flex-col print:p-[14mm] print:min-h-0 print:h-[265mm]'

function Extiende({ texto = 'Se extiende el presente certificado a petición del interesado para ser presentado con los fines que estime conveniente.' }: { texto?: string }) {
  return <p className={`mt-[10mm] ${PARRAFO}`}>{texto}</p>
}

function EmitidoVigencia({ cert, vigencia = 'DOCE MESES' }: { cert: Certificado; vigencia?: string }) {
  return (
    <>
      <p className={`mt-[9mm] ${PARRAFO} font-bold italic`}>Emitido en {MUNICIPALIDAD}, a {fechaEnLetras(fechaEmision(cert))}. -</p>
      <p className="mt-[8mm] text-[13px] italic">VIGENCIA DEL CERTIFICADO: {vigencia}</p>
    </>
  )
}

function FirmaPie({ cert }: { cert: Certificado }) {
  const f = firmanteDe(cert)
  const autor = iniciales(cert.created_by || cert.funcionario).toLowerCase()
  return (
    <>
      <div className="mt-auto pt-[18mm] flex justify-end">
        <div className="text-center w-[80mm]">
          <div className="border-t border-gray-800 pt-1">
            <p className="font-bold italic text-[14px]">{f.nombre}</p>
            <p className="font-bold italic text-[14px]">{f.cargo}</p>
          </div>
        </div>
      </div>
      <div className="mt-[8mm] text-[10px] leading-tight">
        <p><b>{f.iniciales}</b>{autor ? <i>/{autor}</i> : null}</p>
        <p>C.c. Archivo D.O.M.</p>
      </div>
      <div className="mt-[8mm] text-center text-[11px] italic text-slate-400">
        <p>I. Municipalidad de Doñihue, Dirección De Obras</p>
        <p>Avenida Estación N° 344 – Fono: 072 2 959200 – Anexo 2053</p>
      </div>
    </>
  )
}

function Casilla({ marcada, texto }: { marcada: boolean; texto: string }) {
  return (
    <span className="inline-flex items-center gap-4">
      <span className="inline-flex w-[22px] h-[18px] border border-gray-800 items-center justify-center text-[13px] font-bold leading-none">{marcada ? 'X' : ''}</span>
      <span className="font-bold text-[13px]">{texto}</span>
    </span>
  )
}

function Carta({ cert, titulo, children }: { cert: Certificado; titulo: string; children: React.ReactNode }) {
  return (
    <div className={MARCO_CARTA} style={FUENTE_CARTA}>
      <div className="relative min-h-[40mm]">
        <img src={`${import.meta.env.BASE_URL}escudo-donihue.png`} alt="Escudo de Doñihue" className="absolute left-0 top-0 h-[34mm] w-auto" />
        <p className="absolute right-0 top-[8mm] font-bold italic text-[15px]">N°{cert.numero}</p>
        <p className="absolute left-0 right-0 top-[14mm] text-center font-bold text-[13px] pl-[24mm]">{titulo}</p>
      </div>
      <p className="mt-[6mm] text-center font-bold text-[13px] uppercase">Dirección de Obras - I. Municipalidad de {MUNICIPALIDAD}</p>
      <div className="mt-[3mm] flex justify-center gap-[34mm]">
        <Casilla marcada={cert.urbano_rural === 'URBANO'} texto="URBANO" />
        <Casilla marcada={cert.urbano_rural === 'RURAL'} texto="RURAL" />
      </div>
      {children}
      <FirmaPie cert={cert} />
    </div>
  )
}

/* ── Número ── */
function CertNumero({ cert }: Props) {
  return (
    <Carta cert={cert} titulo="CERTIFICADO DE NÚMERO">
      <p className={`mt-[16mm] ${PARRAFO}`}>
        El director de Obras Municipales que suscribe certifica que, al predio ubicado en{' '}
        <b>{calleDe(cert) || '****'}</b> al lote<b>{cert.lote || '****'}</b> de la <b>manzana {cert.manzana || '****'}</b>,
        Localidad o loteo {cert.localidad || MUNICIPALIDAD}, Rol de Avalúo SII <b>N°{cert.rol_avaluo || '****'}</b>,
        le ha sido asignado el <b>Número:</b>
      </p>
      <div className="mt-[12mm] flex justify-center">
        <div className="min-w-[60mm] border border-gray-400 px-8 py-3 text-center font-bold text-[18px]">{cert.numero_asignado || ''}</div>
      </div>
      <Extiende />
      <EmitidoVigencia cert={cert} />
    </Carta>
  )
}

/* ── Urbanización ── */
function CertUrbanizacion({ cert }: Props) {
  const d = cert.detalle ?? {}
  const servicios: [string, string][] = [
    ['Vía pavimentada', d.pavimentada || 'Si'],
    ['Red de agua Potable', d.agua || 'Si'],
    ['Alcantarillado', d.alcantarillado || 'Si'],
    ['Alumbrado Público', d.alumbrado || 'Si'],
  ]
  return (
    <Carta cert={cert} titulo="CERTIFICADO">
      <p className={`mt-[14mm] ${PARRAFO}`}>
        El director de Obras Municipales que suscribe certifica que el predio ubicado en <b>{calleDe(cert) || '****'}</b>,
        correspondiente al lote{cert.lote || '***'}, de la manzana {cert.manzana || '****'}, Localidad {cert.localidad || MUNICIPALIDAD},
        Rol de Avalúo SII <b>N°{cert.rol_avaluo || '****'}</b>, enfrenta una vía con <b>Urbanización</b>, pues cuenta con:
      </p>
      <ul className="mt-[6mm] pl-[24mm] text-[15px] leading-[1.9] list-disc">
        {servicios.map(([nombre, valor]) => <li key={nombre} className="italic">{nombre}: {valor}</li>)}
      </ul>
      <Extiende texto="Se extiende el presente certificado a petición del interesado para ser presentado con los fines que estime conveniente. -" />
      <EmitidoVigencia cert={cert} />
    </Carta>
  )
}

/* ── Ruralidad ── */
function CertRuralidad({ cert }: Props) {
  const d = cert.detalle ?? {}
  return (
    <Carta cert={cert} titulo="CERTIFICADO">
      <p className={`mt-[14mm] ${PARRAFO} italic`}>
        El Director de Obras Municipales que suscribe certifica que, al predio ubicado en <b>{calleDe(cert) || '****'}</b>,
        correspondiente al <b>lote {cert.lote || '***'}</b> de la manzana {cert.manzana || '***'}, Localidad o loteo {cert.localidad || MUNICIPALIDAD},{' '}
        {d.sector ? <><b>{d.sector}</b>, </> : null}
        Rol de Avalúo <b>SII N°{cert.rol_avaluo || '****'}</b> Se encuentra fuera del <b>Radio Urbano</b>,
        según Plano Regulador vigente, desde el año {d.anio_plano || '1988'}.
      </p>
      <Extiende />
      <EmitidoVigencia cert={cert} />
    </Carta>
  )
}

/* ── Vivienda social ── */
function CertViviendaSocial({ cert }: Props) {
  const d = cert.detalle ?? {}
  return (
    <Carta cert={cert} titulo="CERTIFICADO">
      <p className={`mt-[14mm] ${PARRAFO} italic`}>
        El director de Obras Municipales que suscribe certifica que al predio ubicado <b>{calleDe(cert) || '****'}</b>;
        correspondiente al lote N°{cert.lote || '*****'} de la manzana {cert.manzana || '****'}, Localidad o loteo {cert.localidad || MUNICIPALIDAD},{' '}
        <b>Rol de Avalúo SII N°{cert.rol_avaluo || '****'}</b> cuenta con una superficie total de <b>{d.superficie || '****'} m²</b>,
        según Permiso de Edificación N°{d.permiso_n || '****'} de fecha {fechaLarga(d.permiso_fecha)} y
        Recepción Definitiva N°{d.recepcion_n || '****'} de fecha {fechaLarga(d.recepcion_fecha)}.
        Es catalogada como “Vivienda social” y D.F.L 2, de acuerdo con el cálculo efectuado según lo estipulado en el Art. 6.1.4 del D.S. N° 47/1992.
      </p>
      <Extiende />
      <EmitidoVigencia cert={cert} />
    </Carta>
  )
}

/* ── Zonificación (formato distinto: lleva las condiciones normativas) ── */
function CertZonificacion({ cert }: Props) {
  const d = cert.detalle ?? {}
  const f = firmanteDe(cert)
  const area = d.area || 'ÁREA RURAL'
  const filas: [string, string | undefined][] = [
    ['Usos de suelo permitidos:', d.usos],
    ['Altura máxima edificación:', d.altura],
    ['Sistema de agrupamiento:', d.agrupamiento],
    ['Coef. De Constructibilidad:', d.coef_constructibilidad],
    ['Rasante:', d.rasante],
    ['Distanciamientos:', d.distanciamientos],
    ['Cierros:', d.cierros_altura || d.cierros_transparencia
      ? `Altura ${d.cierros_altura || '—'} mts.; Transparencia ${d.cierros_transparencia || '—'}%` : undefined],
    ['Ochavos:', d.ochavos],
  ]
  return (
    <div className={MARCO_CARTA} style={{ fontFamily: '"Century Gothic", "Segoe UI", Calibri, sans-serif' }}>
      <div className="relative min-h-[38mm]">
        <img src={`${import.meta.env.BASE_URL}escudo-donihue.png`} alt="Escudo de Doñihue" className="absolute left-0 top-0 h-[28mm] w-auto" />
        <div className="absolute left-[26mm] right-0 top-[10mm] border-b border-gray-700 pb-1 text-center text-[11px] italic text-slate-400">
          Dirección de Obras Municipalidad de {MUNICIPALIDAD}
        </div>
        <p className="absolute right-0 top-[18mm] font-bold italic text-[18px]">Nº {cert.numero}</p>
        <p className="absolute left-0 right-0 top-[28mm] text-center font-bold text-[17px] underline tracking-[0.35em]">CERTIFICADO</p>
      </div>

      <p className="mt-[6mm] text-[14px] leading-[1.9] text-justify indent-[22mm]">
        <b className="italic">{f.nombre.toUpperCase()}</b>, <b>{f.intro}</b>, quien suscribe, certifica que:
      </p>
      <p className="mt-[3mm] text-[14px] leading-[1.9] text-justify indent-[22mm]">
        El predio ubicado en la Localidad de {cert.localidad || MUNICIPALIDAD}, <b>{calleDe(cert) || '****'}</b>,
        Rol de Avalúo SII <b>{cert.rol_avaluo || '****'}</b>, se emplaza en <b>{area}</b>, Según Plan Regulador Comunal
        vigente desde el año {d.prc_anio || '1988'}, sin modificaciones a la fecha.
      </p>
      <p className="mt-[8mm] text-[14px]">Condiciones normativas <b>{titleCase(area)}</b> se indican a continuación:</p>

      <div className="mt-[6mm] grid grid-cols-[62mm_1fr] gap-x-4 gap-y-[4mm] text-[14px] leading-snug">
        {filas.filter(([, v]) => v).map(([etiqueta, valor]) => (
          <div key={etiqueta} className="contents">
            <b>{etiqueta}</b>
            <span className="text-justify">{valor}</span>
          </div>
        ))}
      </div>

      <p className="mt-[8mm] text-[14px] leading-[1.9] text-justify indent-[22mm]">
        Se extiende el presente certificado para fines particulares del propietario.
      </p>
      <p className="mt-[6mm] text-[14px] leading-[1.9] text-justify indent-[22mm] font-bold">
        Emitido en {MUNICIPALIDAD}, a {fechaEnLetras(fechaEmision(cert))}.
      </p>
      <p className="mt-[6mm] text-[14px] leading-snug text-justify">
        VIGENCIA DEL CERTIFICADO: Indefinida mientras no cambie actual Plan Regulador Comunal.
      </p>
      <FirmaPie cert={cert} />
    </div>
  )
}

/* ══════════════════════════════════════════════
   CERTIFICADO DE AFECTACIÓN A UTILIDAD PÚBLICA (5.4)
══════════════════════════════════════════════ */
function CertAfectacion({ cert }: Props) {
  return (
    <div className="bg-white p-8 max-w-[210mm] mx-auto text-gray-900 font-sans text-sm print:p-6">
      <div className="flex justify-between text-[9px] text-gray-500 mb-1">
        <span>FORMULARIO 5.4.</span><span>(C.U.P. - 1.4.4./59)</span>
      </div>
      <h1 className="text-center text-xl font-bold uppercase mb-1">Certificado de Afectación a Utilidad Pública</h1>
      <p className="text-center text-xs font-semibold mb-4">DIRECCIÓN DE OBRAS — I. MUNICIPALIDAD DE: {MUNICIPALIDAD}</p>

      <div className="flex gap-4 mb-4">
        <div className="flex-1 border border-gray-400 p-2 text-xs">Municipalidad de {MUNICIPALIDAD}</div>
        <div className="w-40 space-y-1">
          <div className={headerBox}><span className="text-gray-500">SOLICITUD N°</span><br/><strong>{cert.numero}</strong></div>
          <div className={headerBox}><span className="text-gray-500">FECHA</span><br/><strong>{fmtDate(cert.fecha)}</strong></div>
          <div className={headerBox}><span className="text-gray-500">CERTIFICADO N°</span><br/><strong>{cert.numero}</strong></div>
          <div className={headerBox}><span className="text-gray-500">FECHA</span><br/><strong>{fmtDate(cert.fecha)}</strong></div>
        </div>
      </div>

      <div className="flex gap-6 mb-4 items-center text-xs">
        <span>REGIÓN: <strong>{REGION}</strong></span>
        <span className={`w-3 h-3 border border-gray-500 inline-flex items-center justify-center text-[8px] ${cert.urbano_rural==='URBANO'?'bg-gray-700 text-white':''}`}>{cert.urbano_rural==='URBANO'?'✓':''}</span> URBANO
        <span className={`w-3 h-3 border border-gray-500 inline-flex items-center justify-center text-[8px] ${cert.urbano_rural==='RURAL'?'bg-gray-700 text-white':''}`}>{cert.urbano_rural==='RURAL'?'✓':''}</span> RURAL
      </div>

      <div className="text-xs mb-4 leading-relaxed">
        <p>
          El Director de Obras Municipales que suscribe certifica que el predio ubicado en calle/camino{' '}
          <span className="border-b border-gray-400 inline-block min-w-[160px] font-semibold">{cert.direccion || ''}</span>{' '}
          N° <span className="border-b border-gray-400 inline-block min-w-[50px] font-semibold">{cert.numero_domicilio || ''}</span>
        </p>
        <p className="mt-1">
          lote N° <span className="border-b border-gray-400 inline-block min-w-[40px] font-semibold">{cert.lote || ''}</span>{' '}
          manzana <span className="border-b border-gray-400 inline-block min-w-[60px] font-semibold">{cert.manzana || ''}</span>{' '}
          localidad o loteo <span className="border-b border-gray-400 inline-block min-w-[120px] font-semibold">{cert.localidad || ''}</span>
        </p>
        <p className="mt-1">
          Rol de Avalúo <span className="border-b border-gray-400 inline-block min-w-[80px] font-semibold">{cert.rol_avaluo || ''}</span>{' '}
          <span className="font-semibold">{cert.afectacion_vialidad || cert.afectacion_parque ? 'se encuentra' : 'no se encuentra'}</span>{' '}
          afecto a declaración de utilidad pública.
        </p>
      </div>

      {/* Cuadro afectación */}
      <table className="w-full border-collapse mb-4 text-xs">
        <thead>
          <tr><th colSpan={3} className={thCell}>LA PROPIEDAD SE ENCUENTRA AFECTA A DECLARATORIA DE UTILIDAD PÚBLICA (Art. 59)</th></tr>
          <tr>
            <th className={thCell}>VIALIDAD</th>
            <th className={thCell}>ENSANCHE</th>
            <th className={thCell}>APERTURA</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={tdCell}>{cert.afectacion_vialidad ? '☑' : '☐'}</td>
            <td className={tdCell}>{cert.afectacion_ensanche ? '☑' : '☐'}</td>
            <td className={tdCell}>{cert.afectacion_apertura ? '☑' : '☐'}</td>
          </tr>
        </tbody>
      </table>

      {cert.vias_afectadas && (
        <div className="text-xs mb-3">
          <strong>DE LA(S) SIGUIENTE(S) VÍA(S):</strong> {cert.vias_afectadas}
        </div>
      )}

      {cert.afectacion_parque && (
        <div className="text-xs mb-3">
          <strong>PARQUE ☑</strong>
        </div>
      )}

      {cert.anotaciones && <p className="text-xs italic text-gray-600 mb-4">{cert.anotaciones}</p>}

      {/* Pago */}
      <div className="mb-8">
        <div className={`${thCell} w-full`}>PAGO DE DERECHOS</div>
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td className={`${tdCell} w-2/3`}>TOTAL DERECHOS MUNICIPALES (Art. 130 N°9 L.G.U.C.)</td>
              <td className={`${tdCell} font-semibold`}>$ {cert.total_derechos?.toLocaleString('es-CL') ?? ''}</td>
            </tr>
            <tr>
              <td className={tdCell}>GIRO DE INGRESO MUNICIPAL N° <strong>{cert.giro_municipal ?? ''}</strong></td>
              <td className={tdCell}>FECHA: {fmtDate(cert.fecha_pago)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex justify-end mt-12">
        <div className="text-center">
          <div className="border-t border-gray-700 w-56 pt-1">
            <p className="text-xs font-bold uppercase">{DOM_DIRECTOR}</p>
            <p className="text-[10px] text-gray-500">FIRMA Y TIMBRE</p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════
   CERTIFICADO DE INFORMACIONES PREVIAS — Formulario 5.2 MINVU (3 páginas)
══════════════════════════════════════════════ */
const cipCel = 'border border-black px-[3px] py-[2px] text-[8px] leading-[1.15] align-middle'

function CTh({ children, className = '', ...r }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={`${cipCel} bg-[#fbd5a6] font-bold ${className}`} {...r}>{children}</td>
}
function CTd({ children, className = '', ...r }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={`${cipCel} ${className}`} {...r}>{children}</td>
}
function Cb({ on }: { on: boolean }) {
  return <span className="inline-flex w-[9px] h-[9px] border border-black items-center justify-center text-[8px] font-bold leading-none mr-1 align-middle">{on ? 'X' : ''}</span>
}
const CTabla = ({ children }: { children: React.ReactNode }) => (
  <table className="w-full border-collapse table-fixed mb-[3mm]"><tbody>{children}</tbody></table>
)
const CTitulo = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[10px] font-bold mt-[3mm] mb-[1mm]">{children}</p>
)

function CipPagina({ n, ultima, children }: { n: number; ultima?: boolean; children: React.ReactNode }) {
  return (
    <div className={`bg-white mx-auto max-w-[210mm] min-h-[297mm] px-[14mm] py-[10mm] text-black font-sans ${ultima ? '' : 'break-after-page'} print:min-h-0`}>
      <div className="flex justify-between text-[8px] mb-[2mm]">
        <span>FORMULARIO 5.2.</span><span>(C.I.P. - 1.4.4.) {n}/3</span>
      </div>
      {children}
    </div>
  )
}

function CertInfoPrevias({ cert }: Props) {
  const d = cert.detalle ?? {}
  const v = (k: string) => d[k] ?? ''
  const sino = (k: string) => (
    <><Cb on={v(k) === 'SI'} />SI &nbsp; <Cb on={v(k) === 'NO'} />NO</>
  )
  const calle = calleDe(cert)

  return (
    <div>
      {/* ─── PÁGINA 1/3 ─── */}
      <CipPagina n={1}>
        <h1 className="text-center text-[14px] font-bold mt-[4mm]">CERTIFICADO DE INFORMACIONES PREVIAS</h1>
        <p className="text-center text-[9px] font-bold mt-[2mm]">DIRECCION DE OBRAS - I. MUNICIPALIDAD DE : {MUNICIPALIDAD.toUpperCase()}</p>
        <div className="flex gap-[6mm] mt-[3mm] mb-[3mm]">
          <div className="flex-1 text-[9px]">
            <div className="border border-gray-400 px-2 py-[3px] min-h-[6mm]">{MUNICIPALIDAD}</div>
            <div className="mt-[2mm] flex items-center gap-2">REGION: <span className="flex-1 border border-gray-400 px-2 py-[3px] min-h-[6mm]">{REGION}</span></div>
            <div className="mt-[3mm] flex justify-center gap-[24mm] font-bold">
              <span><Cb on={cert.urbano_rural === 'URBANO'} />URBANO</span>
              <span><Cb on={cert.urbano_rural === 'RURAL'} />RURAL</span>
            </div>
          </div>
          <div className="w-[36mm] border border-black text-[8px]">
            {[['CERTIFICADO N°', String(cert.numero)], ['FECHA', fmtDate(cert.fecha)], ['SOLICITUD Nº', String(cert.numero)], ['FECHA', fmtDate(cert.fecha)]].map(([t, val], i) => (
              <div key={i}>
                <div className="bg-[#fbd5a6] font-bold text-center border-b border-black px-1">{t}</div>
                <div className="px-1 min-h-[6mm] text-center font-semibold flex items-center justify-center border-b border-black last:border-b-0">{val}</div>
              </div>
            ))}
          </div>
        </div>

        <CTitulo>1. IDENTIFICACIÓN DE LA PROPIEDAD <span className="font-normal text-[7px]">(CERTIFICADO DE NÚMERO)</span></CTitulo>
        <CTabla>
          <tr><CTh colSpan={4}>A LA PROPIEDAD UBICADA EN CALLE</CTh><CTd colSpan={4}>{calle}</CTd></tr>
          <tr><CTh>LOTEO</CTh><CTd colSpan={3}>{cert.localidad}</CTd><CTh>MANZANA</CTh><CTd>{cert.manzana}</CTd><CTh>LOTE</CTh><CTd>{cert.lote}</CTd></tr>
          <tr><CTh>ROL S.I.I. N°</CTh><CTd colSpan={3}>{cert.rol_avaluo}</CTd><CTh colSpan={3}>LE HA SIDO ASIGNADO EL N°</CTh><CTd className="font-bold">{cert.numero_asignado}</CTd></tr>
        </CTabla>

        <CTitulo>2. INSTRUMENTO(S) DE PLANIFICACIÓN TERRITORIAL APLICABLE(S)</CTitulo>
        <CTabla>
          {([['PLAN REGULADOR INTERCOMUNAL O METROPOLITANO', 'pri'], ['PLAN REGULADOR COMUNAL', 'prc'], ['PLAN SECCIONAL', 'ps'], ['PLANO SECCIONAL', 'pls']] as const).map(([t, k]) => (
            <tr key={k}><CTh colSpan={3}>{t}</CTh><CTd colSpan={2}>{v(`${k}_nombre`)}</CTd><CTh className="text-center">FECHA</CTh><CTd colSpan={2}>{v(`${k}_fecha`)}</CTd></tr>
          ))}
          <tr><CTh colSpan={8} className="text-center">ÁREA DONDE SE UBICA EL TERRENO</CTh></tr>
          <tr>
            <CTd colSpan={3}><Cb on={v('area_terreno') === 'URBANA'} />URBANA</CTd>
            <CTd colSpan={3}><Cb on={v('area_terreno') === 'EXTENSION_URBANA'} />EXTENSION URBANA</CTd>
            <CTd colSpan={2}><Cb on={v('area_terreno') === 'RURAL'} />RURAL</CTd>
          </tr>
        </CTabla>

        <CTitulo>3. DECLARATORIA DE POSTERGACION DE PERMISO (Art. 117 LGUC)</CTitulo>
        <CTabla>
          <tr><CTh colSpan={2}>PLAZO DE VIGENCIA</CTh><CTd colSpan={6}>{v('postergacion_plazo')}</CTd></tr>
          <tr><CTh colSpan={2}>DECRETO O RESOLUCION Nº</CTh><CTd colSpan={6}>{v('postergacion_decreto')}</CTd></tr>
          <tr><CTh colSpan={2}>FECHA</CTh><CTd colSpan={6}>{v('postergacion_fecha')}</CTd></tr>
        </CTabla>
        <CTabla>
          <tr><CTh colSpan={6}>4. Deberá acompañar informe sobre calidad de subsuelo (Art. 5.1.15. O.G.U.C.)</CTh>
            <CTd><Cb on={v('subsuelo') === 'SI'} />SI</CTd><CTd><Cb on={v('subsuelo') === 'NO'} />NO</CTd></tr>
        </CTabla>

        <p className="text-[10px] font-bold mt-[3mm]">5 &nbsp;NORMAS URBANISTICAS <span className="font-normal text-[8px]">( En caso necesario se adjunta hoja anexa )</span></p>
        <p className="text-[10px] font-bold mb-[1mm]">5.1 &nbsp;USOS DE SUELO</p>
        <CTabla>
          <tr><CTh colSpan={4}>ZONA O SUBZONA EN QUE SE EMPLAZA EL TERRENO</CTh><CTd colSpan={4}>{v('zona')}</CTd></tr>
          <tr><CTd colSpan={8} className="min-h-[22mm] h-[22mm] align-top"><b>USOS DE SUELOS PERMITIDOS:</b><div className="whitespace-pre-wrap mt-1">{v('usos')}</div></CTd></tr>
          <tr><CTh colSpan={2} className="text-center">SUPERFICIE PREDIAL MÍNIMA</CTh><CTh colSpan={2} className="text-center">DENSIDAD MÁXIMA</CTh><CTh colSpan={2} className="text-center">ALTURA MÁXIMA EDIF.</CTh><CTh colSpan={2} className="text-center">SISTEMA DE AGRUPAMIENTO</CTh></tr>
          <tr><CTd colSpan={2} className="h-[6mm]">{v('sup_predial_min')}</CTd><CTd colSpan={2}>{v('densidad_max')}</CTd><CTd colSpan={2}>{v('altura_max')}</CTd><CTd colSpan={2}>{v('agrupamiento')}</CTd></tr>
          <tr><CTh colSpan={2} className="text-center">COEF. DE CONSTRUCTIBILIDAD</CTh><CTh colSpan={2} className="text-center">COEF. DE OCUPACIÓN DE SUELO</CTh><CTh colSpan={2} className="text-center">OCUPACIÓN PISOS SUPERIORES</CTh><CTh className="text-center">RASANTE</CTh><CTh className="text-center">NIVEL DE APLICACIÓN</CTh></tr>
          <tr><CTd colSpan={2} className="h-[6mm]">{v('coef_constructibilidad')}</CTd><CTd colSpan={2}>{v('coef_ocupacion')}</CTd><CTd colSpan={2}>{v('ocupacion_pisos_sup')}</CTd><CTd>{v('rasante')}</CTd><CTd>{v('nivel_aplicacion')}</CTd></tr>
          <tr><CTh colSpan={2} className="text-center">ADOSAMIENTOS</CTh><CTh colSpan={2} className="text-center">DISTANCIAMIENTOS</CTh><CTh colSpan={2} className="text-center">CIERROS</CTh><CTh colSpan={2} className="text-center">OCHAVOS</CTh></tr>
          <tr><CTd colSpan={2} rowSpan={3} className="h-[14mm] align-top">{v('adosamientos')}</CTd><CTd colSpan={2} rowSpan={3} className="align-top">{v('distanciamientos')}</CTd>
            <CTh className="text-center">ALTURA</CTh><CTh className="text-center">% TRANSPARENCIA</CTh><CTd colSpan={2} rowSpan={3} className="align-top">{v('ochavos')}</CTd></tr>
          <tr><CTd className="h-[6mm]">{v('cierros_altura')}</CTd><CTd>{v('cierros_transparencia')}</CTd></tr>
          <tr><CTd></CTd><CTd></CTd></tr>
        </CTabla>
      </CipPagina>

      {/* ─── PÁGINA 2/3 ─── */}
      <CipPagina n={2}>
        <CTabla>
          <tr><CTh colSpan={6}>CESIONES <span className="font-normal">Proporción frente y fondo superficies a ceder para áreas verdes ( Art.2.2.5. N° 2 O.G.U.C.)</span></CTh><CTd colSpan={2}>{v('cesiones')}</CTd></tr>
          <tr><CTh colSpan={8}>ESTACIONAMIENTOS REQUERIDOS SEGÚN USOS PERMITIDOS</CTh></tr>
          <tr><CTd colSpan={8} className="h-[18mm] align-top whitespace-pre-wrap">{v('estacionamientos')}</CTd></tr>
          <tr><CTh colSpan={2} className="text-center">AREA DE RIESGO</CTh><CTh colSpan={2} className="text-center">AREA DE PROTECCION</CTh><CTh colSpan={2} className="text-center">ZONA O INMUEBLE DE CONSERVACIÓN HISTÓRICA</CTh><CTh colSpan={2} className="text-center">ZONA TÍPICA O MONUMENTO NACIONAL</CTh></tr>
          <tr>
            {([['riesgo'], ['proteccion'], ['conservacion'], ['zona_tipica']] as const).map(([k]) => (
              <CTd key={k} colSpan={2} className="h-[16mm] align-top">{sino(k)}<div className="mt-1">(ESPECIFICAR) {v(`${k}_espec`)}</div></CTd>
            ))}
          </tr>
        </CTabla>

        <CTitulo>5.2 &nbsp;LINEAS OFICIALES</CTitulo>
        {[1, 2, 3, 4].map(i => (
          <CTabla key={i}>
            <tr><CTh colSpan={4} className="text-center">POR CALLE</CTh><CTh colSpan={4} className="text-center">TIPO DE VIA</CTh></tr>
            <tr><CTd colSpan={4} className="h-[6mm]">{v(`lo${i}_calle`)}</CTd><CTd colSpan={4}>{v(`lo${i}_via`)}</CTd></tr>
            <tr><CTh rowSpan={2}>LINEA OFICIAL</CTh><CTh colSpan={2}>DISTANCIA ENTRE L.O.</CTh><CTd colSpan={2}>{v(`lo${i}_entre`)}</CTd><CTh>ANTEJARDÍN</CTh><CTd colSpan={2}>{v(`lo${i}_antejardin`)}</CTd></tr>
            <tr><CTh colSpan={2}>DISTANCIA L.O. A EJE CALZADA</CTh><CTd colSpan={2}>{v(`lo${i}_eje`)}</CTd><CTh>CALZADA</CTh><CTd colSpan={2}>{v(`lo${i}_calzada`)}</CTd></tr>
          </CTabla>
        ))}

        <CTitulo>5.3 &nbsp;AFECTACION A UTILIDAD PUBLICA</CTitulo>
        <CTabla>
          <tr><CTh colSpan={5}>LA PROPIEDAD SE ENCUENTRA AFECTA A DECLARATORIA DE UTILIDAD PÚBLICA (Art. 59)</CTh>
            <CTd colSpan={2}><Cb on={v('afecta') === 'SI'} />SI</CTd><CTd><Cb on={v('afecta') === 'NO'} />NO</CTd></tr>
          <tr><CTh>PARQUE</CTh><CTd><Cb on={v('af_parque') === 'Si'} /></CTd><CTh>VIALIDAD</CTh><CTd><Cb on={v('af_vialidad') === 'Si'} /></CTd><CTh>ENSANCHE</CTh><CTd><Cb on={v('af_ensanche') === 'Si'} /></CTd><CTh>APERTURA</CTh><CTd><Cb on={v('af_apertura') === 'Si'} /></CTd></tr>
          <tr><CTh colSpan={8}>DE LAS SIGUIENTES VIAS</CTh></tr>
          <tr><CTd colSpan={8} className="h-[22mm] align-top whitespace-pre-wrap">{v('af_vias')}</CTd></tr>
          <tr><CTh colSpan={8}>GRAFICACION DEL AREA AFECTA A UTILIDAD PUBLICA CON INDICACION DE SUPERFICIE Y DIMENSIONES <span className="font-normal">(parque / vialidad)</span></CTh></tr>
          <tr><CTd colSpan={8} className="h-[70mm]"></CTd></tr>
        </CTabla>
      </CipPagina>

      {/* ─── PÁGINA 3/3 ─── */}
      <CipPagina n={3} ultima>
        <CTabla>
          <tr><CTh colSpan={8}>PERFIL DEL ÁREA AFECTA A OBLIGACIÓN DE URBANIZAR (Art. 2.2.4)</CTh></tr>
          <tr><CTd colSpan={8} className="h-[90mm]"></CTd></tr>
        </CTabla>

        <p className="text-[9px] font-bold mb-[1mm]">OBRAS DE URBANIZACION DE LAS AREAS AFECTAS A DECLARATORIA (Art. 134º LGUC)</p>
        <table className="border-collapse w-[90mm] mb-[3mm]"><tbody>
          <tr><CTh className="text-center">PLANOS O PROYECTOS</CTh></tr>
          {OBRAS_URBANIZACION.map(([k, label]) => (
            <tr key={k}><CTd className="h-[5mm]"><Cb on={v(k) === 'Si'} />{label}{k === 'ob_otros' && v('ob_otros_txt') ? `: ${v('ob_otros_txt')}` : ''}</CTd></tr>
          ))}
        </tbody></table>

        <CTitulo>6.- &nbsp;CARACTERÍSTICAS DE URBANIZACIÓN</CTitulo>
        <table className="w-full border-collapse mb-[3mm]"><tbody><tr>
          <CTh>ESTADO DE LA URBANIZACIÓN:</CTh>
          {([['EJECUTADA', 'urb_ejecutada'], ['RECIBIDA', 'urb_recibida'], ['GARANTIZADA', 'urb_garantizada']] as const).map(([t, k]) => (
            <Fragment key={k}>
              <CTh>{t}</CTh>
              <CTd><Cb on={v(k) === 'SI'} />SI</CTd>
              <CTd><Cb on={v(k) === 'NO'} />NO</CTd>
            </Fragment>
          ))}
        </tr></tbody></table>

        <CTitulo>7.- &nbsp;DOCUMENTOS ADJUNTOS</CTitulo>
        <CTabla>
          <tr>
            <CTd colSpan={3}><Cb on={v('doc_catastro') === 'Si'} />PLANO DE CATASTRO</CTd>
            <CTd colSpan={3}><Cb on={v('doc_perfiles') === 'Si'} />PERFILES DE CALLES</CTd>
            <CTd colSpan={2}><Cb on={v('doc_anexo') === 'Si'} />ANEXO NORMAS URBANISTICAS DEL I.P.T.</CTd>
          </tr>
        </CTabla>
        <p className="text-[8px] text-justify mb-[4mm]"><b>NOTA:</b> &nbsp;El presente Certificado mantendrá su validez y vigencia mientras no se publiquen en el Diario Oficial modificaciones al correspondiente instrumento de planificación territorial, o a las disposiciones legales o reglamentarias pertinentes, que afecten las normas urbanísticas aplicables al predio.</p>

        <CTabla>
          <tr><CTh colSpan={6} className="text-[10px]">8.- PAGO DE DERECHOS</CTh><CTd colSpan={2} className="font-semibold">$ {cert.total_derechos?.toLocaleString('es-CL') ?? ''}</CTd></tr>
          <tr><CTh colSpan={4} className="font-normal">TOTAL DERECHOS MUNICIPALES (Art. 130 N°9 L.G.U.C.)</CTh><CTh className="text-center">N°</CTh><CTd>{v('derechos_n')}</CTd><CTh className="text-center">FECHA</CTh><CTd>{v('derechos_fecha')}</CTd></tr>
          <tr><CTh colSpan={4} className="font-normal">GIRO DE INGRESO MUNICIPAL</CTh><CTh className="text-center">N°</CTh><CTd>{cert.giro_municipal ?? ''}</CTd><CTh className="text-center">FECHA</CTh><CTd>{cert.fecha_pago ? fmtDate(cert.fecha_pago) : ''}</CTd></tr>
        </CTabla>

        <div className="flex justify-end mt-[30mm]">
          <div className="text-center w-[70mm]">
            <div className="border-t-2 border-black pt-[1px]">
              <p className="text-[10px] font-bold">DIRECTOR DE OBRAS MUNICIPALES</p>
              <p className="text-[7px]">FIRMA Y TIMBRE</p>
            </div>
          </div>
        </div>
      </CipPagina>
    </div>
  )
}

/* ══════════════════════════════════════════════
   CERTIFICADO GENÉRICO (Ruralidad, Zonificación, etc.)
══════════════════════════════════════════════ */
function CertGenerico({ cert }: Props) {
  const titulo = cert.tipo === 'OTROS'
    ? (cert.otros_descripcion || 'Certificado')
    : TIPO_CERT_LABELS[cert.tipo]

  return (
    <div className="bg-white p-8 max-w-[210mm] mx-auto text-gray-900 font-sans text-sm print:p-6">
      <h1 className="text-center text-xl font-bold uppercase mb-1">Certificado de {titulo}</h1>
      <p className="text-center text-xs font-semibold mb-6">DIRECCIÓN DE OBRAS — I. MUNICIPALIDAD DE: {MUNICIPALIDAD}</p>

      <div className="flex gap-4 mb-6">
        <div className="flex-1 border border-gray-400 p-2 text-xs">
          <div>Municipalidad de {MUNICIPALIDAD} — Región {REGION}</div>
          <div className="mt-1">{cert.urbano_rural}</div>
        </div>
        <div className="w-44 space-y-1">
          <div className={headerBox}><span className="text-gray-500">SOLICITUD N°</span><br/><strong>{cert.numero}</strong></div>
          <div className={headerBox}><span className="text-gray-500">FECHA</span><br/><strong>{fmtDate(cert.fecha)}</strong></div>
          <div className={headerBox}><span className="text-gray-500">CERTIFICADO N°</span><br/><strong>{cert.numero}</strong></div>
          <div className={headerBox}><span className="text-gray-500">FECHA</span><br/><strong>{fmtDate(cert.fecha)}</strong></div>
        </div>
      </div>

      <div className="text-xs leading-relaxed mb-6">
        <p>
          El Director de Obras Municipales que suscribe certifica que el predio ubicado en calle/camino{' '}
          <span className="border-b border-gray-400 inline-block min-w-[160px] font-semibold">{cert.direccion || ''}</span>{' '}
          N° <span className="border-b border-gray-400 inline-block min-w-[50px] font-semibold">{cert.numero_domicilio || ''}</span>{' '}
          lote N° <span className="border-b border-gray-400 inline-block min-w-[40px] font-semibold">{cert.lote || ''}</span>{' '}
          manzana <span className="border-b border-gray-400 inline-block min-w-[60px] font-semibold">{cert.manzana || ''}</span>{' '}
          localidad o loteo <span className="border-b border-gray-400 inline-block min-w-[120px] font-semibold">{cert.localidad || ''}</span>,{' '}
          Rol de Avalúo N° <span className="border-b border-gray-400 inline-block min-w-[80px] font-semibold">{cert.rol_avaluo || ''}</span>.
        </p>
        {cert.anotaciones && (
          <p className="mt-4 border border-gray-300 p-3 rounded">{cert.anotaciones}</p>
        )}
      </div>

      {/* Pago */}
      <div className="mb-8">
        <div className={`${thCell} font-bold text-xs`}>PAGO DE DERECHOS</div>
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td className={`${tdCell} w-2/3`}>TOTAL DERECHOS MUNICIPALES (Art. 130 N°9 L.G.U.C.)</td>
              <td className={`${tdCell} font-semibold`}>$ {cert.total_derechos?.toLocaleString('es-CL') ?? ''}</td>
            </tr>
            <tr>
              <td className={tdCell}>GIRO DE INGRESO MUNICIPAL N° <strong>{cert.giro_municipal ?? ''}</strong></td>
              <td className={tdCell}>FECHA: {fmtDate(cert.fecha_pago)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex justify-end mt-12">
        <div className="text-center">
          <div className="border-t border-gray-700 w-56 pt-1">
            <p className="text-xs font-bold uppercase">{DOM_DIRECTOR}</p>
            <p className="text-[10px] text-gray-500">FIRMA Y TIMBRE</p>
          </div>
        </div>
      </div>
    </div>
  )
}

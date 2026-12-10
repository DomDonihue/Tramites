// Campos del Certificado de Informaciones Previas (Formulario 5.2 del MINVU).
// Se guardan en `detalle` del certificado; las claves se usan tal cual al imprimir.

export type CampoCip = {
  k: string
  label: string
  tipo?: 'texto' | 'area' | 'sino' | 'check' | 'area_terreno'
  placeholder?: string
}

export type SeccionCip = { titulo: string; campos: CampoCip[] }

const lineaOficial = (i: number): CampoCip[] => [
  { k: `lo${i}_calle`, label: `Línea oficial ${i}: por calle` },
  { k: `lo${i}_via`, label: 'Tipo de vía' },
  { k: `lo${i}_entre`, label: 'Distancia entre L.O.' },
  { k: `lo${i}_eje`, label: 'Distancia L.O. a eje calzada' },
  { k: `lo${i}_antejardin`, label: 'Antejardín' },
  { k: `lo${i}_calzada`, label: 'Calzada' },
]

export const OBRAS_URBANIZACION: [string, string][] = [
  ['ob_pav', 'Pavimentación'],
  ['ob_agua', 'Agua Potable'],
  ['ob_alcant', 'Alcantarillados de Aguas Servidas'],
  ['ob_lluvias', 'Evacuación de Aguas Lluvias'],
  ['ob_elec', 'Electricidad y/o Alumbrado Público'],
  ['ob_gas', 'Gas'],
  ['ob_telecom', 'Telecomunicaciones'],
  ['ob_plant', 'Plantaciones y obras de ornato'],
  ['ob_defensa', 'Obras de defensa del terreno'],
  ['ob_otros', 'Otros (especificar)'],
]

export const SECCIONES_CIP: SeccionCip[] = [
  {
    titulo: '2. Instrumentos de planificación territorial',
    campos: [
      { k: 'pri_nombre', label: 'Plan Regulador Intercomunal o Metropolitano' },
      { k: 'pri_fecha', label: 'Fecha', placeholder: 'dd/mm/aaaa' },
      { k: 'prc_nombre', label: 'Plan Regulador Comunal' },
      { k: 'prc_fecha', label: 'Fecha', placeholder: '1988' },
      { k: 'ps_nombre', label: 'Plan Seccional' },
      { k: 'ps_fecha', label: 'Fecha', placeholder: 'dd/mm/aaaa' },
      { k: 'pls_nombre', label: 'Plano Seccional' },
      { k: 'pls_fecha', label: 'Fecha', placeholder: 'dd/mm/aaaa' },
      { k: 'area_terreno', label: 'Área donde se ubica el terreno', tipo: 'area_terreno' },
    ],
  },
  {
    titulo: '3 y 4. Postergación de permiso y subsuelo',
    campos: [
      { k: 'postergacion_plazo', label: 'Declaratoria de postergación: plazo de vigencia' },
      { k: 'postergacion_decreto', label: 'Decreto o resolución N°' },
      { k: 'postergacion_fecha', label: 'Fecha', placeholder: 'dd/mm/aaaa' },
      { k: 'subsuelo', label: 'Deberá acompañar informe de calidad de subsuelo (Art. 5.1.15 O.G.U.C.)', tipo: 'sino' },
    ],
  },
  {
    titulo: '5.1 Usos de suelo',
    campos: [
      { k: 'zona', label: 'Zona o subzona en que se emplaza el terreno', placeholder: 'ÁREA RURAL' },
      { k: 'usos', label: 'Usos de suelo permitidos', tipo: 'area' },
    ],
  },
  {
    titulo: '5.1 Normas de edificación',
    campos: [
      { k: 'sup_predial_min', label: 'Superficie predial mínima' },
      { k: 'densidad_max', label: 'Densidad máxima' },
      { k: 'altura_max', label: 'Altura máxima edificación' },
      { k: 'agrupamiento', label: 'Sistema de agrupamiento' },
      { k: 'coef_constructibilidad', label: 'Coef. de constructibilidad' },
      { k: 'coef_ocupacion', label: 'Coef. de ocupación de suelo' },
      { k: 'ocupacion_pisos_sup', label: 'Ocupación pisos superiores' },
      { k: 'rasante', label: 'Rasante' },
      { k: 'nivel_aplicacion', label: 'Nivel de aplicación' },
      { k: 'adosamientos', label: 'Adosamientos' },
      { k: 'distanciamientos', label: 'Distanciamientos' },
      { k: 'cierros_altura', label: 'Cierros: altura' },
      { k: 'cierros_transparencia', label: 'Cierros: % transparencia' },
      { k: 'ochavos', label: 'Ochavos' },
    ],
  },
  {
    titulo: 'Cesiones, estacionamientos y áreas especiales',
    campos: [
      { k: 'cesiones', label: 'Cesiones (Art. 2.2.5 N°2 O.G.U.C.)' },
      { k: 'estacionamientos', label: 'Estacionamientos requeridos según usos permitidos', tipo: 'area' },
      { k: 'riesgo', label: 'Área de riesgo', tipo: 'sino' },
      { k: 'riesgo_espec', label: 'Área de riesgo: especificar' },
      { k: 'proteccion', label: 'Área de protección', tipo: 'sino' },
      { k: 'proteccion_espec', label: 'Área de protección: especificar' },
      { k: 'conservacion', label: 'Zona o inmueble de conservación histórica', tipo: 'sino' },
      { k: 'conservacion_espec', label: 'Conservación histórica: especificar' },
      { k: 'zona_tipica', label: 'Zona típica o monumento nacional', tipo: 'sino' },
      { k: 'zona_tipica_espec', label: 'Zona típica: especificar' },
    ],
  },
  { titulo: '5.2 Líneas oficiales (4 vías)', campos: [1, 2, 3, 4].flatMap(lineaOficial) },
  {
    titulo: '5.3 Afectación a utilidad pública',
    campos: [
      { k: 'afecta', label: 'La propiedad se encuentra afecta a declaratoria de utilidad pública (Art. 59)', tipo: 'sino' },
      { k: 'af_parque', label: 'Parque', tipo: 'check' },
      { k: 'af_vialidad', label: 'Vialidad', tipo: 'check' },
      { k: 'af_ensanche', label: 'Ensanche', tipo: 'check' },
      { k: 'af_apertura', label: 'Apertura', tipo: 'check' },
      { k: 'af_vias', label: 'De las siguientes vías', tipo: 'area' },
    ],
  },
  {
    titulo: '6 y 7. Urbanización y documentos adjuntos',
    campos: [
      ...OBRAS_URBANIZACION.map(([k, label]): CampoCip => ({ k, label: `Obras afectas: ${label}`, tipo: 'check' })),
      { k: 'ob_otros_txt', label: 'Otros (especificar)' },
      { k: 'urb_ejecutada', label: 'Urbanización ejecutada', tipo: 'sino' },
      { k: 'urb_recibida', label: 'Urbanización recibida', tipo: 'sino' },
      { k: 'urb_garantizada', label: 'Urbanización garantizada', tipo: 'sino' },
      { k: 'doc_catastro', label: 'Adjunta plano de catastro', tipo: 'check' },
      { k: 'doc_perfiles', label: 'Adjunta perfiles de calles', tipo: 'check' },
      { k: 'doc_anexo', label: 'Adjunta anexo normas urbanísticas del I.P.T.', tipo: 'check' },
    ],
  },
  {
    titulo: '8. Pago de derechos',
    campos: [
      { k: 'derechos_n', label: 'N° del pago de derechos municipales' },
      { k: 'derechos_fecha', label: 'Fecha del pago', placeholder: 'dd/mm/aaaa' },
    ],
  },
]

// Normas del Área Rural (Plan Regulador Comunal vigente desde 1988), para no escribirlas cada vez.
export const NORMAS_AREA_RURAL: Record<string, string> = {
  area_terreno: 'RURAL',
  prc_nombre: 'Plan Regulador Comunal',
  prc_fecha: '1988',
  zona: 'ÁREA RURAL',
  usos: 'Vivienda Unifamiliar y actividades agrícolas, Equipamiento y otros usos acogidos al Art. 55 LGUC con IFC.',
  altura_max: 'Aislada/Rasante.',
  agrupamiento: 'Aislado.',
  coef_constructibilidad: '1',
  rasante: '70°.',
  distanciamientos: 'Art. 2.6.3. DS 47',
  cierros_altura: '1,8 mts.',
  cierros_transparencia: '65%',
  ochavos: '4 Mts.',
}

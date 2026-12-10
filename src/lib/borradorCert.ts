import { Certificado, TipoCertificado } from '../types'

type Requisito = { etiqueta: string; ok: (c: Pick<Certificado, 'direccion' | 'rol_avaluo' | 'numero_asignado' | 'detalle'>) => boolean }

const direccion: Requisito = { etiqueta: 'Calle o camino', ok: c => !!c.direccion?.trim() }
const rol: Requisito = { etiqueta: 'Rol de avalúo', ok: c => !!c.rol_avaluo?.trim() }
const detalle = (k: string, etiqueta: string): Requisito => ({ etiqueta, ok: c => !!c.detalle?.[k]?.trim() })

// Datos que el profesional debe completar para que el certificado pueda emitirse.
// El pago NO está aquí: a veces la caja está cerrada y se paga recién al retirar.
const REQUISITOS: Partial<Record<TipoCertificado, Requisito[]>> = {
  NUMERO: [direccion, rol, { etiqueta: 'N° asignado al predio', ok: c => !!c.numero_asignado?.trim() }],
  URBANIZACION: [direccion, rol],
  RURALIDAD: [direccion, rol],
  LOCALIZACION: [direccion, rol],
  AFECTACION_UTILIDAD_PUBLICA: [direccion, rol],
  VIVIENDA_SOCIAL: [direccion, rol, detalle('superficie', 'Superficie total'),
    detalle('permiso_n', 'N° del Permiso de Edificación'), detalle('recepcion_n', 'N° de la Recepción Definitiva')],
  ZONIFICACION: [direccion, rol, detalle('usos', 'Usos de suelo permitidos')],
  INFORMACIONES_PREVIAS: [direccion, rol, detalle('zona', 'Zona o subzona en que se emplaza el terreno'), detalle('usos', 'Usos de suelo permitidos')],
}

/** Nombres de los datos que faltan para poder pasar el certificado de "Borrador" a "Por entregar". */
export function datosFaltantes(c: Pick<Certificado, 'tipo' | 'direccion' | 'rol_avaluo' | 'numero_asignado' | 'detalle'>): string[] {
  return (REQUISITOS[c.tipo] ?? []).filter(r => !r.ok(c)).map(r => r.etiqueta)
}

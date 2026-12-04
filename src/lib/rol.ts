import { db } from './data'
import { Expediente, Certificado } from '../types'

export const normRol = (r: string) => r.trim().replace(/\s+/g, '').toUpperCase()

export interface RegistrosRol {
  expedientes: Expediente[]
  certificados: Certificado[]
}

// Todo lo que el sistema ya tiene registrado para un ROL de avalúo; los expedientes
// vienen del más reciente al más antiguo. `excluirId` deja fuera el expediente que se edita.
export function registrosPorRol(rol: string, excluirId?: string): RegistrosRol {
  const key = normRol(rol)
  if (key.length < 3) return { expedientes: [], certificados: [] }
  const fechaDe = (e: Expediente) => e.fecha ?? e.created_at ?? ''
  return {
    expedientes: db.getExpedientes()
      .filter(e => e.id !== excluirId && normRol(e.rol_avaluo ?? '') === key)
      .sort((a, b) => fechaDe(b).localeCompare(fechaDe(a))),
    certificados: db.getCertificados().filter(c => normRol(c.rol_avaluo ?? '') === key),
  }
}

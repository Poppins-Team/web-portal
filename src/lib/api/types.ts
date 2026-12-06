/**
 * Tipos de contrato REST alineados con contrato/openapi.yaml (v1); los tipos generados viven en esquema.d.ts.
 */

export type UserRole = 'hogar' | 'responsable' | 'personal' | 'administrador';
export type AdminLevel = 'superadmin' | 'operaciones' | 'soporte' | 'finanzas';
export type AccountStatus = 'activa' | 'suspendida' | 'invitada';
export type CompanyStatus = 'pendiente' | 'certificada' | 'suspendida';
export type StaffVerificationStatus = 'pendiente' | 'aprobada' | 'rechazada';
export type BookingStatus =
  | 'agendada'
  | 'confirmada'
  | 'en_camino'
  | 'en_ejecucion'
  | 'completada'
  | 'cancelada';

export type TicketStatus = 'abierto' | 'en_proceso' | 'respondido' | 'resuelto';
export type TicketPriority = 'alta' | 'media' | 'baja';
export type TicketType =
  | 'problema_servicio'
  | 'cobro_incorrecto'
  | 'cancelacion'
  | 'calidad'
  | 'otro';

export type ReviewStatus = 'visible' | 'reportada' | 'oculta';

import type { Respuesta } from './tipos';

/** Respuesta de `GET /yo`, tomada del contrato generado. */
export type YoResponse = Respuesta<'/yo', 'get'>;
export type YoEmpresaSummary = NonNullable<YoResponse['empresa']>;

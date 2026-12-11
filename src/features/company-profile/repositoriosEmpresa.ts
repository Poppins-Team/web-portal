import { createContext, useContext } from 'react';
import {
  availabilityRepository,
  catalogRepository,
  companyRepository,
  PORTAL,
  responsablesRepository,
  staffRepository,
  type AvailabilityRepository,
  type CatalogRepository,
  type CompanyRepository,
  type DestinoEmpresa,
  type ResponsablesRepository,
  type StaffRepository,
} from '@/repositories';
import { useSoloLectura } from '@/store/authStore';

/**
 * Repositorios con los que trabajan las pantallas de la empresa (ORDEN-ALAN-WEB-5, Y4). Fuera de un proveedor son los
 * del portal; dentro de `ProveedorEmpresaAdmin` hablan con `/admin/empresas/{id}/...` y piden el motivo. Así el
 * backoffice usa los mismos formularios del portal (no hay una segunda versión).
 */
export interface RepositoriosEmpresa {
  destino: DestinoEmpresa;
  empresa: CompanyRepository;
  catalogo: CatalogRepository;
  cupos: AvailabilityRepository;
  responsables: ResponsablesRepository;
  personal: StaffRepository;
  /** Backoffice: `true` sin `manage_companies` (las lecturas siguen con `view_companies`). En el portal no se usa. */
  soloLectura?: boolean;
  /** Backoffice (Y5): `true` sin `manage_staff`. En el portal no se usa. */
  soloLecturaPersonal?: boolean;
}

export const REPOSITORIOS_PORTAL: RepositoriosEmpresa = {
  destino: PORTAL,
  empresa: companyRepository,
  catalogo: catalogRepository,
  cupos: availabilityRepository,
  responsables: responsablesRepository,
  personal: staffRepository,
};

export const ContextoEmpresa = createContext<RepositoriosEmpresa>(REPOSITORIOS_PORTAL);

export const useRepositoriosEmpresa = (): RepositoriosEmpresa => useContext(ContextoEmpresa);

/** `true` cuando la pantalla trabaja a nombre de la empresa desde el backoffice. */
export const useEnBackoffice = (): boolean => useRepositoriosEmpresa().destino.tipo === 'admin';

/** Solo lectura: en el backoffice, por capacidad; en el portal, por el estado de la empresa (suspendida). */
export function useSoloLecturaEmpresa(): boolean {
  const { soloLectura } = useRepositoriosEmpresa();
  const delPortal = useSoloLectura();
  return soloLectura ?? delPortal;
}

/** Solo lectura del personal: en el backoffice, sin `manage_staff`; en el portal, por el estado de la empresa. */
export function useSoloLecturaPersonal(): boolean {
  const { soloLecturaPersonal } = useRepositoriosEmpresa();
  const delPortal = useSoloLectura();
  return soloLecturaPersonal ?? delPortal;
}

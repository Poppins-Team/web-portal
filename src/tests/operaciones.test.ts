/**
 * PW-23 / PW-24 (ORDEN-ALAN-WEB-3, W2): cada operación que usa el portal (`RUTAS`) se ejecuta contra
 * una API falsa que valida petición y respuesta con el contrato. Al final se comprueba que ninguna
 * operación quedó sin probar. Los datos de respuesta se generan desde el propio contrato.
 */
import { describe, it, expect, afterEach } from 'vitest';
import {
  AvailabilityRepository,
  CatalogRepository,
  CompanyRepository,
  ResponsablesRepository,
  StaffRepository,
  type DestinoEmpresa,
  availabilityRepository,
  bookingRepository,
  catalogRepository,
  companyRepository,
  companyTicketRepository,
  financeRepository,
  reviewRepository,
  sectorRepository,
  staffRepository,
} from '@/repositories';
import {
  adminAdjustmentRepo,
  adminAuditRepo,
  adminBookingRepo,
  adminCatalogRepo,
  adminCompanyRepo,
  adminConfigRepo,
  adminFinanceRepo,
  adminIncidentRepo,
  adminNoticeRepo,
  adminReportRepo,
  adminReviewRepo,
  adminSectorRepo,
  adminHogarRepo,
  adminTicketRepo,
  adminUserRepo,
  adminVerificationRepo,
} from '@/features/admin/services';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import { avisosRepo, cuentaRepo } from '@/features/cuenta-portal/servicios';
import { instalarApiFalsa, operacionesProbadas, TextoFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';

const ID = uuid(1);
const ID2 = uuid(2);

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => api?.restaurar());

describe('PW-23 · Portal de empresa: cada operación cumple el contrato', () => {
  it('perfil: lee y actualiza solo los campos editables; zonas', async () => {
    api = instalarApiFalsa({
      'GET /empresa/perfil': ejemplo('GET', '/empresa/perfil', { estado: 'certificada', tasaComision: null }),
      'PATCH /empresa/perfil': ejemplo('PATCH', '/empresa/perfil', { nombreComercial: 'Limpieza Brillante' }),
      'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
    });
    const perfil = await companyRepository.getProfile();
    expect(perfil.commissionRate).toBeNull();
    const actualizado = await companyRepository.updateProfile({
      commercialName: 'Limpieza Brillante',
      description: null,
      phone: '809-555-0100',
      bank: 'Banco Popular',
      accountNumber: '123456',
    });
    expect(actualizado.commercialName).toBe('Limpieza Brillante');
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')?.cuerpo).toEqual({
      nombreComercial: 'Limpieza Brillante',
      descripcion: null,
      telefonoContacto: '809-555-0100',
      banco: 'Banco Popular',
      numeroCuenta: '123456',
    });
    expect((await companyRepository.listZones()).length).toBeGreaterThan(0);
  });

  it('X4 · logo, zonas (alta, edición y borrado) y verificación de la empresa', async () => {
    api = instalarApiFalsa({
      'PUT /empresa/perfil/logo': ejemplo('PUT', '/empresa/perfil/logo', { logoUrl: 'https://cdn.poppins.do/logo.png' }),
      'POST /empresa/zonas': ejemplo('POST', '/empresa/zonas', { idZona: ID, zona: 'Naco', provincia: 'Distrito Nacional', personal: 0, idSector: ID2 }),
      [`PATCH /empresa/zonas/${ID}`]: ejemplo('PATCH', '/empresa/zonas/{id}', { idZona: ID, zona: 'Naco Norte', idSector: ID }),
      [`DELETE /empresa/zonas/${ID}`]: undefined,
      'GET /empresa/verificacion': ejemplo('GET', '/empresa/verificacion'),
      'POST /empresa/verificacion/documentos': ejemplo('POST', '/empresa/verificacion/documentos'),
    });
    const logo = new File(['png'], 'logo.png', { type: 'image/png' });
    expect((await companyRepository.uploadLogo(logo)).logoUrl).toBe('https://cdn.poppins.do/logo.png');
    expect(api.ultima().formData?.get('logo')).toBeInstanceOf(File);
    await expect(companyRepository.uploadLogo(new File(['gif'], 'logo.gif', { type: 'image/gif' }))).rejects.toThrow('JPG o PNG');

    // Y2 (DEC-08): las zonas se escogen de la lista de sectores; solo viaja idSector.
    expect(await companyRepository.createZone({ sectorId: ID2 })).toMatchObject({ zone: 'Naco', sectorId: ID2 });
    expect(api.ultima().cuerpo).toEqual({ idSector: ID2 });
    await companyRepository.updateZone(ID, { sectorId: ID });
    expect(api.ultima().cuerpo).toEqual({ idSector: ID });
    await companyRepository.deleteZone(ID);
    expect(api.ultima().metodo).toBe('DELETE');

    expect((await companyRepository.getVerification()).history.length).toBeGreaterThan(0);
    const pdf = (n: string) => new File(['%PDF'], n, { type: 'application/pdf' });
    await companyRepository.resubmitDocuments({ rnc: pdf('rnc.pdf'), poliza: pdf('poliza.pdf'), representanteLegal: pdf('rep.pdf') });
    const envio = api.ultima();
    expect(['rnc', 'poliza', 'representante_legal'].every((c) => envio.formData?.get(c) instanceof File)).toBe(true);
    expect(envio.cabeceras['Idempotency-Key']).toBeTruthy();
  });

  it('reservas: lista con filtro de estado, detalle, asignar, reasignar y cancelar sin personal', async () => {
    const detalle = ejemplo('GET', '/empresa/reservas/{id}', { idReserva: ID });
    api = instalarApiFalsa({
      'GET /empresa/reservas': ejemploPagina('GET', '/empresa/reservas', { estado: 'confirmada' }, 40),
      [`GET /empresa/reservas/${ID}`]: detalle,
      [`POST /empresa/reservas/${ID}/asignar`]: detalle,
      [`POST /empresa/reservas/${ID}/reasignar`]: detalle,
      [`POST /empresa/reservas/${ID}/cancelar`]: detalle,
    });
    const lista = await bookingRepository.list({ status: 'confirmada', pagina: 2, limite: 25 });
    expect(lista.total).toBe(40);
    expect(api.peticiones[0].consulta).toEqual({ estado: 'confirmada', pagina: '2', limite: '25' });
    const d = await bookingRepository.getById(ID);
    expect(d.id).toBe(ID);
    await bookingRepository.assignStaff(ID, ID2);
    await bookingRepository.reassignStaff(ID, ID2, 'El personal asignado tuvo un imprevisto');
    await bookingRepository.cancelNoStaff(ID, 'No hay personal disponible para esa hora');
    expect(api.peticiones.find((p) => p.ruta.endsWith('/asignar'))?.cuerpo).toEqual({ idPersonal: ID2 });
    expect(api.peticiones.find((p) => p.ruta.endsWith('/reasignar'))?.cuerpo).toMatchObject({ idPersonal: ID2 });
  });

  it('agenda y cupos: consulta con zona horaria, crear, editar y eliminar', async () => {
    api = instalarApiFalsa({
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
      'GET /empresa/cupos': ejemplo('GET', '/empresa/cupos'),
      'POST /empresa/cupos': ejemplo('POST', '/empresa/cupos'),
      [`PATCH /empresa/cupos/${ID}`]: ejemplo('PATCH', '/empresa/cupos/{id}'),
      [`DELETE /empresa/cupos/${ID}`]: undefined,
    });
    const agenda = await availabilityRepository.getAgenda({ from: '2026-03-09', to: '2026-03-15', view: 'semana' });
    expect(agenda.slots[0].capacity).toBeGreaterThan(0);
    expect(api.peticiones[0].consulta.desde).toBe('2026-03-09T00:00:00-04:00');
    await availabilityRepository.createSlot({ date: '2026-03-10', startTime: '09:00', endTime: '12:00', capacity: 2 });
    await availabilityRepository.updateSlot(ID, { date: '2026-03-10', startTime: '10:00', endTime: '13:00', capacity: 3 });
    await availabilityRepository.deleteSlot(ID);
    expect(api.peticiones.find((p) => p.metodo === 'POST')?.cuerpo).toEqual({
      inicio: '2026-03-10T09:00:00-04:00',
      fin: '2026-03-10T12:00:00-04:00',
      capacidad: 2,
    });
    // GET /empresa/cupos (listado de cupos) también cumple el contrato.
    await apiClient.get(construirRuta(RUTAS.empresaCupos), {
      query: { desde: '2026-03-09T00:00:00-04:00', hasta: '2026-03-15T23:59:00-04:00' },
    });
  });

  it('catálogo y servicios: categorías, ofrecer, editar y dejar de ofrecer', async () => {
    api = instalarApiFalsa({
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      'GET /catalogo/servicios-adicionales': ejemplo('GET', '/catalogo/servicios-adicionales'),
      'GET /empresa/servicios': ejemplo('GET', '/empresa/servicios'),
      [`PUT /empresa/servicios/${ID}`]: ejemplo('PUT', '/empresa/servicios/{id}'),
      [`DELETE /empresa/servicios/${ID}`]: undefined,
      'GET /empresa/servicios-adicionales': ejemplo('GET', '/empresa/servicios-adicionales'),
      [`PUT /empresa/servicios-adicionales/${ID2}`]: ejemplo('PUT', '/empresa/servicios-adicionales/{id}'),
      [`DELETE /empresa/servicios-adicionales/${ID2}`]: undefined,
    });
    const servicios = await catalogRepository.list();
    expect(servicios.length).toBeGreaterThan(0);
    await catalogRepository.save(ID, { price: 1850, durationMinutes: 180 });
    expect(api.peticiones.find((p) => p.metodo === 'PUT')?.cuerpo).toEqual({ precioCentavos: 185000, duracionMinutos: 180 });
    // Descripción propia y pausa: solo viaja lo que cambia.
    await catalogRepository.save(ID, { ownDescription: '  Incluye nevera y horno  ' });
    expect(api.ultima().cuerpo).toEqual({ descripcion: 'Incluye nevera y horno' });
    await catalogRepository.save(ID, { paused: true });
    expect(api.ultima().cuerpo).toEqual({ activo: false });
    await catalogRepository.stopOffering(ID);

    // Adicionales: catálogo + oferta de la empresa, ofrecer con precio, pausar y quitar.
    expect((await catalogRepository.listAddons()).length).toBeGreaterThan(0);
    await catalogRepository.saveAddon(ID2, { price: 350 });
    expect(api.ultima().cuerpo).toEqual({ precioCentavos: 35000 });
    await catalogRepository.saveAddon(ID2, { paused: false });
    expect(api.ultima().cuerpo).toEqual({ activo: true });
    await catalogRepository.removeAddon(ID2);
    expect(api.ultima().metodo).toBe('DELETE');
  });

  it('personal: lista, detalle, alta multipart, suspender y reactivar', async () => {
    const detalle = ejemplo('GET', '/empresa/personal/{id}', { idPersonal: ID });
    api = instalarApiFalsa(
      {
        'GET /empresa/personal': ejemplo('GET', '/empresa/personal'),
        [`GET /empresa/personal/${ID}`]: detalle,
        'POST /empresa/personal': detalle,
        [`POST /empresa/personal/${ID}/suspender`]: undefined,
        [`POST /empresa/personal/${ID}/reactivar`]: undefined,
      },
      { datos: { 'POST /empresa/personal': 'NuevoPersonal' } }
    );
    expect((await staffRepository.list()).length).toBeGreaterThan(0);
    expect((await staffRepository.getById(ID)).id).toBe(ID);
    await staffRepository.create({
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@correo.do',
      password: 'Contrasena123',
      zoneId: ID2,
      categoryIds: [ID],
      schedule: [{ day: 1, start: '08:00', end: '17:00' }],
      policyVersion: '1.0',
      idCard: new File(['x'], 'cedula.pdf', { type: 'application/pdf' }),
      criminalRecord: new File(['x'], 'antecedentes.pdf', { type: 'application/pdf' }),
    });
    await staffRepository.suspend(ID);
    await staffRepository.reactivate(ID);
  });

  it('X5 · ficha del personal (edición, acceso, foto, documentos, eliminar) y responsables', async () => {
    const detalle = ejemplo('GET', '/empresa/personal/{id}', { idPersonal: ID });
    api = instalarApiFalsa({
      [`PATCH /empresa/personal/${ID}`]: detalle,
      [`PATCH /empresa/personal/${ID}/credenciales`]: undefined,
      [`PUT /empresa/personal/${ID}/foto`]: { ...detalle, fotoUrl: 'https://cdn.poppins.do/ana.jpg' },
      [`POST /empresa/personal/${ID}/documentos`]: detalle,
      [`DELETE /empresa/personal/${ID}`]: { resultado: 'anonimizado' },
      'GET /empresa/responsables': ejemplo('GET', '/empresa/responsables'),
      'POST /empresa/responsables': ejemplo('POST', '/empresa/responsables', { estado: 'invitado' }),
    });
    await staffRepository.update(ID, { firstName: ' Ana ', availability: 'vacaciones', schedule: [{ day: 6, start: '08:00', end: '12:00' }] });
    expect(api.ultima().cuerpo).toEqual({
      nombres: 'Ana',
      estadoDisponibilidad: 'vacaciones',
      horarios: [{ dia: 6, horaInicio: '08:00', horaFin: '12:00' }],
    });
    await staffRepository.updateCredentials(ID, { password: 'Limpieza2026' });
    expect(api.ultima().cuerpo).toEqual({ contrasena: 'Limpieza2026' });
    const foto = await staffRepository.uploadPhoto(ID, new File(['jpg'], 'ana.jpg', { type: 'image/jpeg' }));
    expect(foto.photoUrl).toBe('https://cdn.poppins.do/ana.jpg');
    expect(api.ultima().formData?.get('foto')).toBeInstanceOf(File);
    await staffRepository.resubmitDocuments(ID, {
      idCard: new File(['x'], 'cedula.pdf', { type: 'application/pdf' }),
      criminalRecord: new File(['x'], 'antecedentes.pdf', { type: 'application/pdf' }),
    });
    expect(['cedula', 'antecedentes_penales'].every((c) => api!.ultima().formData?.get(c) instanceof File)).toBe(true);
    expect(await staffRepository.remove(ID)).toBe('anonimizado');

    expect((await staffRepository.listManagers()).length).toBeGreaterThan(0);
    await staffRepository.inviteManager({ firstName: 'Pedro', lastName: 'Gómez', email: 'pedro@brillante.do', password: 'Brillante2026', policyVersion: '1.0' });
    expect(api.ultima().cuerpo).toEqual({
      nombres: 'Pedro',
      apellidos: 'Gómez',
      correo: 'pedro@brillante.do',
      contrasena: 'Brillante2026',
      versionPolitica: '1.0',
    });
  });

  it('finanzas, métricas, reseñas y tickets', async () => {
    const ticket = ejemplo('GET', '/empresa/tickets/{id}', { idTicket: ID });
    api = instalarApiFalsa({
      'GET /empresa/pagos': ejemploPagina('GET', '/empresa/pagos'),
      'GET /empresa/metricas': ejemplo('GET', '/empresa/metricas'),
      'GET /empresa/resenas': ejemploPagina('GET', '/empresa/resenas'),
      [`POST /empresa/resenas/${ID}/reportar`]: undefined,
      'GET /empresa/tickets': ejemploPagina('GET', '/empresa/tickets'),
      'POST /empresa/tickets': ticket,
      [`GET /empresa/tickets/${ID}`]: ticket,
      [`POST /empresa/tickets/${ID}/mensajes`]: ejemplo('POST', '/empresa/tickets/{id}/mensajes'),
    });
    expect((await financeRepository.listPayments({ settlement: 'por_liquidar' })).items.length).toBeGreaterThan(0);
    expect((await financeRepository.getMetrics({ from: '2026-03-01', to: '2026-03-31' })).paidBookings).toBeGreaterThan(0);
    expect((await reviewRepository.list()).items.length).toBeGreaterThan(0);
    await reviewRepository.report(ID, 'No corresponde al servicio');
    expect((await companyTicketRepository.list()).items.length).toBeGreaterThan(0);
    await companyTicketRepository.create({ tipo: 'otro', descripcion: 'Necesito ayuda con un cobro', idReserva: ID2 });
    await companyTicketRepository.getById(ID);
    await companyTicketRepository.reply(ID, 'Gracias por la respuesta');
  });

  it('métricas en CSV, registro de empresa multipart y /yo', async () => {
    api = instalarApiFalsa(
      {
        'GET /empresa/metricas': new TextoFalso('categoria,completados\nLimpieza,3\n'),
        'POST /registro/empresa': ejemplo('POST', '/registro/empresa'),
        'GET /yo': ejemplo('GET', '/yo'),
      },
      { datos: { 'POST /registro/empresa': 'RegistroEmpresa' } }
    );
    expect(await financeRepository.exportMetricsCsv({ from: '2026-03-01', to: '2026-03-31' })).toContain('Limpieza');
    expect(api.peticiones[0].consulta.formato).toBe('csv');
    const registro = await companyRepository.registerCompany({
      empresa: {
        razonSocial: 'Limpieza Brillante SRL',
        nombreComercial: 'Limpieza Brillante',
        rnc: '131234567',
        correoEmpresarial: 'info@brillante.do',
        telefono: '809-555-0100',
        direccionFiscal: 'Calle Principal 10, Santo Domingo',
      },
      zonas: [{ idSector: ID }, { idSector: ID2 }],
      responsable: {
        nombres: 'Laura',
        apellidos: 'Martínez',
        correo: 'laura@brillante.do',
        contrasena: 'Contrasena123',
      },
      versionPolitica: '1.0',
      documentos: {
        rnc: new File(['x'], 'rnc.pdf', { type: 'application/pdf' }),
        poliza: new File(['x'], 'poliza.pdf', { type: 'application/pdf' }),
        representanteLegal: new File(['x'], 'rep.pdf', { type: 'application/pdf' }),
      },
    });
    expect(registro.id).toBeTruthy();
    expect(JSON.parse(api.ultima().formData!.get('datos') as string).zonas).toEqual([{ idSector: ID }, { idSector: ID2 }]);
    await apiClient.get(construirRuta(RUTAS.yo));
  });

  it('X3 · avisos y cuenta propia (comunes a los dos portales)', async () => {
    api = instalarApiFalsa({
      'GET /notificaciones': ejemplo('GET', '/notificaciones', { sinLeer: 4 }),
      [`PATCH /notificaciones/${ID}/leida`]: undefined,
      'POST /notificaciones/leer-todas': { actualizadas: 4 },
      'PATCH /yo': ejemplo('PATCH', '/yo', { nombres: 'Laura María' }),
      'GET /yo': ejemplo('GET', '/yo'),
      'PATCH /yo/credenciales': undefined,
      'POST /yo/cerrar-sesiones': undefined,
      'POST /yo/consentimiento': undefined,
    });
    const avisos = await avisosRepo.listar(2, 20);
    expect(api.ultima().consulta).toEqual({ pagina: '2', limite: '20' });
    expect(avisos.sinLeer).toBe(4);
    await avisosRepo.marcarLeido(ID);
    expect(await avisosRepo.marcarTodos()).toBe(4);

    expect((await cuentaRepo.actualizarPerfil({ nombres: 'Laura María', apellidos: 'Martínez', telefono: null })).nombres).toBe('Laura María');
    expect(api.ultima().cuerpo).toEqual({ nombres: 'Laura María', apellidos: 'Martínez', telefono: null });
    await cuentaRepo.cambiarCredenciales({ contrasena: 'NuevaClave2026' });
    expect(api.ultima().cuerpo).toEqual({ contrasena: 'NuevaClave2026' });
    await cuentaRepo.cerrarOtrasSesiones();
    expect(api.ultima().cuerpo).toEqual({ alcance: 'otras' });
    await cuentaRepo.aceptarPolitica('1.2');
    expect(api.ultima().cuerpo).toEqual({ versionPolitica: '1.2' });
  });
});

describe('PW-24 · Backoffice: cada operación cumple el contrato', () => {
  it('Y2 · sectores: lista pública y gestión con motivo', async () => {
    const sector = ejemplo('GET', '/admin/sectores/{id}', { idSector: ID, nombre: 'Naco', provincia: 'Distrito Nacional', activo: true, fechaCreacion: '2026-12-01T10:00:00.000Z' });
    api = instalarApiFalsa({
      'GET /catalogo/sectores': { elementos: [{ idSector: ID, nombre: 'Naco', provincia: 'Distrito Nacional' }] },
      'GET /admin/sectores': { elementos: [sector], pagina: 2, limite: 25, total: 26 },
      'POST /admin/sectores': sector,
      [`GET /admin/sectores/${ID}`]: sector,
      [`PATCH /admin/sectores/${ID}`]: { ...sector, activo: false },
      [`DELETE /admin/sectores/${ID}`]: undefined,
    });
    expect(await sectorRepository.buscar({ q: ' na ', provincia: 'Distrito Nacional' })).toEqual([{ id: ID, name: 'Naco', province: 'Distrito Nacional' }]);
    expect(api.ultima().consulta).toEqual({ q: 'na', provincia: 'Distrito Nacional' });
    expect(api.ultima().cabeceras.Authorization).toBeUndefined();

    const pagina = await adminSectorRepo.list({ q: 'na', provincia: 'Distrito Nacional', activo: 'true', pagina: 2 });
    expect(pagina).toMatchObject({ page: 2, total: 26, items: [{ id: ID, name: 'Naco', active: true }] });
    expect(api.ultima().consulta).toEqual({ q: 'na', provincia: 'Distrito Nacional', activo: 'true', pagina: '2', limite: '25' });
    await adminSectorRepo.create({ nombre: 'Naco', provincia: 'Distrito Nacional', motivo: 'Lo piden las empresas' });
    expect(api.ultima().cuerpo).toEqual({ nombre: 'Naco', provincia: 'Distrito Nacional', motivo: 'Lo piden las empresas' });
    expect((await adminSectorRepo.get(ID)).createdAt).toBe('2026-12-01T10:00:00.000Z');
    expect((await adminSectorRepo.update(ID, { activo: false, motivo: 'Duplicado de Naco' })).active).toBe(false);
    await adminSectorRepo.remove(ID, 'Creado por error');
    expect(api.ultima()).toMatchObject({ metodo: 'DELETE', cuerpo: { motivo: 'Creado por error' } });
  });

  it('Y3 · hogares: alta, edición, direcciones, teléfonos y métodos de pago con motivo', async () => {
    const SUB = uuid(301);
    const hogar = ejemplo('GET', '/admin/cuentas/{rol}/{id}', { id: ID, rol: 'hogar', nombres: 'Ana', apellidos: 'Pérez', telefono: null });
    const direccion = { idDireccion: SUB, alias: null, calle: 'Calle 1 #2', sector: 'Naco', ciudad: 'Santo Domingo', principal: true, latitud: null, longitud: null, idSector: ID2 };
    const telefono = { idTelefono: SUB, numero: '809-555-0101', tipo: 'movil', principal: true };
    const metodo = { idMetodoPago: SUB, tipo: 'tarjeta_credito', marca: 'Visa', ultimosDigitos: '4242', vencimiento: '12/28', predeterminado: true };
    api = instalarApiFalsa({
      'POST /admin/cuentas/hogar': { ...hogar, correoEnviado: false },
      [`PATCH /admin/cuentas/hogar/${ID}`]: { ...hogar, nombres: 'Ana María' },
      [`GET /admin/cuentas/hogar/${ID}/direcciones`]: { elementos: [direccion] },
      [`POST /admin/cuentas/hogar/${ID}/direcciones`]: direccion,
      [`PATCH /admin/cuentas/hogar/${ID}/direcciones/${SUB}`]: direccion,
      [`DELETE /admin/cuentas/hogar/${ID}/direcciones/${SUB}`]: undefined,
      [`GET /admin/cuentas/hogar/${ID}/telefonos`]: { elementos: [telefono] },
      [`POST /admin/cuentas/hogar/${ID}/telefonos`]: telefono,
      [`PATCH /admin/cuentas/hogar/${ID}/telefonos/${SUB}`]: telefono,
      [`DELETE /admin/cuentas/hogar/${ID}/telefonos/${SUB}`]: undefined,
      [`GET /admin/cuentas/hogar/${ID}/metodos-pago`]: { elementos: [metodo] },
      [`DELETE /admin/cuentas/hogar/${ID}/metodos-pago/${SUB}`]: undefined,
    });
    const alta = await adminHogarRepo.create({ nombres: 'Ana', apellidos: 'Pérez', correo: 'ana@correo.do', versionPolitica: '1.0', motivo: 'Lo pidió por teléfono' });
    expect(alta).toMatchObject({ correoEnviado: false, cuenta: { id: ID, role: 'hogar', firstNames: 'Ana', lastNames: 'Pérez' } });
    expect((await adminHogarRepo.update(ID, { nombres: 'Ana María', motivo: 'Corrige el nombre' })).firstNames).toBe('Ana María');

    expect(await adminHogarRepo.listAddresses(ID)).toEqual([
      { id: SUB, alias: null, street: 'Calle 1 #2', sector: 'Naco', city: 'Santo Domingo', main: true, sectorId: ID2 },
    ]);
    await adminHogarRepo.createAddress(ID, { calle: 'Calle 1 #2', idSector: ID2, ciudad: 'Santo Domingo', motivo: 'Dirección nueva' });
    expect(api.ultima().cuerpo).toEqual({ calle: 'Calle 1 #2', idSector: ID2, ciudad: 'Santo Domingo', motivo: 'Dirección nueva' });
    await adminHogarRepo.updateAddress(ID, SUB, { principal: true, motivo: 'La usa más' });
    await adminHogarRepo.removeAddress(ID, SUB, 'Ya no vive ahí');
    expect(api.ultima()).toMatchObject({ metodo: 'DELETE', cuerpo: { motivo: 'Ya no vive ahí' } });

    expect(await adminHogarRepo.listPhones(ID)).toEqual([{ id: SUB, number: '809-555-0101', type: 'movil', main: true }]);
    await adminHogarRepo.createPhone(ID, { numero: '809-555-0101', tipo: 'movil', motivo: 'Número nuevo' });
    await adminHogarRepo.updatePhone(ID, SUB, { tipo: 'casa', motivo: 'Es el de la casa' });
    await adminHogarRepo.removePhone(ID, SUB, 'Ya no lo usa');

    expect(await adminHogarRepo.listPaymentMethods(ID)).toEqual([
      { id: SUB, type: 'tarjeta_credito', brand: 'Visa', lastDigits: '4242', expiry: '12/28', isDefault: true },
    ]);
    await adminHogarRepo.removePaymentMethod(ID, SUB, 'Tarjeta robada');
    expect(api.ultima()).toMatchObject({ metodo: 'DELETE', ruta: `/admin/cuentas/hogar/${ID}/metodos-pago/${SUB}`, cuerpo: { motivo: 'Tarjeta robada' } });
  });

  it('Y4 · empresas y responsables: alta asistida, datos, logo, documentos, zonas, servicios, cupos y responsables con motivo', async () => {
    const SUB = uuid(401);
    const MOTIVO = 'Lo pidió la empresa por correo';
    const destino: DestinoEmpresa = { tipo: 'admin', idEmpresa: ID, pedirMotivo: async () => MOTIVO };
    const empresa = new CompanyRepository(destino);
    const catalogo = new CatalogRepository(destino);
    const cupos = new AvailabilityRepository(destino);
    const responsables = new ResponsablesRepository(destino);
    const base = `/admin/empresas/${ID}`;
    const zona = { idZona: SUB, zona: 'Naco', provincia: 'Distrito Nacional', personal: 0, idSector: ID2 };
    const cupo = ejemplo('POST', '/admin/empresas/{id}/cupos', { idCupo: SUB, advertencia: 'La capacidad supera al personal asignable' });
    api = instalarApiFalsa({
      'POST /admin/empresas': ejemplo('POST', '/admin/empresas', { correoEnviado: false }),
      [`GET ${base}`]: ejemplo('GET', '/admin/empresas/{id}', {
        idEmpresa: ID,
        estado: 'pendiente',
        banco: 'Banco Popular',
        numeroCuentaEnmascarado: '•••• 5678',
        logoUrl: null,
      }),
      [`PATCH ${base}`]: ejemplo('PATCH', '/admin/empresas/{id}', { idEmpresa: ID, rnc: '101234567' }),
      [`PUT ${base}/logo`]: ejemplo('PUT', '/admin/empresas/{id}/logo', { idEmpresa: ID }),
      [`POST ${base}/verificacion/documentos`]: ejemplo('POST', '/admin/empresas/{id}/verificacion/documentos'),
      [`GET ${base}/zonas`]: [zona],
      [`POST ${base}/zonas`]: zona,
      [`PATCH ${base}/zonas/${SUB}`]: zona,
      [`DELETE ${base}/zonas/${SUB}`]: undefined,
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      [`GET ${base}/servicios`]: ejemplo('GET', '/admin/empresas/{id}/servicios'),
      [`PUT ${base}/servicios/${SUB}`]: ejemplo('PUT', '/admin/empresas/{id}/servicios/{idCategoria}', { idCategoria: SUB }),
      [`DELETE ${base}/servicios/${SUB}`]: undefined,
      'GET /catalogo/servicios-adicionales': ejemplo('GET', '/catalogo/servicios-adicionales'),
      [`GET ${base}/servicios-adicionales`]: ejemplo('GET', '/admin/empresas/{id}/servicios-adicionales'),
      [`PUT ${base}/servicios-adicionales/${SUB}`]: ejemplo('PUT', '/admin/empresas/{id}/servicios-adicionales/{idServicioAdicional}'),
      [`DELETE ${base}/servicios-adicionales/${SUB}`]: undefined,
      [`GET ${base}/cupos`]: ejemploPagina('GET', '/admin/empresas/{id}/cupos'),
      [`POST ${base}/cupos`]: cupo,
      [`PATCH ${base}/cupos/${SUB}`]: { ...cupo, advertencia: undefined },
      [`DELETE ${base}/cupos/${SUB}`]: undefined,
      [`GET ${base}/responsables`]: ejemplo('GET', '/admin/empresas/{id}/responsables'),
      [`POST ${base}/responsables`]: ejemplo('POST', '/admin/empresas/{id}/responsables', { correoEnviado: true }),
      [`PATCH /admin/responsables/${SUB}`]: ejemplo('PATCH', '/admin/responsables/{id}'),
    });
    const peticion = () => api!.ultima();

    const alta = await adminCompanyRepo.create({
      razonSocial: 'Limpieza Brillante SRL',
      nombreComercial: 'Limpieza Brillante',
      rnc: '101234567',
      correoEmpresarial: 'contacto@brillante.do',
      telefonoContacto: '809-555-0100',
      direccionFiscal: 'Av. Abraham Lincoln 100',
      idSectores: [ID2],
      responsable: { nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillante.do', versionPolitica: '1.0' },
      motivo: MOTIVO,
    });
    expect(alta.correoEnviado).toBe(false);

    // Perfil: la ficha del backoffice trae banco y cuenta enmascarada (adenda de G7); el PATCH lleva solo lo que cambió y el motivo.
    expect(await empresa.getProfile()).toMatchObject({ id: ID, bank: 'Banco Popular', maskedAccountNumber: '•••• 5678', logoUrl: null });
    expect((await empresa.guardarPerfil({ rnc: '101234567', motivo: MOTIVO })).rnc).toBe('101234567');
    expect(peticion()).toMatchObject({ metodo: 'PATCH', ruta: base, cuerpo: { rnc: '101234567', motivo: MOTIVO } });

    // Multipart: el motivo viaja como campo de texto.
    await empresa.uploadLogo(new File(['png'], 'logo.png', { type: 'image/png' }));
    expect(peticion().formData?.get('motivo')).toBe(MOTIVO);
    expect((await empresa.getVerification()).companyStatus).toBe('pendiente');
    const pdf = (n: string) => new File(['%PDF'], n, { type: 'application/pdf' });
    await empresa.resubmitDocuments({ rnc: pdf('rnc.pdf'), poliza: pdf('poliza.pdf'), representanteLegal: pdf('rep.pdf') });
    expect(peticion().ruta).toBe(`${base}/verificacion/documentos`);
    expect(peticion().formData?.get('motivo')).toBe(MOTIVO);
    expect(peticion().cabeceras['Idempotency-Key']).toBeUndefined();

    expect(await empresa.listZones()).toEqual([{ id: SUB, zone: 'Naco', province: 'Distrito Nacional', staffCount: 0, sectorId: ID2 }]);
    await empresa.createZone({ sectorId: ID2 });
    expect(peticion().cuerpo).toEqual({ idSector: ID2, motivo: MOTIVO });
    await empresa.updateZone(SUB, { sectorId: ID2 });
    await empresa.deleteZone(SUB);
    expect(peticion()).toMatchObject({ metodo: 'DELETE', cuerpo: { motivo: MOTIVO } });

    expect((await catalogo.list()).length).toBeGreaterThan(0);
    await catalogo.save(SUB, { price: 1500, durationMinutes: 120 }, 'Precio nuevo acordado');
    expect(peticion().cuerpo).toEqual({ motivo: 'Precio nuevo acordado', precioCentavos: 150000, duracionMinutos: 120 });
    await catalogo.stopOffering(SUB);
    expect(peticion()).toMatchObject({ metodo: 'DELETE', ruta: `${base}/servicios/${SUB}`, cuerpo: { motivo: MOTIVO } });
    expect((await catalogo.listAddons()).length).toBeGreaterThan(0);
    await catalogo.saveAddon(SUB, { paused: true });
    expect(peticion().cuerpo).toEqual({ motivo: MOTIVO, activo: false });
    await catalogo.removeAddon(SUB);

    await cupos.listSlots({ from: '2026-03-09', to: '2026-03-31', page: 1, limit: 20 });
    expect(peticion().consulta).toMatchObject({ desde: '2026-03-09T00:00:00-04:00', hasta: '2026-03-31T23:59:00-04:00', pagina: '1', limite: '20' });
    const creado = await cupos.createSlot({ date: '2026-03-10', startTime: '09:00', endTime: '12:00', capacity: 8 }, 'Temporada alta');
    expect(creado).toEqual({ id: SUB, advertencia: 'La capacidad supera al personal asignable' });
    expect(peticion().cuerpo).toEqual({ motivo: 'Temporada alta', inicio: '2026-03-10T09:00:00-04:00', fin: '2026-03-10T12:00:00-04:00', capacidad: 8 });
    expect((await cupos.updateSlot(SUB, { capacity: 2 }, 'Menos personal')).advertencia).toBeNull();
    await cupos.deleteSlot(SUB, 'Se cerró la franja');
    expect(peticion()).toMatchObject({ metodo: 'DELETE', cuerpo: { motivo: 'Se cerró la franja' } });

    expect((await responsables.list()).length).toBeGreaterThan(0);
    const invitado = await responsables.invite({ firstName: 'Pedro', lastName: 'Gómez', email: 'pedro@brillante.do', policyVersion: '1.0' }, MOTIVO);
    expect(invitado.correoEnviado).toBe(true);
    expect(peticion().cuerpo).toEqual({ nombres: 'Pedro', apellidos: 'Gómez', correo: 'pedro@brillante.do', versionPolitica: '1.0', motivo: MOTIVO });
    await responsables.update(SUB, { telefono: null, motivo: MOTIVO });
    expect(peticion()).toMatchObject({ metodo: 'PATCH', ruta: `/admin/responsables/${SUB}` });
  });

  it('Y5 · personal: lista, alta sin contraseña ni documentos, ficha, edición, foto y documentos con motivo', async () => {
    const SUB = uuid(501);
    const MOTIVO = 'Lo pidió la empresa por correo';
    const personal = new StaffRepository({ tipo: 'admin', idEmpresa: ID, pedirMotivo: async () => MOTIVO });
    const detalle = ejemplo('GET', '/admin/personal/{id}', { idPersonal: SUB });
    api = instalarApiFalsa({
      [`GET /admin/empresas/${ID}/personal`]: ejemplo('GET', '/admin/empresas/{id}/personal'),
      [`POST /admin/empresas/${ID}/personal`]: ejemplo('POST', '/admin/empresas/{id}/personal', { idPersonal: SUB, correoEnviado: false }),
      [`GET /admin/personal/${SUB}`]: detalle,
      [`PATCH /admin/personal/${SUB}`]: detalle,
      [`PUT /admin/personal/${SUB}/foto`]: detalle,
      [`POST /admin/personal/${SUB}/documentos`]: detalle,
    });
    const peticion = () => api!.ultima();

    expect((await personal.list()).length).toBeGreaterThan(0);
    const alta = await personal.create(
      {
        firstName: ' Ana ',
        lastName: 'Gómez',
        email: 'ana@limpia.do',
        zoneId: ID2,
        categoryIds: [ID],
        schedule: [{ day: 1, start: '08:00', end: '17:00' }],
        policyVersion: '1.0',
        idCard: null,
        criminalRecord: null,
      },
      'Alta pedida por la empresa'
    );
    expect(alta).toMatchObject({ personal: { id: SUB }, correoEnviado: false });
    expect(peticion().cuerpo).toEqual({
      nombres: 'Ana',
      apellidos: 'Gómez',
      correo: 'ana@limpia.do',
      versionPolitica: '1.0',
      idZona: ID2,
      categorias: [ID],
      horarios: [{ dia: 1, horaInicio: '08:00', horaFin: '17:00' }],
      motivo: 'Alta pedida por la empresa',
    });
    expect(peticion().cabeceras['Idempotency-Key']).toBeUndefined();

    expect((await personal.getById(SUB)).id).toBe(SUB);
    await personal.update(SUB, { availability: 'vacaciones' });
    expect(peticion()).toMatchObject({ metodo: 'PATCH', ruta: `/admin/personal/${SUB}`, cuerpo: { estadoDisponibilidad: 'vacaciones', motivo: MOTIVO } });

    await personal.uploadPhoto(SUB, new File(['jpg'], 'ana.jpg', { type: 'image/jpeg' }));
    expect(peticion().formData?.get('motivo')).toBe(MOTIVO);
    await personal.resubmitDocuments(SUB, {
      idCard: new File(['x'], 'cedula.pdf', { type: 'application/pdf' }),
      criminalRecord: new File(['x'], 'antecedentes.pdf', { type: 'application/pdf' }),
    });
    expect(peticion()).toMatchObject({ metodo: 'POST', ruta: `/admin/personal/${SUB}/documentos` });
    expect(peticion().formData?.get('motivo')).toBe(MOTIVO);
  });

  it('Y6 · reservas: alta desde un ticket, instrucciones, personal sugerido, asignar, reasignar, reprogramar y revisión con motivo', async () => {
    const SUB = uuid(601);
    const TICKET = uuid(602);
    const CUPO = uuid(603);
    const MOTIVO = 'El cliente lo pidió en el ticket';
    const reserva = ejemplo('GET', '/admin/reservas/{id}', { idReserva: SUB });
    api = instalarApiFalsa({
      'POST /admin/reservas': ejemplo('POST', '/admin/reservas', {
        idReserva: SUB,
        estado: 'agendada',
        sesionPago: { referencia: 'REF-1', urlPago: 'https://pasarela.do/pagar/REF-1', expira: '2026-12-11T10:25:00-04:00' },
      }),
      [`PATCH /admin/reservas/${SUB}`]: reserva,
      [`GET /admin/reservas/${SUB}/personal-sugerido`]: { elementos: [{ idPersonal: ID, nombres: 'Ana', apellidos: 'Gómez' }] },
      [`POST /admin/reservas/${SUB}/asignar`]: reserva,
      [`POST /admin/reservas/${SUB}/reasignar`]: reserva,
      [`POST /admin/reservas/${SUB}/reprogramar`]: ejemplo('POST', '/admin/reservas/{id}/reprogramar', { idReserva: SUB, personalRetirado: true }),
      [`POST /admin/reservas/${SUB}/resolver-revision`]: ejemplo('POST', '/admin/reservas/{id}/resolver-revision', { idReserva: SUB, reembolsoCentavos: 50000 }),
    });
    const peticion = () => api!.ultima();

    const creada = await adminBookingRepo.create(
      { householdId: ID, addressId: ID2, categoryId: ID, slotId: CUPO, addonIds: [], paymentMethodId: ID2, ticketId: TICKET, notes: '  ' },
      MOTIVO,
      'clave-de-prueba-123'
    );
    expect(creada.payment).toEqual({ reference: 'REF-1', url: 'https://pasarela.do/pagar/REF-1', expiresAt: '2026-12-11T10:25:00-04:00' });
    // La empresa sale del cupo: no se envía idEmpresa; la clave de idempotencia es la del formulario.
    expect(peticion().cuerpo).toEqual({ idUsuario: ID, idDireccion: ID2, idCategoria: ID, idCupo: CUPO, adicionales: [], idMetodoPago: ID2, idTicket: TICKET, motivo: MOTIVO });
    expect(peticion().cabeceras['Idempotency-Key']).toBe('clave-de-prueba-123');

    await adminBookingRepo.updateInstructions(SUB, '  ', MOTIVO);
    expect(peticion().cuerpo).toEqual({ instrucciones: null, motivo: MOTIVO });
    expect(await adminBookingRepo.suggestedStaff(SUB)).toEqual([{ id: ID, name: 'Ana Gómez' }]);
    await adminBookingRepo.assignStaff(SUB, ID, MOTIVO, false);
    expect(peticion()).toMatchObject({ ruta: `/admin/reservas/${SUB}/asignar`, cuerpo: { idPersonal: ID, motivo: MOTIVO } });
    await adminBookingRepo.assignStaff(SUB, ID, MOTIVO, true);
    expect(peticion().ruta).toBe(`/admin/reservas/${SUB}/reasignar`);
    expect((await adminBookingRepo.reschedule(SUB, CUPO, TICKET, MOTIVO)).staffRemoved).toBe(true);
    expect(peticion().cuerpo).toEqual({ idCupo: CUPO, idTicket: TICKET, motivo: MOTIVO });
    await adminBookingRepo.resolveReview(SUB, { action: 'completar', finishedAt: '2026-12-10T15:30:00-04:00' }, MOTIVO);
    expect(peticion().cuerpo).toEqual({ accion: 'completar', horaFinReal: '2026-12-10T15:30:00-04:00', motivo: MOTIVO });
    const revisada = await adminBookingRepo.resolveReview(SUB, { action: 'cancelar', refundRD: 500 }, MOTIVO);
    expect(peticion().cuerpo).toEqual({ accion: 'cancelar', montoReembolsoCentavos: 50000, motivo: MOTIVO });
    expect(revisada.refundRD).toBe(500);
  });

  it('Y7 · tickets a nombre de otro, reabrir, tipo y prioridad, incidencia y avisos, todo con motivo', async () => {
    const SUB = uuid(701);
    const RESERVA = uuid(702);
    const MOTIVO = 'El hogar llamó al centro de servicio';
    const ticket = ejemplo('GET', '/admin/tickets/{id}', { idTicket: SUB });
    api = instalarApiFalsa({
      'POST /admin/tickets': ticket,
      [`POST /admin/tickets/${SUB}/reabrir`]: ticket,
      [`PATCH /admin/tickets/${SUB}`]: ticket,
      'POST /admin/incidencias': ejemplo('POST', '/admin/incidencias', { idReserva: RESERVA }),
      'POST /admin/notificaciones': ejemplo('POST', '/admin/notificaciones', { destino: 'rol', rol: 'hogar', estado: 'en_cola' }),
    });
    const peticion = () => api!.ultima();

    await adminTicketRepo.create(
      { onBehalf: { kind: 'hogar', householdId: ID }, bookingId: RESERVA, type: 'cobro_incorrecto', priority: 'alta', subject: ' Cobro doble ', message: 'Le cobraron dos veces' },
      MOTIVO
    );
    expect(peticion().cuerpo).toEqual({
      idUsuario: ID,
      idReserva: RESERVA,
      tipo: 'cobro_incorrecto',
      prioridad: 'alta',
      asunto: 'Cobro doble',
      mensaje: 'Le cobraron dos veces',
      motivo: MOTIVO,
    });
    await adminTicketRepo.create(
      { onBehalf: { kind: 'responsable', managerId: ID2 }, type: 'solicitud_categoria', priority: 'baja', subject: 'Nueva categoría', message: 'Quieren ofrecer jardinería' },
      MOTIVO
    );
    expect(peticion().cuerpo).toEqual({
      idResponsable: ID2,
      tipo: 'solicitud_categoria',
      prioridad: 'baja',
      asunto: 'Nueva categoría',
      mensaje: 'Quieren ofrecer jardinería',
      motivo: MOTIVO,
    });

    await adminTicketRepo.reopen(SUB, MOTIVO);
    expect(peticion()).toMatchObject({ ruta: `/admin/tickets/${SUB}/reabrir`, cuerpo: { motivo: MOTIVO } });
    await adminTicketRepo.reclassify(SUB, { priority: 'alta' }, MOTIVO);
    expect(peticion()).toMatchObject({ metodo: 'PATCH', cuerpo: { prioridad: 'alta', motivo: MOTIVO } });
    expect(peticion().cuerpo).not.toHaveProperty('tipo');

    expect((await adminIncidentRepo.create(RESERVA, 'acceso_denegado', ' Nadie abre ', MOTIVO)).bookingId).toBe(RESERVA);
    expect(peticion().cuerpo).toEqual({ idReserva: RESERVA, tipo: 'acceso_denegado', descripcion: 'Nadie abre', motivo: MOTIVO });

    // Los avisos llegan también a la app: nunca sin motivo.
    expect((await adminNoticeRepo.send({ title: 'Mantenimiento', message: 'El domingo', target: { kind: 'rol', role: 'hogar' } }, MOTIVO)).status).toBe('en_cola');
    expect(peticion().cuerpo).toEqual({ titulo: 'Mantenimiento', mensaje: 'El domingo', destino: 'rol', rol: 'hogar', motivo: MOTIVO });
    await adminNoticeRepo.send({ title: 'Documentos', message: 'Suba su cédula', target: { kind: 'personal', id: ID } }, MOTIVO);
    expect(peticion().cuerpo).toEqual({ titulo: 'Documentos', mensaje: 'Suba su cédula', destino: 'personal', idDestino: ID, motivo: MOTIVO });
  });

  it('Y7.4 · ajustes: listar, crear, anular con motivo; la liquidación devuelve ajustes y total por empresa', async () => {
    const AJUSTE = uuid(741);
    const MOTIVO = 'Daño reportado por el hogar en la reserva';
    const ajuste = ejemplo('POST', '/admin/ajustes', {
      idAjuste: AJUSTE,
      idEmpresa: ID,
      empresa: 'Limpieza Brillante',
      idReserva: ID2,
      codigoReserva: 'POP-1',
      tipo: 'cargo',
      montoCentavos: 50000,
      motivo: MOTIVO,
      estadoLiquidacion: 'por_liquidar',
      fechaLiquidacion: null,
      anulado: false,
    });
    api = instalarApiFalsa({
      'GET /admin/ajustes': (p: PeticionRegistrada) => ({ elementos: p.consulta.pagina === '1' ? [ajuste] : [], pagina: Number(p.consulta.pagina), limite: 50, total: 1 }),
      'POST /admin/ajustes': ajuste,
      [`POST /admin/ajustes/${AJUSTE}/anular`]: { ...ajuste, anulado: true },
      'POST /admin/liquidaciones': {
        liquidados: 1,
        ajustes: [{ ...ajuste, estadoLiquidacion: 'liquidada', fechaLiquidacion: '2026-12-11T10:00:00-04:00' }],
        empresas: [{ idEmpresa: ID, pagos: 1, netoPagosCentavos: 30000, cargosCentavos: 50000, abonosCentavos: 0, totalCentavos: -20000 }],
      },
    });
    const peticion = () => api!.ultima();

    const pagina1 = await adminAdjustmentRepo.list({ tipo: 'cargo', estadoLiquidacion: 'por_liquidar', anulado: 'false', idEmpresa: ID });
    expect(peticion().consulta).toEqual({ tipo: 'cargo', estadoLiquidacion: 'por_liquidar', anulado: 'false', idEmpresa: ID, pagina: '1', limite: '25' });
    expect(pagina1.items[0]).toMatchObject({ kind: 'cargo', amountRD: 500, bookingCode: 'POP-1', voided: false });
    expect(await adminAdjustmentRepo.pendingFor(ID)).toHaveLength(1);
    expect(peticion().consulta).toMatchObject({ idEmpresa: ID, estadoLiquidacion: 'por_liquidar', anulado: 'false', limite: '50' });

    await adminAdjustmentRepo.create({ companyId: ID, bookingId: ID2, kind: 'cargo', amountRD: 500 }, MOTIVO);
    expect(peticion().cuerpo).toEqual({ idEmpresa: ID, idReserva: ID2, tipo: 'cargo', montoCentavos: 50000, motivo: MOTIVO });
    await adminAdjustmentRepo.create({ companyId: ID, kind: 'abono', amountRD: 12.5 }, MOTIVO);
    expect(peticion().cuerpo).toEqual({ idEmpresa: ID, tipo: 'abono', montoCentavos: 1250, motivo: MOTIVO });
    expect((await adminAdjustmentRepo.void(AJUSTE, 'Se creó por error')).voided).toBe(true);
    expect(peticion().cuerpo).toEqual({ motivo: 'Se creó por error' });

    const liquidacion = await adminFinanceRepo.settle([ID2]);
    expect(liquidacion.adjustments[0]).toMatchObject({ settlement: 'liquidada', amountRD: 500 });
    expect(liquidacion.companies).toEqual([{ companyId: ID, payments: 1, paymentsNetRD: 300, chargesRD: 500, creditsRD: 0, totalRD: -200 }]);
  });

  it('cuentas y administradores', async () => {
    const cuenta = ejemplo('GET', '/admin/cuentas/{rol}/{id}', { id: ID });
    api = instalarApiFalsa({
      'GET /admin/cuentas': ejemploPagina('GET', '/admin/cuentas', { rol: 'personal', estado: 'activa', nivel: null }),
      [`GET /admin/cuentas/personal/${ID}`]: cuenta,
      [`POST /admin/cuentas/personal/${ID}/suspender`]: cuenta,
      [`POST /admin/cuentas/personal/${ID}/reactivar`]: cuenta,
      [`PATCH /admin/cuentas/personal/${ID}/credenciales`]: undefined,
      [`DELETE /admin/cuentas/personal/${ID}`]: { resultado: 'anonimizado' },
      'POST /admin/administradores': cuenta,
      [`PATCH /admin/administradores/${ID}/nivel`]: cuenta,
    });
    const lista = await adminUserRepo.list({ rol: 'personal', estado: 'activa', q: 'ana', pagina: 2 });
    expect(api.peticiones[0].consulta).toEqual({ rol: 'personal', estado: 'activa', q: 'ana', pagina: '2', limite: '25' });
    expect(lista.items[0].role).toBe('personal');
    await adminUserRepo.getById('personal', ID);
    await adminUserRepo.suspend('personal', ID);
    await adminUserRepo.reactivate('personal', ID);
    await adminUserRepo.updateCredentials('personal', ID, { correo: 'nuevo@correo.do' });
    expect(await adminUserRepo.remove('personal', ID)).toBe('anonimizado');
    await adminUserRepo.createAdmin({
      nombres: 'Rosa',
      apellidos: 'Díaz',
      correo: 'rosa@poppins.do',
      contrasena: 'Contrasena123',
      nivel: 'soporte',
      versionPolitica: '1.0',
    });
    await adminUserRepo.changeAdminLevel(ID, 'finanzas');
  });

  it('empresas y verificaciones', async () => {
    const empresa = ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: ID });
    const verificacion = ejemplo('GET', '/admin/verificaciones/personal/{id}', { idVerificacion: ID });
    api = instalarApiFalsa({
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { estado: 'pendiente' }),
      [`GET /admin/empresas/${ID}`]: empresa,
      [`POST /admin/empresas/${ID}/certificar`]: empresa,
      [`POST /admin/empresas/${ID}/rechazar`]: empresa,
      [`POST /admin/empresas/${ID}/suspender`]: empresa,
      [`POST /admin/empresas/${ID}/reactivar`]: empresa,
      [`PATCH /admin/empresas/${ID}/comision`]: ejemplo('PATCH', '/admin/empresas/{id}/comision', { tasaComision: null }),
      'GET /admin/verificaciones': ejemploPagina('GET', '/admin/verificaciones'),
      [`GET /admin/verificaciones/personal/${ID}`]: verificacion,
      [`POST /admin/verificaciones/personal/${ID}/aprobar`]: verificacion,
      [`POST /admin/verificaciones/personal/${ID}/rechazar`]: verificacion,
      [`GET /admin/documentos/personal/${ID2}/url`]: ejemplo('GET', '/admin/documentos/{tipo}/{id}/url', { url: 'https://archivos.poppins.do/doc-firmado' }),
    });
    await adminCompanyRepo.list({ estado: 'pendiente' });
    await adminCompanyRepo.getById(ID);
    await adminCompanyRepo.certify(ID);
    await adminCompanyRepo.reject(ID, 'Falta el certificado de la póliza');
    await adminCompanyRepo.suspend(ID, 'Incumplimiento reiterado');
    await adminCompanyRepo.reactivate(ID);
    expect(await adminCompanyRepo.updateCommission(ID, null)).toBeNull();
    expect(api.peticiones.find((p) => p.ruta.endsWith('/comision'))?.cuerpo).toEqual({ tasaComision: null });
    await adminVerificationRepo.list({ tipo: 'personal', estado: 'pendiente' });
    await adminVerificationRepo.getStaff(ID);
    await adminVerificationRepo.approve(ID);
    await adminVerificationRepo.reject(ID, 'La cédula no se lee');
    expect(api.peticiones.find((p) => p.ruta.endsWith('/rechazar') && p.ruta.includes('verificaciones'))?.cuerpo).toEqual({
      observaciones: 'La cédula no se lee',
    });
    expect(await adminVerificationRepo.getDocumentUrl('personal', ID2)).toMatch(/^https:/);
  });

  it('reservas, catálogo general, soporte y reseñas', async () => {
    const reserva = ejemplo('GET', '/admin/reservas/{id}', { idReserva: ID });
    const categoria = ejemplo('GET', '/admin/categorias/{id}');
    const ticket = ejemplo('GET', '/admin/tickets/{id}', { idTicket: ID });
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      [`GET /admin/reservas/${ID}`]: reserva,
      [`POST /admin/reservas/${ID}/cancelar`]: ejemplo('POST', '/admin/reservas/{id}/cancelar', { reembolsoCentavos: 218300 }),
      'GET /admin/categorias': ejemplo('GET', '/admin/categorias'),
      'POST /admin/categorias': categoria,
      [`PATCH /admin/categorias/${ID}`]: categoria,
      [`DELETE /admin/categorias/${ID}`]: undefined,
      'GET /admin/servicios-adicionales': ejemplo('GET', '/admin/servicios-adicionales'),
      'POST /admin/servicios-adicionales': ejemplo('POST', '/admin/servicios-adicionales'),
      [`PATCH /admin/servicios-adicionales/${ID}`]: ejemplo('PATCH', '/admin/servicios-adicionales/{id}'),
      [`DELETE /admin/servicios-adicionales/${ID}`]: undefined,
      'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets'),
      [`GET /admin/tickets/${ID}`]: ticket,
      [`POST /admin/tickets/${ID}/asignar`]: ticket,
      [`POST /admin/tickets/${ID}/mensajes`]: ejemplo('POST', '/admin/tickets/{id}/mensajes'),
      [`POST /admin/tickets/${ID}/resolver`]: ticket,
      'GET /admin/resenas': ejemploPagina('GET', '/admin/resenas'),
      [`POST /admin/resenas/${ID}/moderar`]: ejemplo('POST', '/admin/resenas/{id}/moderar'),
      'GET /admin/incidencias': ejemploPagina('GET', '/admin/incidencias'),
      [`PATCH /admin/incidencias/${ID}`]: ejemplo('PATCH', '/admin/incidencias/{id}', { estado: 'en_revision' }),
    });
    await adminBookingRepo.list({ estado: 'confirmada', codigo: 'POP-1', desde: '2026-03-01', hasta: '2026-03-31' });
    await adminBookingRepo.getById(ID);
    const cancelada = await adminBookingRepo.cancelByIntervention(ID, 'Incidente en el domicilio');
    expect(cancelada.refundRD).toBe(2183);

    await adminCatalogRepo.listCategories();
    await adminCatalogRepo.createCategory({ name: 'Limpieza express', code: 'limpieza_express', active: false, order: 30, description: null, referencePriceRD: 1500, referenceMinutes: 120 });
    expect(api.ultima().cuerpo).toMatchObject({ codigo: 'limpieza_express', activa: false, orden: 30 });
    await adminCatalogRepo.updateCategory(ID, { referencePriceRD: null });
    await adminCatalogRepo.updateCategory(ID, { active: false });
    expect(api.ultima().cuerpo).toEqual({ activa: false });
    await adminCatalogRepo.deleteCategory(ID);
    await adminCatalogRepo.listAddons();
    await adminCatalogRepo.createAddon('Limpieza de horno');
    await adminCatalogRepo.updateAddon(ID, 'Limpieza de nevera');
    await adminCatalogRepo.deleteAddon(ID);

    await adminTicketRepo.list({ estado: 'abierto', prioridad: 'alta', sla: 'vencido' });
    await adminTicketRepo.getById(ID);
    await adminTicketRepo.assign(ID);
    await adminTicketRepo.reply(ID, 'Estamos revisando tu caso');
    await adminTicketRepo.resolve(ID, 'Se reembolsó el cobro duplicado');
    expect(api.peticiones.find((p) => p.ruta.endsWith('/mensajes'))?.cuerpo).toEqual({ contenido: 'Estamos revisando tu caso' });

    await adminReviewRepo.list({ estadoModeracion: 'reportada' });
    await adminReviewRepo.moderate(ID, 'oculta', 'Lenguaje ofensivo hacia el personal');
    expect(api.ultima().cuerpo).toEqual({ estado: 'oculta', motivo: 'Lenguaje ofensivo hacia el personal' });

    await adminIncidentRepo.list({ estado: 'abierta', tipo: 'dano_material' });
    expect(api.ultima().consulta).toMatchObject({ estado: 'abierta', tipo: 'dano_material' });
    expect((await adminIncidentRepo.setStatus(ID, 'en_revision')).status).toBe('en_revision');
    expect(api.ultima().cuerpo).toEqual({ estado: 'en_revision' });
  });

  it('las fechas de los filtros viajan como día de Santo Domingo, con "hasta" incluido (el servidor la excluye)', async () => {
    api = instalarApiFalsa({ 'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas') });
    await adminBookingRepo.list({ desde: '2026-03-01', hasta: '2026-03-31', orden: 'total', direccion: 'asc', codigo: '  ' });
    expect(api.ultima().consulta).toEqual({
      desde: '2026-03-01T00:00:00-04:00',
      hasta: '2026-04-01T00:00:00-04:00',
      orden: 'total',
      direccion: 'asc',
      pagina: '1',
      limite: '25',
    });
  });

  it('pagos, liquidaciones, conciliación, bitácora, reportes y configuración', async () => {
    const pago = ejemplo('GET', '/admin/pagos/{id}', { idPago: ID });
    const config = ejemplo('GET', '/admin/configuracion');
    api = instalarApiFalsa({
      'GET /admin/pagos': ejemploPagina('GET', '/admin/pagos'),
      [`GET /admin/pagos/${ID}`]: pago,
      [`POST /admin/pagos/${ID}/reembolsar`]: pago,
      'POST /admin/liquidaciones': { liquidados: 2 },
      'GET /admin/pagos/conciliacion': ejemplo('GET', '/admin/pagos/conciliacion'),
      [`POST /admin/reembolsos/${ID}/reintentar`]: ejemplo('POST', '/admin/reembolsos/{id}/reintentar'),
      'GET /admin/reembolsos/pendientes': ejemploPagina('GET', '/admin/reembolsos/pendientes'),
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora'),
      'GET /admin/reportes/ingresos': (p: PeticionRegistrada) =>
        p.consulta.formato === 'csv' ? new TextoFalso('clave,pagos\nexpress,3\n') : ejemplo('GET', '/admin/reportes/{tipo}'),
      'GET /admin/configuracion': config,
      'PATCH /admin/configuracion': config,
    });
    await adminFinanceRepo.listPayments({ estado: 'aprobado', desde: '2026-03-01', hasta: '2026-03-31' });
    await adminFinanceRepo.getPayment(ID);
    await adminFinanceRepo.refundPayment(ID, { montoRD: 500.5, motivo: 'Servicio incompleto' });
    expect(api.peticiones.find((p) => p.ruta.endsWith('/reembolsar'))?.cuerpo).toEqual({
      montoCentavos: 50050,
      motivo: 'Servicio incompleto',
    });
    // Sin ajustes ni empresas en la respuesta (son opcionales), el resultado queda vacío.
    expect(await adminFinanceRepo.settle([ID, ID2])).toEqual({ settled: 2, adjustments: [], companies: [] });
    // G9: solo ajustes de esas empresas, con `idsEmpresa` y sin `idsPago`.
    await adminFinanceRepo.settleAdjustments([ID2]);
    expect(api.peticiones.filter((p) => p.ruta === '/admin/liquidaciones').map((p) => p.cuerpo)).toEqual([
      { idsPago: [ID, ID2] },
      { idsEmpresa: [ID2] },
    ]);
    const conciliacion = await adminFinanceRepo.getReconciliation('2026-03-10');
    expect(conciliacion.differences.length).toBeGreaterThan(0);
    await adminFinanceRepo.listPendingRefunds();
    await adminFinanceRepo.retryRefund(ID, 'La pasarela ya respondió');
    expect(api.peticiones.find((p) => p.ruta.endsWith('/reintentar'))?.cuerpo).toEqual({ motivo: 'La pasarela ya respondió' });
    await adminAuditRepo.list({ desde: '2026-03-01', accion: 'certificar_empresa' });
    expect((await adminReportRepo.get('ingresos', { desde: '2026-03-01', hasta: '2026-03-31' })).totals).not.toBeNull();
    expect(await adminReportRepo.downloadCsv('ingresos')).toContain('express');
    const cfg = await adminConfigRepo.get();
    await adminConfigRepo.update({
      comisionPorDefecto: cfg.comisionPorDefecto,
      itbis: cfg.itbis,
      penalidadConfirmada: cfg.penalidadConfirmada,
      penalidadEnCamino: cfg.penalidadEnCamino,
      toleranciaPuntualidadMinutos: cfg.toleranciaPuntualidadMinutos,
      slaHoras: cfg.slaHoras,
    });
  });

  it('cobertura: todas las rutas de RUTAS pasaron por validarContrato', () => {
    const esperadas = Object.values(RUTAS).map((r) => `${r.metodo} ${r.plantilla}`);
    const faltan = esperadas.filter((op) => !operacionesProbadas.has(op));
    expect(faltan).toEqual([]);
  });
});

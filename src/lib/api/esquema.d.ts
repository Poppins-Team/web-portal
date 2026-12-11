/**
 * Generado por `npm run contrato:tipos` desde contrato/openapi.yaml.
 * No editar a mano.
 */

export interface paths {
    "/admin/administradores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Crear un administrador de operaciones, soporte o finanzas (nunca superadmin) (solo superadmin; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombres": "Luis",
                     *       "apellidos": "Mena",
                     *       "correo": "luis@poppins.do",
                     *       "contrasena": "Ejemplo2026",
                     *       "nivel": "soporte",
                     *       "versionPolitica": "1.0"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoAdministrador"];
                };
            };
            responses: {
                /** @description Administrador creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cuenta"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No se pudo crear la cuenta con esos datos */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/administradores/{id}/nivel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar el nivel de un administrador; un superadmin solo se degrada a sí mismo y nunca si es el último (solo superadmin; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nivel": "finanzas"
                     *     }
                     */
                    "application/json": components["schemas"]["NivelAdministrador"];
                };
            };
            responses: {
                /** @description Administrador */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cuenta"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuenta no encontrada (rol o id) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Es el último superadmin */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/bitacora": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Bitácora de acciones de administradores, paginada (solo superadmin; aal2) */
        get: {
            parameters: {
                query?: {
                    desde?: unknown;
                    hasta?: unknown;
                    idAdministrador?: string;
                    accion?: string;
                    entidad?: string;
                    idEntidad?: string;
                    orden?: "fechaCreacion";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de la bitácora */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaBitacora"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/categorias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Categorías de servicio (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Categorías */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaCategoriasAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Crear una categoría (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombre": "Limpieza profunda",
                     *       "codigo": "profunda",
                     *       "duracionReferencialMinutos": 240
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaCategoria"];
                };
            };
            responses: {
                /** @description Categoría creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CategoriaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nombre o código repetido */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/categorias/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Una categoría (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Categoría */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CategoriaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Categoría no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Borrar una categoría que nadie usa (ni empresas, ni reservas, ni personal) (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Categoría borrada */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Categoría no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La categoría está en uso */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Editar una categoría (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "descripcion": "Incluye cocina y baños",
                     *       "activa": true
                     *     }
                     */
                    "application/json": components["schemas"]["CambioCategoria"];
                };
            };
            responses: {
                /** @description Categoría */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CategoriaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Categoría no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nombre repetido */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/configuracion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Parámetros generales: comisión por defecto, ITBIS, penalidades, tolerancia de puntualidad y SLA de tickets (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Parámetros */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ParametrosGenerales"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar parámetros (sesión sensible). Aplica solo a operaciones nuevas: lo ya congelado en reservas y pagos no cambia. Cada cambio queda en la bitácora (superadmin; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "itbis": 16,
                     *       "slaHoras": {
                     *         "alta": 24,
                     *         "baja": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CambioParametros"];
                };
            };
            responses: {
                /** @description Parámetros */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ParametrosGenerales"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/cuentas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cuentas de los cuatro roles, con filtro por rol, estado y texto (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: {
                    rol?: "hogar" | "responsable" | "personal" | "administrador";
                    estado?: "activa" | "suspendida" | "invitada";
                    q?: string;
                    idEmpresa?: string;
                    nivel?: "superadmin" | "operaciones" | "soporte" | "finanzas";
                    desde?: unknown;
                    hasta?: unknown;
                    orden?: "fechaCreacion" | "nombre";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de cuentas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaCuentas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/{rol}/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Una cuenta con sus tickets (incluidas las disputas de cobro), incidencias y reservas (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Cuenta */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cuenta"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuenta no encontrada (rol o id) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Eliminar (D-22: con historial se anonimiza; la credencial siempre se borra) (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: {
                    forzar?: "true" | "false";
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Resultado */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ResultadoEliminacionCuenta"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido, sin aal2 o fuera de la jerarquía */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuenta no encontrada (rol o id) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Último responsable activo de la empresa (last_manager) o personal con reservas vivas (staff_has_assignments, con `detalles.reservas`) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/{rol}/{id}/credenciales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar el correo o la contraseña de otra cuenta (jerarquía de §6.2) (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "contrasena": "NuevaClave2026"
                     *     }
                     */
                    "application/json": components["schemas"]["CredencialesCuenta"];
                };
            };
            responses: {
                /** @description Credenciales cambiadas */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido, sin aal2 o fuera de la jerarquía */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuenta no encontrada (rol o id) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El correo no se pudo cambiar */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/cuentas/{rol}/{id}/reactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reactivar una cuenta suspendida (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Cuenta reactivada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cuenta"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido, sin aal2 o fuera de la jerarquía */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuenta no encontrada (rol o id) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/{rol}/{id}/suspender": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Suspender (ban en Auth y estado en la base; jerarquía de §6.2) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "forzar": false
                     *     }
                     */
                    "application/json": components["schemas"]["SuspenderCuenta"];
                };
            };
            responses: {
                /** @description Cuenta suspendida */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cuenta"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido, sin aal2 o fuera de la jerarquía */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuenta no encontrada (rol o id) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Último responsable activo de la empresa (last_manager) o personal con reservas vivas (staff_has_assignments, con `detalles.reservas`) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/hogar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Alta de un hogar sin contraseña: Auth le envía el correo para fijarla (el mismo de la recuperación, D-1); queda con creado_por_administrador (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombres": "Ana",
                     *       "apellidos": "Pérez",
                     *       "correo": "ana.perez@example.com",
                     *       "telefono": "809-555-0101",
                     *       "versionPolitica": "1.0",
                     *       "motivo": "Alta pedida por teléfono"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoHogarAdmin"];
                };
            };
            responses: {
                /** @description Hogar creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["HogarCreado"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No se pudo crear la cuenta con esos datos (account_not_created) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/hogar/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar nombres, apellidos, teléfono principal o correo (el correo por el cambio de credenciales) (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "telefono": "809-555-0102",
                     *       "motivo": "El cliente cambió de número"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioHogarAdmin"];
                };
            };
            responses: {
                /** @description Cuenta */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cuenta"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El correo no se pudo cambiar (email_not_changed) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/cuentas/hogar/{id}/direcciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Direcciones del hogar (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Direcciones */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaDirecciones"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agregar una dirección al hogar (con idSector o texto) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "calle": "Calle 1 #2",
                     *       "sector": "Piantini",
                     *       "ciudad": "Santo Domingo",
                     *       "motivo": "Dirección dictada por el cliente"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaDireccionAdmin"];
                };
            };
            responses: {
                /** @description Dirección creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Direccion"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/hogar/{id}/direcciones/{idDireccion}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar una dirección del hogar (las reservas guardan su propia copia de la dirección) (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "El cliente se mudó"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Borrada */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Cambiar una dirección del hogar o marcarla principal (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "alias": "Casa",
                     *       "motivo": "Corrección pedida por el cliente"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioDireccionAdmin"];
                };
            };
            responses: {
                /** @description Dirección */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Direccion"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/cuentas/hogar/{id}/metodos-pago": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Métodos de pago guardados: tipo, marca, últimos 4 dígitos y vencimiento; nunca el token (sesión sensible) (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Métodos de pago */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaMetodosPagoAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/hogar/{id}/metodos-pago/{idMetodoPago}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar un método de pago del hogar (no se crean desde el administrador) (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Tarjeta reportada como perdida"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/hogar/{id}/telefonos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Teléfonos del hogar (DEC-12) (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Teléfonos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaTelefonos"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agregar un teléfono al hogar (máximo 5) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "numero": "809-555-0103",
                     *       "tipo": "casa",
                     *       "motivo": "Teléfono adicional del cliente"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoTelefonoAdmin"];
                };
            };
            responses: {
                /** @description Teléfono creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Telefono"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El hogar ya tiene 5 teléfonos (phone_limit) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/cuentas/hogar/{id}/telefonos/{idTelefono}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar un teléfono del hogar (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Número dado de baja"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Cambiar un teléfono del hogar o marcarlo principal (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "principal": true,
                     *       "motivo": "El cliente prefiere este número"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioTelefonoAdmin"];
                };
            };
            responses: {
                /** @description Teléfono */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Telefono"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar no encontrado (account_not_found) o dato ajeno al hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/documentos/{tipo}/{id}/url": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** URL firmada de 5 minutos de un documento (tipo empresa o personal); cada lectura queda en la bitácora (RS-15/16) (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description URL firmada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["UrlDocumento"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Documento no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Empresas por estado (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: {
                    estado?: "pendiente" | "certificada" | "suspendida";
                    desde?: unknown;
                    hasta?: unknown;
                    q?: string;
                    orden?: "fechaCreacion" | "nombreComercial" | "calificacion";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de empresas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaEmpresasAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Alta asistida de una empresa pendiente con su responsable principal sin contraseña (D-1); los documentos se suben después (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "razonSocial": "Limpieza Total SRL",
                     *       "nombreComercial": "Limpieza Total",
                     *       "rnc": "101234567",
                     *       "correoEmpresarial": "contacto@limpiezatotal.do",
                     *       "telefonoContacto": "809-555-0110",
                     *       "direccionFiscal": "Av. Abraham Lincoln 100, Santo Domingo",
                     *       "idSectores": [
                     *         "00000000-0000-4000-8000-000000000001"
                     *       ],
                     *       "responsable": {
                     *         "nombres": "Luis",
                     *         "apellidos": "Pérez",
                     *         "correo": "luis@limpiezatotal.do",
                     *         "versionPolitica": "1.0"
                     *       },
                     *       "motivo": "Alta pedida por la empresa en la oficina"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaEmpresaAdmin"];
                };
            };
            responses: {
                /** @description Empresa creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresaCreada"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sector no encontrado o inactivo */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description RNC o correo empresarial ya registrados (duplicate_company), o correo del responsable en uso (account_not_created) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Empresa con zonas, responsables y envíos de verificación (documentos solo por id y tipo) (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Empresa */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar todos los datos de la empresa, también razón social, RNC, correo empresarial y dirección fiscal; la cuenta bancaria se escribe completa y se guarda cifrada (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "rnc": "101234568",
                     *       "motivo": "Corrección del RNC según la constancia de la DGII"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioEmpresaAdmin"];
                };
            };
            responses: {
                /** @description Perfil */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description RNC o correo empresarial de otra empresa (duplicate_company) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/empresas/{id}/certificar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Certificar: aprueba el envío vigente y activa a los responsables invitados (D-30) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Empresa certificada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No está pendiente o no tiene un envío pendiente */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/comision": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Comisión propia de la empresa (porcentaje) o null para la general (D-26) (superadmin y finanzas; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "tasaComision": 12.5
                     *     }
                     */
                    "application/json": components["schemas"]["Comision"];
                };
            };
            responses: {
                /** @description Comisión */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ComisionEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/empresas/{id}/cupos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cupos de la empresa en un rango (por defecto, los próximos 31 días) (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: {
                    desde?: string;
                    hasta?: string;
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de cupos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaCupos"];
                    };
                };
                /** @description Rango inválido (máximo 31 días) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Abrir un cupo futuro a nombre de la empresa (mismas reglas; advertencia si la capacidad supera al personal) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "inicio": "2030-01-07T13:00:00.000Z",
                     *       "fin": "2030-01-07T16:00:00.000Z",
                     *       "capacidad": 2,
                     *       "motivo": "Cupo pedido por la empresa"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoCupoAdmin"];
                };
            };
            responses: {
                /** @description Cupo creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CupoEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya hay un cupo en esa franja (duplicate_slot) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/cupos/{idCupo}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar un cupo sin reservas (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Cupo abierto por error"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Cupo borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El cupo tiene reservas (slot_has_bookings) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Cambiar la capacidad o el horario de un cupo (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "capacidad": 3,
                     *       "motivo": "La empresa sumó personal"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioCupoAdmin"];
                };
            };
            responses: {
                /** @description Cupo */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CupoEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Capacidad menor que los ocupados, cupo con reservas, pasado o franja repetida */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/empresas/{id}/logo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Subir el logo a nombre de la empresa (JPG o PNG, sin metadatos) (superadmin y operaciones; aal2) */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        logo: string;
                        /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
                        motivo?: string;
                    };
                };
            };
            responses: {
                /** @description Perfil con el logo nuevo */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/personal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Personal de la empresa (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Personal */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaPersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Alta de personal sin contraseña (D-1) en una zona de la empresa, con categorías y horario; queda pendiente de verificación y los documentos se suben después (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombres": "Ana",
                     *       "apellidos": "Gómez",
                     *       "correo": "ana@limpia.do",
                     *       "versionPolitica": "1.0",
                     *       "idZona": "00000000-0000-4000-8000-000000000001",
                     *       "categorias": [
                     *         "00000000-0000-4000-8000-000000000002"
                     *       ],
                     *       "horarios": [
                     *         {
                     *           "dia": 1,
                     *           "horaInicio": "08:00",
                     *           "horaFin": "17:00"
                     *         }
                     *       ],
                     *       "motivo": "Alta pedida por la empresa"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoPersonalAdmin"];
                };
            };
            responses: {
                /** @description Personal creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PersonalCreado"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No se pudo crear la cuenta con esos datos (account_not_created) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/reactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reactivar una empresa suspendida (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Empresa reactivada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La empresa no está suspendida */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/rechazar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Rechazar el envío vigente con observaciones (la empresa sigue pendiente) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "observaciones": "La póliza está vencida"
                     *     }
                     */
                    "application/json": components["schemas"]["Observaciones"];
                };
            };
            responses: {
                /** @description Envío rechazado */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No está pendiente o no tiene un envío pendiente */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/responsables": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Responsables de la empresa (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Responsables */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaResponsables"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Invitar a un responsable sin contraseña (D-1): Auth le envía el correo para fijarla (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombres": "Marta",
                     *       "apellidos": "Díaz",
                     *       "correo": "marta@limpiezatotal.do",
                     *       "versionPolitica": "1.0",
                     *       "motivo": "Nueva encargada de la empresa"
                     *     }
                     */
                    "application/json": components["schemas"]["InvitarResponsableAdmin"];
                };
            };
            responses: {
                /** @description Responsable invitado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ResponsableInvitado"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No se pudo crear la cuenta con esos datos (account_not_created) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/servicios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Categorías que ofrece la empresa con su precio y duración (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Servicios */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaServiciosEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/servicios-adicionales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Servicios adicionales que ofrece la empresa (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Adicionales */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaAdicionalesEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/servicios-adicionales/{idServicioAdicional}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Ofrecer un adicional o cambiar su precio o activo (superadmin y operaciones; aal2) */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "precioCentavos": 55000,
                     *       "motivo": "Nuevo precio acordado con la empresa"
                     *     }
                     */
                    "application/json": components["schemas"]["PrecioAdicionalAdmin"];
                };
            };
            responses: {
                /** @description Adicional */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdicionalEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        /** Dejar de ofrecer un adicional (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "La empresa ya no ofrece el adicional"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Adicional retirado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/servicios/{idCategoria}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Ofrecer una categoría o cambiar precio, duración, descripción o activo (las reservas existentes conservan su precio) (superadmin y operaciones; aal2) */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "precioCentavos": 260000,
                     *       "motivo": "Nuevo precio acordado con la empresa"
                     *     }
                     */
                    "application/json": components["schemas"]["PrecioServicioAdmin"];
                };
            };
            responses: {
                /** @description Servicio */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ServicioEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        /** Dejar de ofrecer una categoría (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "La empresa ya no ofrece el servicio"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Servicio retirado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/suspender": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Suspender una empresa certificada (queda de solo lectura, D-30) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Quejas repetidas sin resolver",
                     *       "politicaReservas": "mantener"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoSuspension"];
                };
            };
            responses: {
                /** @description Empresa suspendida */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La empresa no está certificada (company_not_certified) o tiene reservas activas y falta la política: company_has_active_bookings con `detalles.reservas` (código, estado, fecha) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/verificacion/documentos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Subir los tres documentos a nombre de la empresa pendiente: abre la verificación y avisa a operaciones (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        rnc: string;
                        /** Format: binary */
                        poliza: string;
                        /** Format: binary */
                        representante_legal: string;
                        /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
                        motivo?: string;
                    };
                };
            };
            responses: {
                /** @description Envío registrado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VerificacionEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La empresa no está pendiente (company_not_pending) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/zonas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Zonas de cobertura de la empresa (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Zonas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaZonas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agregar una zona a la empresa (con idSector o texto) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idSector": "00000000-0000-4000-8000-000000000001",
                     *       "motivo": "La empresa amplía su cobertura"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaZonaAdmin"];
                };
            };
            responses: {
                /** @description Zona creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ZonaEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/empresas/{id}/zonas/{idZona}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar una zona sin personal (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "La empresa dejó de cubrir la zona"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Zona borrada */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La zona tiene personal (zone_has_staff) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Editar una zona de la empresa (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "zona": "Piantini",
                     *       "motivo": "Corrección pedida por la empresa"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioZonaAdmin"];
                };
            };
            responses: {
                /** @description Zona */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ZonaEmpresa"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Empresa no encontrada (company_not_found) o dato ajeno a la empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/incidencias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Incidencias del personal por estado (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: {
                    estado?: "abierta" | "en_revision" | "resuelta";
                    idEmpresa?: string;
                    tipo?: "acceso_denegado" | "cliente_ausente" | "condiciones_inseguras" | "dano_material" | "otro";
                    desde?: unknown;
                    hasta?: unknown;
                    orden?: "fechaCreacion";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de incidencias */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaIncidenciasAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Registrar una incidencia a nombre del personal asignado a la reserva, con sus mismas reglas (en camino o durante el servicio). Avisa a la empresa, a operaciones y a soporte (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idReserva": "00000000-0000-4000-8000-000000000001",
                     *       "tipo": "acceso_denegado",
                     *       "descripcion": "Nadie abre la puerta del edificio",
                     *       "motivo": "El personal llamó porque no tiene datos"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaIncidenciaAdmin"];
                };
            };
            responses: {
                /** @description Incidencia registrada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["IncidenciaAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La reserva no tiene personal (staff_not_assigned) o no está en camino ni en ejecución (incident_not_allowed) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/incidencias/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar el estado de una incidencia (resuelta fija la fecha de resolución) (superadmin, operaciones y soporte; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "estado": "en_revision"
                     *     }
                     */
                    "application/json": components["schemas"]["EstadoIncidencia"];
                };
            };
            responses: {
                /** @description Incidencia */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["IncidenciaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Incidencia no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/liquidaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Liquidar pagos aprobados de reservas completadas (todos o ninguno) (superadmin y finanzas; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idsPago": [
                     *         "00000000-0000-4000-8000-000000000001"
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["Liquidacion"];
                };
            };
            responses: {
                /** @description Pagos liquidados */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ResultadoLiquidacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Algún pago no es liquidable (lista en detalles) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/notificaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Aviso manual (aviso_administrador) a un hogar, responsable o personal, a los responsables activos de una empresa o a todas las cuentas activas de un rol. Se entrega por la outbox: bandeja y, si hay dispositivo, push (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "titulo": "Mantenimiento",
                     *       "mensaje": "La app estará en mantenimiento el domingo de 2 a 4 a. m.",
                     *       "destino": "rol",
                     *       "rol": "hogar",
                     *       "motivo": "Aviso del mantenimiento programado"
                     *     }
                     */
                    "application/json": components["schemas"]["AvisoAdmin"];
                };
            };
            responses: {
                /** @description Aviso en cola */
                202: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AvisoAdminEnviado"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuenta o empresa no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/pagos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Pagos por estado y fecha de creación (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: {
                    estado?: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
                    desde?: unknown;
                    hasta?: unknown;
                    idEmpresa?: string;
                    estadoLiquidacion?: "por_liquidar" | "liquidada";
                    codigo?: string;
                    orden?: "fechaTransaccion" | "monto";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de pagos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaPagosAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/pagos/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Un pago con sus intentos (sin tokens) (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Pago */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PagoAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Pago no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/pagos/{id}/reembolsar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reembolso parcial o total contra la pasarela; comisión y neto se recalculan sobre lo retenido (§7.4); el acumulado nunca supera lo cobrado y el pago no se borra (superadmin y finanzas; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "montoCentavos": 50000,
                     *       "motivo": "Servicio incompleto"
                     *     }
                     */
                    "application/json": components["schemas"]["Reembolso"];
                };
            };
            responses: {
                /** @description Pago reembolsado */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PagoAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Pago no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Excede lo cobrado, el pago no está aprobado, ya está liquidado o la pasarela lo rechazó */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La pasarela no responde */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/pagos/conciliacion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Conciliación de un día: cada pago cobrado contra lo que responde la pasarela (superadmin y finanzas; aal2) */
        get: {
            parameters: {
                query: {
                    fecha: string;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Conciliación */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Conciliacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La pasarela no responde */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/personal/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle del personal: categorías, horario y verificaciones (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Personal */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado (staff_not_found) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Editar datos, zona, disponibilidad, categorías y horario; una zona de otra empresa es 409 staff_company_change (se da de baja en una y de alta en otra) (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "estadoDisponibilidad": "vacaciones",
                     *       "motivo": "Vacaciones avisadas por la empresa"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioPersonalAdmin"];
                };
            };
            responses: {
                /** @description Personal */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado (staff_not_found) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La zona es de otra empresa: un personal no cambia de empresa (staff_company_change) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/personal/{id}/documentos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Subir la cédula y los antecedentes a nombre de la empresa mientras el personal no esté verificado (D-31) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        cedula: string;
                        /** Format: binary */
                        antecedentes_penales: string;
                        /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
                        motivo?: string;
                    };
                };
            };
            responses: {
                /** @description Envío registrado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado (staff_not_found) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El personal ya está verificado (staff_verified) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/personal/{id}/foto": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Subir o reemplazar la foto del personal (JPG o PNG; se reduce a 800 px y se borra la anterior) (superadmin y operaciones; aal2) */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        foto: string;
                        /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
                        motivo?: string;
                    };
                };
            };
            responses: {
                /** @description Personal con la foto nueva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado (staff_not_found) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reembolsos/pendientes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reembolsos que el worker aún no pudo procesar ante la pasarela (superadmin y finanzas; aal2) */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reembolsos pendientes */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaReembolsosPendientes"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reportes/{tipo}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reporte de ingresos (por categoría y método), reservas por estado, calificaciones por mes o empresas por estado; JSON o CSV (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: {
                    desde?: unknown;
                    hasta?: unknown;
                    formato?: "json" | "csv";
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Reporte (o text/csv con formato=csv) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Reporte"];
                    };
                };
                /** @description Rango inválido (máximo 366 días) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Tipo de reporte desconocido */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/resenas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reseñas por estado de moderación (por ejemplo, las reportadas) (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: {
                    estadoModeracion?: "visible" | "reportada" | "oculta";
                    idEmpresa?: string;
                    calificacion?: number;
                    desde?: unknown;
                    hasta?: unknown;
                    orden?: "fechaCreacion" | "calificacion";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reseñas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaResenasAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/resenas/{id}/moderar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Moderar: oculta sale de la reputación y del perfil público; visible vuelve (M-004) (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "estado": "oculta",
                     *       "motivo": "Lenguaje ofensivo hacia el personal"
                     *     }
                     */
                    "application/json": components["schemas"]["ModerarResena"];
                };
            };
            responses: {
                /** @description Reseña */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ResenaAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reseña no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reservas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reservas por estado, empresa, fechas o código, paginadas (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: {
                    estado?: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                    idEmpresa?: string;
                    desde?: unknown;
                    hasta?: unknown;
                    codigo?: string;
                    idCategoria?: string;
                    idPersonal?: string;
                    idUsuario?: string;
                    requiereRevision?: "true" | "false";
                    orden?: "fechaHora" | "fechaCreacion" | "total";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reservas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaReservasAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agendar a nombre de un hogar (D-2) con el caso de uso del hogar (retención de 25 minutos, precios congelados, creado_por_administrador) y abrir el cobro con un método que el hogar ya guardó; exige el ticket de su solicitud y la cabecera Idempotency-Key. La reserva se confirma con la notificación firmada de la pasarela, como la del hogar (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header: {
                    "X-Correlation-Id"?: string;
                    /** @description 8 a 100 caracteres: letras, números, - o _. Un reenvío con la misma clave devuelve la misma reserva y la misma sesión (RN-09) */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idUsuario": "00000000-0000-4000-8000-000000000001",
                     *       "idDireccion": "00000000-0000-4000-8000-000000000002",
                     *       "idCupo": "00000000-0000-4000-8000-000000000003",
                     *       "idCategoria": "00000000-0000-4000-8000-000000000004",
                     *       "adicionales": [],
                     *       "idMetodoPago": "00000000-0000-4000-8000-000000000005",
                     *       "idTicket": "00000000-0000-4000-8000-000000000006",
                     *       "motivo": "El cliente pidió la reserva por teléfono"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaReservaAdmin"];
                };
            };
            responses: {
                /** @description Reserva agendada con su sesión de cobro */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaAdminCreada"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar, dirección, método de pago o ticket no encontrados (household_not_found, payment_method_not_found, ticket_not_found) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar inactivo, ticket de otro hogar (ticket_not_related), sin métodos guardados (no_saved_payment_method), cupo sin lugar u oferta no disponible */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reservas/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle: precios, pago e intentos (sin tokens), personal, hitos, incidencias y tickets. La calle y la ciudad solo para superadmin, operaciones y soporte; cada consulta queda en la bitácora (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Reserva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Editar las instrucciones del servicio (las notas del hogar) mientras la reserva no esté completada ni cancelada; los precios congelados no se editan (§3.5) (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "instrucciones": "Tocar el timbre del apartamento 3B",
                     *       "motivo": "El cliente llamó para agregar la indicación"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioReservaAdmin"];
                };
            };
            responses: {
                /** @description Reserva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La reserva ya está cerrada (booking_closed) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/reservas/{id}/asignar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Asignar personal a nombre de la empresa, con sus validaciones (verificado, activo, disponible y libre en ese horario) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idPersonal": "00000000-0000-4000-8000-000000000001",
                     *       "motivo": "La empresa pidió ayuda para asignar"
                     *     }
                     */
                    "application/json": components["schemas"]["AsignarPersonalAdmin"];
                };
            };
            responses: {
                /** @description Reserva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No asignable: no confirmada, ya asignada o personal no compatible */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reservas/{id}/cancelar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancelar por intervención desde confirmada o en camino: libera el cupo y reembolsa el 100 % (§7.4) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "La empresa no se presentó"
                     *     }
                     */
                    "application/json": components["schemas"]["CancelarReservaAdmin"];
                };
            };
            responses: {
                /** @description Reserva cancelada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaCanceladaAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description En ejecución, completada o cancelada: la vía es el ticket */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reservas/{id}/personal-sugerido": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Personal sugerido para asignar (las mismas reglas que ve la empresa); vacío si la reserva no está confirmada (todos los niveles; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Personal sugerido */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PersonalSugeridoAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reservas/{id}/reasignar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reasignar a otro personal de la empresa mientras la reserva siga confirmada (DEC-03), con las mismas validaciones (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idPersonal": "00000000-0000-4000-8000-000000000001",
                     *       "motivo": "El personal asignado se enfermó"
                     *     }
                     */
                    "application/json": components["schemas"]["AsignarPersonalAdmin"];
                };
            };
            responses: {
                /** @description Reserva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No reasignable: no confirmada, sin personal, el mismo personal o no compatible */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reservas/{id}/reprogramar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reprogramar (D-3) a otro cupo de la misma empresa con lugar, solo agendada o confirmada y con el ticket de la solicitud del hogar o de la empresa; el precio no cambia. Si el personal no puede en el horario nuevo se le quita la asignación (personalRetirado) y la reserva sigue confirmada para que la empresa asigne. Avisa al hogar, a la empresa y al personal (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idCupo": "00000000-0000-4000-8000-000000000001",
                     *       "idTicket": "00000000-0000-4000-8000-000000000002",
                     *       "motivo": "El cliente pidió cambiar el día"
                     *     }
                     */
                    "application/json": components["schemas"]["ReprogramarReservaAdmin"];
                };
            };
            responses: {
                /** @description Reserva reprogramada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaAdminReprogramada"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva o ticket no encontrados */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Estado no reprogramable, ticket ajeno a la reserva (ticket_not_related), el mismo cupo o cupo sin lugar */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/reservas/{id}/resolver-revision": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Resolver una reserva marcada para revisión: completar con la hora de fin real, o cancelar con un reembolso total o parcial (lo demás queda retenido para la empresa). Quita la marca (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "accion": "completar",
                     *       "horaFinReal": "2026-01-01T12:00:00.000Z",
                     *       "motivo": "El personal confirmó por teléfono que terminó"
                     *     }
                     */
                    "application/json": components["schemas"]["ResolverRevisionAdmin"];
                };
            };
            responses: {
                /** @description Reserva resuelta */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaAdminRevisada"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La reserva no está marcada para revisión (booking_not_in_review) o ya está cerrada */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/responsables/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar nombres, apellidos o teléfono de un responsable (suspender, reactivar y borrar siguen por /admin/cuentas/responsable/{id}) (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "telefono": "809-555-0111",
                     *       "motivo": "El responsable cambió de número"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioResponsableAdmin"];
                };
            };
            responses: {
                /** @description Cuenta */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cuenta"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Responsable no encontrado (account_not_found) */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/sectores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Sectores, activos y desactivados, con filtros y paginado (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: {
                    provincia?: string;
                    q?: string;
                    activo?: "true" | "false";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de sectores */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaSectores"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Crear un sector (con motivo; queda en la bitácora) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombre": "Naco",
                     *       "provincia": "Distrito Nacional",
                     *       "motivo": "Lo piden las empresas de la zona"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoSector"];
                };
            };
            responses: {
                /** @description Sector creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["SectorAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya existe un sector con ese nombre en esa provincia (sector_name_taken) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/sectores/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Un sector (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Sector */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["SectorAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sector no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Borrar un sector que no usa ninguna zona ni dirección (con motivo); en uso: 409 has_history, se desactiva (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Creado por error"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Sector borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sector no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El sector está en uso: desactívelo (has_history) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Editar, activar o desactivar un sector (con motivo; un sector desactivado sale de la lista pública) (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "activo": false,
                     *       "motivo": "Sector duplicado: se usa Naco"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioSector"];
                };
            };
            responses: {
                /** @description Sector */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["SectorAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sector no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nombre repetido en la provincia (sector_name_taken) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/servicios-adicionales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Servicios adicionales (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Adicionales */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaAdicionalesAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Crear un servicio adicional (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombre": "Limpieza de nevera"
                     *     }
                     */
                    "application/json": components["schemas"]["Adicional"];
                };
            };
            responses: {
                /** @description Adicional creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdicionalAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nombre repetido */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/servicios-adicionales/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Un servicio adicional (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Adicional */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdicionalAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Servicio adicional no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Borrar un servicio adicional que nadie ofrece ni reservó (superadmin y operaciones; aal2) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Adicional borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Servicio adicional no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El servicio adicional está en uso */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Renombrar un servicio adicional (superadmin y operaciones; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombre": "Limpieza de horno"
                     *     }
                     */
                    "application/json": components["schemas"]["Adicional"];
                };
            };
            responses: {
                /** @description Adicional */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdicionalAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Servicio adicional no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nombre repetido */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tickets por estado, prioridad y SLA (vencido o por vencer en 4 horas) (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: {
                    estado?: "abierto" | "en_proceso" | "respondido" | "resuelto";
                    prioridad?: "alta" | "media" | "baja";
                    sla?: "vencido" | "por_vencer";
                    idEmpresa?: string;
                    tipo?: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
                    abiertoPor?: "hogar" | "empresa";
                    codigo?: string;
                    idAdministrador?: string;
                    desde?: unknown;
                    hasta?: unknown;
                    orden?: "fechaCreacion" | "slaVencimiento" | "prioridad";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de tickets */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaTicketsAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Abrir un ticket a nombre de un hogar (idUsuario) o de un responsable (idResponsable), con la prioridad que elige el administrador; el SLA sale de sus horas. El asunto abre el primer mensaje. Avisa a soporte (ticket_abierto) (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idUsuario": "00000000-0000-4000-8000-000000000001",
                     *       "tipo": "cobro_incorrecto",
                     *       "prioridad": "alta",
                     *       "asunto": "Cobro doble",
                     *       "mensaje": "El hogar llamó: le cobraron dos veces la reserva",
                     *       "motivo": "El hogar no puede entrar a la app"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoTicketAdmin"];
                };
            };
            responses: {
                /** @description Ticket abierto */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TicketAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Hogar, responsable o reserva no encontrados */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/tickets/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Un ticket con su hilo (superadmin, operaciones y soporte; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Ticket */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TicketAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar tipo y prioridad; recalcula el vencimiento del SLA desde la creación con las horas de la prioridad (superadmin, operaciones y soporte; aal2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "prioridad": "alta",
                     *       "motivo": "El cobro afecta a varias reservas"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioTicketAdmin"];
                };
            };
            responses: {
                /** @description Ticket */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TicketAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El ticket ya está resuelto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/admin/tickets/{id}/asignar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Asignar el ticket (a quien llama si no se indica otro administrador): pasa a en_proceso (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /** @example {} */
                    "application/json": components["schemas"]["AsignarTicket"];
                };
            };
            responses: {
                /** @description Ticket */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TicketAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El ticket está resuelto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/tickets/{id}/mensajes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Responder: pasa a respondido y avisa a quien lo abrió (ticket_respondido) (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "contenido": "Ya revisamos el cobro y procesamos el ajuste"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoMensajeTicket"];
                };
            };
            responses: {
                /** @description Mensaje creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MensajeTicket"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El ticket está resuelto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/tickets/{id}/reabrir": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reabrir un ticket resuelto: vuelve a abierto (o en_proceso si tiene administrador asignado) y se borra la resolución; el SLA no cambia (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "El hogar dice que el problema sigue"
                     *     }
                     */
                    "application/json": components["schemas"]["MotivoAdministrador"];
                };
            };
            responses: {
                /** @description Ticket reabierto */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TicketAdmin"];
                    };
                };
                /** @description Datos inválidos o sin motivo (5 a 500 caracteres) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El ticket no está resuelto (ticket_not_resolved) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/tickets/{id}/resolver": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Resolver con la resolución: pasa a resuelto con fecha (superadmin, operaciones y soporte; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "resolucion": "Se reembolsó la diferencia"
                     *     }
                     */
                    "application/json": components["schemas"]["ResolverTicket"];
                };
            };
            responses: {
                /** @description Ticket resuelto */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TicketAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El ticket ya está resuelto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/verificaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Envíos de verificación de empresas y personal (los más antiguos primero) (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: {
                    tipo?: "empresa" | "personal";
                    estado?: "pendiente" | "aprobada" | "rechazada";
                    idEmpresa?: string;
                    desde?: unknown;
                    hasta?: unknown;
                    q?: string;
                    orden?: "fechaEnvio";
                    direccion?: "asc" | "desc";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de verificaciones */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaVerificaciones"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/verificaciones/personal/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Envío de verificación de un personal con sus documentos e historial (superadmin y operaciones; aal2) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Verificación */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VerificacionPersonalAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Verificación no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/verificaciones/personal/{id}/aprobar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Aprobar: el personal pasa a verificado (RN-04) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Verificación aprobada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VerificacionPersonalAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Verificación no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya decidido o hay un envío más reciente */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/verificaciones/personal/{id}/rechazar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Rechazar con observaciones: el personal pasa a rechazado y puede reenviar (D-31) (superadmin y operaciones; aal2) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "observaciones": "La cédula no es legible"
                     *     }
                     */
                    "application/json": components["schemas"]["Observaciones"];
                };
            };
            responses: {
                /** @description Verificación rechazada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VerificacionPersonalAdmin"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Nivel no permitido o sesión sin aal2 */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Verificación no encontrada */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya decidido o hay un envío más reciente */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/catalogo/categorias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Categorías de servicio (público) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Categorías */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Categorias"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/catalogo/sectores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Sectores activos del catálogo, por nombre (público; BACKEND-3, DEC-08) */
        get: {
            parameters: {
                query?: {
                    provincia?: string;
                    q?: string;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Sectores */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Sectores"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/catalogo/servicios-adicionales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Servicios adicionales (público) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Servicios adicionales */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ServiciosAdicionales"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/dispositivos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Registrar o refrescar el dispositivo para avisos push (idempotente; un token de otra cuenta pasa a esta) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "token": "token-de-fcm-del-dispositivo",
                     *       "plataforma": "android"
                     *     }
                     */
                    "application/json": components["schemas"]["RegistrarDispositivo"];
                };
            };
            responses: {
                /** @description Dispositivo registrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/dispositivos/{token}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar un dispositivo propio (idempotente) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Dispositivo borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/agenda": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Agenda: cupos con capacidad, ocupación, reservas en curso, personal asignado y las que faltan por asignar */
        get: {
            parameters: {
                query?: {
                    desde?: string;
                    hasta?: string;
                    vista?: "dia" | "semana" | "mes";
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Agenda */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Agenda"];
                    };
                };
                /** @description Rango inválido (máximo 31 días) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/cupos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cupos de la empresa en un rango (por defecto, los próximos 31 días) */
        get: {
            parameters: {
                query?: {
                    desde?: string;
                    hasta?: string;
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de cupos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaCupos"];
                    };
                };
                /** @description Rango inválido (máximo 31 días) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Abrir un cupo futuro (sin repetir una franja exacta) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "inicio": "2030-01-07T13:00:00.000Z",
                     *       "fin": "2030-01-07T16:00:00.000Z",
                     *       "capacidad": 2
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoCupo"];
                };
            };
            responses: {
                /** @description Cupo creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CupoEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya hay un cupo en esa franja */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/cupos/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar un cupo sin reservas */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Cupo borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cupo no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El cupo tiene reservas */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Cambiar la capacidad o el horario de un cupo */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "capacidad": 3
                     *     }
                     */
                    "application/json": components["schemas"]["CambioCupo"];
                };
            };
            responses: {
                /** @description Cupo */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["CupoEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cupo no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Capacidad menor que los ocupados, cupo con reservas, pasado o franja repetida */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/empresa/metricas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Métricas: servicios por categoría, ingresos brutos y netos, ticket promedio, tendencia de calificación, puntualidad y recompra (JSON o CSV) */
        get: {
            parameters: {
                query?: {
                    desde?: string;
                    hasta?: string;
                    formato?: "json" | "csv";
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Métricas (o text/csv con formato=csv) */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MetricasEmpresa"];
                    };
                };
                /** @description Rango inválido (máximo 366 días) */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/pagos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Pagos de las reservas de la empresa, con comisión, neto y estado de liquidación */
        get: {
            parameters: {
                query?: {
                    estadoLiquidacion?: "por_liquidar" | "liquidada";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de pagos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaPagosEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/perfil": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Perfil de la empresa (también con la empresa pendiente, D-30) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Perfil */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Editar el perfil (la razón social y el RNC los cambia un administrador) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombreComercial": "Limpieza Total",
                     *       "telefonoContacto": "809-555-0101"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioPerfilEmpresa"];
                };
            };
            responses: {
                /** @description Perfil */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/empresa/perfil/logo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Subir el logo (JPG o PNG, sin metadatos) */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        logo: string;
                    };
                };
            };
            responses: {
                /** @description Perfil con el logo nuevo */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/personal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Personal de la empresa (asignable: verificado, activo y disponible) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Personal */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaPersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Crear un personal en una zona de la empresa con categorías, horario y documentos (D-31); queda pendiente de verificación */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** @description JSON con el esquema indicado */
                        datos: string;
                        /** Format: binary */
                        cedula: string;
                        /** Format: binary */
                        antecedentes_penales: string;
                    };
                };
            };
            responses: {
                /** @description Personal creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description La zona no es de la empresa, horario o documentos inválidos */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/personal/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle del personal: categorías, horario y verificaciones */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Personal */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Eliminar al personal (D-22: con historial se anonimiza) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Resultado */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ResultadoEliminacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Editar datos, zona, disponibilidad, categorías y horario */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "estadoDisponibilidad": "vacaciones"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioPersonal"];
                };
            };
            responses: {
                /** @description Personal */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/empresa/personal/{id}/credenciales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar el correo o la contraseña del personal (jerarquía §6.2) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "contrasena": "Nueva2026x"
                     *     }
                     */
                    "application/json": components["schemas"]["CredencialesPersonal"];
                };
            };
            responses: {
                /** @description Credenciales cambiadas */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/empresa/personal/{id}/documentos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reenviar los documentos del personal mientras no esté verificado (D-31) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        cedula: string;
                        /** Format: binary */
                        antecedentes_penales: string;
                    };
                };
            };
            responses: {
                /** @description Envío registrado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El personal ya está verificado */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/personal/{id}/foto": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Subir o reemplazar la foto del personal (JPG o PNG de hasta 5 MB; se reduce a 800 px y se borra la anterior) */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        foto: string;
                    };
                };
            };
            responses: {
                /** @description Personal con la foto nueva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/personal/{id}/reactivar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reactivar al personal */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Reactivado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/personal/{id}/suspender": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Suspender al personal */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Suspendido */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Personal no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/resenas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reseñas de las reservas de la empresa */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reseñas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaResenasEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/resenas/{id}/reportar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reportar una reseña: pasa a reportada y sigue contando hasta que un administrador la oculte */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Contiene insultos hacia el personal"
                     *     }
                     */
                    "application/json": components["schemas"]["ReportarResena"];
                };
            };
            responses: {
                /** @description Reportada */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reseña no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya reportada u oculta */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/reservas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reservas de la empresa: confirmadas y posteriores (nunca agendadas; sin aceptar ni rechazar) */
        get: {
            parameters: {
                query?: {
                    estado?: "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                    requiereRevision?: "true" | "false";
                    idCategoria?: string;
                    idPersonal?: string;
                    desde?: unknown;
                    hasta?: unknown;
                    q?: string;
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reservas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaReservasEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/reservas/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle con desglose, comisión y neto, y personal sugerido; dirección completa desde confirmada (RS-18) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Reserva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/reservas/{id}/asignar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Primera asignación de personal (RN-04 y disponibilidad); seguimiento asignado y outbox personal_asignado */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idPersonal": "00000000-0000-4000-8000-000000000001"
                     *     }
                     */
                    "application/json": components["schemas"]["AsignarPersonal"];
                };
            };
            responses: {
                /** @description Reserva asignada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya asignada, no confirmada, o personal no verificado, de otra empresa, no disponible u ocupado */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/reservas/{id}/cancelar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancelar por falta de personal (solo confirmada): libera el cupo y reembolsa el 100 % */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "No hay personal disponible"
                     *     }
                     */
                    "application/json": components["schemas"]["CancelarReservaEmpresa"];
                };
            };
            responses: {
                /** @description Reserva cancelada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La reserva no está confirmada (por ejemplo, ya va en camino) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/reservas/{id}/reasignar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reasignar (D-29): solo tras la confirmación de recepción y mientras siga confirmada */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idPersonal": "00000000-0000-4000-8000-000000000001",
                     *       "motivo": "El personal se enfermó"
                     *     }
                     */
                    "application/json": components["schemas"]["ReasignarPersonal"];
                };
            };
            responses: {
                /** @description Reserva reasignada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ReservaEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Antes de la confirmación de recepción, desde en_camino o personal no asignable */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/responsables": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Responsables de la empresa */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Responsables */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaResponsables"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Invitar a un responsable (queda invitado; se activa en su primer acceso, D-30) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombres": "Luis",
                     *       "apellidos": "Pérez",
                     *       "correo": "luis@limpia.do",
                     *       "contrasena": "Ejemplo2026",
                     *       "versionPolitica": "1.0"
                     *     }
                     */
                    "application/json": components["schemas"]["InvitarResponsable"];
                };
            };
            responses: {
                /** @description Responsable invitado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Responsable"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No se pudo crear la cuenta con esos datos */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/servicios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Categorías que ofrece la empresa con su precio y duración */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Servicios */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaServiciosEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/servicios-adicionales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Servicios adicionales que ofrece la empresa */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Adicionales */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaAdicionalesEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/servicios-adicionales/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Ofrecer un adicional o cambiar su precio */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "precioCentavos": 50000
                     *     }
                     */
                    "application/json": components["schemas"]["PrecioAdicional"];
                };
            };
            responses: {
                /** @description Adicional */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["AdicionalEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Servicio adicional no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        /** Dejar de ofrecer un adicional */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Adicional retirado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Servicio adicional no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/servicios/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Ofrecer una categoría o cambiar su precio y duración (no afecta reservas existentes) */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "precioCentavos": 250000,
                     *       "duracionMinutos": 180
                     *     }
                     */
                    "application/json": components["schemas"]["PrecioServicio"];
                };
            };
            responses: {
                /** @description Servicio */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ServicioEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Categoría no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        /** Dejar de ofrecer una categoría */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Servicio retirado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Servicio no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tickets de la empresa: los propios y los de sus reservas */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de tickets */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaTickets"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Abrir un ticket propio (reserva opcional de la empresa) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "tipo": "cobro_incorrecto",
                     *       "descripcion": "La liquidación de la semana no cuadra"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoTicket"];
                };
            };
            responses: {
                /** @description Ticket creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Ticket"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/tickets/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle de un ticket con su hilo */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Ticket */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Ticket"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/tickets/{id}/mensajes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Responder en un ticket */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "contenido": "Adjuntamos el detalle en este mensaje"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoMensajeTicket"];
                };
            };
            responses: {
                /** @description Mensaje creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MensajeTicket"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El ticket está resuelto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/verificacion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Estado e historial de la verificación (también con la empresa pendiente) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Verificación */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VerificacionEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/verificacion/documentos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reenviar los documentos de verificación (pendiente o tras un rechazo) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** Format: binary */
                        rnc: string;
                        /** Format: binary */
                        poliza: string;
                        /** Format: binary */
                        representante_legal: string;
                    };
                };
            };
            responses: {
                /** @description Envío registrado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VerificacionEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La empresa ya está certificada */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/zonas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Zonas de cobertura */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Zonas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaZonas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agregar una zona de cobertura */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "zona": "Naco",
                     *       "provincia": "Distrito Nacional"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaZona"];
                };
            };
            responses: {
                /** @description Zona creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ZonaEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/empresa/zonas/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Borrar una zona sin personal */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Zona borrada */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Zona no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La zona tiene personal */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Editar una zona */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "zona": "Piantini"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioZona"];
                };
            };
            responses: {
                /** @description Zona */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ZonaEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo responsables; empresa no certificada o suspendida (D-30) */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Zona no encontrado o de otra empresa */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/hogar/direcciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Direcciones del hogar */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Direcciones */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaDirecciones"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agregar una dirección (la primera es la principal) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "calle": "Calle 1 #2",
                     *       "sector": "Piantini",
                     *       "ciudad": "Santo Domingo"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaDireccion"];
                };
            };
            responses: {
                /** @description Dirección creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Direccion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/direcciones/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Una dirección propia */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Dirección */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Direccion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Borrar una dirección (si era la principal, pasa a serlo la más antigua) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Borrada */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Cambiar una dirección o marcarla principal */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "alias": "Casa"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioDireccion"];
                };
            };
            responses: {
                /** @description Dirección */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Direccion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/hogar/empresas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Comparar empresas certificadas que cubren la dirección y ofrecen la categoría (RF-02, D-36, D-37) */
        get: {
            parameters: {
                query: {
                    categoria: string;
                    id_direccion: string;
                    fecha_desde?: unknown;
                    fecha_hasta?: unknown;
                    precio_max?: number;
                    calificacion_min?: number;
                    solo_disponibles?: "true" | "false";
                    orden?: "recomendado" | "precio" | "calificacion";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de empresas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaEmpresas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/empresas/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Ficha de una empresa con servicios, adicionales, zonas y reseñas visibles (RF-03) */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Ficha */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["FichaEmpresa"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/empresas/{id}/cupos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cupos futuros con capacidad libre de una empresa para una categoría */
        get: {
            parameters: {
                query: {
                    categoria: string;
                    desde?: unknown;
                    hasta?: unknown;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Cupos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Cupos"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/empresas/{id}/resenas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reseñas visibles y reportadas de una empresa certificada, sin datos del autor */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reseñas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaResenasPublicas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/empresas/destacadas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Hasta 6 empresas certificadas por calificación y total de reseñas, con su precio desde (DC-15) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Empresas destacadas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresasDestacadas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/geocodificacion/inversa": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Calle, sector y ciudad sugeridos para el pin que marca el hogar (20 consultas por hora por cuenta) */
        get: {
            parameters: {
                query: {
                    latitud: number;
                    longitud: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Dirección sugerida */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DireccionSugerida"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/metodos-pago": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Métodos de pago (sin el token de la pasarela) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Métodos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaMetodosPago"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agregar un método con el token de la pasarela y los últimos 4 dígitos (RN-08) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "tipo": "tarjeta_credito",
                     *       "token": "tok_sim_000000000000000000000000",
                     *       "ultimosDigitos": "4242",
                     *       "vencimiento": "12/29"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoMetodoPago"];
                };
            };
            responses: {
                /** @description Método creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MetodoPago"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/metodos-pago/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Un método de pago propio */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Método */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MetodoPago"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Borrar un método (los pagos conservan el tipo congelado) */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Marcar como predeterminado */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "predeterminado": true
                     *     }
                     */
                    "application/json": components["schemas"]["CambioMetodoPago"];
                };
            };
            responses: {
                /** @description Método */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MetodoPago"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/hogar/pagos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Historial de pagos del hogar, paginado: código de reserva, fecha, estado, montos y método (sin token de la pasarela) */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de pagos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaHistorialPagos"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/preferencias-notificacion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Preferencias por tipo de evento (sin fila, activo) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Preferencias */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Preferencias"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        /** Activar o desactivar tipos de evento */
        put: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "preferencias": [
                     *         {
                     *           "tipo": "pago_procesado",
                     *           "activo": false
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["CambioPreferencias"];
                };
            };
            responses: {
                /** @description Preferencias */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Preferencias"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/resenas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reseñas escritas por el hogar */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reseñas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaResenas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/reservas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Reservas del hogar, de la más próxima a la más antigua */
        get: {
            parameters: {
                query?: {
                    estado?: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de reservas */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaReservas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agendar: bloquea el cupo y congela precios y dirección (RF-04). Exige la cabecera Idempotency-Key */
        post: {
            parameters: {
                query?: never;
                header: {
                    "X-Correlation-Id"?: string;
                    /** @description 8 a 100 caracteres: letras, números, - o _. Un reenvío con la misma clave devuelve el mismo resultado (RN-09) */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "idEmpresa": "00000000-0000-4000-8000-000000000001",
                     *       "idCategoria": "00000000-0000-4000-8000-000000000002",
                     *       "idCupo": "00000000-0000-4000-8000-000000000003",
                     *       "idDireccion": "00000000-0000-4000-8000-000000000004",
                     *       "adicionales": []
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaReserva"];
                };
            };
            responses: {
                /** @description Reserva agendada (o la misma de un reenvío) */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Reserva"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/reservas/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle de una reserva propia con su desglose */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Reserva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Reserva"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/reservas/{id}/cancelacion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Vista previa de la cancelación: porcentaje, retenido y reembolso (§7.4) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Vista previa */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VistaCancelacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada o de otro hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/reservas/{id}/cancelar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancelar desde agendada, confirmada o en_camino; exige el monto retenido aceptado (D-28) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Cambio de planes",
                     *       "montoRetenidoAceptadoCentavos": 0
                     *     }
                     */
                    "application/json": components["schemas"]["CancelarReserva"];
                };
            };
            responses: {
                /** @description Reserva cancelada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["VistaCancelacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada o de otro hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ya empezó o terminó (abra un ticket), ya está cancelada, o la penalidad cambió (trae la vista previa nueva) */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/reservas/{id}/pago": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Estado del pago de una reserva */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Estado del pago */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EstadoPago"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Iniciar el pago de una reserva (RF-05, D-25). Exige la cabecera Idempotency-Key */
        post: {
            parameters: {
                query?: never;
                header: {
                    "X-Correlation-Id"?: string;
                    /** @description 8 a 100 caracteres: letras, números, - o _. Un reenvío con la misma clave devuelve la misma sesión (RN-09) */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "metodoPagoTipo": "tarjeta_credito"
                     *     }
                     */
                    "application/json": components["schemas"]["IniciarPago"];
                };
            };
            responses: {
                /** @description Sesión de pago creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["SesionPago"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva o método de pago no encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La reserva no está pendiente de pago o venció la retención */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Máximo de intentos de pago (3 por reserva, 5 por hora) */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/reservas/{id}/resena": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reseñar una reserva propia completada (una por reserva, RN-02) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "calificacion": 5,
                     *       "comentario": "Muy puntuales y amables",
                     *       "etiquetas": [
                     *         "puntual",
                     *         "amable"
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaResena"];
                };
            };
            responses: {
                /** @description Reseña publicada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Resena"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada o de otro hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La reserva no está completada o ya fue reseñada */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/reservas/{id}/seguimiento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Seguimiento: hitos, estado, personal asignado y contacto de la empresa (RF-06) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Seguimiento */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Seguimiento"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Reserva no encontrada o de otro hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/telefonos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Teléfonos del hogar */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Teléfonos */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ListaTelefonos"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Agregar un teléfono (el primero es el principal) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "numero": "809-555-0101",
                     *       "tipo": "movil"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoTelefono"];
                };
            };
            responses: {
                /** @description Teléfono creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Telefono"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/telefonos/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Un teléfono propio */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Teléfono */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Telefono"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Borrar un teléfono */
        delete: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Borrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Cambiar un teléfono o marcarlo principal */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "numero": "809-555-0102"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioTelefono"];
                };
            };
            responses: {
                /** @description Teléfono */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Telefono"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/hogar/tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tickets del hogar con paginación */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de tickets */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaTickets"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        /** Abrir un ticket de soporte */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "tipo": "calidad",
                     *       "descripcion": "La limpieza quedó incompleta"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoTicket"];
                };
            };
            responses: {
                /** @description Ticket creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Ticket"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/tickets/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle de un ticket con su hilo */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Ticket */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Ticket"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado o de otro hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/hogar/tickets/{id}/mensajes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Agregar un mensaje al ticket */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "contenido": "Gracias, quedo atento"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevoMensajeTicket"];
                };
            };
            responses: {
                /** @description Mensaje creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["MensajeTicket"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo hogares */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Ticket no encontrado o de otro hogar */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El ticket está resuelto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notificaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Notificaciones propias: las no leídas primero */
        get: {
            parameters: {
                query?: {
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de notificaciones */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaNotificaciones"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notificaciones/{id}/leida": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Marcar una notificación propia como leída */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Leída */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Notificación no encontrada o ajena */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/notificaciones/leer-todas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Marcar todas las notificaciones propias como leídas */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Cantidad marcada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["LeerTodas"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pagos/notificacion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Recibir notificación de pago de la pasarela (RF-05) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Notificación recibida */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["NotificacionRecibida"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Firma inválida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pasarela-simulada/pagar/{ref}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Página del simulador: confirmar o rechazar un pago */
        get: {
            parameters: {
                query: {
                    resultado: "aprobado" | "rechazado";
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Notificación recibida */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["NotificacionRecibida"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Simulador apagado o referencia inválida */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pasarela-simulada/tokenizar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Página de tokenización del simulador: solo con el simulador activo y fuera de producción (recibe solo los últimos 4 dígitos) */
        get: {
            parameters: {
                query: {
                    ultimos: string;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Token */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TokenSimulado"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Simulador apagado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Asignaciones propias (más próximas primero) */
        get: {
            parameters: {
                query?: {
                    estado?: "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de asignaciones */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaAsignaciones"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detalle de una asignación propia: dirección completa e indicaciones (RS-18) */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Asignación */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Asignacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Asignación no encontrada o de otro personal */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones/{id}/completar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Completar con 1 a 4 fotos de evidencia (JPG o PNG, sin EXIF) y notas de cierre */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        fotos: string[];
                        notasCierre?: string;
                    };
                };
            };
            responses: {
                /** @description Completada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Asignacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Asignación no encontrada o de otro personal */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El servicio no está en ejecución */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones/{id}/confirmar-recepcion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Confirmar la recepción de la asignación (no se acepta ni se rechaza) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Recepción confirmada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Asignacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Asignación no encontrada o de otro personal */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No está confirmada o ya se había confirmado la recepción */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones/{id}/incidencias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reportar una incidencia en camino o durante el servicio */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "tipo": "cliente_ausente",
                     *       "descripcion": "Nadie abre la puerta"
                     *     }
                     */
                    "application/json": components["schemas"]["NuevaIncidencia"];
                };
            };
            responses: {
                /** @description Incidencia registrada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Incidencia"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Asignación no encontrada o de otro personal */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La reserva no está en camino ni en ejecución */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones/{id}/iniciar-limpieza": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Confirmar el inicio de la limpieza: guarda horaInicio, deja el hito inicio_limpieza y pasa a en_ejecucion (exige la llegada registrada, DC-5) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description En ejecución */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Asignacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Asignación no encontrada o de otro personal */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El trayecto no está iniciado o la llegada no se ha registrado */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones/{id}/iniciar-trayecto": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Iniciar el trayecto con la ETA: pasa a en_camino (exige la recepción confirmada) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "etaMinutos": 20
                     *     }
                     */
                    "application/json": components["schemas"]["IniciarTrayecto"];
                };
            };
            responses: {
                /** @description En camino */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Asignacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Asignación no encontrada o de otro personal */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin la recepción confirmada o fuera de confirmada */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/asignaciones/{id}/registrar-llegada": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Registrar la llegada: guarda horaLlegada y deja el hito llegada; la reserva sigue en_camino (DC-5) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Llegada registrada */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Asignacion"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Asignación no encontrada o de otro personal */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El trayecto no está iniciado o la llegada ya estaba registrada */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/personal/disponibilidad": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar la propia disponibilidad (disponible, no_disponible o vacaciones); con una reserva en camino o en ejecución no se puede dejar de estar disponible */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "estadoDisponibilidad": "no_disponible"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioDisponibilidad"];
                };
            };
            responses: {
                /** @description Personal */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["DetallePersonal"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Tiene una reserva en camino o en ejecución */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/personal/incidencias": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Incidencias reportadas por el personal */
        get: {
            parameters: {
                query?: {
                    estado?: "abierta" | "en_revision" | "resuelta";
                    pagina?: number;
                    limite?: number;
                };
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Página de incidencias */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PaginaIncidencias"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo personal verificado */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/registro/empresa": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Registro de una empresa: queda pendiente de certificación con su responsable invitado (D-30) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "multipart/form-data": {
                        /** @description JSON con el esquema indicado */
                        datos: string;
                        /** Format: binary */
                        rnc: string;
                        /** Format: binary */
                        poliza: string;
                        /** Format: binary */
                        representante_legal: string;
                    };
                };
            };
            responses: {
                /** @description Empresa registrada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EmpresaRegistrada"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description RNC o correo ya registrados, o registro no completado */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/registro/hogar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Registro de un hogar: credencial, perfil, teléfono opcional y consentimiento (RN-14) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombres": "Ana",
                     *       "apellidos": "Pérez",
                     *       "correo": "ana@ejemplo.do",
                     *       "contrasena": "Ejemplo2026",
                     *       "versionPolitica": "1.0"
                     *     }
                     */
                    "application/json": components["schemas"]["RegistroHogar"];
                };
            };
            responses: {
                /** @description Cuenta creada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilCreado"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No se pudo completar el registro con esos datos */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/registro/hogar/completar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Completar el perfil de hogar de una cuenta de Google sin rol (D-33) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "nombres": "Ana",
                     *       "apellidos": "Pérez",
                     *       "versionPolitica": "1.0"
                     *     }
                     */
                    "application/json": components["schemas"]["CompletarRegistroHogar"];
                };
            };
            responses: {
                /** @description Perfil creado */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilCreado"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description La cuenta no es de Google o ya tiene rol */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El registro ya estaba completo */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/salud": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Vivacidad: el proceso responde */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description La API está viva */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EstadoSalud"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/salud/listo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Preparación: base de datos y Auth responden */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Todas las dependencias responden */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EstadoSalud"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Alguna dependencia no responde */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["EstadoSalud"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/yo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Perfil propio y su estado según el rol */
        get: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description Perfil */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilPropio"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar los datos editables del perfil propio (lista blanca por rol; el administrador no tiene teléfono) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "telefono": "809-555-0101"
                     *     }
                     */
                    "application/json": components["schemas"]["CambioPerfil"];
                };
            };
            responses: {
                /** @description Perfil actualizado */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PerfilPropio"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/yo/cerrar-sesiones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cerrar todas las sesiones o todas menos la actual */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "alcance": "otras"
                     *     }
                     */
                    "application/json": components["schemas"]["CerrarSesiones"];
                };
            };
            responses: {
                /** @description Sesiones cerradas */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/yo/consentimiento": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Aceptar una versión nueva de la política de privacidad */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "versionPolitica": "1.1"
                     *     }
                     */
                    "application/json": components["schemas"]["Consentimiento"];
                };
            };
            responses: {
                /** @description Consentimiento registrado */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/yo/credenciales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Cambiar el correo o la contraseña propios (cierra las demás sesiones si cambia la contraseña) */
        patch: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "correo": "nuevo@ejemplo.do"
                     *     }
                     */
                    "application/json": components["schemas"]["CredencialesPropias"];
                };
            };
            responses: {
                /** @description Credenciales actualizadas */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin acceso con esta cuenta */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description El correo no se pudo cambiar */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/yo/solicitud-supresion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Solicitar la supresión de los datos propios: abre un ticket para operaciones (D-39) */
        post: {
            parameters: {
                query?: never;
                header?: {
                    "X-Correlation-Id"?: string;
                };
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    /**
                     * @example {
                     *       "motivo": "Ya no uso la app"
                     *     }
                     */
                    "application/json": components["schemas"]["SolicitudSupresion"];
                };
            };
            responses: {
                /** @description Solicitud registrada */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["TicketCreado"];
                    };
                };
                /** @description Petición inválida */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Sin sesión válida */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Solo un hogar puede solicitarla */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description No encontrado */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Conflicto */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Cuerpo demasiado grande */
                413: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Demasiadas peticiones */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
                /** @description Error interno */
                500: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["Error"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Adicional: {
            nombre: string;
        };
        AdicionalAdmin: {
            /** Format: uuid */
            idServicioAdicional: string;
            nombre: string;
        };
        AdicionalEmpresa: {
            /** Format: uuid */
            idServicioAdicional: string;
            nombre: string;
            precioCentavos: number;
            activo?: boolean;
        };
        Agenda: {
            /** @description Fecha ISO 8601 */
            desde: string;
            /** @description Fecha ISO 8601 */
            hasta: string;
            /** @enum {string} */
            vista: "dia" | "semana" | "mes";
            cupos: {
                /** Format: uuid */
                idCupo: string;
                /** @description Fecha ISO 8601 */
                inicio: string;
                /** @description Fecha ISO 8601 */
                fin: string;
                capacidad: number;
                ocupados: number;
                libres: number;
                reservas: {
                    /** Format: uuid */
                    idReserva: string;
                    codigo: string;
                    /** @enum {string} */
                    estado: "confirmada" | "en_camino" | "en_ejecucion";
                    /** @description Fecha ISO 8601 */
                    fechaHora: string;
                    categoria: string;
                    /** @description Solo el sector: la dirección completa está en el detalle de la reserva */
                    sector: string;
                    personal: {
                        /** Format: uuid */
                        idPersonal: string;
                        nombres: string;
                        apellidos: string;
                    } | null;
                }[];
            }[];
            /** @description Confirmadas sin personal asignado */
            sinAsignar: {
                /** Format: uuid */
                idReserva: string;
                codigo: string;
                /** @enum {string} */
                estado: "confirmada" | "en_camino" | "en_ejecucion";
                /** @description Fecha ISO 8601 */
                fechaHora: string;
                categoria: string;
                /** @description Solo el sector: la dirección completa está en el detalle de la reserva */
                sector: string;
                personal: {
                    /** Format: uuid */
                    idPersonal: string;
                    nombres: string;
                    apellidos: string;
                } | null;
            }[];
        };
        Asignacion: {
            /** Format: uuid */
            idReserva: string;
            codigo: string;
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            /** @description Fecha ISO 8601 */
            inicio: string;
            /** @description Fecha ISO 8601 */
            fin: string;
            categoria: string;
            empresa: string;
            sector: string;
            /** @description Hora en que el personal registró su llegada (null si aún no llega) */
            horaLlegada: string | null;
            /** @description Hora en que confirmó el inicio de la limpieza (null si aún no empieza) */
            horaInicio: string | null;
            /** @description RS-18: la calle, la ciudad y las coordenadas mientras la reserva siga viva (no en una cancelada) */
            direccion: {
                alias: string | null;
                calle: string | null;
                sector: string;
                ciudad: string | null;
                latitud: number | null;
                longitud: number | null;
            };
            cantidadHabitaciones: number | null;
            /** @description Notas que dejó el hogar al agendar */
            indicaciones: string | null;
            adicionales: string[];
            fechaAsignacion: string | null;
            fechaConfirmacionRecepcion: string | null;
            horaFinReal: string | null;
            notasCierre: string | null;
            /** @description URL firmadas de 5 minutos */
            evidencias: string[];
        };
        AsignarPersonal: {
            /** Format: uuid */
            idPersonal: string;
        };
        AsignarPersonalAdmin: {
            /** Format: uuid */
            idPersonal: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        AsignarTicket: {
            /**
             * Format: uuid
             * @description Sin él, el ticket se asigna a quien llama
             */
            idAdministrador?: string;
        };
        AvisoAdmin: {
            titulo: string;
            mensaje: string;
            /**
             * @description usuario (un hogar), responsable, personal, empresa (sus responsables activos) o rol (todas sus cuentas activas)
             * @enum {string}
             */
            destino: "usuario" | "responsable" | "personal" | "empresa" | "rol";
            /**
             * Format: uuid
             * @description La cuenta o la empresa; no va con destino rol
             */
            idDestino?: string;
            /**
             * @description Solo con destino rol
             * @enum {string}
             */
            rol?: "hogar" | "responsable" | "personal";
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        AvisoAdminEnviado: {
            /** Format: uuid */
            idAviso: string;
            /** @enum {string} */
            destino: "usuario" | "responsable" | "personal" | "empresa" | "rol";
            /** Format: uuid */
            idDestino?: string;
            /** @enum {string} */
            rol?: "hogar" | "responsable" | "personal";
            /**
             * @description El worker lo entrega a cada destinatario (evento aviso_administrador)
             * @constant
             */
            estado: "en_cola";
        };
        CambioCategoria: {
            nombre?: string;
            activa?: boolean;
            orden?: number;
            descripcion?: string | null;
            precioReferencialCentavos?: number | null;
            duracionReferencialMinutos?: number | null;
        };
        CambioCupo: {
            inicio?: unknown;
            fin?: unknown;
            capacidad?: number;
        };
        CambioCupoAdmin: {
            inicio?: unknown;
            fin?: unknown;
            capacidad?: number;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioDireccion: {
            alias?: string | null;
            calle?: string;
            sector?: string;
            ciudad?: string;
            /** @constant */
            principal?: true;
            /** @description null borra las coordenadas (va junto con longitud: null) */
            latitud?: number | null;
            longitud?: number | null;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, `sector` toma el nombre del catálogo
             */
            idSector?: string;
        };
        CambioDireccionAdmin: {
            alias?: string | null;
            calle?: string;
            sector?: string;
            ciudad?: string;
            /** @constant */
            principal?: true;
            /** @description null borra las coordenadas (va junto con longitud: null) */
            latitud?: number | null;
            longitud?: number | null;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, `sector` toma el nombre del catálogo
             */
            idSector?: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioDisponibilidad: {
            /** @enum {string} */
            estadoDisponibilidad: "disponible" | "no_disponible" | "vacaciones";
        };
        CambioEmpresaAdmin: {
            /** @description Queda resaltado en la bitácora (fila propia) */
            razonSocial?: string;
            /** @description Queda resaltado en la bitácora (fila propia); uno de otra empresa es 409 duplicate_company */
            rnc?: string;
            /**
             * Format: email
             * @description Uno de otra empresa es 409 duplicate_company
             */
            correoEmpresarial?: string;
            direccionFiscal?: string;
            nombreComercial?: string;
            descripcion?: string | null;
            telefonoContacto?: string;
            banco?: string | null;
            /** @description Se escribe completo y se guarda cifrado (DEC-11); al leerlo solo se ven los últimos 4 dígitos */
            numeroCuenta?: string | null;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioHogarAdmin: {
            nombres?: string;
            apellidos?: string;
            /** @description El teléfono principal; null lo borra */
            telefono?: string | null;
            /**
             * Format: email
             * @description Mismo camino que el cambio de credenciales: cambia el correo en Auth y en el perfil
             */
            correo?: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioMetodoPago: {
            /** @constant */
            predeterminado: true;
        };
        CambioParametros: {
            comisionPorDefecto?: number;
            itbis?: number;
            penalidadConfirmada?: number;
            penalidadEnCamino?: number;
            toleranciaPuntualidadMinutos?: number;
            slaHoras?: {
                alta?: number | null;
                media?: number | null;
                baja?: number | null;
            };
        };
        CambioPerfil: {
            nombres?: string;
            apellidos?: string;
            telefono?: string | null;
        };
        CambioPerfilEmpresa: {
            nombreComercial?: string;
            descripcion?: string | null;
            telefonoContacto?: string;
            banco?: string | null;
            /** @description Se escribe completo y se guarda cifrado (DEC-11); al leerlo solo se ven los últimos 4 dígitos */
            numeroCuenta?: string | null;
        };
        CambioPersonal: {
            nombres?: string;
            apellidos?: string;
            /** Format: uuid */
            idZona?: string;
            /** @enum {string} */
            estadoDisponibilidad?: "disponible" | "no_disponible" | "vacaciones";
            categorias?: string[];
            horarios?: {
                /** @description 1 = lunes … 7 = domingo */
                dia: number;
                horaInicio: string;
                horaFin: string;
            }[];
        };
        CambioPersonalAdmin: {
            nombres?: string;
            apellidos?: string;
            /** Format: uuid */
            idZona?: string;
            /** @enum {string} */
            estadoDisponibilidad?: "disponible" | "no_disponible" | "vacaciones";
            categorias?: string[];
            horarios?: {
                /** @description 1 = lunes … 7 = domingo */
                dia: number;
                horaInicio: string;
                horaFin: string;
            }[];
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioPreferencias: {
            preferencias: {
                /** @enum {string} */
                tipo: "reserva_confirmada" | "personal_asignado" | "personal_en_camino" | "servicio_iniciado" | "servicio_completado" | "pago_procesado" | "resena_recibida" | "ticket_respondido" | "incidencia_reportada" | "reserva_cancelada" | "reembolso_procesado" | "ticket_abierto" | "verificacion_pendiente";
                activo: boolean;
            }[];
        };
        CambioReservaAdmin: {
            /** @description Instrucciones para el servicio (las notas del hogar); null las borra */
            instrucciones: string | null;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioResponsableAdmin: {
            nombres?: string;
            apellidos?: string;
            /** @description null lo borra */
            telefono?: string | null;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioSector: {
            nombre?: string;
            provincia?: string;
            /** @description false: deja de salir en la lista pública */
            activo?: boolean;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioTelefono: {
            numero?: string;
            /** @enum {string} */
            tipo?: "movil" | "casa" | "trabajo";
            /** @constant */
            principal?: true;
        };
        CambioTelefonoAdmin: {
            numero?: string;
            /** @enum {string} */
            tipo?: "movil" | "casa" | "trabajo";
            /** @constant */
            principal?: true;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioTicketAdmin: {
            /** @enum {string} */
            tipo?: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
            /** @enum {string} */
            prioridad?: "alta" | "media" | "baja";
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CambioZona: {
            zona?: string;
            provincia?: string;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, zona y provincia toman sus valores
             */
            idSector?: string;
        };
        CambioZonaAdmin: {
            zona?: string;
            provincia?: string;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, zona y provincia toman sus valores
             */
            idSector?: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CancelarReserva: {
            motivo: string;
            montoRetenidoAceptadoCentavos: number;
        };
        CancelarReservaAdmin: {
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        CancelarReservaEmpresa: {
            motivo: string;
        };
        CategoriaAdmin: {
            /** Format: uuid */
            idCategoria: string;
            nombre: string;
            descripcion: string | null;
            precioReferencialCentavos: number | null;
            duracionReferencialMinutos: number | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            codigo?: string;
            activa?: boolean;
            orden?: number;
        };
        Categorias: {
            elementos: {
                /** Format: uuid */
                idCategoria: string;
                nombre: string;
                descripcion: string | null;
                codigo?: string;
                precioReferencialCentavos?: number | null;
                duracionReferencialMinutos?: number | null;
            }[];
        };
        CerrarSesiones: {
            /** @enum {string} */
            alcance: "global" | "otras";
        };
        Comision: {
            /** @description Porcentaje; null vuelve a la comisión general */
            tasaComision: number | null;
        };
        ComisionEmpresa: {
            /** Format: uuid */
            idEmpresa: string;
            tasaComision: number | null;
        };
        CompletarRegistroHogar: {
            nombres: string;
            apellidos: string;
            telefono?: string;
            versionPolitica: string;
        };
        Conciliacion: {
            fecha: string;
            revisados: number;
            coincidencias: number;
            truncado: boolean;
            diferencias: {
                /** Format: uuid */
                idPago: string;
                codigoReserva: string;
                referencia: string | null;
                /** @enum {string} */
                tipo: "desconocido_en_pasarela" | "estado_distinto" | "monto_distinto";
                local: {
                    estado: string;
                    montoCentavos: number;
                };
                pasarela: {
                    resultado: string;
                    montoCentavos: number | null;
                } | null;
            }[];
        };
        Consentimiento: {
            versionPolitica: string;
        };
        CredencialesCuenta: {
            /** Format: email */
            correo?: string;
            contrasena?: string;
        };
        CredencialesPersonal: {
            /** Format: email */
            correo?: string;
            contrasena?: string;
        };
        CredencialesPropias: {
            /** Format: email */
            correo?: string;
            contrasena?: string;
        };
        Cuenta: {
            /** @enum {string} */
            rol: "hogar" | "responsable" | "personal" | "administrador";
            /** Format: uuid */
            id: string;
            nombres: string;
            apellidos: string;
            correo: string;
            /** @description null para administradores (su suspensión vive en Auth) */
            estado: ("activa" | "suspendida" | "invitada") | null;
            nivel: ("superadmin" | "operaciones" | "soporte" | "finanzas") | null;
            idEmpresa: string | null;
            empresa: string | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            telefono: string | null;
            totalReservas: number;
            tickets: {
                /** Format: uuid */
                idTicket: string;
                codigo: string;
                /** @description cobro_incorrecto = disputa de cobro */
                tipo: string;
                prioridad: string;
                estado: string;
                idReserva: string | null;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            incidencias: {
                /** Format: uuid */
                idIncidencia: string;
                /** Format: uuid */
                idReserva: string;
                tipo: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            /** @description Solo hogar (BACKEND-3 G3.6) */
            direcciones?: components["schemas"]["Direccion"][];
            /** @description Solo hogar (BACKEND-3 G3.6) */
            telefonos?: components["schemas"]["Telefono"][];
        };
        CupoEmpresa: {
            /** Format: uuid */
            idCupo: string;
            /** @description Fecha ISO 8601 */
            inicio: string;
            /** @description Fecha ISO 8601 */
            fin: string;
            capacidad: number;
            ocupados: number;
            libres: number;
            /** @description Reservas que lo referencian: con alguna no se borra ni cambia de horario */
            reservas: number;
            /** @description Solo al crear o editar: la capacidad supera al personal asignable con horario compatible (DEC-16); avisa, no bloquea */
            advertencia?: string;
        };
        Cupos: {
            elementos: {
                /** Format: uuid */
                idCupo: string;
                /** @description Fecha ISO 8601 */
                inicio: string;
                /** @description Fecha ISO 8601 */
                fin: string;
                capacidadLibre: number;
            }[];
        };
        DetallePersonal: {
            /** Format: uuid */
            idPersonal: string;
            nombres: string;
            apellidos: string;
            correo: string;
            /** @description URL firmada de 5 minutos */
            fotoUrl: string | null;
            zona: {
                /** Format: uuid */
                idZona: string;
                nombre: string;
            };
            /** @enum {string} */
            estadoCuenta: "activa" | "suspendida";
            /** @enum {string} */
            estadoVerificacion: "pendiente" | "aprobada" | "rechazada";
            /** @enum {string} */
            estadoDisponibilidad: "disponible" | "no_disponible" | "vacaciones";
            /** @description Verificado, activo y disponible */
            asignable: boolean;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            categorias: string[];
            horarios: {
                dia: number;
                horaInicio: string;
                horaFin: string;
            }[];
            verificaciones: {
                /** Format: uuid */
                idVerificacion: string;
                /** @enum {string} */
                estado: "pendiente" | "aprobada" | "rechazada";
                observaciones: string | null;
                /** @description Fecha ISO 8601 */
                fechaEnvio: string;
                fechaDecision: string | null;
                documentos: string[];
            }[];
        };
        Direccion: {
            /** Format: uuid */
            idDireccion: string;
            alias: string | null;
            calle: string;
            sector: string;
            ciudad: string;
            principal: boolean;
            /** @description Pin del hogar o geocodificación del servidor; nulo si no hay */
            latitud: number | null;
            longitud: number | null;
            /** @description Sector del catálogo; nulo si la dirección es solo texto (D-4) */
            idSector?: string | null;
        };
        /** @description Todo nulo si el servicio de mapas no está configurado o no encontró nada: el hogar escribe la dirección */
        DireccionSugerida: {
            calle: string | null;
            sector: string | null;
            ciudad: string | null;
        };
        EmpresaAdmin: {
            /** Format: uuid */
            idEmpresa: string;
            razonSocial: string;
            nombreComercial: string;
            rnc: string;
            /** @enum {string} */
            estado: "pendiente" | "certificada" | "suspendida";
            fechaCertificacion: string | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            verificacionPendiente: boolean;
            calificacionPromedio: number;
            totalResenas: number;
            correoEmpresarial: string;
            telefono: string;
            direccionFiscal: string;
            descripcion: string | null;
            /** @description Porcentaje propio; null = comisión general */
            tasaComision: number | null;
            zonas: {
                /** Format: uuid */
                idZona: string;
                zona: string;
                provincia: string;
            }[];
            responsables: {
                /** Format: uuid */
                idResponsable: string;
                nombres: string;
                apellidos: string;
                correo: string;
                estado: string;
            }[];
            totalPersonal: number;
            verificaciones: {
                /** Format: uuid */
                idVerificacion: string;
                /** @enum {string} */
                estado: "pendiente" | "aprobada" | "rechazada";
                observaciones: string | null;
                /** @description Fecha ISO 8601 */
                fechaEnvio: string;
                fechaDecision: string | null;
                documentos: {
                    /** Format: uuid */
                    idDocumento: string;
                    tipo: string;
                }[];
            }[];
            banco?: string | null;
            /** @description Solo los últimos 4 dígitos (DEC-11); el número completo nunca sale de la API */
            numeroCuentaEnmascarado?: string | null;
            /** @description URL firmada y temporal del logo */
            logoUrl?: string | null;
        };
        EmpresaCreada: {
            empresa: components["schemas"]["PerfilEmpresa"];
            /** Format: uuid */
            idResponsable: string;
            /** @description Si Auth envió el correo para fijar la contraseña; si no, la persona lo pide con "olvidé mi contraseña" */
            correoEnviado: boolean;
        };
        EmpresaDestacada: {
            /** Format: uuid */
            idEmpresa: string;
            nombreComercial: string;
            descripcion: string | null;
            logoUrl: string | null;
            calificacion: number;
            totalResenas: number;
            /** @description El precio más bajo entre sus servicios */
            precioDesdeCentavos: number;
        };
        EmpresaRegistrada: {
            /** Format: uuid */
            idEmpresa: string;
            /** Format: uuid */
            idResponsable: string;
        };
        EmpresasDestacadas: {
            /** @description Hasta 6, por calificación y total de reseñas */
            elementos: components["schemas"]["EmpresaDestacada"][];
        };
        Error: {
            error: {
                /** @description Código estable para el cliente, por ejemplo `no_encontrado` */
                codigo: string;
                /** @description Texto para mostrar; nunca lleva datos internos */
                mensaje: string;
                /** @description Igual al `X-Correlation-Id` de la respuesta; sirve para buscar el caso en los logs */
                referencia: string;
                /** @description Solo en errores 4xx: información segura adicional (por ejemplo, campos inválidos) */
                detalles?: unknown;
            };
        };
        EstadoIncidencia: {
            /** @enum {string} */
            estado: "abierta" | "en_revision" | "resuelta";
        };
        EstadoPago: {
            pago: {
                /** @enum {string} */
                estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
                montoCobradoCentavos: number;
                /** @enum {string} */
                metodoPago: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
                fechaTransaccion: string | null;
                montoReembolsadoCentavos: number;
            } | null;
            intentos: {
                referencia: string;
                /** @enum {string} */
                resultado: "pendiente" | "aprobado" | "rechazado" | "sin_respuesta";
                fecha: string;
            }[];
        };
        EstadoSalud: {
            /** @enum {string} */
            estado: "ok" | "degradado";
            componentes: {
                [key: string]: "ok" | "falla";
            };
            /** @description Fecha ISO 8601 */
            fecha: string;
        };
        FichaEmpresa: {
            /** Format: uuid */
            idEmpresa: string;
            nombreComercial: string;
            descripcion: string | null;
            logoUrl: string | null;
            calificacion: number;
            totalResenas: number;
            servicios: {
                /** Format: uuid */
                idCategoria: string;
                categoria: string;
                descripcion?: string | null;
                precioCentavos: number;
                duracionMinutos: number;
            }[];
            adicionales: {
                /** Format: uuid */
                idServicioAdicional: string;
                nombre: string;
                precioCentavos: number;
            }[];
            zonas: {
                zona: string;
                provincia: string;
            }[];
            distribucionCalificaciones: {
                1: number;
                2: number;
                3: number;
                4: number;
                5: number;
            };
            resenas: {
                elementos: {
                    /** Format: uuid */
                    idResena: string;
                    calificacion: number;
                    comentario: string | null;
                    etiquetas: string[];
                    /** @description Fecha ISO 8601 */
                    fecha: string;
                }[];
                pagina: number;
                limite: number;
                total: number;
            };
        };
        HogarCreado: {
            /** @enum {string} */
            rol: "hogar" | "responsable" | "personal" | "administrador";
            /** Format: uuid */
            id: string;
            nombres: string;
            apellidos: string;
            correo: string;
            /** @description null para administradores (su suspensión vive en Auth) */
            estado: ("activa" | "suspendida" | "invitada") | null;
            nivel: ("superadmin" | "operaciones" | "soporte" | "finanzas") | null;
            idEmpresa: string | null;
            empresa: string | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            telefono: string | null;
            totalReservas: number;
            tickets: {
                /** Format: uuid */
                idTicket: string;
                codigo: string;
                /** @description cobro_incorrecto = disputa de cobro */
                tipo: string;
                prioridad: string;
                estado: string;
                idReserva: string | null;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            incidencias: {
                /** Format: uuid */
                idIncidencia: string;
                /** Format: uuid */
                idReserva: string;
                tipo: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            /** @description Solo hogar (BACKEND-3 G3.6) */
            direcciones?: components["schemas"]["Direccion"][];
            /** @description Solo hogar (BACKEND-3 G3.6) */
            telefonos?: components["schemas"]["Telefono"][];
            /** @description Si Auth envió el correo para fijar la contraseña; si no, la persona lo pide con "olvidé mi contraseña" */
            correoEnviado: boolean;
        };
        Incidencia: {
            /** Format: uuid */
            idIncidencia: string;
            /** Format: uuid */
            idReserva: string;
            codigoReserva: string;
            /** @enum {string} */
            tipo: "acceso_denegado" | "cliente_ausente" | "condiciones_inseguras" | "dano_material" | "otro";
            descripcion: string | null;
            /** @enum {string} */
            estado: "abierta" | "en_revision" | "resuelta";
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            fechaResolucion: string | null;
        };
        IncidenciaAdmin: {
            /** Format: uuid */
            idIncidencia: string;
            /** Format: uuid */
            idReserva: string;
            codigoReserva: string;
            /** @enum {string} */
            tipo: "acceso_denegado" | "cliente_ausente" | "condiciones_inseguras" | "dano_material" | "otro";
            descripcion: string | null;
            /** @enum {string} */
            estado: "abierta" | "en_revision" | "resuelta";
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            fechaResolucion: string | null;
            personal: {
                /** Format: uuid */
                idPersonal: string;
                nombre: string;
            };
            empresa: {
                /** Format: uuid */
                idEmpresa: string;
                nombreComercial: string;
            };
        };
        IniciarPago: {
            /** Format: uuid */
            idMetodoPago?: string;
            /** @enum {string} */
            metodoPagoTipo?: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
        };
        IniciarTrayecto: {
            /** @description Minutos estimados de llegada */
            etaMinutos: number;
        };
        InvitarResponsable: {
            nombres: string;
            apellidos: string;
            /** Format: email */
            correo: string;
            contrasena: string;
            versionPolitica: string;
        };
        InvitarResponsableAdmin: {
            nombres: string;
            apellidos: string;
            /** Format: email */
            correo: string;
            versionPolitica: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        LeerTodas: {
            actualizadas: number;
        };
        Liquidacion: {
            idsPago: string[];
        };
        ListaAdicionalesAdmin: components["schemas"]["AdicionalAdmin"][];
        ListaAdicionalesEmpresa: components["schemas"]["AdicionalEmpresa"][];
        ListaCategoriasAdmin: components["schemas"]["CategoriaAdmin"][];
        ListaDirecciones: {
            elementos: components["schemas"]["Direccion"][];
        };
        ListaMetodosPago: {
            elementos: components["schemas"]["MetodoPago"][];
        };
        ListaMetodosPagoAdmin: {
            elementos: components["schemas"]["MetodoPagoAdmin"][];
        };
        ListaPersonal: components["schemas"]["Personal"][];
        ListaResponsables: components["schemas"]["Responsable"][];
        ListaServiciosEmpresa: components["schemas"]["ServicioEmpresa"][];
        ListaTelefonos: {
            elementos: components["schemas"]["Telefono"][];
        };
        ListaZonas: components["schemas"]["ZonaEmpresa"][];
        MensajeTicket: {
            /** Format: uuid */
            idMensaje: string;
            /** @enum {string} */
            autor: "hogar" | "empresa" | "soporte";
            contenido: string;
            /** @description Fecha ISO 8601 */
            fecha: string;
        };
        MetodoPago: {
            /** Format: uuid */
            idMetodoPago: string;
            /** @enum {string} */
            tipo: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
            ultimosDigitos: string | null;
            marca: ("visa" | "mastercard" | "american_express" | "otra") | null;
            vencimiento: string | null;
            predeterminado: boolean;
            fechaCreacion: string;
        };
        MetodoPagoAdmin: {
            /** Format: uuid */
            idMetodoPago: string;
            /** @enum {string} */
            tipo: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
            marca: string | null;
            ultimosDigitos: string | null;
            vencimiento: string | null;
            predeterminado: boolean;
        };
        MetricasEmpresa: {
            /** @description Fecha ISO 8601 */
            desde: string;
            /** @description Fecha ISO 8601 */
            hasta: string;
            toleranciaPuntualidadMinutos: number;
            serviciosPorCategoria: {
                /** Format: uuid */
                idCategoria: string;
                nombre: string;
                completados: number;
            }[];
            /** @description Cobrado menos reembolsado */
            ingresosBrutosCentavos: number;
            ingresosNetosCentavos: number;
            comisionCentavos: number;
            reembolsadoCentavos: number;
            reservasPagadas: number;
            ticketPromedioCentavos: number;
            tendenciaCalificacion: {
                semana: string;
                promedio: number;
                resenas: number;
            }[];
            puntualidad: {
                medidas: number;
                aTiempo: number;
                tasa: number | null;
            };
            recompra: {
                hogares: number;
                hogaresQueRepiten: number;
                tasa: number | null;
            };
        };
        ModerarResena: {
            /** @enum {string} */
            estado: "visible" | "oculta";
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        MotivoAdministrador: {
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        MotivoSuspension: {
            motivo: string;
            /**
             * @description Obligatoria si la empresa tiene reservas confirmadas, en camino o en ejecución. `mantener`: la empresa sigue operando solo lo creado antes de la suspensión. `cancelar`: se cancelan las confirmadas con reembolso total; las que están en curso siguen
             * @enum {string}
             */
            politicaReservas?: "mantener" | "cancelar";
        };
        NivelAdministrador: {
            /**
             * @description Nunca superadmin: ese nivel solo lo da scripts/create-superadmin
             * @enum {string}
             */
            nivel: "operaciones" | "soporte" | "finanzas";
        };
        NotificacionRecibida: {
            /** @constant */
            recibido: true;
            referencia: string;
            resultado: string;
        };
        NuevaCategoria: {
            nombre: string;
            /** @description Identificador estable de la categoría; no se puede cambiar después */
            codigo: string;
            activa?: boolean;
            orden?: number;
            descripcion?: string | null;
            precioReferencialCentavos?: number | null;
            duracionReferencialMinutos?: number | null;
        };
        NuevaDireccion: {
            alias?: string | null;
            calle: string;
            /** @description Obligatorio si no llega idSector (texto libre mientras los clientes pasan a la lista, D-4) */
            sector?: string;
            ciudad: string;
            principal?: boolean;
            /** @description Latitud del pin, entre 17.3 y 20.0 */
            latitud?: number;
            /** @description Longitud del pin, entre -72.1 y -68.2 */
            longitud?: number;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, `sector` toma el nombre del catálogo
             */
            idSector?: string;
        };
        NuevaDireccionAdmin: {
            alias?: string | null;
            calle: string;
            /** @description Obligatorio si no llega idSector (texto libre mientras los clientes pasan a la lista, D-4) */
            sector?: string;
            ciudad: string;
            principal?: boolean;
            /** @description Latitud del pin, entre 17.3 y 20.0 */
            latitud?: number;
            /** @description Longitud del pin, entre -72.1 y -68.2 */
            longitud?: number;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, `sector` toma el nombre del catálogo
             */
            idSector?: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevaEmpresaAdmin: {
            razonSocial: string;
            nombreComercial: string;
            rnc: string;
            /** Format: email */
            correoEmpresarial: string;
            telefonoContacto: string;
            direccionFiscal: string;
            descripcion?: string;
            /** @description Zonas de cobertura: sectores del catálogo (GET /catalogo/sectores); uno inexistente o inactivo es 404 */
            idSectores: string[];
            /** @description Responsable principal: su cuenta nace sin contraseña y recibe el correo para fijarla (D-1) */
            responsable: {
                nombres: string;
                apellidos: string;
                /** Format: email */
                correo: string;
                telefono?: string;
                /** @description Versión de la política de privacidad que la persona aceptó al pedir el alta (queda con canal alta_por_administrador) */
                versionPolitica: string;
            };
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevaIncidencia: {
            /** @enum {string} */
            tipo: "acceso_denegado" | "cliente_ausente" | "condiciones_inseguras" | "dano_material" | "otro";
            descripcion: string;
        };
        NuevaIncidenciaAdmin: {
            /** Format: uuid */
            idReserva: string;
            /** @enum {string} */
            tipo: "acceso_denegado" | "cliente_ausente" | "condiciones_inseguras" | "dano_material" | "otro";
            descripcion: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevaResena: {
            calificacion: number;
            comentario?: string;
            /** @default [] */
            etiquetas: ("puntual" | "detallista" | "amable" | "eficiente")[];
        };
        NuevaReserva: {
            /** Format: uuid */
            idEmpresa: string;
            /** Format: uuid */
            idCategoria: string;
            /** Format: uuid */
            idCupo: string;
            /** Format: uuid */
            idDireccion: string;
            /** @default [] */
            adicionales: string[];
            cantidadHabitaciones?: number;
            notas?: string;
        };
        NuevaReservaAdmin: {
            /** Format: uuid */
            idCategoria: string;
            /** Format: uuid */
            idCupo: string;
            /** Format: uuid */
            idDireccion: string;
            /** @default [] */
            adicionales: string[];
            cantidadHabitaciones?: number;
            notas?: string;
            /**
             * Format: uuid
             * @description El hogar a cuyo nombre se agenda
             */
            idUsuario: string;
            /**
             * Format: uuid
             * @description Un método de pago que el hogar ya guardó; sin ninguno no se puede crear (D-2)
             */
            idMetodoPago: string;
            /**
             * Format: uuid
             * @description El ticket de la solicitud del cliente, abierto por ese hogar (D-2)
             */
            idTicket: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevaZona: {
            /** @description Obligatoria si no llega idSector (texto libre mientras los clientes pasan a la lista, D-4) */
            zona?: string;
            /** @description Obligatoria si no llega idSector */
            provincia?: string;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, zona y provincia toman sus valores
             */
            idSector?: string;
        };
        NuevaZonaAdmin: {
            /** @description Obligatoria si no llega idSector (texto libre mientras los clientes pasan a la lista, D-4) */
            zona?: string;
            /** @description Obligatoria si no llega idSector */
            provincia?: string;
            /**
             * Format: uuid
             * @description Sector del catálogo (GET /catalogo/sectores); con él, zona y provincia toman sus valores
             */
            idSector?: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevoAdministrador: {
            nombres: string;
            apellidos: string;
            /** Format: email */
            correo: string;
            contrasena: string;
            /**
             * @description Nunca superadmin: ese nivel solo lo da scripts/create-superadmin
             * @enum {string}
             */
            nivel: "operaciones" | "soporte" | "finanzas";
            versionPolitica: string;
        };
        NuevoCupo: {
            inicio: unknown;
            fin: unknown;
            capacidad: number;
        };
        NuevoCupoAdmin: {
            inicio: unknown;
            fin: unknown;
            capacidad: number;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevoHogarAdmin: {
            nombres: string;
            apellidos: string;
            /** Format: email */
            correo: string;
            telefono?: string;
            /** @description Versión de la política de privacidad que la persona aceptó al pedir el alta (queda con canal alta_por_administrador) */
            versionPolitica: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevoMensajeTicket: {
            contenido: string;
        };
        NuevoMetodoPago: {
            /** @enum {string} */
            tipo: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
            token: string;
            ultimosDigitos: string;
            /**
             * @description Solo para tarjetas
             * @enum {string}
             */
            marca?: "visa" | "mastercard" | "american_express" | "otra";
            vencimiento?: string;
            predeterminado?: boolean;
        };
        NuevoPersonal: {
            nombres: string;
            apellidos: string;
            /** Format: email */
            correo: string;
            contrasena: string;
            versionPolitica: string;
            /** Format: uuid */
            idZona: string;
            categorias: string[];
            /** @default [] */
            horarios: {
                /** @description 1 = lunes … 7 = domingo */
                dia: number;
                horaInicio: string;
                horaFin: string;
            }[];
        };
        NuevoPersonalAdmin: {
            nombres: string;
            apellidos: string;
            /** Format: email */
            correo: string;
            versionPolitica: string;
            /** Format: uuid */
            idZona: string;
            categorias: string[];
            /** @default [] */
            horarios: {
                /** @description 1 = lunes … 7 = domingo */
                dia: number;
                horaInicio: string;
                horaFin: string;
            }[];
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevoSector: {
            nombre: string;
            provincia: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevoTelefono: {
            numero: string;
            /** @enum {string} */
            tipo: "movil" | "casa" | "trabajo";
            principal?: boolean;
        };
        NuevoTelefonoAdmin: {
            numero: string;
            /** @enum {string} */
            tipo: "movil" | "casa" | "trabajo";
            principal?: boolean;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        NuevoTicket: {
            /** @enum {string} */
            tipo: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
            /** Format: uuid */
            idReserva?: string;
            descripcion: string;
        };
        NuevoTicketAdmin: {
            /**
             * Format: uuid
             * @description El hogar a cuyo nombre se abre
             */
            idUsuario?: string;
            /**
             * Format: uuid
             * @description El responsable de empresa a cuyo nombre se abre
             */
            idResponsable?: string;
            /**
             * Format: uuid
             * @description Debe ser del hogar o de la empresa del responsable
             */
            idReserva?: string;
            /** @enum {string} */
            tipo: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
            /**
             * @description La elige el administrador; el SLA sale de sus horas
             * @enum {string}
             */
            prioridad: "alta" | "media" | "baja";
            asunto: string;
            mensaje: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        Observaciones: {
            observaciones: string;
        };
        PaginaAsignaciones: {
            elementos: {
                /** Format: uuid */
                idReserva: string;
                codigo: string;
                /** @enum {string} */
                estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                /** @description Fecha ISO 8601 */
                inicio: string;
                /** @description Fecha ISO 8601 */
                fin: string;
                categoria: string;
                empresa: string;
                sector: string;
                /** @description Hora en que el personal registró su llegada (null si aún no llega) */
                horaLlegada: string | null;
                /** @description Hora en que confirmó el inicio de la limpieza (null si aún no empieza) */
                horaInicio: string | null;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaBitacora: {
            elementos: {
                /** Format: uuid */
                idBitacora: string;
                /** Format: uuid */
                idAdministrador: string;
                administrador: string;
                accion: string;
                entidad: string;
                idEntidad: string | null;
                /** @description Fecha ISO 8601 */
                fecha: string;
                /** @description Valor de configuración antes del cambio (nulo si la acción no cambia un valor) */
                valorAnterior: string | null;
                /** @description Valor de configuración después del cambio */
                valorNuevo: string | null;
                /** @description BACKEND-3: el motivo que escribió el administrador (nulo en las acciones que no lo piden) */
                motivo?: string | null;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaCuentas: {
            elementos: {
                /** @enum {string} */
                rol: "hogar" | "responsable" | "personal" | "administrador";
                /** Format: uuid */
                id: string;
                nombres: string;
                apellidos: string;
                correo: string;
                /** @description null para administradores (su suspensión vive en Auth) */
                estado: ("activa" | "suspendida" | "invitada") | null;
                nivel: ("superadmin" | "operaciones" | "soporte" | "finanzas") | null;
                idEmpresa: string | null;
                empresa: string | null;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaCupos: {
            elementos: components["schemas"]["CupoEmpresa"][];
            pagina: number;
            limite: number;
            total: number;
            /** @description Fecha ISO 8601 */
            desde: string;
            /** @description Fecha ISO 8601 */
            hasta: string;
        };
        PaginaEmpresas: {
            elementos: components["schemas"]["TarjetaEmpresa"][];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaEmpresasAdmin: {
            elementos: {
                /** Format: uuid */
                idEmpresa: string;
                razonSocial: string;
                nombreComercial: string;
                rnc: string;
                /** @enum {string} */
                estado: "pendiente" | "certificada" | "suspendida";
                fechaCertificacion: string | null;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
                verificacionPendiente: boolean;
                calificacionPromedio: number;
                totalResenas: number;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaHistorialPagos: {
            elementos: components["schemas"]["PagoDelHistorial"][];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaIncidencias: {
            elementos: components["schemas"]["Incidencia"][];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaIncidenciasAdmin: {
            elementos: {
                /** Format: uuid */
                idIncidencia: string;
                /** Format: uuid */
                idReserva: string;
                codigoReserva: string;
                /** @enum {string} */
                tipo: "acceso_denegado" | "cliente_ausente" | "condiciones_inseguras" | "dano_material" | "otro";
                descripcion: string | null;
                /** @enum {string} */
                estado: "abierta" | "en_revision" | "resuelta";
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
                fechaResolucion: string | null;
                personal: {
                    /** Format: uuid */
                    idPersonal: string;
                    nombre: string;
                };
                empresa: {
                    /** Format: uuid */
                    idEmpresa: string;
                    nombreComercial: string;
                };
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaNotificaciones: {
            elementos: {
                /** Format: uuid */
                idNotificacion: string;
                /** @enum {string} */
                tipo: "reserva_confirmada" | "personal_asignado" | "personal_en_camino" | "servicio_iniciado" | "servicio_completado" | "pago_procesado" | "resena_recibida" | "ticket_respondido" | "incidencia_reportada" | "reserva_cancelada" | "reembolso_procesado" | "ticket_abierto" | "verificacion_pendiente" | "reserva_requiere_revision" | "ticket_sla_por_vencer" | "aviso_administrador";
                mensaje: string;
                leida: boolean;
                /** @description enviado, silenciado, sin_canal o error */
                estadoEnvio: string | null;
                fecha: string;
            }[];
            sinLeer: number;
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaPagosAdmin: {
            elementos: {
                /** Format: uuid */
                idPago: string;
                /** Format: uuid */
                idReserva: string;
                codigoReserva: string;
                /** Format: uuid */
                idEmpresa: string;
                empresa: string;
                /** @enum {string} */
                estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
                /** @enum {string} */
                estadoLiquidacion: "por_liquidar" | "liquidada";
                metodoPago: string;
                montoCobradoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
                reembolsadoCentavos: number;
                fechaTransaccion: string | null;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaPagosEmpresa: {
            elementos: {
                /** Format: uuid */
                idPago: string;
                /** Format: uuid */
                idReserva: string;
                codigoReserva: string;
                /** @description Fecha ISO 8601 */
                fechaReserva: string;
                estado: string;
                montoCobradoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
                reembolsadoCentavos: number;
                /** @enum {string} */
                estadoLiquidacion: "por_liquidar" | "liquidada";
                fechaLiquidacion: string | null;
                fechaTransaccion: string | null;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaReembolsosPendientes: {
            elementos: {
                /** Format: uuid */
                idEvento: string;
                /** Format: uuid */
                idReserva: string;
                codigoReserva: string;
                idPago: string | null;
                montoCentavos: number;
                estadoEvento: string;
                intentos: number;
                ultimoError: string | null;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaResenas: {
            elementos: components["schemas"]["Resena"][];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaResenasAdmin: {
            elementos: {
                /** Format: uuid */
                idResena: string;
                /** Format: uuid */
                idReserva: string;
                /** Format: uuid */
                idEmpresa: string;
                empresa: string;
                calificacion: number;
                /** @description Tal cual lo escribió el hogar (texto, nunca HTML interpretado) */
                comentario: string | null;
                etiquetas: string[];
                /** @enum {string} */
                estadoModeracion: "visible" | "reportada" | "oculta";
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
                /** @description Por qué la empresa reportó la reseña (M-017) */
                motivoReporte?: string;
                /** @description Fecha ISO 8601 */
                fechaReporte?: string;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaResenasEmpresa: {
            elementos: {
                /** Format: uuid */
                idResena: string;
                /** Format: uuid */
                idReserva: string;
                codigoReserva: string;
                calificacion: number;
                comentario: string | null;
                etiquetas: string[];
                /** @enum {string} */
                estadoModeracion: "visible" | "reportada" | "oculta";
                /** @description Fecha ISO 8601 */
                fecha: string;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaResenasPublicas: {
            elementos: components["schemas"]["ResenaPublica"][];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaReservas: {
            elementos: {
                /** Format: uuid */
                idReserva: string;
                codigo: string;
                /** @enum {string} */
                estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                empresa: {
                    /** Format: uuid */
                    idEmpresa: string;
                    nombreComercial: string;
                };
                categoria: {
                    /** Format: uuid */
                    idCategoria: string;
                    nombre: string;
                };
                /** @description Fecha ISO 8601 */
                fechaHora: string;
                totalCentavos: number;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaReservasAdmin: {
            elementos: {
                /** Format: uuid */
                idReserva: string;
                codigo: string;
                /** @enum {string} */
                estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                /** @description Fecha ISO 8601 */
                fechaHora: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
                /** Format: uuid */
                idEmpresa: string;
                empresa: string;
                categoria: string;
                sector: string;
                totalCentavos: number;
                /** @description DEC-06: marcada por estar atrasada; el estado no cambia */
                requiereRevision?: boolean;
                /** @description sin_personal_24h, sin_recepcion_12h, sin_salida_30min, excede_duracion o personal_forzado */
                motivoRevision?: string | null;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaReservasEmpresa: {
            elementos: {
                /** Format: uuid */
                idReserva: string;
                codigo: string;
                /** @enum {string} */
                estado: "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
                /** @description Fecha ISO 8601 */
                fechaHora: string;
                categoria: string;
                sector: string;
                totalCentavos: number;
                personal: {
                    /** Format: uuid */
                    idPersonal: string;
                    nombres: string;
                    apellidos: string;
                } | null;
                /** @description DEC-06: marcada por estar atrasada; el estado no cambia */
                requiereRevision?: boolean;
                /** @description sin_personal_24h, sin_recepcion_12h, sin_salida_30min, excede_duracion o personal_forzado */
                motivoRevision?: string | null;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaSectores: {
            elementos: components["schemas"]["SectorAdmin"][];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaTickets: {
            elementos: components["schemas"]["TicketResumen"][];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaTicketsAdmin: {
            elementos: {
                /** Format: uuid */
                idTicket: string;
                codigo: string;
                /** @enum {string} */
                tipo: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
                /** @enum {string} */
                prioridad: "alta" | "media" | "baja";
                /** @enum {string} */
                estado: "abierto" | "en_proceso" | "respondido" | "resuelto";
                idReserva: string | null;
                slaVencimiento: string | null;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
                /** @description Fecha ISO 8601 */
                fechaActualizacion: string;
                /** @enum {string} */
                abiertoPor: "hogar" | "empresa";
                idAdministradorAsignado: string | null;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PaginaVerificaciones: {
            elementos: {
                /** @enum {string} */
                tipo: "empresa" | "personal";
                /** Format: uuid */
                idVerificacion: string;
                /** Format: uuid */
                idSujeto: string;
                nombre: string;
                /** Format: uuid */
                idEmpresa: string;
                empresa: string;
                /** @enum {string} */
                estado: "pendiente" | "aprobada" | "rechazada";
                /** @description Fecha ISO 8601 */
                fechaEnvio: string;
                fechaDecision: string | null;
            }[];
            pagina: number;
            limite: number;
            total: number;
        };
        PagoAdmin: {
            /** Format: uuid */
            idPago: string;
            /** Format: uuid */
            idReserva: string;
            codigoReserva: string;
            /** Format: uuid */
            idEmpresa: string;
            empresa: string;
            /** @enum {string} */
            estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
            /** @enum {string} */
            estadoLiquidacion: "por_liquidar" | "liquidada";
            metodoPago: string;
            montoCobradoCentavos: number;
            comisionCentavos: number;
            netoCentavos: number;
            reembolsadoCentavos: number;
            fechaTransaccion: string | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            referencia: string | null;
            estadoReserva: string;
            fechaLiquidacion: string | null;
            /** @description Sin tokens ni datos de tarjeta (RS-15) */
            intentos: {
                referencia: string | null;
                resultado: string;
                motivo: string | null;
                /** @description Fecha ISO 8601 */
                fecha: string;
            }[];
        };
        PagoDelHistorial: {
            /** Format: uuid */
            idPago: string;
            /** Format: uuid */
            idReserva: string;
            codigoReserva: string;
            /** @enum {string} */
            estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
            montoCobradoCentavos: number;
            montoReembolsadoCentavos: number;
            /** @enum {string} */
            metodoPago: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
            /** @description Marca de la tarjeta; nula en transferencias, en métodos anteriores o si el método ya no existe */
            marca: ("visa" | "mastercard" | "american_express" | "otra") | null;
            /** @description Últimos 4 dígitos del método guardado; nulo si ya no existe */
            ultimosDigitos: string | null;
            fechaTransaccion: string | null;
            fechaCreacion: string;
            /** @description La empresa de la reserva */
            empresa?: {
                /** Format: uuid */
                idEmpresa: string;
                nombreComercial: string;
            };
        };
        ParametrosGenerales: {
            /** @description Comisión de Poppins (%) cuando la empresa no tiene una propia */
            comisionPorDefecto: number;
            /** @description ITBIS (%) que se congela al agendar */
            itbis: number;
            /** @description Penalidad (%) al cancelar una reserva confirmada */
            penalidadConfirmada: number;
            /** @description Penalidad (%) al cancelar con el personal en camino */
            penalidadEnCamino: number;
            toleranciaPuntualidadMinutos: number;
            /** @description Horas de SLA por prioridad del ticket; null = sin SLA */
            slaHoras: {
                alta: number | null;
                media: number | null;
                baja: number | null;
            };
            /** @description Último cambio de cualquier parámetro */
            fechaActualizacion: string | null;
        };
        PerfilCreado: {
            /** Format: uuid */
            idPerfil: string;
        };
        PerfilEmpresa: {
            /** Format: uuid */
            idEmpresa: string;
            razonSocial: string;
            rnc: string;
            correoEmpresarial: string;
            direccionFiscal: string;
            nombreComercial: string;
            descripcion: string | null;
            telefonoContacto: string;
            /** @description URL firmada de 5 minutos (RS-16) */
            logoUrl: string | null;
            banco: string | null;
            /** @description `•••• 1234`: solo los últimos 4 dígitos (DEC-11) */
            numeroCuentaEnmascarado: string | null;
            /** @enum {string} */
            estado: "pendiente" | "certificada" | "suspendida";
            fechaCertificacion: string | null;
            tasaComision: number | null;
            calificacionPromedio: number;
            totalResenas: number;
        };
        PerfilPropio: {
            /** @enum {string} */
            rol: "hogar" | "responsable" | "personal" | "administrador";
            /** Format: uuid */
            idPerfil: string;
            nombres: string;
            apellidos: string;
            correo: string;
            telefono: string | null;
            /**
             * @description hogar, personal y administrador: activa o suspendida; responsable: invitado, activo o suspendido
             * @enum {string}
             */
            estadoCuenta: "activa" | "suspendida" | "invitado" | "activo" | "suspendido";
            empresa?: {
                /** Format: uuid */
                idEmpresa: string;
                nombreComercial: string;
                /** @enum {string} */
                estado: "pendiente" | "certificada" | "suspendida";
            };
            /** @enum {string} */
            estadoVerificacion?: "pendiente" | "aprobada" | "rechazada";
            /**
             * @description Solo personal
             * @enum {string}
             */
            estadoDisponibilidad?: "disponible" | "no_disponible" | "vacaciones";
            /** @description Solo personal rechazado: el motivo que dejó el administrador */
            observacionesVerificacion?: string;
            /** @description Versión vigente de la política de privacidad (no para administradores) */
            versionPoliticaVigente?: string;
            /** @description La última versión que aceptó esta cuenta; si es anterior a la vigente, las escrituras dan 409 consent_required */
            versionPoliticaAceptada?: string;
            /** @enum {string} */
            nivel?: "superadmin" | "operaciones" | "soporte" | "finanzas";
            /** @description Solo administradores: lo que su nivel puede hacer (por ejemplo view_companies, manage_bookings) */
            capacidades?: string[];
        };
        Personal: {
            /** Format: uuid */
            idPersonal: string;
            nombres: string;
            apellidos: string;
            correo: string;
            /** @description URL firmada de 5 minutos */
            fotoUrl: string | null;
            zona: {
                /** Format: uuid */
                idZona: string;
                nombre: string;
            };
            /** @enum {string} */
            estadoCuenta: "activa" | "suspendida";
            /** @enum {string} */
            estadoVerificacion: "pendiente" | "aprobada" | "rechazada";
            /** @enum {string} */
            estadoDisponibilidad: "disponible" | "no_disponible" | "vacaciones";
            /** @description Verificado, activo y disponible */
            asignable: boolean;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
        };
        PersonalCreado: {
            /** Format: uuid */
            idPersonal: string;
            nombres: string;
            apellidos: string;
            correo: string;
            /** @description URL firmada de 5 minutos */
            fotoUrl: string | null;
            zona: {
                /** Format: uuid */
                idZona: string;
                nombre: string;
            };
            /** @enum {string} */
            estadoCuenta: "activa" | "suspendida";
            /** @enum {string} */
            estadoVerificacion: "pendiente" | "aprobada" | "rechazada";
            /** @enum {string} */
            estadoDisponibilidad: "disponible" | "no_disponible" | "vacaciones";
            /** @description Verificado, activo y disponible */
            asignable: boolean;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            categorias: string[];
            horarios: {
                dia: number;
                horaInicio: string;
                horaFin: string;
            }[];
            verificaciones: {
                /** Format: uuid */
                idVerificacion: string;
                /** @enum {string} */
                estado: "pendiente" | "aprobada" | "rechazada";
                observaciones: string | null;
                /** @description Fecha ISO 8601 */
                fechaEnvio: string;
                fechaDecision: string | null;
                documentos: string[];
            }[];
            /** @description Si Auth envió el correo para fijar la contraseña; si no, la persona lo pide con "olvidé mi contraseña" */
            correoEnviado: boolean;
        };
        PersonalSugeridoAdmin: {
            elementos: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
            }[];
        };
        PrecioAdicional: {
            /** @description Obligatorio al ofrecer el adicional por primera vez */
            precioCentavos?: number;
            /** @description false pausa el adicional: no se puede reservar */
            activo?: boolean;
        };
        PrecioAdicionalAdmin: {
            /** @description Obligatorio al ofrecer el adicional por primera vez */
            precioCentavos?: number;
            /** @description false pausa el adicional: no se puede reservar */
            activo?: boolean;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        PrecioServicio: {
            /** @description Obligatorio al ofrecer la categoría por primera vez */
            precioCentavos?: number;
            /** @description Obligatorio al ofrecer la categoría por primera vez */
            duracionMinutos?: number;
            /** @description Lo que incluye el servicio; los hogares lo ven en la ficha de la empresa */
            descripcion?: string | null;
            /** @description false pausa la oferta: deja de salir en la comparación y no se puede reservar */
            activo?: boolean;
        };
        PrecioServicioAdmin: {
            /** @description Obligatorio al ofrecer la categoría por primera vez */
            precioCentavos?: number;
            /** @description Obligatorio al ofrecer la categoría por primera vez */
            duracionMinutos?: number;
            /** @description Lo que incluye el servicio; los hogares lo ven en la ficha de la empresa */
            descripcion?: string | null;
            /** @description false pausa la oferta: deja de salir en la comparación y no se puede reservar */
            activo?: boolean;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        Preferencias: {
            elementos: {
                /** @enum {string} */
                tipo: "reserva_confirmada" | "personal_asignado" | "personal_en_camino" | "servicio_iniciado" | "servicio_completado" | "pago_procesado" | "resena_recibida" | "ticket_respondido" | "incidencia_reportada" | "reserva_cancelada" | "reembolso_procesado" | "ticket_abierto" | "verificacion_pendiente";
                activo: boolean;
            }[];
        };
        ReasignarPersonal: {
            /** Format: uuid */
            idPersonal: string;
            motivo: string;
        };
        Reembolso: {
            montoCentavos: number;
            motivo: string;
        };
        RegistrarDispositivo: {
            /** @description Token nativo de FCM del dispositivo */
            token: string;
            /** @enum {string} */
            plataforma: "android" | "ios";
        };
        RegistroEmpresa: {
            empresa: {
                razonSocial: string;
                nombreComercial: string;
                rnc: string;
                /** Format: email */
                correoEmpresarial: string;
                telefono: string;
                direccionFiscal: string;
                descripcion?: string;
            };
            zonas: {
                /** @description Obligatoria si no llega idSector (D-4) */
                zona?: string;
                /** @description Obligatoria si no llega idSector */
                provincia?: string;
                /**
                 * Format: uuid
                 * @description BACKEND-3: sector del catálogo (GET /catalogo/sectores); con él, zona y provincia salen del catálogo
                 */
                idSector?: string;
            }[];
            responsable: {
                nombres: string;
                apellidos: string;
                /** Format: email */
                correo: string;
                telefono?: string;
                contrasena: string;
            };
            versionPolitica: string;
        };
        RegistroHogar: {
            nombres: string;
            apellidos: string;
            /** Format: email */
            correo: string;
            contrasena: string;
            telefono?: string;
            versionPolitica: string;
        };
        ReportarResena: {
            motivo?: string;
        };
        Reporte: {
            /** @enum {string} */
            tipo: "ingresos" | "reservas" | "calificaciones" | "empresas";
            /** @description Fecha ISO 8601 */
            desde: string;
            /** @description Fecha ISO 8601 */
            hasta: string;
            /** @description ingresos */
            porCategoria?: {
                clave: string;
                pagos: number;
                brutoCentavos: number;
                reembolsadoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
            }[];
            /** @description ingresos */
            porMetodoPago?: {
                clave: string;
                pagos: number;
                brutoCentavos: number;
                reembolsadoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
            }[];
            /** @description ingresos */
            totales?: {
                pagos: number;
                brutoCentavos: number;
                reembolsadoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
            };
            /** @description reservas (por estado) y empresas (por estado) */
            filas?: {
                clave: string;
                cantidad: number;
            }[];
            /** @description calificaciones */
            tendencia?: {
                mes: string;
                resenas: number;
                promedio: number;
            }[];
        };
        ReprogramarReservaAdmin: {
            /**
             * Format: uuid
             * @description Cupo nuevo de la misma empresa, futuro y con lugar
             */
            idCupo: string;
            /**
             * Format: uuid
             * @description Ticket de la solicitud, abierto por el hogar o por la empresa de esta reserva (D-3)
             */
            idTicket: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        Resena: {
            /** Format: uuid */
            idResena: string;
            /** Format: uuid */
            idReserva: string;
            empresa: {
                /** Format: uuid */
                idEmpresa: string;
                nombreComercial: string;
            };
            calificacion: number;
            comentario: string | null;
            etiquetas: ("puntual" | "detallista" | "amable" | "eficiente")[];
            /** @enum {string} */
            estadoModeracion: "visible" | "reportada" | "oculta";
            /** @description Fecha ISO 8601 */
            fecha: string;
        };
        ResenaAdmin: {
            /** Format: uuid */
            idResena: string;
            /** Format: uuid */
            idReserva: string;
            /** Format: uuid */
            idEmpresa: string;
            empresa: string;
            calificacion: number;
            /** @description Tal cual lo escribió el hogar (texto, nunca HTML interpretado) */
            comentario: string | null;
            etiquetas: string[];
            /** @enum {string} */
            estadoModeracion: "visible" | "reportada" | "oculta";
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** @description Por qué la empresa reportó la reseña (M-017) */
            motivoReporte?: string;
            /** @description Fecha ISO 8601 */
            fechaReporte?: string;
        };
        ResenaPublica: {
            /** Format: uuid */
            idResena: string;
            calificacion: number;
            comentario: string | null;
            etiquetas: ("puntual" | "detallista" | "amable" | "eficiente")[];
            /** @enum {string} */
            estadoModeracion: "visible" | "reportada";
            fecha: string;
        };
        Reserva: {
            /** Format: uuid */
            idReserva: string;
            codigo: string;
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            empresa: {
                /** Format: uuid */
                idEmpresa: string;
                nombreComercial: string;
            };
            categoria: {
                /** Format: uuid */
                idCategoria: string;
                nombre: string;
            };
            /** @description Fecha ISO 8601 */
            fechaHora: string;
            totalCentavos: number;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** Format: uuid */
            idCupo: string;
            direccion: {
                alias: string | null;
                calle: string;
                sector: string;
                ciudad: string;
                latitud: number | null;
                longitud: number | null;
            };
            cantidadHabitaciones: number | null;
            notas: string | null;
            desglose: {
                precioCategoriaCentavos: number;
                adicionales: {
                    /** Format: uuid */
                    idServicioAdicional: string;
                    nombre: string;
                    precioCentavos: number;
                }[];
                subtotalAdicionalesCentavos: number;
                subtotalCentavos: number;
                itbisCentavos: number;
                totalCentavos: number;
            };
            /** @description D-35: fin de la retención de 25 minutos para pagar (solo si está agendada) */
            venceEn: string | null;
            motivoCancelacion: string | null;
        };
        ReservaAdmin: {
            /** Format: uuid */
            idReserva: string;
            codigo: string;
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            /** @description Fecha ISO 8601 */
            fechaHora: string;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** Format: uuid */
            idEmpresa: string;
            empresa: string;
            categoria: string;
            sector: string;
            totalCentavos: number;
            /** @description DEC-06: marcada por estar atrasada; el estado no cambia */
            requiereRevision?: boolean;
            /** @description sin_personal_24h, sin_recepcion_12h, sin_salida_30min, excede_duracion o personal_forzado */
            motivoRevision?: string | null;
            /** Format: uuid */
            idHogar: string;
            /** @description La calle y la ciudad solo para superadmin, operaciones y soporte (RS-18); finanzas ve el sector */
            direccion: {
                alias: string | null;
                calle: string | null;
                sector: string;
                ciudad: string | null;
                latitud: number | null;
                longitud: number | null;
            };
            cantidadHabitaciones: number | null;
            notas: string | null;
            motivoCancelacion: string | null;
            desglose: {
                precioCategoriaCentavos: number;
                adicionales: {
                    nombre: string;
                    precioCentavos: number;
                }[];
                subtotalCentavos: number;
                itbisCentavos: number;
                totalCentavos: number;
            };
            pago: {
                /** @enum {string} */
                estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
                /** @enum {string} */
                metodoPago: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
                montoCobradoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
                montoReembolsadoCentavos: number;
                /** @enum {string} */
                estadoLiquidacion: "por_liquidar" | "liquidada";
                referencia: string | null;
                fechaTransaccion: string | null;
                intentos: {
                    referencia: string;
                    resultado: string;
                    motivo: string | null;
                    /** @description Fecha ISO 8601 */
                    fecha: string;
                }[];
            } | null;
            personal: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
                fechaAsignacion: string | null;
                fechaConfirmacionRecepcion: string | null;
            } | null;
            horaLlegada: string | null;
            horaInicio: string | null;
            horaFin: string | null;
            hitos: {
                evento: string;
                etaMinutos: number | null;
                /** @description Fecha ISO 8601 */
                fecha: string;
            }[];
            incidencias: {
                /** Format: uuid */
                idIncidencia: string;
                tipo: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            tickets: {
                /** Format: uuid */
                idTicket: string;
                codigo: string;
                tipo: string;
                prioridad: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
        };
        ReservaAdminCreada: {
            /** Format: uuid */
            idReserva: string;
            codigo: string;
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            /** @description Fecha ISO 8601 */
            fechaHora: string;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** Format: uuid */
            idEmpresa: string;
            empresa: string;
            categoria: string;
            sector: string;
            totalCentavos: number;
            /** @description DEC-06: marcada por estar atrasada; el estado no cambia */
            requiereRevision?: boolean;
            /** @description sin_personal_24h, sin_recepcion_12h, sin_salida_30min, excede_duracion o personal_forzado */
            motivoRevision?: string | null;
            /** Format: uuid */
            idHogar: string;
            /** @description La calle y la ciudad solo para superadmin, operaciones y soporte (RS-18); finanzas ve el sector */
            direccion: {
                alias: string | null;
                calle: string | null;
                sector: string;
                ciudad: string | null;
                latitud: number | null;
                longitud: number | null;
            };
            cantidadHabitaciones: number | null;
            notas: string | null;
            motivoCancelacion: string | null;
            desglose: {
                precioCategoriaCentavos: number;
                adicionales: {
                    nombre: string;
                    precioCentavos: number;
                }[];
                subtotalCentavos: number;
                itbisCentavos: number;
                totalCentavos: number;
            };
            pago: {
                /** @enum {string} */
                estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
                /** @enum {string} */
                metodoPago: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
                montoCobradoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
                montoReembolsadoCentavos: number;
                /** @enum {string} */
                estadoLiquidacion: "por_liquidar" | "liquidada";
                referencia: string | null;
                fechaTransaccion: string | null;
                intentos: {
                    referencia: string;
                    resultado: string;
                    motivo: string | null;
                    /** @description Fecha ISO 8601 */
                    fecha: string;
                }[];
            } | null;
            personal: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
                fechaAsignacion: string | null;
                fechaConfirmacionRecepcion: string | null;
            } | null;
            horaLlegada: string | null;
            horaInicio: string | null;
            horaFin: string | null;
            hitos: {
                evento: string;
                etaMinutos: number | null;
                /** @description Fecha ISO 8601 */
                fecha: string;
            }[];
            incidencias: {
                /** Format: uuid */
                idIncidencia: string;
                tipo: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            tickets: {
                /** Format: uuid */
                idTicket: string;
                codigo: string;
                tipo: string;
                prioridad: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            /** @description El cobro abierto con el método guardado. La reserva se confirma con la notificación firmada de la pasarela, como la del hogar */
            sesionPago: {
                referencia: string;
                urlPago: string;
                /** @description Fecha ISO 8601 */
                expira: string;
            };
        };
        ReservaAdminReprogramada: {
            /** Format: uuid */
            idReserva: string;
            codigo: string;
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            /** @description Fecha ISO 8601 */
            fechaHora: string;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** Format: uuid */
            idEmpresa: string;
            empresa: string;
            categoria: string;
            sector: string;
            totalCentavos: number;
            /** @description DEC-06: marcada por estar atrasada; el estado no cambia */
            requiereRevision?: boolean;
            /** @description sin_personal_24h, sin_recepcion_12h, sin_salida_30min, excede_duracion o personal_forzado */
            motivoRevision?: string | null;
            /** Format: uuid */
            idHogar: string;
            /** @description La calle y la ciudad solo para superadmin, operaciones y soporte (RS-18); finanzas ve el sector */
            direccion: {
                alias: string | null;
                calle: string | null;
                sector: string;
                ciudad: string | null;
                latitud: number | null;
                longitud: number | null;
            };
            cantidadHabitaciones: number | null;
            notas: string | null;
            motivoCancelacion: string | null;
            desglose: {
                precioCategoriaCentavos: number;
                adicionales: {
                    nombre: string;
                    precioCentavos: number;
                }[];
                subtotalCentavos: number;
                itbisCentavos: number;
                totalCentavos: number;
            };
            pago: {
                /** @enum {string} */
                estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
                /** @enum {string} */
                metodoPago: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
                montoCobradoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
                montoReembolsadoCentavos: number;
                /** @enum {string} */
                estadoLiquidacion: "por_liquidar" | "liquidada";
                referencia: string | null;
                fechaTransaccion: string | null;
                intentos: {
                    referencia: string;
                    resultado: string;
                    motivo: string | null;
                    /** @description Fecha ISO 8601 */
                    fecha: string;
                }[];
            } | null;
            personal: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
                fechaAsignacion: string | null;
                fechaConfirmacionRecepcion: string | null;
            } | null;
            horaLlegada: string | null;
            horaInicio: string | null;
            horaFin: string | null;
            hitos: {
                evento: string;
                etaMinutos: number | null;
                /** @description Fecha ISO 8601 */
                fecha: string;
            }[];
            incidencias: {
                /** Format: uuid */
                idIncidencia: string;
                tipo: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            tickets: {
                /** Format: uuid */
                idTicket: string;
                codigo: string;
                tipo: string;
                prioridad: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            /** @description true: el personal no podía en el horario nuevo y se le quitó la asignación; la empresa asigna de nuevo */
            personalRetirado: boolean;
        };
        ReservaAdminRevisada: {
            /** Format: uuid */
            idReserva: string;
            codigo: string;
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            /** @description Fecha ISO 8601 */
            fechaHora: string;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** Format: uuid */
            idEmpresa: string;
            empresa: string;
            categoria: string;
            sector: string;
            totalCentavos: number;
            /** @description DEC-06: marcada por estar atrasada; el estado no cambia */
            requiereRevision?: boolean;
            /** @description sin_personal_24h, sin_recepcion_12h, sin_salida_30min, excede_duracion o personal_forzado */
            motivoRevision?: string | null;
            /** Format: uuid */
            idHogar: string;
            /** @description La calle y la ciudad solo para superadmin, operaciones y soporte (RS-18); finanzas ve el sector */
            direccion: {
                alias: string | null;
                calle: string | null;
                sector: string;
                ciudad: string | null;
                latitud: number | null;
                longitud: number | null;
            };
            cantidadHabitaciones: number | null;
            notas: string | null;
            motivoCancelacion: string | null;
            desglose: {
                precioCategoriaCentavos: number;
                adicionales: {
                    nombre: string;
                    precioCentavos: number;
                }[];
                subtotalCentavos: number;
                itbisCentavos: number;
                totalCentavos: number;
            };
            pago: {
                /** @enum {string} */
                estado: "pendiente" | "aprobado" | "rechazado" | "reembolsado";
                /** @enum {string} */
                metodoPago: "tarjeta_credito" | "tarjeta_debito" | "transferencia";
                montoCobradoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
                montoReembolsadoCentavos: number;
                /** @enum {string} */
                estadoLiquidacion: "por_liquidar" | "liquidada";
                referencia: string | null;
                fechaTransaccion: string | null;
                intentos: {
                    referencia: string;
                    resultado: string;
                    motivo: string | null;
                    /** @description Fecha ISO 8601 */
                    fecha: string;
                }[];
            } | null;
            personal: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
                fechaAsignacion: string | null;
                fechaConfirmacionRecepcion: string | null;
            } | null;
            horaLlegada: string | null;
            horaInicio: string | null;
            horaFin: string | null;
            hitos: {
                evento: string;
                etaMinutos: number | null;
                /** @description Fecha ISO 8601 */
                fecha: string;
            }[];
            incidencias: {
                /** Format: uuid */
                idIncidencia: string;
                tipo: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            tickets: {
                /** Format: uuid */
                idTicket: string;
                codigo: string;
                tipo: string;
                prioridad: string;
                estado: string;
                /** @description Fecha ISO 8601 */
                fechaCreacion: string;
            }[];
            /** @description Lo que se reembolsa (0 al completar) */
            reembolsoCentavos: number;
        };
        ReservaCanceladaAdmin: {
            /** Format: uuid */
            idReserva: string;
            /** @constant */
            estado: "cancelada";
            reembolsoCentavos: number;
        };
        ReservaEmpresa: {
            /** Format: uuid */
            idReserva: string;
            codigo: string;
            /** @enum {string} */
            estado: "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            /** @description Fecha ISO 8601 */
            fechaHora: string;
            categoria: string;
            sector: string;
            totalCentavos: number;
            personal: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
            } | null;
            /** @description DEC-06: marcada por estar atrasada; el estado no cambia */
            requiereRevision?: boolean;
            /** @description sin_personal_24h, sin_recepcion_12h, sin_salida_30min, excede_duracion o personal_forzado */
            motivoRevision?: string | null;
            /** Format: uuid */
            idCategoria: string;
            cupo: {
                /** Format: uuid */
                idCupo: string;
                /** @description Fecha ISO 8601 */
                inicio: string;
                /** @description Fecha ISO 8601 */
                fin: string;
            };
            /** @description RS-18: la calle, la ciudad y las coordenadas solo desde confirmada */
            direccion: {
                alias: string | null;
                calle: string | null;
                sector: string;
                ciudad: string | null;
                latitud: number | null;
                longitud: number | null;
            };
            cantidadHabitaciones: number | null;
            notas: string | null;
            desglose: {
                precioCategoriaCentavos: number;
                adicionales: {
                    nombre: string;
                    precioCentavos: number;
                }[];
                subtotalCentavos: number;
                itbisCentavos: number;
                totalCentavos: number;
            };
            pago: {
                estado: string;
                montoCobradoCentavos: number;
                comisionCentavos: number;
                netoCentavos: number;
                reembolsadoCentavos: number;
            } | null;
            fechaAsignacion: string | null;
            fechaConfirmacionRecepcion: string | null;
            /** @description Hora en que el personal registró su llegada */
            horaLlegada: string | null;
            /** @description Hora en que el personal confirmó el inicio de la limpieza */
            horaInicio: string | null;
            motivoCancelacion: string | null;
            /** @description Verificado, activo, disponible, con la categoría, horario compatible y libre */
            personalSugerido: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
            }[];
        };
        ResolverRevisionAdmin: {
            /** @constant */
            accion: "completar";
            /** Format: date-time */
            horaFinReal: string;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        } | {
            /** @constant */
            accion: "cancelar";
            montoReembolsoCentavos: number;
            /** @description Por qué el administrador hace el cambio (5 a 500 caracteres); queda en la bitácora */
            motivo: string;
        };
        ResolverTicket: {
            resolucion: string;
        };
        Responsable: {
            /** Format: uuid */
            idResponsable: string;
            nombres: string;
            apellidos: string;
            correo: string;
            telefono: string | null;
            /** @enum {string} */
            estado: "invitado" | "activo" | "suspendido";
            /** @description Fecha ISO 8601 */
            fechaInvitacion: string;
            fechaActivacion: string | null;
        };
        ResponsableInvitado: {
            /** Format: uuid */
            idResponsable: string;
            nombres: string;
            apellidos: string;
            correo: string;
            telefono: string | null;
            /** @enum {string} */
            estado: "invitado" | "activo" | "suspendido";
            /** @description Fecha ISO 8601 */
            fechaInvitacion: string;
            fechaActivacion: string | null;
            /** @description Si Auth envió el correo para fijar la contraseña; si no, la persona lo pide con "olvidé mi contraseña" */
            correoEnviado?: boolean;
        };
        ResultadoEliminacion: {
            /**
             * @description D-22: con historial se anonimiza
             * @enum {string}
             */
            resultado: "eliminado" | "anonimizado";
        };
        ResultadoEliminacionCuenta: {
            /** @enum {string} */
            resultado: "eliminado" | "anonimizado";
        };
        ResultadoLiquidacion: {
            liquidados: number;
        };
        SectorAdmin: {
            /** Format: uuid */
            idSector: string;
            nombre: string;
            provincia: string;
            activo: boolean;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
        };
        Sectores: {
            elementos: {
                /** Format: uuid */
                idSector: string;
                nombre: string;
                provincia: string;
            }[];
        };
        Seguimiento: {
            /** Format: uuid */
            idReserva: string;
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            hitos: {
                evento: string;
                etaMinutos: number | null;
                fecha: string;
            }[];
            personal: {
                nombres: string;
                apellidos: string;
                fotoUrl: string | null;
            } | null;
            empresa: {
                nombreComercial: string;
                telefono: string;
            };
        };
        ServicioEmpresa: {
            /** Format: uuid */
            idCategoria: string;
            nombre: string;
            precioCentavos: number;
            duracionMinutos: number;
            descripcion?: string | null;
            activo?: boolean;
        };
        ServiciosAdicionales: {
            elementos: {
                /** Format: uuid */
                idServicioAdicional: string;
                nombre: string;
            }[];
        };
        SesionPago: {
            referencia: string;
            urlPago: string;
            expira: string;
        };
        SolicitudSupresion: {
            motivo?: string;
        };
        SuspenderCuenta: {
            /** @description Solo para personal con reservas confirmadas, en camino o en ejecución: suspende de todos modos, deja las confirmadas marcadas para revisión y avisa al responsable (DEC-05) */
            forzar?: boolean;
        };
        TarjetaEmpresa: {
            /** Format: uuid */
            idEmpresa: string;
            nombreComercial: string;
            descripcion: string | null;
            logoUrl: string | null;
            precioCentavos: number;
            duracionMinutos: number;
            calificacion: number;
            totalResenas: number;
            tieneCupos: boolean;
            proximoCupo: string | null;
        };
        Telefono: {
            /** Format: uuid */
            idTelefono: string;
            numero: string;
            /** @enum {string} */
            tipo: "movil" | "casa" | "trabajo";
            principal: boolean;
        };
        Ticket: {
            /** Format: uuid */
            idTicket: string;
            codigo: string;
            /** @enum {string} */
            tipo: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
            /** @enum {string} */
            prioridad: "alta" | "media" | "baja";
            /** @enum {string} */
            estado: "abierto" | "en_proceso" | "respondido" | "resuelto";
            idReserva: string | null;
            slaVencimiento: string | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** @description Fecha ISO 8601 */
            fechaActualizacion: string;
            resolucion: string | null;
            fechaResolucion: string | null;
            mensajes: components["schemas"]["MensajeTicket"][];
        };
        TicketAdmin: {
            /** Format: uuid */
            idTicket: string;
            codigo: string;
            /** @enum {string} */
            tipo: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
            /** @enum {string} */
            prioridad: "alta" | "media" | "baja";
            /** @enum {string} */
            estado: "abierto" | "en_proceso" | "respondido" | "resuelto";
            idReserva: string | null;
            slaVencimiento: string | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** @description Fecha ISO 8601 */
            fechaActualizacion: string;
            /** @enum {string} */
            abiertoPor: "hogar" | "empresa";
            idAdministradorAsignado: string | null;
            idUsuario: string | null;
            idResponsable: string | null;
            resolucion: string | null;
            fechaResolucion: string | null;
            mensajes: components["schemas"]["MensajeTicket"][];
        };
        TicketCreado: {
            codigoTicket: string;
        };
        TicketResumen: {
            /** Format: uuid */
            idTicket: string;
            codigo: string;
            /** @enum {string} */
            tipo: "problema_servicio" | "cobro_incorrecto" | "cancelacion" | "calidad" | "otro" | "solicitud_categoria";
            /** @enum {string} */
            prioridad: "alta" | "media" | "baja";
            /** @enum {string} */
            estado: "abierto" | "en_proceso" | "respondido" | "resuelto";
            idReserva: string | null;
            slaVencimiento: string | null;
            /** @description Fecha ISO 8601 */
            fechaCreacion: string;
            /** @description Fecha ISO 8601 */
            fechaActualizacion: string;
        };
        TokenSimulado: {
            token: string;
            ultimosDigitos: string;
        };
        UrlDocumento: {
            url: string;
            expiraEnSegundos: number;
        };
        VerificacionEmpresa: {
            /** @enum {string} */
            estado: "pendiente" | "certificada" | "suspendida";
            historial: {
                /** Format: uuid */
                idVerificacion: string;
                /** @enum {string} */
                estado: "pendiente" | "aprobada" | "rechazada";
                observaciones: string | null;
                /** @description Fecha ISO 8601 */
                fechaEnvio: string;
                fechaDecision: string | null;
                /** @description Solo los tipos: las rutas no se exponen */
                documentos: string[];
            }[];
        };
        VerificacionPersonalAdmin: {
            /** Format: uuid */
            idVerificacion: string;
            /** @enum {string} */
            estado: "pendiente" | "aprobada" | "rechazada";
            observaciones: string | null;
            /** @description Fecha ISO 8601 */
            fechaEnvio: string;
            fechaDecision: string | null;
            /** @description Es el envío más reciente del personal */
            vigente: boolean;
            personal: {
                /** Format: uuid */
                idPersonal: string;
                nombres: string;
                apellidos: string;
                correo: string;
                estadoVerificacion: string;
                estadoCuenta: string;
            };
            empresa: {
                /** Format: uuid */
                idEmpresa: string;
                nombreComercial: string;
                /** @enum {string} */
                estado: "pendiente" | "certificada" | "suspendida";
            };
            documentos: {
                /** Format: uuid */
                idDocumento: string;
                tipo: string;
            }[];
            historial: {
                /** Format: uuid */
                idVerificacion: string;
                /** @enum {string} */
                estado: "pendiente" | "aprobada" | "rechazada";
                observaciones: string | null;
                /** @description Fecha ISO 8601 */
                fechaEnvio: string;
                fechaDecision: string | null;
                documentos: string[];
            }[];
        };
        VistaCancelacion: {
            /** @enum {string} */
            estado: "agendada" | "confirmada" | "en_camino" | "en_ejecucion" | "completada" | "cancelada";
            /** @description false si ya empezó o terminó (la vía es el ticket) o si ya está cancelada */
            permitida: boolean;
            porcentaje: number;
            montoCobradoCentavos: number;
            montoRetenidoCentavos: number;
            montoReembolsoCentavos: number;
        };
        ZonaEmpresa: {
            /** Format: uuid */
            idZona: string;
            zona: string;
            provincia: string;
            /** @description Personal en la zona: si hay, no se borra */
            personal: number;
            /** @description Sector del catálogo; nulo si la zona es solo texto (D-4) */
            idSector?: string | null;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;

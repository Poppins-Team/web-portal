/**
 * Generado por `npm run contrato:tipos` desde contrato/openapi.yaml: reglas de los cuerpos JSON de las
 * peticiones (ORDEN-ALAN-WEB-5, Y1). No editar a mano.
 */

export interface ReglaCampo {
  tipo: string;
  nulo?: boolean;
  minLargo?: number;
  maxLargo?: number;
  minimo?: number;
  maximo?: number;
  opciones?: readonly (string | number | boolean)[];
  formato?: string;
}

export interface ReglasCuerpo {
  requeridos: readonly string[];
  campos: Readonly<Record<string, ReglaCampo>>;
}

export const RESTRICCIONES = {
  "POST /admin/administradores": {
    "requeridos": [
      "apellidos",
      "contrasena",
      "correo",
      "nivel",
      "nombres",
      "versionPolitica"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "contrasena": {
        "tipo": "string",
        "minLargo": 8,
        "maxLargo": 72
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      },
      "nivel": {
        "tipo": "string",
        "opciones": [
          "operaciones",
          "soporte",
          "finanzas"
        ]
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
      }
    }
  },
  "PATCH /admin/administradores/{id}/nivel": {
    "requeridos": [
      "nivel"
    ],
    "campos": {
      "nivel": {
        "tipo": "string",
        "opciones": [
          "operaciones",
          "soporte",
          "finanzas"
        ]
      }
    }
  },
  "POST /admin/categorias": {
    "requeridos": [
      "codigo",
      "nombre"
    ],
    "campos": {
      "activa": {
        "tipo": "boolean"
      },
      "codigo": {
        "tipo": "string"
      },
      "descripcion": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 1000
      },
      "duracionReferencialMinutos": {
        "tipo": "integer",
        "nulo": true,
        "minimo": 1,
        "maximo": 1440
      },
      "nombre": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "orden": {
        "tipo": "integer",
        "minimo": 0,
        "maximo": 100000
      },
      "precioReferencialCentavos": {
        "tipo": "integer",
        "nulo": true,
        "minimo": 0,
        "maximo": 100000000
      }
    }
  },
  "PATCH /admin/categorias/{id}": {
    "requeridos": [],
    "campos": {
      "activa": {
        "tipo": "boolean"
      },
      "descripcion": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 1000
      },
      "duracionReferencialMinutos": {
        "tipo": "integer",
        "nulo": true,
        "minimo": 1,
        "maximo": 1440
      },
      "nombre": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "orden": {
        "tipo": "integer",
        "minimo": 0,
        "maximo": 100000
      },
      "precioReferencialCentavos": {
        "tipo": "integer",
        "nulo": true,
        "minimo": 0,
        "maximo": 100000000
      }
    }
  },
  "PATCH /admin/configuracion": {
    "requeridos": [],
    "campos": {
      "comisionPorDefecto": {
        "tipo": "number",
        "minimo": 0,
        "maximo": 100
      },
      "itbis": {
        "tipo": "number",
        "minimo": 0,
        "maximo": 100
      },
      "penalidadConfirmada": {
        "tipo": "number",
        "minimo": 0,
        "maximo": 100
      },
      "penalidadEnCamino": {
        "tipo": "number",
        "minimo": 0,
        "maximo": 100
      },
      "slaHoras": {
        "tipo": "object"
      },
      "toleranciaPuntualidadMinutos": {
        "tipo": "integer",
        "minimo": 0,
        "maximo": 1440
      }
    }
  },
  "POST /admin/cuentas/hogar": {
    "requeridos": [
      "apellidos",
      "correo",
      "motivo",
      "nombres",
      "versionPolitica"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "telefono": {
        "tipo": "string"
      },
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
      }
    }
  },
  "PATCH /admin/cuentas/hogar/{id}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "telefono": {
        "tipo": "string",
        "nulo": true
      }
    }
  },
  "POST /admin/cuentas/hogar/{id}/direcciones": {
    "requeridos": [
      "calle",
      "ciudad",
      "motivo"
    ],
    "campos": {
      "alias": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 60
      },
      "calle": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 200
      },
      "ciudad": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "idSector": {
        "tipo": "string",
        "formato": "uuid"
      },
      "latitud": {
        "tipo": "number",
        "minimo": 17.3,
        "maximo": 20
      },
      "longitud": {
        "tipo": "number",
        "minimo": -72.1,
        "maximo": -68.2
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "principal": {
        "tipo": "boolean"
      },
      "sector": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      }
    }
  },
  "PATCH /admin/cuentas/hogar/{id}/direcciones/{idDireccion}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "alias": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 60
      },
      "calle": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 200
      },
      "ciudad": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "idSector": {
        "tipo": "string",
        "formato": "uuid"
      },
      "latitud": {
        "tipo": "number",
        "nulo": true,
        "minimo": 17.3,
        "maximo": 20
      },
      "longitud": {
        "tipo": "number",
        "nulo": true,
        "minimo": -72.1,
        "maximo": -68.2
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "principal": {
        "tipo": "boolean"
      },
      "sector": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      }
    }
  },
  "DELETE /admin/cuentas/hogar/{id}/direcciones/{idDireccion}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "DELETE /admin/cuentas/hogar/{id}/metodos-pago/{idMetodoPago}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/cuentas/hogar/{id}/telefonos": {
    "requeridos": [
      "motivo",
      "numero",
      "tipo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "numero": {
        "tipo": "string"
      },
      "principal": {
        "tipo": "boolean"
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "movil",
          "casa",
          "trabajo"
        ]
      }
    }
  },
  "PATCH /admin/cuentas/hogar/{id}/telefonos/{idTelefono}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "numero": {
        "tipo": "string"
      },
      "principal": {
        "tipo": "boolean"
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "movil",
          "casa",
          "trabajo"
        ]
      }
    }
  },
  "DELETE /admin/cuentas/hogar/{id}/telefonos/{idTelefono}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "PATCH /admin/cuentas/{rol}/{id}/credenciales": {
    "requeridos": [],
    "campos": {
      "contrasena": {
        "tipo": "string",
        "minLargo": 8,
        "maxLargo": 72
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      }
    }
  },
  "POST /admin/cuentas/{rol}/{id}/suspender": {
    "requeridos": [],
    "campos": {
      "forzar": {
        "tipo": "boolean"
      }
    }
  },
  "PATCH /admin/empresas/{id}/comision": {
    "requeridos": [
      "tasaComision"
    ],
    "campos": {
      "tasaComision": {
        "tipo": "number",
        "nulo": true,
        "minimo": 0,
        "maximo": 100
      }
    }
  },
  "POST /admin/empresas/{id}/rechazar": {
    "requeridos": [
      "observaciones"
    ],
    "campos": {
      "observaciones": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 1000
      }
    }
  },
  "POST /admin/empresas/{id}/suspender": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 1000
      },
      "politicaReservas": {
        "tipo": "string",
        "opciones": [
          "mantener",
          "cancelar"
        ]
      }
    }
  },
  "PATCH /admin/incidencias/{id}": {
    "requeridos": [
      "estado"
    ],
    "campos": {
      "estado": {
        "tipo": "string",
        "opciones": [
          "abierta",
          "en_revision",
          "resuelta"
        ]
      }
    }
  },
  "POST /admin/liquidaciones": {
    "requeridos": [
      "idsPago"
    ],
    "campos": {
      "idsPago": {
        "tipo": "array"
      }
    }
  },
  "POST /admin/pagos/{id}/reembolsar": {
    "requeridos": [
      "montoCentavos",
      "motivo"
    ],
    "campos": {
      "montoCentavos": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 100000000
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/resenas/{id}/moderar": {
    "requeridos": [
      "estado"
    ],
    "campos": {
      "estado": {
        "tipo": "string",
        "opciones": [
          "visible",
          "oculta"
        ]
      }
    }
  },
  "POST /admin/reservas/{id}/cancelar": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/sectores": {
    "requeridos": [
      "motivo",
      "nombre",
      "provincia"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "nombre": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      },
      "provincia": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      }
    }
  },
  "PATCH /admin/sectores/{id}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "activo": {
        "tipo": "boolean"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "nombre": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      },
      "provincia": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      }
    }
  },
  "DELETE /admin/sectores/{id}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/servicios-adicionales": {
    "requeridos": [
      "nombre"
    ],
    "campos": {
      "nombre": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      }
    }
  },
  "PATCH /admin/servicios-adicionales/{id}": {
    "requeridos": [
      "nombre"
    ],
    "campos": {
      "nombre": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      }
    }
  },
  "POST /admin/tickets/{id}/asignar": {
    "requeridos": [],
    "campos": {
      "idAdministrador": {
        "tipo": "string",
        "formato": "uuid"
      }
    }
  },
  "POST /admin/tickets/{id}/mensajes": {
    "requeridos": [
      "contenido"
    ],
    "campos": {
      "contenido": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 4000
      }
    }
  },
  "POST /admin/tickets/{id}/resolver": {
    "requeridos": [
      "resolucion"
    ],
    "campos": {
      "resolucion": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 4000
      }
    }
  },
  "POST /admin/verificaciones/personal/{id}/rechazar": {
    "requeridos": [
      "observaciones"
    ],
    "campos": {
      "observaciones": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 1000
      }
    }
  },
  "POST /dispositivos": {
    "requeridos": [
      "plataforma",
      "token"
    ],
    "campos": {
      "plataforma": {
        "tipo": "string",
        "opciones": [
          "android",
          "ios"
        ]
      },
      "token": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 4096
      }
    }
  },
  "POST /empresa/cupos": {
    "requeridos": [
      "capacidad",
      "fin",
      "inicio"
    ],
    "campos": {
      "capacidad": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 50
      },
      "fin": {
        "tipo": "desconocido"
      },
      "inicio": {
        "tipo": "desconocido"
      }
    }
  },
  "PATCH /empresa/cupos/{id}": {
    "requeridos": [],
    "campos": {
      "capacidad": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 50
      },
      "fin": {
        "tipo": "desconocido"
      },
      "inicio": {
        "tipo": "desconocido"
      }
    }
  },
  "PATCH /empresa/perfil": {
    "requeridos": [],
    "campos": {
      "banco": {
        "tipo": "string",
        "nulo": true,
        "minLargo": 2,
        "maxLargo": 100
      },
      "descripcion": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 2000
      },
      "nombreComercial": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 200
      },
      "numeroCuenta": {
        "tipo": "string",
        "nulo": true
      },
      "telefonoContacto": {
        "tipo": "string"
      }
    }
  },
  "PATCH /empresa/personal/{id}": {
    "requeridos": [],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "categorias": {
        "tipo": "array"
      },
      "estadoDisponibilidad": {
        "tipo": "string",
        "opciones": [
          "disponible",
          "no_disponible",
          "vacaciones"
        ]
      },
      "horarios": {
        "tipo": "array"
      },
      "idZona": {
        "tipo": "string",
        "formato": "uuid"
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      }
    }
  },
  "PATCH /empresa/personal/{id}/credenciales": {
    "requeridos": [],
    "campos": {
      "contrasena": {
        "tipo": "string",
        "minLargo": 8,
        "maxLargo": 72
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      }
    }
  },
  "POST /empresa/resenas/{id}/reportar": {
    "requeridos": [],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 500
      }
    }
  },
  "POST /empresa/reservas/{id}/asignar": {
    "requeridos": [
      "idPersonal"
    ],
    "campos": {
      "idPersonal": {
        "tipo": "string",
        "formato": "uuid"
      }
    }
  },
  "POST /empresa/reservas/{id}/cancelar": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 500
      }
    }
  },
  "POST /empresa/reservas/{id}/reasignar": {
    "requeridos": [
      "idPersonal",
      "motivo"
    ],
    "campos": {
      "idPersonal": {
        "tipo": "string",
        "formato": "uuid"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 500
      }
    }
  },
  "POST /empresa/responsables": {
    "requeridos": [
      "apellidos",
      "contrasena",
      "correo",
      "nombres",
      "versionPolitica"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "contrasena": {
        "tipo": "string",
        "minLargo": 8,
        "maxLargo": 72
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
      }
    }
  },
  "PUT /empresa/servicios-adicionales/{id}": {
    "requeridos": [],
    "campos": {
      "activo": {
        "tipo": "boolean"
      },
      "precioCentavos": {
        "tipo": "integer",
        "minimo": 0,
        "maximo": 100000000
      }
    }
  },
  "PUT /empresa/servicios/{id}": {
    "requeridos": [],
    "campos": {
      "activo": {
        "tipo": "boolean"
      },
      "descripcion": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 500
      },
      "duracionMinutos": {
        "tipo": "integer",
        "minimo": 15,
        "maximo": 1440
      },
      "precioCentavos": {
        "tipo": "integer",
        "minimo": 0,
        "maximo": 100000000
      }
    }
  },
  "POST /empresa/tickets": {
    "requeridos": [
      "descripcion",
      "tipo"
    ],
    "campos": {
      "descripcion": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 4000
      },
      "idReserva": {
        "tipo": "string",
        "formato": "uuid"
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "problema_servicio",
          "cobro_incorrecto",
          "cancelacion",
          "calidad",
          "otro",
          "solicitud_categoria"
        ]
      }
    }
  },
  "POST /empresa/tickets/{id}/mensajes": {
    "requeridos": [
      "contenido"
    ],
    "campos": {
      "contenido": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 4000
      }
    }
  },
  "POST /empresa/zonas": {
    "requeridos": [],
    "campos": {
      "idSector": {
        "tipo": "string",
        "formato": "uuid"
      },
      "provincia": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      },
      "zona": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      }
    }
  },
  "PATCH /empresa/zonas/{id}": {
    "requeridos": [],
    "campos": {
      "idSector": {
        "tipo": "string",
        "formato": "uuid"
      },
      "provincia": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      },
      "zona": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 100
      }
    }
  },
  "POST /hogar/direcciones": {
    "requeridos": [
      "calle",
      "ciudad"
    ],
    "campos": {
      "alias": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 60
      },
      "calle": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 200
      },
      "ciudad": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "idSector": {
        "tipo": "string",
        "formato": "uuid"
      },
      "latitud": {
        "tipo": "number",
        "minimo": 17.3,
        "maximo": 20
      },
      "longitud": {
        "tipo": "number",
        "minimo": -72.1,
        "maximo": -68.2
      },
      "principal": {
        "tipo": "boolean"
      },
      "sector": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      }
    }
  },
  "PATCH /hogar/direcciones/{id}": {
    "requeridos": [],
    "campos": {
      "alias": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 60
      },
      "calle": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 200
      },
      "ciudad": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "idSector": {
        "tipo": "string",
        "formato": "uuid"
      },
      "latitud": {
        "tipo": "number",
        "nulo": true,
        "minimo": 17.3,
        "maximo": 20
      },
      "longitud": {
        "tipo": "number",
        "nulo": true,
        "minimo": -72.1,
        "maximo": -68.2
      },
      "principal": {
        "tipo": "boolean"
      },
      "sector": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      }
    }
  },
  "POST /hogar/metodos-pago": {
    "requeridos": [
      "tipo",
      "token",
      "ultimosDigitos"
    ],
    "campos": {
      "marca": {
        "tipo": "string",
        "opciones": [
          "visa",
          "mastercard",
          "american_express",
          "otra"
        ]
      },
      "predeterminado": {
        "tipo": "boolean"
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "tarjeta_credito",
          "tarjeta_debito",
          "transferencia"
        ]
      },
      "token": {
        "tipo": "string"
      },
      "ultimosDigitos": {
        "tipo": "string"
      },
      "vencimiento": {
        "tipo": "string"
      }
    }
  },
  "PATCH /hogar/metodos-pago/{id}": {
    "requeridos": [
      "predeterminado"
    ],
    "campos": {
      "predeterminado": {
        "tipo": "boolean"
      }
    }
  },
  "PUT /hogar/preferencias-notificacion": {
    "requeridos": [
      "preferencias"
    ],
    "campos": {
      "preferencias": {
        "tipo": "array"
      }
    }
  },
  "POST /hogar/reservas": {
    "requeridos": [
      "adicionales",
      "idCategoria",
      "idCupo",
      "idDireccion",
      "idEmpresa"
    ],
    "campos": {
      "adicionales": {
        "tipo": "array"
      },
      "cantidadHabitaciones": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 50
      },
      "idCategoria": {
        "tipo": "string",
        "formato": "uuid"
      },
      "idCupo": {
        "tipo": "string",
        "formato": "uuid"
      },
      "idDireccion": {
        "tipo": "string",
        "formato": "uuid"
      },
      "idEmpresa": {
        "tipo": "string",
        "formato": "uuid"
      },
      "notas": {
        "tipo": "string",
        "maxLargo": 1000
      }
    }
  },
  "POST /hogar/reservas/{id}/cancelar": {
    "requeridos": [
      "montoRetenidoAceptadoCentavos",
      "motivo"
    ],
    "campos": {
      "montoRetenidoAceptadoCentavos": {
        "tipo": "integer",
        "minimo": 0
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 500
      }
    }
  },
  "POST /hogar/reservas/{id}/pago": {
    "requeridos": [],
    "campos": {
      "idMetodoPago": {
        "tipo": "string",
        "formato": "uuid"
      },
      "metodoPagoTipo": {
        "tipo": "string",
        "opciones": [
          "tarjeta_credito",
          "tarjeta_debito",
          "transferencia"
        ]
      }
    }
  },
  "POST /hogar/reservas/{id}/resena": {
    "requeridos": [
      "calificacion",
      "etiquetas"
    ],
    "campos": {
      "calificacion": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 5
      },
      "comentario": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 1000
      },
      "etiquetas": {
        "tipo": "array"
      }
    }
  },
  "POST /hogar/telefonos": {
    "requeridos": [
      "numero",
      "tipo"
    ],
    "campos": {
      "numero": {
        "tipo": "string"
      },
      "principal": {
        "tipo": "boolean"
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "movil",
          "casa",
          "trabajo"
        ]
      }
    }
  },
  "PATCH /hogar/telefonos/{id}": {
    "requeridos": [],
    "campos": {
      "numero": {
        "tipo": "string"
      },
      "principal": {
        "tipo": "boolean"
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "movil",
          "casa",
          "trabajo"
        ]
      }
    }
  },
  "POST /hogar/tickets": {
    "requeridos": [
      "descripcion",
      "tipo"
    ],
    "campos": {
      "descripcion": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 4000
      },
      "idReserva": {
        "tipo": "string",
        "formato": "uuid"
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "problema_servicio",
          "cobro_incorrecto",
          "cancelacion",
          "calidad",
          "otro",
          "solicitud_categoria"
        ]
      }
    }
  },
  "POST /hogar/tickets/{id}/mensajes": {
    "requeridos": [
      "contenido"
    ],
    "campos": {
      "contenido": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 4000
      }
    }
  },
  "POST /personal/asignaciones/{id}/incidencias": {
    "requeridos": [
      "descripcion",
      "tipo"
    ],
    "campos": {
      "descripcion": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 1000
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "acceso_denegado",
          "cliente_ausente",
          "condiciones_inseguras",
          "dano_material",
          "otro"
        ]
      }
    }
  },
  "POST /personal/asignaciones/{id}/iniciar-trayecto": {
    "requeridos": [
      "etaMinutos"
    ],
    "campos": {
      "etaMinutos": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 240
      }
    }
  },
  "PATCH /personal/disponibilidad": {
    "requeridos": [
      "estadoDisponibilidad"
    ],
    "campos": {
      "estadoDisponibilidad": {
        "tipo": "string",
        "opciones": [
          "disponible",
          "no_disponible",
          "vacaciones"
        ]
      }
    }
  },
  "POST /registro/hogar": {
    "requeridos": [
      "apellidos",
      "contrasena",
      "correo",
      "nombres",
      "versionPolitica"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "contrasena": {
        "tipo": "string",
        "minLargo": 8,
        "maxLargo": 72
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "telefono": {
        "tipo": "string"
      },
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
      }
    }
  },
  "POST /registro/hogar/completar": {
    "requeridos": [
      "apellidos",
      "nombres",
      "versionPolitica"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "telefono": {
        "tipo": "string"
      },
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
      }
    }
  },
  "PATCH /yo": {
    "requeridos": [],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "telefono": {
        "tipo": "string",
        "nulo": true
      }
    }
  },
  "POST /yo/cerrar-sesiones": {
    "requeridos": [
      "alcance"
    ],
    "campos": {
      "alcance": {
        "tipo": "string",
        "opciones": [
          "global",
          "otras"
        ]
      }
    }
  },
  "POST /yo/consentimiento": {
    "requeridos": [
      "versionPolitica"
    ],
    "campos": {
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
      }
    }
  },
  "PATCH /yo/credenciales": {
    "requeridos": [],
    "campos": {
      "contrasena": {
        "tipo": "string",
        "minLargo": 8,
        "maxLargo": 72
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email"
      }
    }
  },
  "POST /yo/solicitud-supresion": {
    "requeridos": [],
    "campos": {
      "motivo": {
        "tipo": "string",
        "maxLargo": 1000
      }
    }
  }
} as const satisfies Record<string, ReglasCuerpo>;

export type OperacionConCuerpo = keyof typeof RESTRICCIONES;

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
  minElementos?: number;
  maxElementos?: number;
  opciones?: readonly (string | number | boolean)[];
  formato?: string;
  patron?: string;
  /** Solo en los objetos anidados. */
  requeridos?: readonly string[];
  campos?: Readonly<Record<string, ReglaCampo>>;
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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
  "POST /admin/ajustes": {
    "requeridos": [
      "idEmpresa",
      "montoCentavos",
      "motivo",
      "tipo"
    ],
    "campos": {
      "idEmpresa": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idReserva": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "montoCentavos": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 100000000
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "tipo": {
        "tipo": "string",
        "opciones": [
          "cargo",
          "abono"
        ]
      }
    }
  },
  "POST /admin/ajustes/{id}/anular": {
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
        "tipo": "string",
        "patron": "^[a-z0-9_]{2,40}$"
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
        "tipo": "object",
        "requeridos": [],
        "campos": {
          "alta": {
            "tipo": "number",
            "nulo": true,
            "maximo": 8760
          },
          "baja": {
            "tipo": "number",
            "nulo": true,
            "maximo": 8760
          },
          "media": {
            "tipo": "number",
            "nulo": true,
            "maximo": 8760
          }
        }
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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
        "nulo": true,
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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
  "POST /admin/empresas": {
    "requeridos": [
      "correoEmpresarial",
      "direccionFiscal",
      "idSectores",
      "motivo",
      "nombreComercial",
      "razonSocial",
      "responsable",
      "rnc",
      "telefonoContacto"
    ],
    "campos": {
      "correoEmpresarial": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
      },
      "descripcion": {
        "tipo": "string",
        "maxLargo": 2000
      },
      "direccionFiscal": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 300
      },
      "idSectores": {
        "tipo": "array",
        "minElementos": 1,
        "maxElementos": 50
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "nombreComercial": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 200
      },
      "razonSocial": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 200
      },
      "responsable": {
        "tipo": "object",
        "requeridos": [
          "apellidos",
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
          "correo": {
            "tipo": "string",
            "maxLargo": 254,
            "formato": "email",
            "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
          },
          "nombres": {
            "tipo": "string",
            "minLargo": 1,
            "maxLargo": 100
          },
          "telefono": {
            "tipo": "string",
            "patron": "^\\+?[0-9 ()-]{7,20}$"
          },
          "versionPolitica": {
            "tipo": "string",
            "minLargo": 1,
            "maxLargo": 50
          }
        }
      },
      "rnc": {
        "tipo": "string",
        "patron": "^(\\d{9}|\\d{11})$"
      },
      "telefonoContacto": {
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
      }
    }
  },
  "PATCH /admin/empresas/{id}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "banco": {
        "tipo": "string",
        "nulo": true,
        "minLargo": 2,
        "maxLargo": 100
      },
      "correoEmpresarial": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
      },
      "descripcion": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 2000
      },
      "direccionFiscal": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 300
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "nombreComercial": {
        "tipo": "string",
        "minLargo": 2,
        "maxLargo": 200
      },
      "numeroCuenta": {
        "tipo": "string",
        "nulo": true,
        "patron": "^[0-9-]{4,34}$"
      },
      "razonSocial": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 200
      },
      "rnc": {
        "tipo": "string",
        "patron": "^(\\d{9}|\\d{11})$"
      },
      "telefonoContacto": {
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
  "POST /admin/empresas/{id}/cupos": {
    "requeridos": [
      "capacidad",
      "fin",
      "inicio",
      "motivo"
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
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "PATCH /admin/empresas/{id}/cupos/{idCupo}": {
    "requeridos": [
      "motivo"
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
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "DELETE /admin/empresas/{id}/cupos/{idCupo}": {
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
  "POST /admin/empresas/{id}/personal": {
    "requeridos": [
      "apellidos",
      "categorias",
      "correo",
      "horarios",
      "idZona",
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
      "categorias": {
        "tipo": "array",
        "minElementos": 1,
        "maxElementos": 20
      },
      "correo": {
        "tipo": "string",
        "maxLargo": 254,
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
      },
      "horarios": {
        "tipo": "array",
        "maxElementos": 21
      },
      "idZona": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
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
  "POST /admin/empresas/{id}/responsables": {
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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
      "versionPolitica": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 50
      }
    }
  },
  "PUT /admin/empresas/{id}/servicios-adicionales/{idServicioAdicional}": {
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
      "precioCentavos": {
        "tipo": "integer",
        "minimo": 0,
        "maximo": 100000000
      }
    }
  },
  "DELETE /admin/empresas/{id}/servicios-adicionales/{idServicioAdicional}": {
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
  "PUT /admin/empresas/{id}/servicios/{idCategoria}": {
    "requeridos": [
      "motivo"
    ],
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
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "precioCentavos": {
        "tipo": "integer",
        "minimo": 0,
        "maximo": 100000000
      }
    }
  },
  "DELETE /admin/empresas/{id}/servicios/{idCategoria}": {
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
  "POST /admin/empresas/{id}/zonas": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "idSector": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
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
  "PATCH /admin/empresas/{id}/zonas/{idZona}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "idSector": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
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
  "DELETE /admin/empresas/{id}/zonas/{idZona}": {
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
  "POST /admin/incidencias": {
    "requeridos": [
      "descripcion",
      "idReserva",
      "motivo",
      "tipo"
    ],
    "campos": {
      "descripcion": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 1000
      },
      "idReserva": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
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
    "requeridos": [],
    "campos": {
      "idsEmpresa": {
        "tipo": "array",
        "minElementos": 1,
        "maxElementos": 100
      },
      "idsPago": {
        "tipo": "array",
        "minElementos": 1,
        "maxElementos": 100
      }
    }
  },
  "POST /admin/notificaciones": {
    "requeridos": [
      "destino",
      "mensaje",
      "motivo",
      "titulo"
    ],
    "campos": {
      "destino": {
        "tipo": "string",
        "opciones": [
          "usuario",
          "responsable",
          "personal",
          "empresa",
          "rol"
        ]
      },
      "idDestino": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "mensaje": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 500
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "rol": {
        "tipo": "string",
        "opciones": [
          "hogar",
          "responsable",
          "personal"
        ]
      },
      "titulo": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 80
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
  "PATCH /admin/personal/{id}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "categorias": {
        "tipo": "array",
        "minElementos": 1,
        "maxElementos": 20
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
        "tipo": "array",
        "maxElementos": 21
      },
      "idZona": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
      }
    }
  },
  "POST /admin/reembolsos/{id}/reintentar": {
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
  "POST /admin/resenas/{id}/moderar": {
    "requeridos": [
      "estado",
      "motivo"
    ],
    "campos": {
      "estado": {
        "tipo": "string",
        "opciones": [
          "visible",
          "oculta"
        ]
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/reservas": {
    "requeridos": [
      "adicionales",
      "idCategoria",
      "idCupo",
      "idDireccion",
      "idMetodoPago",
      "idTicket",
      "idUsuario",
      "motivo"
    ],
    "campos": {
      "adicionales": {
        "tipo": "array",
        "maxElementos": 20
      },
      "cantidadHabitaciones": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 50
      },
      "idCategoria": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idCupo": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idDireccion": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idMetodoPago": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idTicket": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idUsuario": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "notas": {
        "tipo": "string",
        "maxLargo": 1000
      }
    }
  },
  "PATCH /admin/reservas/{id}": {
    "requeridos": [
      "instrucciones",
      "motivo"
    ],
    "campos": {
      "instrucciones": {
        "tipo": "string",
        "nulo": true,
        "maxLargo": 1000
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/reservas/{id}/asignar": {
    "requeridos": [
      "idPersonal",
      "motivo"
    ],
    "campos": {
      "idPersonal": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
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
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/reservas/{id}/reasignar": {
    "requeridos": [
      "idPersonal",
      "motivo"
    ],
    "campos": {
      "idPersonal": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "POST /admin/reservas/{id}/reprogramar": {
    "requeridos": [
      "idCupo",
      "idTicket",
      "motivo"
    ],
    "campos": {
      "idCupo": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idTicket": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      }
    }
  },
  "PATCH /admin/responsables/{id}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "apellidos": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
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
        "nulo": true,
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
  "POST /admin/tickets": {
    "requeridos": [
      "asunto",
      "mensaje",
      "motivo",
      "prioridad",
      "tipo"
    ],
    "campos": {
      "asunto": {
        "tipo": "string",
        "minLargo": 3,
        "maxLargo": 150
      },
      "idReserva": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idResponsable": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idUsuario": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "mensaje": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 4000
      },
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "prioridad": {
        "tipo": "string",
        "opciones": [
          "alta",
          "media",
          "baja"
        ]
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
  "PATCH /admin/tickets/{id}": {
    "requeridos": [
      "motivo"
    ],
    "campos": {
      "motivo": {
        "tipo": "string",
        "minLargo": 5,
        "maxLargo": 500
      },
      "prioridad": {
        "tipo": "string",
        "opciones": [
          "alta",
          "media",
          "baja"
        ]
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
  "POST /admin/tickets/{id}/asignar": {
    "requeridos": [],
    "campos": {
      "idAdministrador": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
  "POST /admin/tickets/{id}/reabrir": {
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
        "nulo": true,
        "patron": "^[0-9-]{4,34}$"
      },
      "telefonoContacto": {
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "tipo": "array",
        "minElementos": 1,
        "maxElementos": 20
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
        "tipo": "array",
        "maxElementos": 21
      },
      "idZona": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "tipo": "string",
        "patron": "^[A-Za-z0-9_-]{8,200}$"
      },
      "ultimosDigitos": {
        "tipo": "string",
        "patron": "^\\d{4}$"
      },
      "vencimiento": {
        "tipo": "string",
        "patron": "^(0[1-9]|1[0-2])\\/\\d{2}$"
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
        "tipo": "array",
        "minElementos": 1,
        "maxElementos": 13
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
        "tipo": "array",
        "maxElementos": 20
      },
      "cantidadHabitaciones": {
        "tipo": "integer",
        "minimo": 1,
        "maximo": 50
      },
      "idCategoria": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idCupo": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idDireccion": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      },
      "idEmpresa": {
        "tipo": "string",
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "tipo": "array",
        "maxElementos": 4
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
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "formato": "uuid",
        "patron": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
      },
      "nombres": {
        "tipo": "string",
        "minLargo": 1,
        "maxLargo": 100
      },
      "telefono": {
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "tipo": "string",
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "nulo": true,
        "patron": "^\\+?[0-9 ()-]{7,20}$"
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
        "formato": "email",
        "patron": "^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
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

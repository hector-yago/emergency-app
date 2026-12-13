/**
 * Registro de fuentes oficiales. Cada ficha de la app enlaza a las fuentes que usa.
 * Nivel de verificación (honesto):
 *  - 'leida':   el texto o las infografías del documento se leyeron directamente.
 *  - 'resumen': solo se consultó un resumen de búsqueda; el documento no se pudo leer (p. ej. descarga bloqueada).
 *  - 'general': conocimiento general de primeros auxilios o botánica, SIN fuente oficial localizada.
 */
export type SourceLevel = 'leida' | 'resumen' | 'general';

export interface Source {
  org: string;
  title: string;
  url: string;
  /** Fecha de consulta (AAAA-MM-DD). */
  consulted: string;
  level: SourceLevel;
}

const C = '2026-11-06';

export const SOURCES = {
  // ---- Protección Civil ----
  pcAuto: {
    org: 'Protección Civil (DGPCE)', level: 'leida', consulted: C,
    title: 'Guía de información al ciudadano sobre Autoprotección (Cultura Preventiva, 2023)',
    url: 'https://www.proteccioncivil.es/documents/20121/1069714/07-Autoproteccion_accesible.pdf/4344b9ea-05ef-6415-0223-10ab4257effd',
  },
  pcSismico: {
    org: 'Protección Civil (DGPCE)', level: 'leida', consulted: C,
    title: 'Guía de información al ciudadano ante el riesgo sísmico (Cultura Preventiva)',
    url: 'https://www.proteccioncivil.es/documents/20121/0/01-Riesgos_Sismico_accesible.pdf/4a195b9a-680e-6232-c471-8520f79af96e',
  },
  pcQuimico: {
    org: 'Protección Civil (DGPCE)', level: 'leida', consulted: C,
    title: 'Guía ante emergencias en establecimientos industriales, riesgo químico y riesgo nuclear (Cultura Preventiva)',
    url: 'https://www.proteccioncivil.es/documents/20121/0/05-Riesgos%20Quimicos_accesible.pdf/86b70c01-48d7-7ffc-e332-d2431d1132fd',
  },
  pcInundaciones: {
    org: 'Protección Civil (DGPCE)', level: 'leida', consulted: C,
    title: 'Guía de información al ciudadano ante el riesgo de inundaciones (Cultura Preventiva, 2023)',
    url: 'https://www.proteccioncivil.es/documents/20121/0/08-Inundaciones_accesible.pdf/9b11b38f-447a-5eea-38bd-088def20096f',
  },
  pcColectiva: {
    org: 'Protección Civil y Cruz Roja Española', level: 'leida', consulted: C,
    title: 'Recomendaciones para situaciones de emergencia colectiva',
    url: 'https://www.proteccioncivil.es/documents/20121/92558/Recomendaciones-para-situaciones-de-emergencia-colectiva.pdf/5db920a1-63e3-44ad-6403-18d934a06795',
  },
  pcPlanFamiliar: {
    org: 'Protección Civil (DGPCE)', level: 'leida', consulted: C,
    title: 'Plan familiar de emergencias (kit básico de 72 horas, plano de la casa, practicar el plan)',
    url: 'https://ficheros.proteccioncivil.es/unidadesFormativas/Plan_Familiar_Emergencias_Creacion_propia_UnidadPsicologiaDGPCYE.pdf',
  },
  pcViento: {
    org: 'Protección Civil (DGPCE)', level: 'leida', consulted: C,
    title: 'Nota de alerta por temporal: consejos ante viento, nieve y lluvias intensas (16-01-2023)',
    url: 'https://www.proteccioncivil.es/-/protecci%C3%B3n-civil-y-emergencias-alerta-por-temporal-de-fuertes-vientos-en-tierra-y-mar-as%C3%AD-como-precipitaciones-de-lluvia-y-nieve',
  },
  esAlert: {
    org: 'Protección Civil (DGPCE)', level: 'leida', consulted: C,
    title: 'ES-Alert: sistema de avisos a la población (Public Warning System)',
    url: 'https://www.proteccioncivil.es/coordinacion/redes/ran/public-warning-system',
  },
  pcConfinamiento: {
    org: 'Protección Civil (DGPCE)', level: 'resumen', consulted: C,
    title: 'Plan Especial de Protección Civil ante Emergencias por Incendios Forestales (confinamiento como medida habitual)',
    url: 'https://ficheros.proteccioncivil.es/ComisionPermanenteCNPCII/incendiosForestales/PE_Incendios.pdf',
  },
  interiorAntiterrorista: {
    org: 'Ministerio del Interior', level: 'resumen', consulted: C,
    title: 'Recomendaciones de autoprotección para la ciudadanía ante atentados (Instrucción 6/2017). Interior bloquea la descarga automática: abrir en el navegador.',
    url: 'https://www.interior.gob.es/opencms/pdf/prensa/nivel-de-alerta-antiterrorista/descargas/Recomendaciones-Autoproteccion-Ciudadania.pdf',
  },
  // ---- Sanidad, AESAN, OMS/OPS ----
  sanidadCalor: {
    org: 'Ministerio de Sanidad', level: 'leida', consulted: C,
    title: 'Decálogo de recomendaciones frente al calor (nota de prensa, 19-07-2024)',
    url: 'https://www.sanidad.gob.es/gabinete/notasPrensa.do?id=6482',
  },
  planFrio: {
    org: 'Ministerio de Sanidad', level: 'leida', consulted: C,
    title: 'Plan Nacional de actuaciones preventivas por bajas temperaturas 2025-2026 (hipotermia, congelación, calefacción y CO)',
    url: 'https://www.sanidad.gob.es/areas/sanidadAmbiental/riesgosAmbientales/frioExtremo/publicaciones/docs/Plan_Frio_25-26.pdf',
  },
  sanidadCO: {
    org: 'Ministerio de Sanidad', level: 'resumen', consulted: C,
    title: 'Intoxicaciones en el hogar: monóxido de carbono (Información Terapéutica del SNS, 2005). Leídas las fuentes y circunstancias del CO; los síntomas, solo en resumen.',
    url: 'https://www.sanidad.gob.es/gl/biblioPublic/publicaciones/docs/vol29_4IntoxicacionesAgHogar.pdf',
  },
  sanidadInfecciones: {
    org: 'Ministerio de Sanidad', level: 'resumen', consulted: C,
    title: 'Recomendaciones de higiene de manos y etiqueta respiratoria; infecciones respiratorias agudas (2024). Documentos de COVID de 2020 desactualizados.',
    url: 'https://www.sanidad.gob.es/areas/alertasEmergenciasSanitarias/preparacionRespuesta/docs/20241212_IRAS_Recomendaciones.pdf',
  },
  aesanApagon: {
    org: 'AESAN', level: 'resumen', consulted: C,
    title: 'Alimentos refrigerados y congelados ante un corte de suministro eléctrico (noticia 2025). El cuerpo de la noticia no se pudo leer: la página es dinámica.',
    url: 'https://www.aesan.gob.es/AECOSAN/web/noticias_y_actualizaciones/noticias/2025/alimentos_refrigerados.htm',
  },
  opsAgua: {
    org: 'OPS/OMS', level: 'leida', consulted: C,
    title: 'Notas técnicas sobre agua, saneamiento e higiene en emergencias nº 10: tratamiento de emergencia del agua en el lugar de consumo',
    url: 'https://www.paho.org/sites/default/files/2019-12/Nota-tecnica-sobre-agua-saneamiento-higiene-10.pdf',
  },
  miteco: {
    org: 'MITECO (Ministerio para la Transición Ecológica)', level: 'leida', consulted: C,
    title: 'Gas natural: medidas de seguridad aconsejables',
    url: 'https://www.miteco.gob.es/en/energia/hidrocarburos-nuevos-combustibles/gas/gas/medidas-seguridad.html',
  },
  // ---- Primeros auxilios ----
  cruzRojaAtragantamiento: {
    org: 'Cruz Roja Española', level: 'leida', consulted: C,
    title: 'Qué hacer ante un atragantamiento (página de 29-12-2025; incluye RCP 30:2 y 100-120 compresiones/min)',
    url: 'https://www2.cruzroja.es/web/ahora/-/qu-c3-a9-hacer-ante-un-atragantamiento',
  },
  cruzRojaAuxilios: {
    org: 'Cruz Roja Española', level: 'resumen', consulted: C,
    title: 'Primeros auxilios: hemorragias y quemaduras (folletos para el hogar)',
    url: 'https://www2.cruzroja.es/documents/5640665/13637994/5.+1osAuxilios_Folleto+Castellano.pdf/deeee605-1a5c-c446-9d36-d9d14fc11615',
  },
  cruzRojaPLS: {
    org: 'Cruz Roja Española', level: 'resumen', consulted: C,
    title: 'Posición lateral de seguridad, fracturas y esguinces',
    url: 'https://www2.cruzroja.es/web/ahora/-/que-es-la-posicion-lateral-de-seguridad-y-cuando-se-utiliza',
  },
  // ---- Setas y plantas ----
  intcfSetas: {
    org: 'Instituto Nacional de Toxicología y Ciencias Forenses', level: 'leida', consulted: C,
    title: 'Prevención de intoxicaciones por setas',
    url: 'https://www.mjusticia.gob.es/va/institucional/organismos/instituto-nacional/servicios/servicio-informacion/prevencion-intoxicaciones/setas1',
  },
  clmSetas: {
    org: 'Junta de Comunidades de Castilla-La Mancha', level: 'resumen', consulted: C,
    title: 'Aprovechamiento de setas: buenas prácticas y límite de 5 kg por persona y día',
    url: 'https://www.castillalamancha.es/actualidad/notasdeprensa/el-gobierno-regional-recuerda-las-buenas-pr%C3%A1cticas-en-el-aprovechamiento-de-las-setas-y-el-l%C3%ADmite-de',
  },
  sepeapPlantas: {
    org: 'SEPEAP (pediatría extrahospitalaria)', level: 'resumen', consulted: C,
    title: 'Sustancias vegetales como reto toxicológico',
    url: 'https://sepeap.org/sustancias-vegetales-como-reto-toxicologico/',
  },
  // ---- Territorio ----
  pcPenGua: {
    org: 'Consejo de Seguridad Nuclear', level: 'resumen', consulted: C,
    title: 'PENGUA: Plan de Emergencia Nuclear Exterior a la central de Trillo (Guadalajara)',
    url: 'https://www.csn.es/documents/10182/996765/PENGUA%20-%20Plan%20de%20Emergencia%20Nuclear%20Exterior%20a%20las%20Centrales%20Nucleares%20de%20Jos%C3%A9%20Cabrera%20y%20Trillo%20(Guadalajara)',
  },
  pricam: {
    org: 'Junta de Comunidades de Castilla-La Mancha (112 CLM)', level: 'leida', consulted: C,
    title: 'Municipios de la provincia de Guadalajara con riesgo por inundaciones (SNCZI: ARPSI, zona inundable a 50 años)',
    url: 'https://112.castillalamancha.es/proteccion-civil/riesgos/mapa-de-inundaciones/municipios-de-la-provincia-de-guadalajara-con-riesgo-por-inundaciones',
  },
  aemetAvisos: {
    org: 'AEMET', level: 'resumen', consulted: C,
    title: 'Avisos meteorológicos: niveles amarillo, naranja y rojo',
    url: 'https://www.aemet.es/en/eltiempo/prediccion/avisos/ayuda',
  },
  // ---- Ciberseguridad ----
  incibe017: {
    org: 'INCIBE', level: 'leida', consulted: C,
    title: 'Tu Ayuda en Ciberseguridad (017): servicio nacional, gratuito y confidencial, de 8:00 a 23:00',
    url: 'https://www.incibe.es/ciudadania/atencion-telefonica',
  },
  incibeGuia: {
    org: 'INCIBE (Oficina de Seguridad del Internauta)', level: 'leida', consulted: C,
    title: 'Guía de ciberataques: todo lo que debes saber a nivel usuario',
    url: 'https://www.incibe.es/sites/default/files/docs/guia-ciberataques/osi-guia-ciberataques.pdf',
  },
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;

export const LEVEL_LABEL: Record<SourceLevel, string> = {
  leida: 'Leída en la fuente oficial',
  resumen: 'Consultada en resumen (releer)',
  general: 'Sin fuente oficial localizada',
};

export const sourcesOf = (ids: readonly SourceId[]): Source[] => ids.map((i) => SOURCES[i]);

/** Nivel más débil de un conjunto de fuentes; 'general' si no hay ninguna. */
export function weakestLevel(ids: readonly SourceId[] | undefined): SourceLevel {
  if (!ids?.length) return 'general';
  const order: SourceLevel[] = ['general', 'resumen', 'leida'];
  return ids.map((i) => SOURCES[i].level).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
}

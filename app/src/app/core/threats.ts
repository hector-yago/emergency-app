/**
 * Catálogo de amenazas. Contenido orientativo basado en recomendaciones generales de protección civil,
 * PENDIENTE DE VERIFICAR con las fuentes oficiales indicadas antes de darlo por definitivo.
 */
import { SourceId } from './sources';

export type ThreatGroup = 'servicios' | 'clima' | 'casa' | 'industria' | 'salud' | 'seguridad';

export const THREAT_GROUPS: { id: ThreatGroup; label: string }[] = [
  { id: 'servicios', label: 'Servicios y suministros' },
  { id: 'clima', label: 'Clima y naturaleza' },
  { id: 'casa', label: 'Casa y edificio' },
  { id: 'industria', label: 'Industria y riesgo químico o nuclear' },
  { id: 'salud', label: 'Salud' },
  { id: 'seguridad', label: 'Seguridad y evacuación' },
];

export interface Threat {
  id: string;
  icon: string;
  name: string;
  group: ThreatGroup;
  summary: string;
  /** Qué hacer respecto a salir de casa. */
  leave: string;
  /** Organismo cuya guía debe contrastarse. */
  source: string;
  /** Fuentes oficiales detalladas (con enlace y nivel de verificación). */
  refs?: SourceId[];
  /** Qué pasos no tienen respaldo oficial leído (práctica general o resumen). */
  unsourced?: string;
  /** Fase → pasos. El orden de las claves es el orden de las fases. */
  phases: Record<string, string[]>;
  /** Si se aplica la advertencia de escaleras/ascensor (4º piso). */
  stairs?: boolean;
}

const bdd = (antes: string[], durante: string[], despues: string[]): Record<string, string[]> => ({
  Antes: antes, Durante: durante, Después: despues,
});

export const THREATS: Threat[] = [
  {
    "id": "apagon",
    "icon": "zap",
    "name": "Apagón",
    "group": "servicios",
    "stairs": true,
    "summary": "Corte de electricidad generalizado, con o sin fallo de comunicaciones.",
    "leave": "Quédate en casa salvo que las autoridades indiquen lo contrario o tu vivienda no sea segura. Si hay que salir, coge la mochila ligera, avisa a la familia y ve al punto de encuentro acordado.",
    "source": "Protección Civil / AESAN",
    "unsourced": "Llenar recipientes de agua, el modo ahorro del móvil, avisar a la familia, ayudar a los vecinos, racionar y los desplazamientos son práctica general. Los tiempos de nevera y congelador (AESAN) solo se vieron en un resumen: la página no se pudo leer.",
    "refs": [
      "aesanApagon",
      "pcColectiva",
      "pcPlanFamiliar"
    ],
    "phases": {
      "Ahora": [
        "Mantén la calma: quedarse en casa es lo recomendado, salvo que las autoridades indiquen otra cosa.",
        "Comprueba si es solo tu edificio (mira por la ventana, pregunta a un vecino).",
        "Usa la radio a pilas para la información oficial; no gastes batería del móvil.",
        "Evita las llamadas innecesarias: el uso masivo del teléfono bloquea las líneas y dificulta la gestión de la emergencia.",
        "Deja una luz encendida para saber cuándo vuelve la corriente y desconecta los aparatos sensibles.",
        "No abras la nevera ni el congelador sin necesidad: los tiempos de conservación suponen que no se abren."
      ],
      "Primeras 4 h": [
        "Localiza linternas y radio; evita las velas (riesgo de incendio).",
        "Llena botellas y recipientes de agua mientras haya presión.",
        "Activa el modo ahorro del móvil y baja el brillo.",
        "Avisa a tu familia con un mensaje corto: «estamos bien».",
        "Nevera cerrada: con cortes de menos de 4 horas mantiene los alimentos por debajo de 5 °C y no hace falta tirar nada.",
        "Pasadas 4 horas, tira los perecederos: carne, pollo, pescado, huevos, leche, queso fresco y sobras. Las frutas y verduras enteras suelen aguantar; las cortadas o las ensaladas preparadas, no."
      ],
      "Primer día": [
        "Congelador cerrado: mantiene la congelación al menos entre 24 y 48 horas.",
        "Si un alimento aún tiene cristales de hielo y no ha superado 5 °C, puede consumirse en el día. Si ya se ha descongelado del todo, o hay dudas, tíralo.",
        "Nunca pruebes un alimento ni te fíes de su olor o aspecto para saber si es seguro. Bebidas, conservas y chocolate no necesitan frío.",
        "Revisa medicación y productos de apoyo (pilas del audífono, oxígeno…).",
        "Si cocinas con gas, ventila siempre: riesgo de monóxido de carbono.",
        "Ayuda a vecinos mayores o dependientes."
      ],
      "Día 3 o más": [
        "Racionaliza agua y comida; prioriza a las personas más vulnerables.",
        "Revisa el plan familiar: punto de encuentro y quién se mueve si hace falta.",
        "Si hay un aviso de evacuación, coge la mochila ligera y sigue la ruta oficial.",
        "Valora ir a casa de un familiar en la ciudad si tu vivienda deja de ser habitable."
      ]
    }
  },
  {
    "id": "agua",
    "icon": "droplet",
    "name": "Corte de agua",
    "group": "servicios",
    "summary": "Sin suministro de agua, o aviso de que el agua no es potable.",
    "leave": "No hace falta salir de casa. Sal solo si te lo indican las autoridades o si te falta agua para beber y no hay reparto.",
    "source": "OPS/OMS / Ministerio de Sanidad",
    "refs": [
      "opsAgua"
    ],
    "unsourced": "La reserva por persona y día, usar agua de baja calidad con un cubo en la cisterna, el gel hidroalcohólico y las acciones al volver el agua son práctica general.",
    "phases": {
      "Antes": [
        "Guarda una reserva de agua potable: unos 3,5 L por persona y día (1,5 L para beber).",
        "Sabe dónde está la llave de paso de tu vivienda.",
        "Ten recipientes limpios, de boca ancha y con tapa que cierre bien: son fáciles de limpiar.",
        "Ten gel hidroalcohólico, toallitas y bolsas para residuos."
      ],
      "Durante": [
        "Almacena el agua en recipientes limpios y cubiertos, en un lugar fresco y oscuro.",
        "Para desinfectarla, hiérvela: lleva el agua a ebullición y mantenla 1 minuto a nivel del mar y 3 minutos a gran altura. Ante la duda, 3 minutos.",
        "Si usas cloro (lejía, polvo o tabletas), sigue siempre las instrucciones del fabricante: las cantidades dependen de la presentación y la concentración. Algunos parásitos resisten al cloro.",
        "Si el agua está turbia, fíltrala o déjala reposar antes de desinfectarla.",
        "Lávate con agua y jabón las manos y los utensilios antes de manipular el agua potable: tratar el agua no sirve si luego se contamina.",
        "Usa primero el agua para beber y cocinar; para la cisterna, agua de baja calidad con un cubo."
      ],
      "Después": [
        "Al volver el agua, deja correr los grifos hasta que salga clara.",
        "Vacía y repón la reserva almacenada; lava los recipientes.",
        "Si las autoridades dan un aviso sanitario, espera a que confirmen que es potable."
      ]
    }
  },
  {
    "id": "comunicaciones",
    "icon": "phoneoff",
    "name": "Sin móvil ni internet",
    "group": "servicios",
    "summary": "Caída de la telefonía, de internet o de ambas.",
    "leave": "No hace falta salir. Si necesitas ayuda y no hay cobertura, acude a un punto de encuentro acordado o a la autoridad más cercana.",
    "source": "Protección Civil",
    "unsourced": "El plan sin cobertura, la radio, el mapa en papel, el efectivo y el ahorro de batería son práctica general.",
    "refs": [
      "pcColectiva"
    ],
    "phases": {
      "Antes": [
        "Acordad un plan sin cobertura: punto de encuentro y hora de contacto.",
        "Ten radio a pilas, números importantes anotados en papel y un mapa de papel de la ciudad.",
        "Guarda efectivo en billetes pequeños: los pagos con tarjeta o móvil pueden fallar."
      ],
      "Durante": [
        "El uso simultáneo y masivo del teléfono bloquea las líneas: llama solo si es necesario y usa mensajes cortos (SMS).",
        "Mantente atento a la información oficial por la radio.",
        "No propagues rumores ni informaciones exageradas o incompletas: pueden confundir y alarmar a otros afectados.",
        "Ahorra batería: modo ahorro, brillo bajo y cierra aplicaciones.",
        "En una emergencia vital intenta llamar al 112."
      ],
      "Después": [
        "Cuando vuelva la señal, avisa a la familia de que estás bien.",
        "Atiende sobre todo a la información que proviene de fuentes oficiales y fiables."
      ]
    }
  },
  {
    "id": "ciberataque",
    "icon": "monitor",
    "name": "Ciberataque o pagos caídos",
    "group": "servicios",
    "summary": "Fallos en bancos, servicios públicos o internet por un ataque informático.",
    "leave": "No hace falta salir. Mantén el efectivo a mano y sigue las instrucciones de las autoridades.",
    "source": "INCIBE",
    "refs": [
      "incibeGuia",
      "incibe017"
    ],
    "unsourced": "El efectivo, las copias de documentos en papel, evitar pagos con tarjeta, contactar con tu banco y denunciar el fraude son práctica general o proceden de un resumen.",
    "phases": {
      "Antes": [
        "No reutilices la misma contraseña en varios servicios ni uses contraseñas débiles o datos personales como contraseña; usa un gestor de contraseñas y activa la verificación en dos pasos donde sea posible.",
        "No guardes contraseñas en webs o en el navegador.",
        "Mantén actualizados el sistema y las herramientas de protección (antivirus).",
        "Haz copias de seguridad periódicas de tus fotos y archivos importantes fuera del móvil.",
        "Ten efectivo en billetes pequeños y copias en papel de documentos importantes."
      ],
      "Durante": [
        "Comprueba la información en canales oficiales; desconfía de enlaces y mensajes que pidan datos o pagos (phishing, vishing y smishing).",
        "No instales aplicaciones ni «parches» que no vengan de la fuente oficial.",
        "Evita compras innecesarias con tarjeta mientras los pagos sean inestables.",
        "INCIBE atiende dudas de ciberseguridad en el 017 (gratuito y confidencial, de 8:00 a 23:00 todos los días; también por WhatsApp 900 116 117 y Telegram @INCIBE017)."
      ],
      "Después": [
        "Cambia las contraseñas de los servicios afectados desde un equipo seguro y revisa los movimientos de tus cuentas.",
        "Si tu información bancaria puede estar comprometida, contacta cuanto antes con tu banco. Si has sido víctima de un fraude, denúncialo a la policía."
      ]
    }
  },
  {
    id: 'desabastecimiento', icon: 'cart', name: 'Desabastecimiento', group: 'servicios',
    summary: 'Faltan alimentos, medicinas o combustible en tiendas y gasolineras.',
    leave: 'Quédate en casa y consume tu reserva. Sal solo para compras esenciales y siguiendo las indicaciones oficiales.',
    source: 'Ministerio de Agricultura / Protección Civil',
    phases: bdd(
      [
        'Mantén una despensa de 2 semanas que vayas renovando (consume lo más antiguo primero).',
        'No acapares en exceso: compra lo necesario para no dejar sin producto a los demás.',
        'Mantén el depósito del coche al menos a la mitad.',
        'Ten medicación habitual para al menos 2 semanas (consulta con tu médico).',
      ],
      [
        'Racionaliza: prioriza a niños, mayores y personas enfermas.',
        'Compra solo lo esencial y en horarios tranquilos; no hagas compras de pánico.',
        'Comparte con vecinos si te sobra y organiza compras comunes.',
      ],
      [
        'Repón la despensa poco a poco, sin acaparar.',
        'Revisa fechas de caducidad y renueva tu kit.',
      ],
    ),
  },
  {
    "id": "inundacion",
    "icon": "waves",
    "name": "Inundación o DANA",
    "group": "clima",
    "stairs": true,
    "summary": "Lluvias intensas, crecida de ríos (como el Henares) o inundación de calles y garajes.",
    "leave": "Aléjate de ríos, arroyos y zonas bajas y dirígete a las zonas más elevadas. Evacúa si te lo ordenan; si se inunda tu vivienda, sal de sótanos y plantas bajas lo antes posible.",
    "source": "Protección Civil / 112 CLM",
    "refs": [
      "pcInundaciones",
      "pricam",
      "pcColectiva"
    ],
    "unsourced": "Subir a una planta alta, no usar el ascensor, fotografiar los daños y avisar a la aseguradora y al Consorcio de Compensación de Seguros son práctica general.",
    "phases": {
      "Antes": [
        "Mantente informado por las predicciones meteorológicas, la radio y otros medios. Consulta los avisos de AEMET y ES-Alert.",
        "Infórmate de si el lugar donde vives o trabajas es zona de riesgo o está en un cauce seco por el que pueda bajar una riada, y conoce las vías de evacuación y los puntos de reunión.",
        "En Guadalajara, el listado de la Junta recoge a Guadalajara capital, Azuqueca de Henares, Cabanillas del Campo y Alovera con área de riesgo potencial significativo de inundación y zona inundable con periodo de retorno de 50 años. Consulta la ficha de tu municipio.",
        "Revisa el estado del tejado, la canalización y los desagües, limpia canaletas y retira ramas que puedan caer sobre la vivienda. Sella posibles filtraciones con materiales impermeables.",
        "Retira del exterior los objetos que puedan ser arrastrados por el agua. No aparques en cauces secos ni en la orilla de ríos.",
        "Coloca documentos importantes, objetos de valor, animales domésticos, alimentos y agua potable en puntos elevados; los productos tóxicos, fuera del alcance del agua."
      ],
      "Durante": [
        "Sintoniza emisoras de radio o canales oficiales con parte meteorológico.",
        "Localiza los puntos más altos de la zona y dirígete a ellos. Aléjate de ríos, arroyos y zonas bajas.",
        "No atravieses tramos inundados ni a pie ni en vehículo: la fuerza del agua puede arrastrarte a ti y a tu coche. Si debes viajar, usa preferentemente autopistas y autovías.",
        "Si se inunda tu vivienda, sal de sótanos y plantas bajas lo antes posible, desconecta la energía eléctrica y utiliza linterna si es posible.",
        "Abandona el vehículo si se atasca, si el nivel del agua supera los ejes de las ruedas o te llega a la rodilla, o si el agua empieza a subir. Si el agua no te deja abrir las puertas, sal por las ventanillas."
      ],
      "Después": [
        "No toques ni pises cables eléctricos caídos.",
        "No tomes alimentos ni comida que haya sido mojada por el agua de la inundación.",
        "No muevas a los heridos: es mejor avisar a personas especializadas (112).",
        "No bebas agua que no sea potable: antes de beberla hay que hervirla o filtrarla.",
        "Limpia con guantes y mascarilla; fotografía los daños y avisa a tu aseguradora y al Consorcio de Compensación de Seguros."
      ]
    }
  },
  {
    "id": "calor",
    "icon": "thermometer",
    "name": "Ola de calor",
    "group": "clima",
    "summary": "Temperaturas extremas durante varios días, con riesgo para mayores, niños y enfermos.",
    "leave": "Quédate en un lugar fresco. Sal solo si tu vivienda es insoportable (busca un espacio climatizado público o de familiares) o hay síntomas graves: llama al 112.",
    "source": "Ministerio de Sanidad / AEMET",
    "unsourced": "Los pasos de «Antes» (persianas, vigilar a vecinos) y «Después» son práctica general.",
    "refs": [
      "sanidadCalor"
    ],
    "phases": {
      "Antes": [
        "Consulta los avisos de AEMET; baja las persianas de día y ventila por la noche.",
        "Ten agua suficiente; guarda los medicamentos en un lugar fresco: el calor puede alterar su composición y efectos.",
        "Anota a quién debes vigilar: bebés, menores, embarazadas, mayores, personas enfermas y vecinos que viven solos."
      ],
      "Durante": [
        "Bebe agua o líquidos con frecuencia, aunque no tengas sed.",
        "Evita bebidas con cafeína, alcohol o muy azucaradas: favorecen la deshidratación.",
        "Permanece el mayor tiempo posible en lugares frescos, a la sombra o climatizados, y refréscate cada vez que lo necesites.",
        "Reduce la actividad física y evita el deporte al aire libre en las horas centrales del día.",
        "Usa ropa ligera, holgada y que deje transpirar. Haz comidas ligeras que repongan las sales: ensaladas, frutas, verduras o zumos.",
        "Nunca dejes a una persona en un vehículo estacionado y cerrado.",
        "Si los síntomas relacionados con el calor se prolongan más de una hora, consulta a un profesional sanitario. Con confusión, convulsiones o pérdida de conocimiento, llama al 112."
      ],
      "Después": [
        "Sigue hidratándote y descansa para recuperarte.",
        "Comprueba cómo están tus vecinos mayores y las personas vulnerables."
      ]
    }
  },
  {
    "id": "frio",
    "icon": "snowflake",
    "name": "Nevada o frío extremo",
    "group": "clima",
    "stairs": true,
    "summary": "Nevada, hielo o temperaturas muy bajas; posible corte de suministros y carreteras.",
    "leave": "Quédate en casa. Viaja por carretera solo si es imprescindible y con el vehículo preparado; si quedas atrapado, no intentes resolverlo solo.",
    "source": "Ministerio de Sanidad / Protección Civil",
    "refs": [
      "planFrio",
      "pcViento"
    ],
    "unsourced": "Despejar accesos, proteger tuberías contra la helada y tener comida y medicación en casa son práctica general.",
    "phases": {
      "Antes": [
        "Mantente informado de las previsiones meteorológicas antes de salir de casa y consulta el estado de las carreteras.",
        "Si has de viajar por carretera: revisa neumáticos, anticongelante y frenos, llena el depósito y lleva neumáticos de invierno o cadenas.",
        "Lleva ropa de abrigo y un móvil con batería de repuesto o cargador de coche.",
        "Ten comida, agua, medicación y mantas en casa; protege las tuberías exteriores contra la helada.",
        "Se recomienda la vacunación contra la gripe en mayores de 65 años y personas con enfermedades crónicas."
      ],
      "Durante": [
        "Varias capas de ropa fina protegen más que una sola gruesa.",
        "Si usas braseros o chimenea, ventila la estancia al menos dos veces al día durante 15 minutos cada vez, y apaga las estufas eléctricas y de gas por la noche: riesgo de monóxido de carbono.",
        "Extrema la precaución con el hielo en las calles: la mayoría de las lesiones por frío son caídas. Usa calzado antideslizante. En el exterior, respira por la nariz.",
        "Bebe líquidos aunque no tengas sed, sobre todo agua y bebidas calientes, y evita el alcohol, que disminuye la sensación de frío.",
        "Hipotermia en adultos: temblores, agotamiento, dificultad para hablar, torpeza en las manos, somnolencia, confusión. En niños: falta de energía y piel roja, brillante y fría.",
        "Congelación: adormecimiento, piel blanca o amarillenta, entumecida y firme. Evita caminar si tienes pies o dedos congelados, mete la zona en agua tibia (no caliente) o caliéntala con el calor del cuerpo; la zona lesionada puede quemarse sin que lo notes.",
        "Si quedas atrapado en el coche por la nieve, permanece en él con la calefacción puesta, ventilando de vez en cuando y comprobando que el tubo de escape no esté obstruido. No intentes resolverlo solo: informa y espera asistencia."
      ],
      "Después": [
        "Sal con cuidado: riesgo de resbalones; retira la nieve de accesos poco a poco.",
        "Cuidado con ramas, cornisas y cables caídos.",
        "Si una tubería se ha helado, no uses llama directa; cierra la llave de paso si se rompe."
      ]
    }
  },
  {
    "id": "tormenta",
    "icon": "cloudlightning",
    "name": "Tormenta, granizo o viento",
    "group": "clima",
    "summary": "Tormentas fuertes, granizo, rachas de viento o temporal.",
    "leave": "Quédate en un lugar cerrado y resguardado. No salgas hasta que pase el aviso.",
    "source": "Protección Civil / AEMET",
    "refs": [
      "pcViento",
      "aemetAvisos"
    ],
    "unsourced": "Las pautas sobre rayos, desconectar aparatos, cargar el móvil y revisar daños proceden de un resumen o son práctica general.",
    "phases": {
      "Antes": [
        "Consulta los avisos de AEMET: amarillo, estate atento; naranja, prepárate; rojo, peligro extraordinario: no viajes salvo que sea estrictamente necesario.",
        "Asegura puertas, ventanas y objetos que puedan caer a la vía pública.",
        "Evita aparcar en zonas inundables, donde el vehículo puede dañarse o ser arrastrado. Carga el móvil."
      ],
      "Durante": [
        "Permanece en un lugar cerrado. Aléjate de cornisas, árboles, muros, edificios en construcción y grúas. No subas a andamios sin protección.",
        "En una tormenta con rayos, en el campo evita los lugares elevados, no te refugies bajo los árboles y aléjate de alambradas y objetos metálicos. Un vehículo cerrado puede ser un buen refugio.",
        "No cruces tramos inundados, ni a pie ni en vehículo, y dirígete a los puntos más altos de la zona.",
        "Si conduces: reduce la velocidad, no te detengas donde pueda correr mucha agua y extrema la precaución en las salidas de túneles, adelantamientos y cruces con vehículos pesados.",
        "Mantente informado: estos fenómenos son difíciles de predecir."
      ],
      "Después": [
        "No toques cables caídos ni objetos en contacto con ellos; avisa al 112.",
        "Revisa daños con precaución: ramas, tejas, cristales rotos."
      ]
    }
  },
  {
    "id": "incendio_forestal",
    "icon": "trees",
    "name": "Incendio forestal",
    "group": "clima",
    "summary": "Fuego en monte o zona rural cercana, con humo y riesgo para viviendas.",
    "leave": "El confinamiento es la medida habitual: si no hay orden de evacuación, es recomendable no abandonar la casa. Si las autoridades te ordenan evacuar, hazlo por la ruta indicada, sin acercarte al fuego.",
    "source": "Protección Civil",
    "unsourced": "La preparación previa (rutas, documentos) y los pasos de «Después» son práctica general.",
    "refs": [
      "pcAuto",
      "pcQuimico",
      "pcConfinamiento"
    ],
    "phases": {
      "Antes": [
        "Infórmate del riesgo en tu zona y de las rutas de evacuación; ten la mochila lista.",
        "Si tienes chalet o parcela: retira de los alrededores de la casa los objetos que puedan quemarse (por ejemplo, muebles de jardín).",
        "Ten mangueras a mano para mojar el tejado y los alrededores.",
        "Deja los documentos y objetos de valor juntos y accesibles para poder evacuar con rapidez."
      ],
      "Durante": [
        "Avisa urgentemente al 112.",
        "A no ser que exista orden de evacuación por parte de las autoridades, es recomendable no abandonar la casa.",
        "Entra en el interior de la casa y cierra todas las puertas, ventanas y persianas, para evitar corrientes de aire y la entrada de brasas y humo.",
        "Desconecta todos los suministros: gas butano, gas natural, gasoil y electricidad.",
        "Tapona las rendijas del exterior con paños mojados con agua.",
        "Usa las mangueras para mojar el tejado y los alrededores, pero no arrojes agua donde pueda haber cables eléctricos.",
        "Guarda el coche en el garaje, cierra las ventanillas y las puertas del garaje y desconecta las puertas automáticas.",
        "En caso de recibir orden de evacuación, atiende a lo dispuesto por la autoridad."
      ],
      "En el monte": [
        "Avisa urgentemente al 112.",
        "Si el fuego es muy pequeño e incipiente, trata de apagarlo priorizando siempre tu seguridad.",
        "Si el fuego tiene más entidad, aléjate en dirección opuesta al humo y respira a través de un trapo mojado.",
        "No busques refugio en zonas profundas y huye siempre cuesta abajo.",
        "No intentes cruzar las llamas: puedes quedar atrapado. Si no hay más salida, cruza por donde el frente sea más débil.",
        "Si el fuego te alcanza, sitúate en la zona ya quemada, siempre a espaldas del viento dominante.",
        "Si se te prende la ropa, no corras: échate a rodar sobre el suelo; si tienes una manta, cúbrete con ella."
      ],
      "Después": [
        "No vuelvas hasta que lo autoricen: pueden quedar brasas y árboles inestables.",
        "Ventila cuando indiquen que el aire es seguro; revisa tejado y exteriores."
      ]
    }
  },
  {
    "id": "terremoto",
    "icon": "globe",
    "name": "Terremoto",
    "group": "clima",
    "stairs": true,
    "summary": "Sacudida del suelo; en la zona el riesgo es bajo pero conviene conocer la respuesta.",
    "leave": "Tras la sacudida, ve a un área abierta y aléjate de los edificios dañados. Sal por las escaleras, nunca en ascensor, y no permanezcas bajo las fachadas.",
    "source": "Protección Civil",
    "unsourced": "Revisar el gas tras el temblor y localizar lugares seguros en cada habitación son práctica general.",
    "refs": [
      "pcSismico",
      "pcAuto"
    ],
    "phases": {
      "Antes": [
        "Revisa y refuerza las partes de tu vivienda que puedan desprenderse y avisa cuanto antes de posibles daños estructurales.",
        "Comprueba los anclajes a la pared de estanterías, cuadros y lámparas.",
        "Guarda siempre los productos tóxicos e inflamables en lugares adecuados.",
        "Localiza un lugar seguro en cada habitación y ten el kit accesible; sabe cortar luz, gas y agua."
      ],
      "Durante": [
        "Dentro de un edificio, busca refugio debajo de los dinteles de las puertas o de algún mueble sólido, como mesas o escritorios, o bien junto a un pilar o pared maestra.",
        "Mantente alejado de ventanas, cristaleras, vitrinas, tabiques y objetos que puedan caerse.",
        "No utilices el ascensor.",
        "Usa linternas para el alumbrado y evita velas, cerillas o cualquier tipo de llama durante o inmediatamente después del temblor: pueden provocar una explosión o un incendio.",
        "Si estás fuera, dirígete a un área abierta y aléjate de los edificios dañados: el mayor peligro es la caída de escombros, revestimientos y cristales en la vertical de las fachadas.",
        "Si vas en coche, permanece en el interior y aléjate de puentes, postes eléctricos, edificios dañados o zonas de desprendimientos."
      ],
      "Después": [
        "No remuevas escombros. Comprueba si hay heridos y préstales ayuda si puedes, pero no los muevas salvo que sea imprescindible.",
        "Sigue las indicaciones de los servicios de emergencia y no difundas bulos ni rumores.",
        "Dirígete a un lugar aislado y protegido de posteriores derrumbamientos.",
        "Si huele a gas: no enciendas luces ni llamas, ventila, sal y llama al 112 desde fuera."
      ]
    }
  },
  {
    "id": "volcan",
    "icon": "mountain",
    "name": "Volcán o ceniza",
    "group": "clima",
    "summary": "Erupción volcánica o caída de ceniza (relevante si viajas o vives en zona volcánica).",
    "leave": "Sigue estrictamente las órdenes de evacuación y las rutas oficiales; no te acerques al volcán.",
    "source": "Protección Civil",
    "unsourced": "La preparación previa y retirar la ceniza de los tejados son práctica general.",
    "refs": [
      "pcAuto"
    ],
    "phases": {
      "Antes": [
        "Infórmate del nivel de alerta y de los planes de evacuación de la zona.",
        "Ten radio a pilas, linterna, mascarillas y gafas protectoras como las de esquí.",
        "Prepara la mochila y mantén el vehículo con depósito suficiente."
      ],
      "Durante": [
        "Aunque la erupción se desarrolle con tranquilidad, no te acerques al volcán.",
        "Mantente atento a las instrucciones de las autoridades a través de la radio y no utilices el teléfono móvil salvo necesidad.",
        "Si te sorprende una nube de gases, protégete con una tela húmeda en la boca.",
        "Si estás en zonas cercanas al volcán, protégete la cabeza con un casco duro (moto, construcción, jinete…).",
        "En zonas más alejadas, protégete de las cenizas o la lluvia: gafas protectoras como las de esquí y mascarilla. No uses gafas de sol."
      ],
      "Después": [
        "Retira la ceniza de los tejados con cuidado: pesa mucho; humedécela antes para que no levante polvo.",
        "No vuelvas a zonas evacuadas hasta que lo autoricen."
      ]
    }
  },
  {
    "id": "incendio_vivienda",
    "icon": "flame",
    "name": "Incendio en casa o edificio",
    "group": "casa",
    "stairs": true,
    "summary": "Fuego o humo dentro de tu vivienda o del edificio.",
    "leave": "Si puedes salir, hazlo sin detenerte a recoger objetos, por las escaleras y nunca en ascensor, y llama al 112.",
    "source": "Protección Civil",
    "unsourced": "Practicar el plan con la familia, la revisión médica y avisar a la aseguradora son práctica general.",
    "refs": [
      "pcQuimico",
      "pcAuto"
    ],
    "phases": {
      "Antes": [
        "Ten preparado un plan de salida de tu domicilio en caso de incendio y acuerda un punto de encuentro en el exterior.",
        "Ten a mano un extintor y no conectes aparatos eléctricos que se hayan mojado sin asegurarte de que están secos.",
        "Evita las corrientes de aire que puedan apagar aparatos que funcionan con gas.",
        "Practica el plan con la familia, incluidas las personas con movilidad reducida."
      ],
      "Durante": [
        "Mantén la calma y llama al 112 tan pronto como sea posible.",
        "Si puedes salir, cierra puertas y ventanas y no te detengas a recoger objetos personales.",
        "Si hay humo denso, gatea y respira a través de un pañuelo húmedo si es posible.",
        "Si no hay fuego o humo denso, baja por las escaleras y nunca utilices los ascensores.",
        "Si no puedes salir, protégete del fuego cerrando todas las puertas y poniendo ropa mojada en las rendijas.",
        "Asómate al balcón o a la ventana para hacerte visible.",
        "Presta ayuda durante la evacuación a las personas más vulnerables.",
        "Si se te prende la ropa, no corras: échate al suelo y rueda."
      ],
      "Después": [
        "No vuelvas a entrar hasta que los bomberos lo autoricen.",
        "Aunque te encuentres bien, acude a revisión médica si has respirado humo.",
        "Avisa a tu aseguradora y consulta la seguridad de la estructura antes de regresar."
      ]
    }
  },
  {
    "id": "gas",
    "icon": "shield",
    "name": "Fuga de gas o explosión",
    "group": "casa",
    "stairs": true,
    "summary": "Olor a gas o sospecha de fuga en la vivienda o el edificio.",
    "leave": "Ventila y, si no encuentras el origen, sal de la vivienda y llama al 112 y a la empresa distribuidora desde fuera. No regreses hasta que un técnico lo autorice.",
    "source": "MITECO (Ministerio para la Transición Ecológica)",
    "refs": [
      "miteco"
    ],
    "unsourced": "Salir de la vivienda, llamar al 112 y a la distribuidora desde fuera y avisar a los vecinos son práctica general (apoyada por guías municipales leídas solo en resumen).",
    "phases": {
      "Antes": [
        "Revisa la instalación de gas con la periodicidad reglamentada (cuatro años en gas natural).",
        "La habitación debe tener rejillas de ventilación al exterior, una cerca del suelo y otra cerca del techo; mantenlas limpias aunque haga frío.",
        "Calentadores y calderas deben tener una salida de humos adecuada. Observa la llama: azul y recta es correcta.",
        "Cierra la llave de paso del aparato al terminar de usarlo y, si te ausentas varios días, también la llave general.",
        "No cuelgues objetos de las tuberías ni las uses como toma de tierra eléctrica."
      ],
      "Durante": [
        "Si notas olor a gas, no enciendas luces ni llames a timbres; no uses interruptores ni llamas.",
        "Abre las ventanas y ventila la habitación.",
        "Comprueba si el gas sale de un aparato mal cerrado; si es así, ciérralo bien.",
        "Si no encuentras el origen o no es un aparato, llama a un técnico autorizado para que revise la instalación cuanto antes.",
        "Si el olor persiste o hay síntomas, sal de la vivienda y llama al 112 y a la empresa distribuidora desde fuera.",
        "Avisa a los vecinos con la voz o llamando a las puertas; no uses el timbre."
      ],
      "Después": [
        "No regreses hasta que un técnico lo revise y lo autorice.",
        "Haz revisar la instalación antes de volver a usarla."
      ]
    }
  },
  {
    "id": "co",
    "icon": "cloud",
    "name": "Monóxido de carbono",
    "group": "casa",
    "stairs": true,
    "summary": "Intoxicación por gas incoloro e inodoro de calderas, estufas, braseros o cocinas mal ventiladas.",
    "leave": "Sal al aire libre inmediatamente si hay síntomas y llama al 112. No vuelvas a entrar hasta que se revise.",
    "source": "Sanidad / MITECO",
    "refs": [
      "sanidadCO",
      "planFrio",
      "miteco"
    ],
    "unsourced": "Los síntomas se vieron solo en un resumen. Usar detector de CO, qué hacer en el momento (sacar a la persona, ventilar) y la revisión médica posterior son práctica general.",
    "phases": {
      "Antes": [
        "El CO es un gas incoloro, inodoro y no irritante que produce la combustión incompleta. En España las fuentes más frecuentes son calentadores de agua o calefacción, incendios, barbacoas y estufas de gas, sobre todo en la cocina y en invierno.",
        "Haz las revisiones periódicas obligatorias de la instalación de gas (cada cuatro años en gas natural) y mantén calderas y calentadores. Deben tener salida de humos adecuada.",
        "Mantén limpias y sin obstruir las rejillas de ventilación, una cerca del suelo y otra cerca del techo, aunque haga frío.",
        "Observa la llama: azul y recta es correcta; amarillenta u oscilante indica combustión deficiente.",
        "Si usas braseros o chimenea, ventila la estancia con frecuencia (al menos dos veces al día, 15 minutos cada vez) y apaga las estufas eléctricas y de gas durante la noche.",
        "No uses la campana extractora y la caldera a la vez; si la caldera está en la cocina, apaga la calefacción mientras uses la campana.",
        "No uses barbacoas, braseros de carbón ni cocinas de camping dentro de casa. Un detector de CO añade seguridad."
      ],
      "Durante": [
        "Síntomas: dolor de cabeza, mareos, náuseas, parecido a una gripe. En casos graves: desmayo, convulsiones. Pueden afectar a varias personas a la vez.",
        "Saca a la persona del ambiente contaminado, ventila abriendo puertas y ventanas y llama al 112. Quien ayude debe evitar exponerse.",
        "No te quedes a «ver si pasa»: sal al aire libre y avisa a los demás."
      ],
      "Después": [
        "Acude a revisión médica aunque te encuentres mejor.",
        "No uses el aparato sospechoso hasta que lo revise un técnico."
      ]
    }
  },
  {
    "id": "derrumbe",
    "icon": "building",
    "name": "Derrumbe o colapso",
    "group": "casa",
    "stairs": true,
    "summary": "Caída parcial o total de un edificio, muro, cornisa o terreno.",
    "leave": "Evacúa inmediatamente a un espacio abierto y llama al 112. No entres a rescatar: espera a los equipos especializados.",
    "source": "Protección Civil",
    "unsourced": "Vigilar grietas, proteger las vías respiratorias si quedas atrapado y pedir evaluación técnica son práctica general.",
    "refs": [
      "pcSismico"
    ],
    "phases": {
      "Antes": [
        "Vigila grietas, crujidos, puertas que no cierran o desniveles; avísalo al propietario o al ayuntamiento.",
        "Ten el kit y la mochila preparados y conoce las salidas."
      ],
      "Durante": [
        "Si notas crujidos, caída de polvo o grietas nuevas, sal ya por las escaleras, sin ascensor.",
        "No remuevas escombros. Comprueba si hay heridos y préstales la ayuda posible, pero no los muevas salvo que sea imprescindible.",
        "Sigue las indicaciones de los servicios de emergencia y no difundas bulos o rumores.",
        "Dirígete a un lugar aislado y protegido de posteriores derrumbamientos.",
        "Si quedas atrapado: protege nariz y boca con un paño, haz ruido golpeando tuberías o con un silbato y evita gritar sin parar."
      ],
      "Después": [
        "No entres al edificio. Informa a los equipos de quién falta.",
        "Pide una evaluación técnica antes de regresar."
      ]
    }
  },
  {
    "id": "quimico",
    "icon": "flask",
    "name": "Humo o accidente químico",
    "group": "industria",
    "summary": "Incendio industrial, fuga de sustancias peligrosas o accidente de transporte con mercancías peligrosas.",
    "leave": "Confínate en casa y no salgas hasta que las autoridades comuniquen el fin del confinamiento. Si ordenan la evacuación, sigue sus instrucciones.",
    "source": "Protección Civil / PLATECAM",
    "unsourced": "Averiguar qué industria hay cerca y la ducha y el cambio de ropa tras la exposición son práctica general.",
    "refs": [
      "pcQuimico",
      "pcColectiva"
    ],
    "phases": {
      "Antes": [
        "Averigua si vives cerca de un establecimiento industrial con riesgo de accidente grave y qué plan de emergencia le corresponde.",
        "Activa y atiende los avisos ES-Alert; ten radio a pilas.",
        "Ten cinta aislante o trapos para sellar rendijas."
      ],
      "Durante": [
        "Cierra puertas, ventanas, persianas y cualquier entrada de aire.",
        "Sella las rendijas con cinta aislante o trapos húmedos.",
        "No utilices los sistemas de ventilación, calefacción ni climatización, para que no entren gases tóxicos.",
        "No salgas a la calle hasta que las autoridades comuniquen el fin del confinamiento.",
        "Mantente informado a través de medios oficiales (radio) y no llames por teléfono si no es necesario, para no colapsar las líneas.",
        "Si las autoridades ordenan la evacuación, sigue sus instrucciones. Si estás en el coche, refúgiate en el local cerrado más próximo.",
        "Corta el suministro de agua, gas y electricidad si así te lo indican."
      ],
      "Después": [
        "No ventiles ni salgas hasta que las autoridades indiquen que ha pasado el riesgo.",
        "Si has estado expuesto: quítate la ropa exterior, lávate con agua y jabón, y consulta si tienes síntomas."
      ]
    }
  },
  {
    "id": "nuclear",
    "icon": "radiation",
    "name": "Emergencia nuclear o radiológica",
    "group": "industria",
    "summary": "Incidente en una instalación nuclear (como la central de Trillo, en Guadalajara) o con material radiactivo.",
    "leave": "Permanece confinado en tu domicilio o en un lugar cerrado. Evacuación y yoduro potásico solo si lo ordenan las autoridades.",
    "source": "Protección Civil / Consejo de Seguridad Nuclear",
    "unsourced": "Lavar la ropa y ducharte tras salir al exterior es práctica general.",
    "refs": [
      "pcQuimico",
      "pcPenGua"
    ],
    "phases": {
      "Antes": [
        "La central de Trillo (Guadalajara) cuenta con un plan de emergencia nuclear exterior (PENGUA). Si vives en su entorno, infórmate de las medidas que te corresponden.",
        "En un radio de 10 km de la central hay megafonía para avisar a la población residente.",
        "Ten radio a pilas y el kit de 72 h."
      ],
      "Durante": [
        "Atiende las indicaciones del director del plan y de las autoridades, y escucha la información específica que se emite por las emisoras de radio.",
        "Como medida de protección primaria, permanece confinado en tu domicilio o en un lugar cerrado.",
        "Cierra puertas, ventanas o cualquier otro hueco al exterior; cubre con paños húmedos las posibles rendijas y desconecta ventiladores y aparatos de climatización.",
        "Toma yoduro potásico solo cuando las autoridades sanitarias lo indiquen.",
        "Si indican la evacuación: coge los documentos, medicamentos y otras pertenencias indispensables, y cierra el agua, el gas y otros suministros."
      ],
      "Después": [
        "No salgas ni ventiles hasta que lo indiquen; sigue las pautas de descontaminación.",
        "Lava la ropa y dúchate si has salido al exterior durante el incidente."
      ]
    }
  },
  {
    "id": "pandemia",
    "icon": "bug",
    "name": "Pandemia o epidemia",
    "group": "salud",
    "summary": "Enfermedad infecciosa extendida, con posible confinamiento y falta de suministros.",
    "leave": "Quédate en casa y sigue las medidas de las autoridades sanitarias. Sal solo para lo esencial.",
    "source": "Ministerio de Sanidad / OMS",
    "refs": [
      "sanidadInfecciones"
    ],
    "unsourced": "Las pautas dependen del patógeno y de la guía vigente de Sanidad. La preparación del hogar (medicación, despensa, habitación de aislamiento) es práctica general.",
    "phases": {
      "Antes": [
        "Ten medicación habitual para al menos 2 semanas, termómetro, mascarillas y gel.",
        "Mantén la despensa de 2 semanas y el calendario de vacunas al día.",
        "Organiza cómo aislar a una persona enferma en una habitación y, si es posible, un baño propio."
      ],
      "Durante": [
        "Sigue las indicaciones de las autoridades sanitarias y usa solo información oficial.",
        "Lávate las manos con frecuencia con agua y jabón, cúbrete al toser con el codo o un pañuelo desechable y ventila las estancias.",
        "Con síntomas respiratorios: mascarilla, minimiza las interacciones sociales y mantén la higiene de manos y la etiqueta respiratoria durante los 5 días posteriores al inicio de los síntomas (documento de 2024; la duración depende del patógeno).",
        "Si alguien enferma gravemente (dificultad respiratoria, fiebre que no se controla), llama al 112.",
        "Compra lo esencial y evita salidas innecesarias."
      ],
      "Después": [
        "Repón el kit y revisa caducidades de medicamentos.",
        "Cuida la salud mental: mantén rutinas y contacto con familia y amigos."
      ]
    }
  },
  {
    id: 'conflicto', icon: 'alert', name: 'Conflicto armado', group: 'seguridad', stairs: true,
    summary: 'Escalada bélica con riesgo para la población o los servicios básicos.',
    leave: 'Sigue las instrucciones oficiales: confinamiento o evacuación organizada. No tomes decisiones por rumores.',
    source: 'Ministerio de Defensa / Interior / Protección Civil',
    phases: bdd(
      [
        'Ten el kit de 72 h, efectivo, documentos copiados y un plan familiar con puntos de encuentro.',
        'Sigue solo fuentes oficiales; desconfía de bulos y de mensajes en cadena.',
        'Deja el depósito del coche al menos a la mitad y la medicación para 2 semanas.',
      ],
      [
        'Sigue las instrucciones de Protección Civil, ES-Alert y las autoridades locales.',
        'Si hay peligro cercano, quédate en el interior, lejos de ventanas, en una habitación interior o planta baja resistente.',
        'Usa la radio y el móvil con moderación; mensajes cortos a la familia.',
      ],
      [
        'No salgas hasta que lo indiquen; no toques objetos sospechosos o restos de explosivos: avisa al 112.',
        'Atiende a los heridos y a los vecinos vulnerables si es seguro.',
      ],
    ),
  },
  {
    "id": "atentado",
    "icon": "siren",
    "name": "Atentado o ataque violento",
    "group": "seguridad",
    "summary": "Agresión armada o explosiva en un lugar público.",
    "leave": "Si la ruta de escape es segura, aléjate del peligro. Si no, escóndete y avisa a las autoridades. Sigue siempre las indicaciones de la policía.",
    "source": "Ministerio del Interior",
    "refs": [
      "interiorAntiterrorista"
    ],
    "unsourced": "Interior bloquea la descarga automática de su documento: las pautas se vieron en resumen. Mantener las manos visibles ante la policía, no difundir imágenes y buscar apoyo psicológico son práctica general.",
    "phases": {
      "Antes": [
        "Conoce de antemano las salidas de emergencia de los lugares que frecuentas (estadios, cines, centros comerciales).",
        "Comparte con tu familia el punto de reunión por si hay que dispersarse."
      ],
      "Durante": [
        "Escapa: si la ruta de escape es segura, aléjate del foco de peligro; en edificios, ve a las salidas de emergencia y evita los ascensores.",
        "No recojas tus pertenencias ni grabes o fotografíes el ataque. No te tires al suelo fingiendo estar herido.",
        "Escóndete: si te encierras en un local, cierra la puerta y refuérzala con muebles, aléjate de ella, evita quedar atrapado sin salida, haz el menor ruido posible y silencia el móvil.",
        "Avisa: en cuanto puedas y sin delatar tu posición, avisa a las autoridades (112). Alerta a otras personas para que no se acerquen, sin detenerte a convencerlas, y ayuda a escapar a quien pueda.",
        "Ante un bulto sospechoso, no lo manipules y avisa de inmediato al personal de seguridad o a las Fuerzas y Cuerpos de Seguridad.",
        "Cuando llegue la policía, mantén las manos visibles y sigue sus indicaciones."
      ],
      "Después": [
        "No difundas imágenes ni rumores; usa fuentes oficiales.",
        "Avisa a tu familia con un mensaje corto y busca apoyo psicológico si lo necesitas."
      ]
    }
  },
  {
    id: 'disturbios', icon: 'octagon', name: 'Disturbios o saqueos', group: 'seguridad', stairs: true,
    summary: 'Alteraciones del orden público en tu zona.',
    leave: 'Evita las zonas conflictivas y quédate en casa. Si debes salir, hazlo en grupo y por rutas alternativas.',
    source: 'Policía / Ministerio del Interior',
    phases: bdd(
      [
        'Mantén el kit y evita acumular objetos de valor a la vista.',
        'Conoce a tus vecinos y acordad avisaros.',
      ],
      [
        'Mantén puertas y ventanas cerradas; no te enfrentes ni intentes defender bienes.',
        'No salgas a «mirar» y evita las zonas afectadas.',
        'Llama al 112 si hay peligro para las personas.',
      ],
      [
        'Cuando las autoridades lo permitan, revisa tu vivienda y denuncia daños.',
        'No difundas imágenes que identifiquen a otras personas.',
      ],
    ),
  },
  {
    "id": "evacuacion",
    "icon": "car",
    "name": "Evacuación ordenada",
    "group": "seguridad",
    "stairs": true,
    "summary": "Las autoridades ordenan abandonar tu vivienda o la zona.",
    "leave": "Evacúa por la ruta y al punto indicados. Sal con tiempo y avisa a la familia.",
    "source": "Protección Civil",
    "refs": [
      "pcColectiva",
      "pcPlanFamiliar",
      "pcQuimico"
    ],
    "unsourced": "Los puntos de acogida, la nota para la familia, el uso del coche y el apoyo a personas con movilidad reducida son práctica general.",
    "phases": {
      "Antes": [
        "Prepara en familia un plan: simula situaciones, reparte tareas y acuerda vías de evacuación y un punto de encuentro. Es conveniente practicarlo, corregirlo y actualizarlo cada cierto tiempo.",
        "Ten el kit básico de 72 h en un lugar visible: cargador portátil, linterna, radio, pilas, agua embotellada, alimentos no perecederos y medicamentos habituales.",
        "Dibuja en familia un plano de la casa con las zonas de protección y de peligro, las vías de evacuación, los fusibles y las llaves de paso de agua y gas.",
        "Acuerda quién ayuda a las personas con movilidad reducida y qué se hace con las mascotas."
      ],
      "Durante": [
        "Sigue la ruta y el punto de reunión que indiquen las autoridades; no uses atajos.",
        "Coge los documentos, los medicamentos y las pertenencias indispensables, y asegúrate de cerrar el agua, el gas y otros suministros.",
        "Avisa a la familia de adónde vas; llévate llaves, móvil, cartera y la mochila.",
        "Si vas en coche: depósito suficiente, y no bloquees accesos de emergencia."
      ],
      "Después": [
        "No regreses hasta que las autoridades lo autoricen.",
        "Mantén el contacto con la familia y regístrate en el punto de acogida.",
        "Atiende la información que proviene de fuentes oficiales y fiables; si has sufrido daños, infórmate de las ayudas de las Administraciones."
      ]
    }
  },
];

export const DEFAULT_THREAT = 'apagon';

export const threatById = (id: string): Threat => THREATS.find((t) => t.id === id) ?? THREATS[0];
export const phaseNames = (t: Threat): string[] => Object.keys(t.phases);

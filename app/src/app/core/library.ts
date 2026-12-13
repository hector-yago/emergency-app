import { SourceId } from './sources';

/** Guías breves. Contenido orientativo PENDIENTE DE VERIFICAR con la fuente indicada. */
export type LibCat = 'Primeros auxilios' | 'Agua y comida' | 'Casa y energía' | 'Comunicación' | 'Familia y salida';

export const LIB_CATS: LibCat[] = ['Primeros auxilios', 'Agua y comida', 'Casa y energía', 'Comunicación', 'Familia y salida'];

export interface LibEntry {
  icon: string;
  title: string;
  cat: LibCat;
  body: string;
  source: string;
  refs?: SourceId[];
  unsourced?: string;
}

export const LIBRARY: LibEntry[] = [
  // Primeros auxilios
  { icon: 'phone', cat: 'Primeros auxilios', title: 'Antes de nada: llama al 112',
    body: 'Ante una emergencia sanitaria, llama al 112, indica dónde estás, qué ha pasado y cuántas personas están afectadas. Sigue las indicaciones del operador y no cuelgues hasta que te lo digan.',
    source: '112 / Cruz Roja' },
  { icon: 'heart', cat: 'Primeros auxilios', title: 'Parada cardiorrespiratoria (RCP adulto)',
    body: "Si la persona no responde y no respira con normalidad, pide a alguien que llame al 112 (o llama tú) y empieza la RCP: 30 compresiones en el centro del pecho seguidas de 2 ventilaciones. Si no tienes práctica en boca a boca, haz solo compresiones, a un ritmo de 100-120 por minuto, fuertes y sin interrumpir. Sigue hasta que respire, llegue ayuda o te agotes. Si hay un desfibrilador (DEA) cerca, úsalo siguiendo sus indicaciones.",
    source: "Cruz Roja Española", refs: ["cruzRojaAtragantamiento"],
    unsourced: "Colocar las manos en el centro del pecho y usar el desfibrilador (DEA) son práctica general. No se indica profundidad: los materiales de Cruz Roja y del Consejo Europeo de Resucitación no coinciden entre sí." },
  { icon: 'activity', cat: 'Primeros auxilios', title: 'Atragantamiento (adulto)',
    body: "Adultos y niños mayores de un año: pide a otra persona que llame al 112 mientras actúas. Si está consciente y no puede toser, dale 5 golpes fuertes en la espalda, entre los omóplatos. Si no sale, aplica la maniobra de Heimlich: 5 compresiones abdominales hacia dentro y hacia arriba, por encima del ombligo. Alterna 5 golpes y 5 compresiones hasta que salga el objeto o pierda la consciencia; si queda inconsciente, tumbado boca arriba, empieza la RCP. Después acude siempre a un médico para descartar hemorragias internas. No metas los dedos a ciegas en la boca ni sacudas a la persona.",
    source: "Cruz Roja Española", refs: ["cruzRojaAtragantamiento"] },
  { icon: 'cross', cat: 'Primeros auxilios', title: 'Hemorragia fuerte',
    body: "Mantén la calma y sienta o tumba a la persona para evitar una caída. Cubre la herida con gasas o un paño limpio y presiona firmemente unos 10 minutos; usa un vendaje compresivo si lo tienes. Si se empapa, no quites la compresa: coloca otra encima y sigue apretando. Si el sangrado no para, llama al 112 o acude a urgencias.",
    source: "Cruz Roja Española", refs: ["cruzRojaAuxilios"] },
  { icon: 'flame', cat: 'Primeros auxilios', title: 'Quemaduras',
    body: "Aparta la fuente de calor y enfría la quemadura cuanto antes con un chorro suave de agua fría durante 10-15 minutos. Nunca quites la ropa que esté pegada a la piel. Si la ropa arde, envuelve a la persona en una prenda amplia o échala al suelo y hazla rodar, y luego enfría y llama al 112. Con productos corrosivos, lava con agua abundante al menos 15 minutos. Si hay ampollas o la quemadura es mayor que la palma de la mano, acude a un centro sanitario.",
    source: "Cruz Roja Española", refs: ["cruzRojaAuxilios"] },
  { icon: 'accessibility', cat: 'Primeros auxilios', title: 'Fracturas y esguinces',
    body: "Si hay dolor intenso en una zona o una deformidad evidente, no fuerces a la persona a moverse ni a ponerse de pie. Mantén la zona en reposo, sin moverla, y aplica frío local envuelto en un paño. No manipules ni intentes enderezar la zona ni reducir fracturas o luxaciones: inmoviliza tal como se presente (con cartón u otro material rígido). En esguinces y luxaciones, eleva el miembro y mantenlo en reposo. Ante la duda, actúa como si hubiera fractura y pide ayuda al 112.",
    source: "Cruz Roja Española", refs: ["cruzRojaPLS"] },
  { icon: 'snowflake', cat: 'Primeros auxilios', title: 'Hipotermia',
    body: "Señales en adultos: temblores, agotamiento, dificultad para hablar, torpeza en las manos, somnolencia y confusión. En niños: falta de energía y piel roja, brillante y fría. Lleva a la persona a un lugar abrigado, quítale la ropa mojada y cúbrela con mantas (manta térmica incluida). Si está consciente, bebida caliente y azucarada. No la frotes ni la calientes de golpe. Si está muy somnolienta o inconsciente, llama al 112.",
    source: "Ministerio de Sanidad", refs: ["planFrio"],
    unsourced: "El plan oficial describe las señales, no el tratamiento: las medidas de actuación (ropa mojada, manta, bebida caliente, no frotar) son práctica general." },
  { icon: 'thermometer', cat: 'Primeros auxilios', title: 'Golpe de calor',
    body: "El golpe de calor puede causar problemas en varios órganos: inestabilidad al caminar, convulsiones, coma e incluso la muerte. Lleva a la persona a un lugar fresco, afloja la ropa, refréscala y, si está consciente, dale agua a sorbos. Si los síntomas se prolongan más de una hora, consulta a un profesional sanitario; con confusión, convulsiones o pérdida de conocimiento, llama al 112.",
    source: "Ministerio de Sanidad", refs: ["sanidadCalor"] },
  { icon: 'user', cat: 'Primeros auxilios', title: 'Inconsciente que respira',
    body: "Comprueba si respira con normalidad manteniendo la vía aérea abierta (ver, oír, sentir) durante no más de 10 segundos. Si respira, colócala en posición lateral de seguridad, llama al 112 o busca ayuda y comprueba de vez en cuando que sigue respirando. No la muevas si sospechas una lesión grave de columna, cuello o cabeza, salvo que haya un peligro inmediato.",
    source: "Cruz Roja Española", refs: ["cruzRojaPLS"] },
  { icon: 'pill', cat: 'Primeros auxilios', title: 'Heridas pequeñas',
    body: 'Lávate las manos, limpia la herida con agua y jabón (o suero fisiológico), cubre con apósito limpio y cámbialo cada día. Vigila signos de infección: enrojecimiento creciente, pus o fiebre.',
    source: 'Cruz Roja' },

  { icon: 'mushroom', cat: 'Primeros auxilios', title: 'Sospecha de intoxicación por setas',
    body: "Acude a urgencias aunque no tengas síntomas: pueden tardar horas (hasta 24 h) y algunas setas dañan el hígado. Lleva los restos del guiso o las setas no consumidas en envase de papel (no de plástico) y avisa a quienes comieron lo mismo. Indica qué setas, dónde se recogieron, cómo se cocinaron, cuántas personas las comieron, cuándo y si hubo alcohol u otros alimentos. No existe un antídoto inmediato para las amanitinas. No esperes a que «se pase».",
    source: "Instituto Nacional de Toxicología", refs: ["intcfSetas"] },
  { icon: 'leaf', cat: 'Primeros auxilios', title: 'Sospecha de intoxicación por una planta',
    body: "No provoques el vómito. Retira los restos de la boca, lava las manos y guarda un trozo de la planta (o una foto) para identificarla. Llama al 112 o al Servicio de Información Toxicológica y sigue sus indicaciones, sobre todo con niños. Algunas plantas ornamentales comunes, como la adelfa, pueden afectar al corazón.",
    source: "SEPEAP / Servicio de Información Toxicológica", refs: ["sepeapPlantas"] },

  { icon: 'baby', cat: 'Primeros auxilios', title: 'Atragantamiento en lactantes (menores de 1 año)',
    body: "Siéntate y apoya al bebé boca abajo sobre tu antebrazo (apoyado en tu pierna), con la cabeza más baja que el cuerpo. Dale 5 golpes secos con el talón de la mano entre los hombros. Si no expulsa el objeto, dale la vuelta boca arriba sobre el otro antebrazo y haz 5 compresiones en el centro del pecho con dos dedos. Repite hasta que lo expulse. No hagas nunca compresiones abdominales en menores de un año. Si queda inconsciente, actúa como en una parada cardiorrespiratoria.",
    source: "Cruz Roja Española", refs: ["cruzRojaAtragantamiento"] },
  { icon: 'snowflake', cat: 'Primeros auxilios', title: 'Congelación (pies, manos, cara)',
    body: "Señales: adormecimiento de la piel, piel blanca o amarillenta, entumecida y firme. Las zonas más propensas son nariz, orejas, mejillas, dedos de manos y pies. Evita caminar si tienes los pies o los dedos congelados: puede agravar la lesión. Mete la zona en agua tibia, nunca caliente, o calíentala con el calor de tu cuerpo por contacto. Las zonas lesionadas tienen menos sensibilidad y se pueden quemar sin que lo notes.",
    source: "Ministerio de Sanidad", refs: ["planFrio"] },

  // Agua y comida
  { icon: 'droplet', cat: 'Agua y comida', title: 'Potabilizar agua',
    body: "Hervir es un método muy eficaz: lleva el agua a ebullición y mantenla 1 minuto a nivel del mar y 3 minutos a gran altura (ante la duda, 3). Si el agua está turbia, fíltrala o déjala reposar antes. Con cloro (líquido, polvo o tabletas), sigue siempre las instrucciones del fabricante: algunos parásitos resisten al cloro. Guarda el agua tratada en recipientes limpios, cubiertos, en un lugar fresco y oscuro, y lávate con agua y jabón las manos y los utensilios antes de manipularla: tratarla no sirve si se vuelve a contaminar.",
    source: "OPS/OMS", refs: ["opsAgua"],
    unsourced: "Cuántos minutos hervir en Guadalajara (hierve 3 si dudas) es una precaución propia: la nota no define «gran altura»." },
  { icon: 'archive', cat: 'Agua y comida', title: 'Conservar alimentos sin nevera',
    body: "Sin abrir la nevera, con cortes de menos de 4 horas los alimentos se mantienen por debajo de 5 °C. Pasadas 4 horas, tira carne, pollo, pescado, huevos, leche, queso fresco y sobras; también las frutas y verduras cortadas y las ensaladas preparadas. El congelador cerrado conserva la congelación al menos 24-48 horas: si aún tiene cristales de hielo y no ha superado 5 °C puede recongelarse o consumirse en el día; si hay dudas, tíralo. Nunca pruebes un alimento ni te fíes de su olor o aspecto.",
    source: "AESAN", refs: ["aesanApagon"] },
  { icon: 'sliders', cat: 'Agua y comida', title: 'Racionar agua y comida',
    body: 'Agua para beber primero (unos 1,5 L por persona y día). Reparte la comida en 3 tomas pequeñas, prioriza a niños, mayores y enfermos, y consume antes lo que se estropea.',
    source: 'Protección Civil' },
  { icon: 'droplet', cat: 'Agua y comida', title: 'Higiene sin agua corriente',
    body: 'Lávate las manos con gel hidroalcohólico y toallitas, sobre todo tras ir al baño y antes de comer. Usa bolsas para residuos y ciérralas bien. Reserva el agua para beber y cocinar.',
    source: 'Ministerio de Sanidad / OMS' },

  // Casa y energía
  { icon: 'flame', cat: 'Casa y energía', title: 'Cocinar sin luz con seguridad',
    body: "No uses parrillas de carbón, cocinas de camping, estufas de gas ni brasas dentro de casa: producen monóxido de carbono. Ventila siempre al cocinar con gas. Síntomas: dolor de cabeza, mareo, náuseas. Si aparecen, sal al aire libre, ventila y llama al 112.",
    source: "Ministerio de Sanidad", refs: ["sanidadCO"] },
  { icon: 'zap', cat: 'Casa y energía', title: 'Cortar luz, gas y agua',
    body: 'Localiza hoy el cuadro eléctrico, la llave del gas y la de paso del agua, y enseña a todos cómo cerrarlas. Ciérralas si hay fuga, inundación o evacuación y si es seguro hacerlo.',
    source: 'Protección Civil' },
  { icon: 'home', cat: 'Casa y energía', title: 'Confinamiento (humo o contaminación)',
    body: "Cierra puertas, ventanas, persianas y cualquier entrada de aire. Sella las rendijas con cinta aislante o trapos húmedos. No uses ventilación, calefacción ni climatización. No salgas hasta que las autoridades comuniquen el fin del confinamiento. Mantente informado por medios oficiales y no llames por teléfono si no es necesario, para no colapsar las líneas.",
    source: "Protección Civil", refs: ["pcQuimico"] },
  { icon: 'flashlight', cat: 'Casa y energía', title: 'Linterna mejor que vela',
    body: 'Usa linternas o frontales; las velas son una causa frecuente de incendios en apagones. Si usas una vela, ponla en un soporte estable, lejos de cortinas y nunca la dejes sin vigilar.',
    source: 'Bomberos' },
  { icon: 'flame', cat: 'Casa y energía', title: 'Calefacción segura sin luz',
    body: 'Concentra la vida en una habitación y abrígate por capas. No uses brasero de carbón, barbacoa ni cocina de gas para calentar la casa. Los calefactores de combustión necesitan ventilación y un detector de CO.',
    source: 'Ministerio de Sanidad / Bomberos' },

  // Comunicación
  { icon: 'alert', cat: 'Comunicación', title: 'ES-Alert',
    body: "ES-Alert avisa a los móviles de la zona afectada mediante las antenas, sin instalar ninguna app y sin acceder a tu ubicación. Funciona con redes 4G y 5G; lo reciben Android 11 o superior e iOS 15.6 o superior (no Android 8 o anterior). Qué hacer: 1) comprueba si el mensaje indica que es un simulacro o prueba; 2) si no lo es, mantén la calma y lee el texto completo, con sus instrucciones; 3) avisa a las personas de alrededor; 4) sigue las instrucciones; 5) mantente atento a radio, televisión y otros canales. La «Alerta de Protección Civil» (nivel máximo) no se puede desactivar; la «Pre-Alerta» sí. ES-Alert complementa las sirenas y la megafonía, pero no las sustituye.",
    source: "Protección Civil", refs: ["esAlert"] },
  { icon: 'battery', cat: 'Comunicación', title: 'Ahorrar batería del móvil',
    body: 'Activa el modo ahorro, baja el brillo, cierra aplicaciones, desactiva Bluetooth y datos que no uses y usa el modo avión de forma intermitente. Prefiere SMS a llamadas y guarda la batería para emergencias.',
    source: 'Protección Civil (recomendación general)' },
  { icon: 'radio', cat: 'Comunicación', title: 'Radio a pilas',
    body: 'Una radio a pilas es la mejor fuente cuando falla internet. Ten pilas de repuesto y sintoniza las emisoras de información general que indiquen las autoridades.',
    source: 'Protección Civil' },
  { icon: 'ban', cat: 'Comunicación', title: 'Evitar bulos',
    body: "Propagar rumores e informaciones exageradas, incompletas o deformadas no ayuda: puede confundir y alarmar a otros afectados. Atiende fundamentalmente a la información que proviene de fuentes oficiales y fiables, y no compartas imágenes ni cadenas sin confirmar.",
    source: "Protección Civil / Cruz Roja", refs: ["pcColectiva"] },

  // Familia y salida
  { icon: 'briefcase', cat: 'Familia y salida', title: 'Mochila ligera',
    body: "El kit básico de Protección Civil incluye cargador portátil, linterna, radio, pilas, agua embotellada y alimentos no perecederos, más documentos, medicación y efectivo. Mantenlo en un lugar visible, revisa su contenido de vez en cuando y que pese poco: debe poder llevarla quien tenga menos fuerza.",
    source: "Protección Civil", refs: ["pcPlanFamiliar"] },
  { icon: 'accessibility', cat: 'Familia y salida', title: 'Evacuar con movilidad reducida',
    body: 'Acuerda con antelación quién ayuda, por dónde se sale y a dónde se va. Anota los productos de apoyo y la medicación; lleva bastón, andador o silla si es posible. Si hay ascensor parado, planifica la bajada.',
    source: 'Cruz Roja / Protección Civil' },
  { icon: 'baby', cat: 'Familia y salida', title: 'Niños y bebés en una emergencia',
    body: 'Mantén la calma y explica lo que ocurre con palabras sencillas. Prepara leche, papillas, pañales, agua embotellada, una muda y algún juguete. Un adulto se encarga solo de ellos.',
    source: 'Cruz Roja' },
  { icon: 'paw', cat: 'Familia y salida', title: 'Mascotas en una emergencia',
    body: 'Ten pienso y agua para varios días, correa o transportín, cartilla y chip al día. Averigua qué alojamientos las admiten; no todos los refugios lo hacen.',
    source: 'Protección Civil' },
  { icon: 'folder', cat: 'Familia y salida', title: 'Documentos y dinero',
    body: 'Lleva copia de DNI, tarjeta sanitaria, recetas y seguros en papel y en pendrive, además de efectivo en billetes pequeños. Guárdalos juntos, cerca de la puerta.',
    source: 'Protección Civil' },
];

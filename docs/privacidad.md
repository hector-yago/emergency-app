# Privacidad de los datos personales

Alcance: la app guarda datos solo en el navegador del dispositivo (`localStorage`, clave `emergency-app:v1`). No hay servidor, cuentas ni telemetría; nada sale del dispositivo salvo lo que la persona exporta o envía por su cuenta. Este documento no afirma conformidad con el RGPD: declara qué se guarda, para qué y hasta cuándo.

| Dato | Finalidad | Base legal | Retención |
|---|---|---|---|
| Composición del hogar (adultos, jóvenes, niños, bebés, movilidad reducida, mascotas) y vivienda | Calcular el kit y adaptar las guías al hogar | Uso doméstico y personal del propio usuario (RGPD art. 2.2.c); sin tratamiento por terceros | Hasta que el usuario los elimine |
| Tu nombre | Firmar los avisos a la familia | Ídem | Hasta que el usuario lo elimine |
| Puntos de encuentro e indicaciones | Proponer adónde ir y completar los avisos | Ídem | Hasta que el usuario los elimine |
| Tarjeta de emergencia (datos personales, salud, sanidad y seguro, contactos) | Tener a mano los datos útiles en una emergencia | Ídem; los datos de salud solo los introduce el propio usuario, si quiere | Hasta que el usuario los elimine |
| Avance de la preparación, kits, emergencias editadas o propias, plan, temporizadores | Seguir el plan del hogar | Ídem | Hasta que el usuario los elimine |
| Ajustes (ahorro de batería) | Preferencia de uso | Ídem | Hasta que el usuario los elimine |

## Derechos y control del usuario
- **Copias automáticas locales**: antes de importar o migrar se guarda una copia previa y cada día una copia (las últimas 7) en este mismo dispositivo; contienen los mismos datos, se rotan solas y se borran con «Eliminar todos mis datos».
- **Acceso y portabilidad**: Ajustes › Copia de datos (JSON). «Solo emergencias» no incluye datos personales; «Emergencias y datos de Hoy» sí.
- **Rectificación**: se editan en Hoy › Preparación y en Planificar.
- **Eliminación**: Ajustes › Eliminar mis datos elimina todo lo guardado en el dispositivo.
- **Datos de terceros** (contactos de la tarjeta, familiares en los avisos): los introduce el usuario; se eliminan igual que los propios.
- **Avisos a la familia**: el mensaje se comparte con el menú del móvil o se copia; la app no envía nada por sí misma.

## Notas
- Una copia JSON exportada queda fuera de la app: su custodia y retención dependen de quien la guarda.
- El navegador puede eliminar los datos de una web que no se usa en semanas; por eso se recomienda exportar una copia.
- Los datos de ejemplo y de pruebas son siempre ficticios.

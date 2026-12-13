# Plan de pruebas manuales

## Accesibilidad: movimiento reducido
- Activar «Reducir movimiento» en el sistema (Windows: Efectos de animación; iOS: Reducir movimiento; Android: Quitar animaciones).
- Comprobar que la barra de progreso (`.bar i`) cambia sin transición y que la alerta SOS no parpadea.
- Regla en `app/src/styles.css`: `@media (prefers-reduced-motion: reduce)` anula `animation` y `transition` en todos los elementos.

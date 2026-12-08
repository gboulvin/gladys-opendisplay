# OpenDisplay

Pantallas e-paper OpenDisplay: envía imágenes y sigue el nivel de batería, todo en tu red local.

## Instalación

En Gladys, abre **Integraciones**, luego la tienda de integraciones externas, busca **OpenDisplay** y haz clic en **Instalar**. Espera a que arranque el contenedor.

## Configuración

Las etiquetas OpenDisplay usan Bluetooth Low Energy, al que el contenedor aislado de la integración no puede acceder. Un **puente** de tu red local las expone por HTTP (por ejemplo un proxy Bluetooth junto a las etiquetas). En la pestaña **Configuración**:

- **URL del puente**: dirección del puente (http o https), luego guarda.
- **Intervalo de actualización**: frecuencia de lectura de las baterías (mínimo 60 s, 300 s por defecto).
- **Umbral de batería baja**: nivel por debajo del cual se activa el disparador _Batería baja_ (20 % por defecto).
- Botón **Probar el puente**: comprueba la dirección y cuenta las pantallas.

El puente debe responder a `GET /displays` con una lista JSON `[{ "id": "AA:BB:CC:DD:EE:01", "name": "Cocina", "width": 296, "height": 128, "battery_percent": 80 }]` (solo `id` es obligatorio) y aceptar `POST /displays/{id}/image` con los bytes del PNG o JPEG como cuerpo y su tipo MIME como `Content-Type`.

## Uso

Lanza una búsqueda desde la pestaña **Descubrimiento**: cada pantalla se convierte en un dispositivo con una función **Batería** (porcentaje, con historial). Añádelos a tus paneles.

## Escenas y paneles

- **Disparador _Batería baja_**: se activa una vez cuando una pantalla baja del umbral, y de nuevo solo tras haber vuelto por encima. Variables: nombre de la pantalla y nivel de batería.
- **Acción _Enviar una imagen a una pantalla_**: descarga una imagen (PNG, JPEG, BMP o GIF, máximo 2 MB, http o https) y la envía a la pantalla elegida. Salidas: `sent` y `error`.
- **Acción _Actualizar las pantallas_**: lee el puente ahora. Salidas: número de pantallas y `error`.
- **Widget _Pantallas e-paper_**: batería en directo de cada pantalla, estado del puente y botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-opendisplay/issues).

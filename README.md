# En el eclipse de tus ojos

Regalo web interactivo de **Samuel** para **Cenit**: portada con eclipse, sobre con carta, biblioteca, lector del libro (desde el PDF), constelación de capítulos, secretos, modo cine y escena final.

Es HTML, CSS y JavaScript puro: no hay que compilar nada, no usa cuentas, bases de datos ni servidores propios. El progreso se guarda solo en el navegador de quien lee (LocalStorage).

---

## 1. Probarlo en tu computador

El libro se lee desde el PDF y los navegadores bloquean esa lectura si abres `index.html` con doble clic. Hay que servir la carpeta:

```bash
# dentro de la carpeta del proyecto
python -m http.server 8000
```

Luego abre <http://localhost:8000> en el navegador.

Otras opciones: la extensión **Live Server** de VS Code (clic derecho en `index.html` → *Open with Live Server*) o `npx serve`.

Para probarlo en el celular desde tu PC (misma red Wi‑Fi): `python -m http.server 8000 --bind 0.0.0.0` y abre `http://IP-DE-TU-PC:8000` en el teléfono.

## 2. Publicarlo en GitHub Pages

1. Crea un repositorio en GitHub (puede ser privado si tu plan lo permite; si es público, el PDF también lo será).
2. Sube **todo el contenido** de esta carpeta a la raíz del repositorio: `index.html`, `pdf/`, `css/`, `js/` y `assets/`. La carpeta `backup/` es opcional.
3. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. En uno o dos minutos la página estará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

No hace falta ningún paso de compilación. Todas las rutas son relativas, así que funciona igual en una subcarpeta.

## 3. Dependencias (se cargan solas desde internet)

| Librería | Versión | Para qué |
|---|---|---|
| PDF.js (cdnjs) | 3.11.174 | Leer el libro desde el PDF |
| Three.js (jsDelivr) | 0.170.0 | Eclipse 3D. Si no carga o el equipo no tiene WebGL, se muestra un eclipse en CSS. |
| Google Fonts | Cormorant Garamond, Jost, Pinyon Script | Tipografías |

Las animaciones usan la Web Animations API nativa del navegador, en lugar de GSAP, para tener una dependencia menos. La música se genera en el propio navegador con Web Audio.

## 4. Estructura

```
index.html                     estructura de todas las pantallas
pdf/En_el_eclipse_de_tus_ojos.pdf  ← EL LIBRO (para actualizarlo, solo reemplaza este archivo)
css/  variables · global · animations · intro · letter · library · reader · lunita · universe · responsive
js/   config.js        ← TODO lo personalizable
      main.js          arranque
      progress.js      guardado en LocalStorage (con validación y migración de la versión anterior)
      performance.js   calidad ALTA / MEDIA / BAJA automática
      navigation.js    pantallas, transiciones y botón «atrás» del celular
      pdfbook.js       lectura del PDF y armado de capítulos
      intro.js · letter.js · library.js · reader.js · final.js
      lunita.js · constellation.js · secrets.js · gallery.js · cinema.js
      audio.js · effects.js · ui.js
      3d/eclipse.js · 3d/book.js · 3d/particles.js
assets/images/  tus fotos (opcional)
assets/audio/   tu música (opcional)
backup/index.original.html   la versión original, intacta
```

## 5. Personalizar

Todo se edita en **`js/config.js`**. Puedes escribir `{para}` y `{de}`: se reemplazan por los nombres.

- **Textos**: carta de bienvenida, firma, escena final, carta especial, secretos.
- **Carta especial**: el texto que trae es una propuesta. Samuel, reescríbelo con tus palabras. Con `desbloqueo: 'final'` se abre al terminar el libro; con un número (p. ej. `9`), al leer esa cantidad de capítulos.
- **Lunita**: `lunita.frases`, `lunita.consejos`, mensajes por capítulo (`lunita.capitulos`, por título), etc.
- **Colores**: `colores`.
- **Funciones**: puedes apagar `constelacion`, `secretos`, `cine`, `sonido` o `galeria` en `funciones`.

### Agregar fotos (galería)

1. Copia las fotos en `assets/images/` (JPG o WebP, idealmente de menos de 1600 px de lado).
2. En `config.js`, dentro de `galeria.fotos`:
   ```js
   fotos: [
     { src: 'assets/images/recuerdo-1.jpg', pie: 'El campamento' },
     { src: 'assets/images/recuerdo-2.jpg', pie: 'Nuestro primer paseo' }
   ]
   ```
   El botón «Nuestros recuerdos» aparece solo cuando hay fotos.

### Agregar música

Por defecto suena una música instrumental original generada en el navegador, siempre apagada hasta que Cenit toca el botón de sonido. Para usar un archivo propio, con permiso de uso:

1. Cópialo en `assets/audio/` (MP3 u OGG).
2. En `config.js`: `audio: { musica: 'assets/audio/mi-cancion.mp3', ... }`

### Agregar capítulos nuevos (actualizar el PDF)

Los capítulos salen del PDF. **Solo hay que cambiar el PDF**: no se toca ningún código.

1. Edita el libro y expórtalo a PDF con el **mismo nombre**: `En_el_eclipse_de_tus_ojos.pdf`.
2. Reemplaza el archivo que está en la carpeta `pdf/`.
3. Si la página está publicada, sube ese archivo al repositorio de GitHub (GitHub Pages puede tardar unos minutos en mostrar el cambio).

Qué pasa solo:

- La página siempre pide la versión más reciente del PDF (no se queda con una copia vieja guardada en el navegador).
- El índice, la constelación, el porcentaje y el modo cine se ajustan al nuevo número de capítulos.
- El progreso de Cenit se conserva; los capítulos nuevos aparecen como «No leído».
- Al entrar a la biblioteca, sale un aviso y Lunita dice que hay capítulos nuevos (el texto está en `config.js` → `lunita.nuevosCapitulos`).
- Si quieres un mensaje especial de Lunita para un capítulo nuevo, agrégalo en `config.js` → `lunita.capitulos` con el título exacto. Si no, usa uno genérico.

Formato que debe respetar el PDF (el mismo de ahora):

- Página 1: la portada.
- Página de título del capítulo: primera línea `CAPÍTULO …`, segunda línea el título y después el versículo, con la referencia en la última línea.
- Las páginas siguientes son el texto del capítulo, hasta el próximo `CAPÍTULO`.
- La última página empieza con `Continuará…`.
- Agrega los capítulos nuevos **al final** (antes de `Continuará…`). Si se insertan en medio, el progreso guardado podría quedar en el capítulo equivocado.

Si algún día cambias el nombre o la ubicación del PDF, actualiza la línea `pdf:` en `js/config.js`.

## 6. Progreso guardado

Se guarda en el navegador de Cenit con la clave `eclipse:v2`: capítulos leídos y en curso, posición de lectura, tamaño de letra, tema, sonido, estrellas y secretos. El progreso de la versión anterior se migra automáticamente. Desde ⚙ Ajustes → *Reiniciar progreso* se puede empezar de cero.

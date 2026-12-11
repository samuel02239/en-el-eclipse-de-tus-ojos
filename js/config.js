/* =====================================================================
   PERSONALIZA AQUÍ — «En el eclipse de tus ojos»
   ---------------------------------------------------------------------
   Todo el contenido editable vive en este archivo. No hace falta tocar
   nada más para cambiar textos, mensajes, fotos, música o colores.
   Puedes usar {para} y {de} dentro de cualquier texto: se reemplazan
   automáticamente por los nombres de abajo.
   ===================================================================== */
window.EC = window.EC || {};

EC.CONFIG = {
  /* ---------- Identidad (valores originales: no cambiar sin permiso) */
  para: 'Cenit',
  de: 'Samuel',
  titulo: 'En el eclipse de tus ojos',
  subtitulo: 'Una historia de amor',
  /* EL LIBRO: para actualizarlo (por ejemplo, con capítulos nuevos) solo
     reemplaza el archivo dentro de la carpeta pdf/ por la versión nueva,
     con el MISMO nombre. La página lo vuelve a leer sola, detecta los
     capítulos nuevos y conserva el progreso de lectura. */
  pdf: 'pdf/En_el_eclipse_de_tus_ojos.pdf',
  lema: 'Porque en tus ojos… encuentro mi universo',

  /* ---------- Carta de bienvenida (texto original) */
  cartaSaludo: 'Para ti, {para}',
  carta: 'Hay historias que se leen y otras que se viven. Esta es de las dos. Escribí cada página pensando en tus ojos, en tu sonrisa y en lo bonito que Dios fue con nosotros. Tómate tu tiempo; no hay prisa. Aquí te espera nuestro primer capítulo.',
  cartaFirma: 'Con amor, {de}',
  botonCarta: 'Entrar a nuestro universo',

  /* ---------- Firma que aparece al pie de la biblioteca (original) */
  firmaBiblioteca: 'Diseñado y programado con amor por {de}',

  /* ---------- Escena final (al terminar el libro) */
  final: {
    texto: 'Y aunque esta historia tenga un final en sus páginas, lo más bonito es todo lo que aún queda por escribir.',
    titulo: 'En el eclipse de tus ojos',
    firma: 'Con amor, {de}.'
  },

  /* ---------- Carta especial (se desbloquea al terminar la lectura)
     desbloqueo: 'final'  → al llegar a la última página del libro
                 un número → al leer esa cantidad de capítulos
     Este texto es una propuesta: {de} puede reescribirlo a su gusto. */
  cartaEspecial: {
    titulo: 'Una carta para cuando termines',
    desbloqueo: 'final',
    texto: [
      'Si estás leyendo esto, es porque llegaste hasta la última página. Gracias por recorrer cada capítulo, por detenerte en cada detalle y por dejar que esta historia te encontrara.',
      'Hay lugares que se convierten en hogar, y hay personas que se convierten en universo. Tú eres el mío.',
      'Este libro termina aquí, pero nosotros no. Lo más bonito todavía está por escribirse, y quiero escribirlo contigo, sin prisa, de la mano de Dios.'
    ],
    firma: 'Siempre tuyo, {de}'
  },

  /* ---------- Lunita, la mascota */
  lunita: {
    nombre: 'Lunita',
    saludo: '¡Hola, {para}! Soy Lunita, te acompaño a leer 🌙',
    // Frases generales (se barajan para no repetirse seguidas)
    frases: [
      'Cada página fue escrita con mucho amor 💛',
      '¿Sabías que eres su universo?',
      'Respira hondo… y sigue leyendo 🌹',
      'Dios escribe las historias más bonitas ✨',
      'Aquí estoy contigo, como en las videollamadas 💕',
      '{de} preparó cada detalle pensando en ti.',
      'Una estrella más para nuestra constelación.',
      'Qué bonito es guardar historias en el corazón.',
      'Hay eclipses que no oscurecen: iluminan 🌘',
      'Yo solo soy una lunita… pero tú eres el cielo entero.',
      'Lee despacio: las cosas bonitas se saborean 🍯',
      '¿Ya viste cómo brilla el sello del sobre? Lo eligió {de} 💌',
      'Me gusta acompañarte. Haces que todo brille más ✨',
      'Shh… creo que este libro tiene secretos escondidos 🤫',
      'Cada capítulo enciende una estrella. ¡Mira el universo!',
      'Las historias de amor de verdad saben esperar 🤍',
      'Si te da sueño, aquí guardo tu página. Lo prometo 🌙',
      'El amor también se escribe en los detalles pequeños.',
      'Tus ojos son el centro de este universo 👀✨',
      'Hoy es un buen día para leer algo bonito.',
      'Todo lo hizo hermoso en su tiempo… y esto también 🌸',
      '¿Sonreíste? Yo creo que sí 😊',
      'Estoy orgullosa de ti por llegar hasta aquí 💫',
      'Esta historia es de dos… y yo soy testigo 🌙'
    ],
    // Consejos de lectura
    consejos: [
      'Consejo: con las flechas ← → del teclado puedes pasar de capítulo.',
      'Consejo: en el celular, desliza la página hacia los lados para cambiar de capítulo.',
      'Consejo: el botón «Aa» cambia el tamaño de la letra y el tono del papel.',
      'Consejo: la luna ☾ activa el modo nocturno, ideal antes de dormir.',
      'Consejo: el modo inmersivo ⛶ deja solo el libro y tú.',
      'Consejo: tu progreso se guarda solito. Puedes volver cuando quieras.',
      'Consejo: toca el título del capítulo para ver tu progreso.'
    ],
    // Mensaje especial al abrir cada capítulo (por título exacto del PDF)
    capitulos: {
      'Dedicatoria': 'Toda historia bonita empieza con una dedicatoria 💛',
      'La primera mirada': 'Un encuentro sin ruido… y Dios ya estaba escribiendo ✨',
      'Algo en común': 'Todo tiene su tiempo… incluso esta historia 🌙',
      'Todo fue casualidad': '¿Casualidad? Mmm… yo creo que no 😌',
      'Aprendiendo a quererte': 'Guarda tu corazón… pero no de esta historia 💕',
      'Mi universo': 'Este capítulo se llama «Mi universo»… adivina por quién 🌌',
      'Pequeños detalles': 'Los detalles pequeños dicen las cosas más grandes 🌹',
      'Después de la sombra': 'Después de la sombra siempre vuelve la luz ☀️',
      'Te sigo eligiendo': 'Elegir cada día también es una forma de amar 💛',
      'Estoy aquí para ti': 'Aquí estoy contigo, como en las videollamadas 💕',
      'La distancia duele': 'La distancia no sabe abrazar… pero el amor sabe esperar 🤍',
      'Escrito en su libro': 'Hay historias que ya estaban escritas en Su libro ✨',
      'Tus ojos': 'Mira cómo brillan tus ojos mientras lees ✨',
      'Tu sonrisa': 'Apuesto a que estás sonriendo ahora mismo 😊',
      'Linda por dentro': 'Lo más bonito de ti se ve con el corazón 💛',
      'Ya haces parte de mi mundo': 'Ya haces parte de su mundo… y del mío también 🌙',
      'Miedo a perderte': 'El perfecto amor echa fuera el temor. Respira 🤍',
      'El eclipse de mi miedo': 'Llegamos al eclipse… ¿lo sientes? 🌘'
    },
    capituloGenerico: 'Qué bonito capítulo… 🌹',
    varios: '¡Ya llevas varios capítulos! 💕',
    celebracion: [
      '¡Capítulo terminado! Una estrella más para nuestra constelación ✨',
      '¡Lo leíste todo! El cielo acaba de brillar un poquito más 🌟',
      '¡Bravo! Otra estrella encendida en tu universo 💫',
      'Terminaste otro capítulo… {de} estaría feliz de verte 💛'
    ],
    biblioteca: [
      'Elige un capítulo… o continúa donde lo dejaste 📖',
      'Toca el libro para abrirlo ✨',
      'Las estrellas doradas son los capítulos que ya leíste 🌟'
    ],
    noche: 'Es tarde… lee un capítulo y a descansar 🌙',
    finalLibro: 'La historia sigue… y Dios aún no suelta la pluma 💛',
    // cuando el PDF trae capítulos nuevos ({n} = cuántos)
    nuevosCapitulos: '¡{de} escribió {n} más! La historia continúa 💛',
    constelacionCompleta: '¡Completaste la constelación! Mira el corazón que se formó 💖',
    despertar: '¡Ay! Me quedé dormidita… 😳',
    temaNoche: 'Modo noche: ideal bajo las estrellas 🌙'
  },

  /* ---------- Cartas secretas escondidas en la experiencia
     donde: cielo (estrella en la portada) · sello (sello de la carta) ·
            indice (corazón junto al título de capítulos) ·
            constelacion (estrella central del universo) ·
            lunita (tocar a Lunita 7 veces seguidas) ·
            pagina (corazón al pie de cada capítulo) */
  secretos: [
    { id: 'cielo', titulo: 'Una estrella escondida', texto: 'Cada estrella de este cielo representa un momento que merece ser recordado.' },
    { id: 'sello', titulo: 'Bajo el sello', texto: 'Hay lugares que se convierten en hogar, y hay personas que se convierten en universo.' },
    { id: 'indice', titulo: 'Entre capítulos', texto: 'Esta historia tiene muchas páginas, pero todas tienen algo en común: tú.' },
    { id: 'constelacion', titulo: 'En el centro del corazón', texto: 'Si alguna vez dudas de lo que vales, mira este cielo: cada estrella se encendió pensando en ti.' },
    { id: 'lunita', titulo: 'Lunita guarda un secreto', texto: 'Psst… {de} me pidió que te cuidara mientras lees. Lo hago con mucho gusto 🌙' },
    { id: 'pagina', titulo: 'Al pie de la página', texto: 'Lo más bonito de este libro no está escrito en sus páginas: está en quien lo lee.' }
  ],

  /* ---------- Galería de recuerdos (opcional)
     1. Copia tus fotos en la carpeta assets/images/
     2. Agrégalas aquí: { src: 'assets/images/foto1.jpg', pie: 'Nuestro primer día' }
     Si la lista está vacía, la galería no aparece. */
  galeria: {
    activa: true,
    titulo: 'Nuestros recuerdos',
    fotos: [
      // { src: 'assets/images/recuerdo-1.jpg', pie: 'El campamento' },
    ]
  },

  /* ---------- Sonido (siempre opcional; nunca suena sin permiso)
     musica: deja '' para usar la música instrumental original generada
             en el navegador, o pon la ruta de un archivo propio con
             licencia, p. ej. 'assets/audio/piano.mp3'. */
  audio: {
    musica: '',
    volumen: 0.55,
    efectos: true
  },

  /* ---------- Colores (paleta celestial) */
  colores: {
    noche: '#080A22',
    cosmos: '#111936',
    galaxia: '#281543',
    vino: '#7D1832',
    oro: '#ECC47E',
    oroMetalico: '#B98A3E',
    rosa: '#E8909F',
    marfil: '#FBF1DE',
    blanco: '#FFFFFF'
  },

  /* ---------- Animaciones y funciones opcionales */
  animaciones: {
    introCompletaSoloPrimeraVez: true, // la 2.ª visita la intro es más breve
    eclipse3D: true,                   // eclipse con Three.js (si el equipo lo soporta)
    rastroDorado: true                 // estela dorada del cursor (solo con ratón)
  },
  funciones: {
    constelacion: true,
    secretos: true,
    cine: true,
    sonido: true,
    galeria: true
  }
};

/* Reemplaza {para} y {de} en un texto */
EC.fmt = (s) => String(s == null ? '' : s)
  .replace(/\{para\}/g, EC.CONFIG.para)
  .replace(/\{de\}/g, EC.CONFIG.de);

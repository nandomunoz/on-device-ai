// Preguntas de la página de ayuda (ayuda.html). Escritas para alguien que no sabe qué es un navegador.
//
// Cada pregunta: { id, topic, q, a, steps?, actions?, keys? }
//   id       ancla del enlace (ayuda.html#id). No la cambies: los avisos de error enlazan aquí (help.js).
//   a        respuesta corta (1–2 frases). Párrafos separados con "\n\n".
//   steps    pasos numerados: "texto" o { text, code } (code = algo para copiar).
//   actions  botones al final: { label, href }. El primero se ve como botón principal.
//   keys     palabras extra para el buscador (cómo lo diría alguien que no sabe el nombre técnico).
const FAQ_TOPICS = [
  ["start", "Para empezar"],
  ["broken", "No me funciona"],
  ["do", "Quiero hacer…"],
  ["privacy", "Privacidad y seguridad"],
  ["server", "Programa en el ordenador (avanzado)"],
];

const CHROME_URL = "https://www.google.com/chrome/";
const EDGE_URL = "https://www.microsoft.com/edge";
const tool = (id, label) => ({ label, href: `example.html?api=${id}` });

const FAQ = [
  // ---------- Para empezar ----------
  {
    id: "que-es", topic: "start", q: "¿Qué es On-Device AI?",
    a: "Es una web con herramientas de inteligencia artificial: preguntar, resumir, escribir, traducir, tapar datos personales o describir fotos.\n\nLa diferencia con ChatGPT es que aquí todo pasa dentro de tu ordenador. Lo que escribes no se envía a internet.",
    actions: [{ label: "Ver las herramientas", href: "./#tools" }],
    keys: "web pagina sirve para que inteligencia artificial",
  },
  {
    id: "es-gratis", topic: "start", q: "¿Es gratis? ¿Tengo que registrarme?",
    a: "Es gratis y no hace falta cuenta, ni correo, ni contraseña. Entras y lo usas.\n\nTampoco hay anuncios.",
    keys: "pagar precio cuesta dinero cuenta registro registrarse usuario contraseña suscripcion",
  },
  {
    id: "que-es-chrome", topic: "start", q: "Yo me meto en internet, ¿qué es Chrome?",
    a: "Chrome es el programa con el que entras a internet. Es de Google. Se reconoce por su icono redondo de colores rojo, amarillo y verde con un círculo azul en el centro.\n\nEdge es lo mismo, pero de Microsoft: viene ya instalado en los ordenadores con Windows y su icono es una ola azul y verde. Esta web puede usar los dos, pero hoy funciona mejor en Chrome: en Edge parte de la IA todavía está en pruebas.",
    actions: [{ label: "Descargar Chrome", href: CHROME_URL }, { label: "Descargar Edge", href: EDGE_URL }],
    keys: "google edge microsoft icono programa internet entrar",
  },
  {
    id: "que-es-un-navegador", topic: "start", q: "¿Qué es un navegador?",
    a: "Es el programa que usas para ver páginas web. Los más conocidos son Chrome, Edge, Safari y Firefox.\n\nSi estás leyendo esto, ya estás usando uno. Para la IA de esta web necesitas Chrome o Edge.",
    keys: "explorador browser programa internet safari firefox",
  },
  {
    id: "que-navegador-uso", topic: "start", q: "¿Cómo sé qué navegador estoy usando?",
    a: "Mira el recuadro de arriba del todo en esta página: te dice qué navegador tienes y si la IA funciona en él.\n\nTambién puedes fijarte en el icono del programa en la barra de abajo de tu pantalla (Windows) o en el Dock (Mac).",
    keys: "saber cual tengo version",
  },
  {
    id: "instalar-chrome", topic: "start", q: "¿Cómo instalo Chrome o Edge?",
    a: "Los dos son gratis. Elige uno.",
    steps: [
      "Pulsa el botón de abajo del que quieras.",
      "Pulsa «Descargar» y abre el archivo que se descarga.",
      "Sigue los pasos de la pantalla. Cuando termine, abre esta web desde el nuevo navegador.",
    ],
    actions: [{ label: "Descargar Chrome", href: CHROME_URL }, { label: "Descargar Edge", href: EDGE_URL }],
    keys: "descargar bajar poner instalacion",
  },
  {
    id: "que-es-el-modelo", topic: "start", q: "¿Qué es eso del «modelo»?",
    a: "El «modelo» es el cerebro de la IA: un archivo grande que el navegador guarda en tu ordenador para poder pensar sin internet.\n\nChrome usa uno llamado Gemini Nano y Edge uno llamado Aion. Se descarga una sola vez y después ya está listo.",
    keys: "cerebro archivo gemini nano aion descarga",
  },
  {
    id: "por-que-descargar", topic: "start", q: "¿Por qué tengo que descargar algo? ¿Cuánto ocupa?",
    a: "Porque la IA funciona dentro de tu ordenador, y para eso necesita tener su «cerebro» (el modelo) guardado en él. Ocupa unos pocos gigas.\n\nAunque ocupa mucho menos, Chrome solo lo descarga si tienes unos 22 GB libres en el disco: quiere que te sobre sitio. Solo se descarga una vez.",
    steps: ["Ve a Configuración y pulsa «Descargar modelos». O úsala directamente: la primera vez que pulses el botón de una herramienta, se descarga sola.", "Espera a que termine la barra. Puedes seguir usando el ordenador mientras."],
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "espacio gigas gb disco ocupa tamaño",
  },
  {
    id: "ia-local", topic: "start", q: "¿Qué significa «IA local» o «en tu dispositivo»?",
    a: "Que la IA trabaja dentro de tu propio ordenador, no en un servidor de una empresa.\n\nPor eso tus textos no salen de tu equipo, y por eso también funciona sin internet una vez descargada.",
    keys: "dispositivo on device equipo propio nube",
  },
  {
    id: "por-que-es-lenta", topic: "start", q: "¿Por qué es más lenta que ChatGPT?",
    a: "ChatGPT funciona en ordenadores enormes de una empresa. Aquí la IA funciona en el tuyo, que es mucho más pequeño. A cambio, nadie ve lo que escribes.\n\nLa primera vez tarda más porque tiene que «despertar». Después va más rápido.",
    steps: ["Cierra programas que no estés usando.", "Usa textos más cortos: cuanto más largo, más tarda.", "Deja la página abierta: la segunda vez va más rápido."],
    keys: "lento lentitud tarda espera rapido rapidez chatgpt",
  },
  {
    id: "instalar-como-app", topic: "start", q: "¿Puedo instalarla como una app?",
    a: "Sí. Se queda como un programa más en tu ordenador, con su icono, y se abre sin buscarla.",
    steps: [
      "En Chrome: pulsa el icono de instalar, a la derecha de la barra de direcciones. Si no lo ves: menú ⋮ → Enviar, guardar y compartir → Instalar página como aplicación.",
      "En Edge: menú «…» → Más herramientas → Aplicaciones → Instalar este sitio como una aplicación.",
      "Acepta. Ya la tienes en el escritorio o en el menú de inicio.",
    ],
    keys: "aplicacion app icono escritorio acceso directo instalar",
  },

  // ---------- No me funciona ----------
  {
    id: "no-funciona-en-mi-navegador", topic: "broken", q: "¿Por qué no funciona en mi navegador?",
    a: "La IA dentro del navegador es muy nueva. Hoy solo la traen Chrome y Edge, en ordenador. Safari, Firefox y otros todavía no.\n\nEn Edge parte de la IA todavía está en pruebas, así que lo más seguro es usar Chrome.",
    steps: [
      "Abre esta web con Chrome o Edge en un ordenador.",
      "Si ya usas Chrome o Edge, actualízalo (mira «¿Cómo actualizo Chrome o Edge?»).",
      "Si no puedes cambiar de navegador, puedes usar un programa gratuito en tu ordenador, como Ollama, que funciona con cualquiera.",
    ],
    actions: [{ label: "Descargar Chrome", href: CHROME_URL }, { label: "Descargar Edge", href: EDGE_URL }],
    keys: "safari firefox opera brave no va no sirve no funciona",
  },
  {
    id: "no-funciona-en-mi-movil", topic: "broken", q: "¿Por qué no funciona en mi móvil?",
    a: "Porque Chrome y Edge todavía no traen la IA en los móviles, ni en Android ni en iPhone. De momento solo funciona en ordenadores.\n\nEn el móvil puedes ver la web, pero las herramientas no se pueden usar.",
    steps: [
      "Abre esta web en un ordenador con Chrome o Edge.",
      "Si tienes un programa de IA en tu ordenador (como Ollama), puedes usarlo desde ahí.",
    ],
    keys: "movil celular telefono android iphone smartphone no va",
  },
  {
    id: "no-funciona-en-tablet", topic: "broken", q: "¿Y en mi tablet o iPad?",
    a: "Tampoco, de momento. En las tablets pasa lo mismo que en los móviles: los navegadores aún no traen la IA.\n\nEn el iPad, además, todos los navegadores (también Chrome) funcionan por dentro como Safari, que no la tiene.",
    steps: ["Usa un ordenador con Chrome o Edge."],
    keys: "tablet ipad tableta android",
  },
  {
    id: "tengo-chrome-y-no-funciona", topic: "broken", q: "Tengo Chrome (o Edge) y me dice que no funciona, ¿por qué?",
    a: "Suele ser por una de estas razones: el navegador no está actualizado, falta descargar el modelo, o tu ordenador no cumple los requisitos. El recuadro de arriba de esta página te dice cuál es tu caso.",
    steps: [
      "Actualiza el navegador y reinícialo.",
      "Si usas Edge, prueba con Chrome: en Edge varias herramientas todavía están en pruebas.",
      "Abre Configuración y mira si pone «Falta descargar». Si es así, pulsa «Descargar modelos».",
      "Comprueba que tienes unos 22 GB libres en el disco.",
      "Si estás en un ordenador del trabajo, puede que tu empresa lo tenga bloqueado.",
    ],
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "chrome edge dice que no funciona no va aviso error",
  },
  {
    id: "actualizar-navegador", topic: "broken", q: "¿Cómo actualizo Chrome o Edge?",
    a: "Los dos se actualizan casi solos, pero puedes forzarlo.",
    steps: [
      "En Chrome: pulsa los tres puntos ⋮ arriba a la derecha → Ayuda → Información de Google Chrome.",
      "En Edge: pulsa los tres puntos … arriba a la derecha → Ayuda y comentarios → Acerca de Microsoft Edge.",
      "Espera a que busque y descargue la actualización.",
      "Pulsa «Reiniciar». Se vuelven a abrir tus pestañas.",
    ],
    keys: "actualizar actualizacion version nueva reiniciar",
  },
  {
    id: "tu-equipo-no-puede", topic: "broken", q: "Me dice «Tu equipo no puede usar…», ¿qué le pasa a mi ordenador?",
    a: "No está roto. El navegador dice que tu ordenador no llega a lo mínimo que pide su IA.\n\nChrome pide unos 22 GB libres en el disco y, además, 16 GB de memoria o una tarjeta gráfica de más de 4 GB.",
    steps: [
      "Libera espacio: hacen falta unos 22 GB libres. Vacía la papelera y borra descargas antiguas.",
      "Cierra programas y pestañas que no uses y recarga la página.",
      "Si tu ordenador es antiguo o pequeño, puede que no llegue. Un programa como Ollama a veces funciona donde el navegador no.",
    ],
    keys: "equipo ordenador no puede requisitos memoria espacio grafica viejo antiguo",
  },
  {
    id: "falta-descargar-el-modelo", topic: "broken", q: "Me dice «Falta descargar el modelo», ¿qué hago?",
    a: "Tu navegador tiene la IA, pero aún no ha bajado su «cerebro». Solo hay que descargarlo una vez.",
    steps: [
      "Ve a Configuración y pulsa «Descargar modelos». O pulsa el botón de la herramienta (por ejemplo «Resumir»): la primera vez lo descarga solo.",
      "Espera a que termine la barra. Puede tardar varios minutos según tu internet.",
      "Cuando termine, la herramienta se pone «Lista».",
    ],
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "falta descargar modelo bajar",
  },
  {
    id: "descarga-cortada", topic: "broken", q: "La descarga se ha cortado o va muy lenta",
    a: "El modelo pesa varios gigas, así que con una conexión lenta tarda. Si se corta, se puede seguir.",
    steps: [
      "Comprueba que tienes internet.",
      "Vuelve a pulsar «Descargar modelos» en Configuración, o el botón de la herramienta. Normalmente sigue donde se quedó.",
      "No cierres el navegador mientras descarga.",
      "Si usas datos del móvil, mejor espera a tener wifi.",
    ],
    keys: "descarga cortada parada lenta atascada no avanza internet wifi",
  },
  {
    id: "el-navegador-no-responde", topic: "broken", q: "Me dice «El navegador no responde»",
    a: "Le preguntamos al navegador por la IA y no contestó a tiempo. Suele pasar con navegadores que van dentro de otros programas, o en ordenadores muy ocupados.",
    steps: [
      "Abre la web en Chrome o Edge normales, no dentro de otro programa.",
      "Recarga la página.",
      "Si tu ordenador va lento, dale más tiempo en Configuración → Opciones avanzadas.",
    ],
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "no responde colgado bloqueado tiempo",
  },
  {
    id: "no-pasa-nada", topic: "broken", q: "Le doy al botón y no pasa nada, o tarda mucho",
    a: "La primera vez la IA tarda en «despertar», a veces más de un minuto. Mira si debajo del botón pone «Preparando la IA…»: eso es que está trabajando.",
    steps: [
      "Espera un poco: la primera vez es la más lenta.",
      "Si quieres parar, pulsa «Cancelar».",
      "Prueba con un texto más corto.",
      "Si sigue sin hacer nada, recarga la página.",
    ],
    keys: "boton no pasa nada tarda espera cargando no hace nada",
  },
  {
    id: "texto-demasiado-largo", topic: "broken", q: "Me dice «El texto es demasiado largo»",
    a: "La IA de tu ordenador solo puede leer de una vez un texto de cierto tamaño (unas pocas páginas).",
    steps: ["Divide el texto en partes y úsalas de una en una.", "Quita lo que no haga falta: firmas, textos repetidos, etc."],
    keys: "largo grande limite demasiado paginas",
  },
  {
    id: "unas-si-otras-no", topic: "broken", q: "Unas herramientas funcionan y otras no, ¿por qué?",
    a: "Cada herramienta llega al navegador por separado. Puede que tu versión ya traiga «Resumir» pero todavía no «Escribir», por ejemplo.",
    steps: ["Actualiza el navegador: cada versión trae más herramientas.", "En la portada, las que no puedes usar se ven apagadas y tienen «Cómo activarla»."],
    actions: [{ label: "Ver las herramientas", href: "./#tools" }],
    keys: "algunas unas si otras no apagadas gris desactivada",
  },
  {
    id: "contesta-en-otro-idioma", topic: "broken", q: "Me contesta en otro idioma",
    a: "Puedes elegir en qué idioma te responde la IA.",
    steps: ["Ve a Configuración.", "En «Tus valores por defecto», elige el idioma de las respuestas.", "Para traducir un texto concreto, usa la herramienta Traducir."],
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "idioma ingles responde en otro lengua español",
  },
  {
    id: "se-inventa-cosas", topic: "broken", q: "La respuesta tiene errores o se inventa cosas",
    a: "Les pasa a todas las IA, y más a las pequeñas como esta. Son buenas resumiendo, corrigiendo o traduciendo, pero no te fíes de datos, fechas o nombres sin comprobarlos.",
    steps: ["Revisa siempre la respuesta antes de usarla.", "Pide cosas concretas y da el texto en el que debe basarse.", "Si algo es importante (salud, dinero, leyes), consúltalo con una persona."],
    keys: "error errores mal inventa miente equivoca falso",
  },
  {
    id: "ayer-funcionaba", topic: "broken", q: "Ayer funcionaba y hoy no",
    a: "A veces el navegador se actualiza, o borra el modelo: pasa si el disco se llena o si llevas más de un mes sin usarlo. Se puede volver a descargar.",
    steps: [
      "Recarga la página.",
      "Abre Configuración y mira si pone «Falta descargar». Si es así, vuelve a descargar.",
      "Comprueba que te quedan unos 22 GB libres en el disco.",
      "Reinicia el navegador.",
    ],
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "antes funcionaba ya no dejo de funcionar ayer hoy",
  },

  // ---------- Quiero hacer… ----------
  {
    id: "quiero-preguntar", topic: "do", q: "Quiero preguntarle algo a la IA",
    a: "Usa «Preguntar a la IA». Escribe tu pregunta como se la harías a una persona.",
    actions: [tool("prompt", "Abrir Preguntar")],
    keys: "preguntar pregunta chat hablar conversar consulta duda",
  },
  {
    id: "quiero-resumir", topic: "do", q: "Quiero resumir un texto largo",
    a: "Usa «Resumir texto». Pega el texto y elige si lo quieres en puntos o en un párrafo, y si corto o largo.",
    actions: [tool("summarizer", "Abrir Resumir")],
    keys: "resumir resumen corto acortar puntos clave",
  },
  {
    id: "quiero-escribir", topic: "do", q: "Quiero escribir un correo, una carta o un mensaje",
    a: "Usa «Escribir texto». Cuéntale qué necesitas («un correo para pedir un día libre») y te lo escribe. Puedes elegir el tono: formal, normal o cercano.\n\nSi la ves apagada, tu navegador todavía no la trae: pídeselo a «Preguntar a la IA».",
    actions: [tool("writer", "Abrir Escribir")],
    keys: "escribir redactar correo email carta mensaje whatsapp texto nuevo",
  },
  {
    id: "quiero-mejorar", topic: "do", q: "Quiero mejorar o corregir un texto que ya tengo",
    a: "Usa «Mejorar texto». Pega tu texto y te lo devuelve más claro, más formal o más corto, según elijas.\n\nSi la ves apagada, tu navegador todavía no la trae: pega el texto en «Preguntar a la IA» y pídele que lo mejore.",
    actions: [tool("rewriter", "Abrir Mejorar")],
    keys: "mejorar corregir faltas ortografia reescribir cambiar formal",
  },
  {
    id: "quiero-traducir", topic: "do", q: "Quiero traducir un texto",
    a: "Usa «Traducir texto». Elige de qué idioma a qué idioma y pega el texto. Cada idioma se descarga la primera vez que lo usas.",
    actions: [tool("translator", "Abrir Traducir")],
    keys: "traducir traduccion traductor idioma ingles frances",
  },
  {
    id: "quiero-saber-el-idioma", topic: "do", q: "Quiero saber en qué idioma está un texto",
    a: "Usa «Detectar idioma». Pega el texto y te dice qué idioma es y lo segura que está.",
    actions: [tool("detector", "Abrir Detectar idioma")],
    keys: "idioma detectar saber que lengua es",
  },
  {
    id: "quiero-tapar-datos", topic: "do", q: "Quiero quitar mis datos personales antes de pegar un texto en ChatGPT",
    a: "Usa «Tapar datos personales». Cambia nombres, teléfonos, DNI, cuentas, direcciones o contraseñas por etiquetas como {{NOMBRE 1}}. Pegas eso en ChatGPT, y luego puedes volver a poner los datos reales en su respuesta.",
    actions: [tool("anonymizer", "Abrir Tapar datos")],
    keys: "tapar ocultar quitar borrar datos personales anonimizar chatgpt privacidad nombres dni",
  },
  {
    id: "quiero-describir-foto", topic: "do", q: "Quiero que me describa una foto",
    a: "Usa «Describir una foto». Sube o pega una foto y te da una frase corta (texto alternativo, para webs y redes) y una descripción más completa.",
    actions: [tool("describer", "Abrir Describir")],
    keys: "foto imagen describir texto alternativo alt ciego",
  },
  {
    id: "ver-historial", topic: "do", q: "Quiero ver lo que hice antes (historial)",
    a: "Al final de cada herramienta están tus últimas respuestas. Pulsa «Ver más» para ver las anteriores. Se guardan solo en tu ordenador.",
    keys: "historial antes anterior guardado recuperar respuestas",
  },
  {
    id: "modo-oscuro", topic: "do", q: "Quiero poner la web en modo oscuro",
    a: "Pulsa el botón de la luna, arriba a la derecha. Para volver al modo claro, pulsa el sol.\n\nEn Configuración → Apariencia también puedes dejarlo en «Automático», para que siga lo que tenga tu ordenador.",
    keys: "oscuro noche negro claro tema colores luna sol",
  },
  {
    id: "sin-internet", topic: "do", q: "¿Puedo usarla sin internet?",
    a: "Sí, una vez que hayas descargado el modelo y abierto la web al menos una vez con internet. Después funciona aunque te quedes sin conexión.\n\nTraducir a un idioma nuevo sí necesita internet la primera vez, para descargarlo.",
    keys: "sin internet offline conexion avion wifi",
  },

  // ---------- Privacidad ----------
  {
    id: "se-envian-mis-textos", topic: "privacy", q: "¿Mis textos se envían a algún sitio?",
    a: "No. La IA trabaja dentro de tu ordenador y esta web no envía lo que escribes a ningún servidor, ni nuestro ni de otros.\n\nSolo se usa internet para descargar la web y el modelo la primera vez.",
    keys: "envia enviar servidor nube seguro privado espiar",
  },
  {
    id: "guardais-lo-que-escribo", topic: "privacy", q: "¿Guardáis lo que escribo?",
    a: "Nosotros no guardamos nada: no tenemos servidores ni cuentas.\n\nTu historial de respuestas se guarda solo en tu propio ordenador, para que puedas verlo luego. Puedes apagarlo o borrarlo cuando quieras.",
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "guardar guardan almacenan datos registro",
  },
  {
    id: "borrar-historial", topic: "privacy", q: "¿Cómo borro mi historial?",
    a: "Desde Configuración.",
    steps: ["Ve a Configuración.", "Abre «Opciones avanzadas».", "En «Historial», pulsa «Borrar historial» y confirma.", "Si no quieres que se guarde más, desactiva «Guardar mis respuestas en este dispositivo»."],
    actions: [{ label: "Abrir Configuración", href: "settings.html" }],
    keys: "borrar eliminar quitar historial limpiar",
  },
  {
    id: "es-seguro-pegar-datos", topic: "privacy", q: "¿Es seguro pegar mis datos personales?",
    a: "Aquí sí, porque nada sale de tu ordenador. Donde hay que tener cuidado es al pegarlos en IA de internet como ChatGPT.\n\nPara eso tienes «Tapar datos personales»: quita tus datos antes de copiar el texto a otra IA.",
    actions: [tool("anonymizer", "Abrir Tapar datos")],
    keys: "seguro datos personales dni banco contraseña peligro",
  },
  {
    id: "google-ve-lo-que-escribo", topic: "privacy", q: "¿Google (o Microsoft) ve lo que escribo?",
    a: "La IA de Chrome y la de Edge funcionan dentro de tu ordenador: lo que escribes en esta web se procesa ahí y esta web no se lo manda a nadie.\n\nOtra cosa es lo que hagas en otras webs o con tu cuenta de Google: eso depende de ellos.",
    keys: "google microsoft ve espia lee escribo",
  },

  // ---------- Programa en el ordenador ----------
  {
    id: "que-es-un-programa-de-ia", topic: "server", q: "¿Qué es «un programa de IA en tu equipo»?",
    a: "Es otra forma de usar la web: en vez de la IA del navegador, usas un programa gratuito instalado en tu ordenador, como Ollama o LM Studio.\n\nSirve si tu navegador no trae IA, porque funciona con cualquier navegador. Es más avanzado: hay que instalarlo y descargar un modelo.",
    actions: [{ label: "Elegir en Configuración", href: "settings.html#h-provider" }],
    keys: "programa servidor local ollama lm studio alternativa",
  },
  {
    id: "instalar-ollama", topic: "server", q: "¿Cómo instalo Ollama?",
    a: "Ollama es gratuito y funciona en Windows, Mac y Linux.",
    steps: [
      "Descárgalo de ollama.com e instálalo.",
      { text: "Abre la terminal y descarga un modelo (ocupa unos 2 GB):", code: "ollama pull llama3.2" },
      "En esta web, ve a Configuración → «¿Dónde funciona tu IA?» y elige «En un programa de tu equipo» → Ollama.",
    ],
    actions: [{ label: "Ir a ollama.com", href: "https://ollama.com/download" }, { label: "Abrir Configuración", href: "settings.html#h-provider" }],
    keys: "ollama instalar descargar terminal",
  },
  {
    id: "no-encontramos-tu-programa", topic: "server", q: "Me dice «No encontramos tu programa de IA»",
    a: "La web intenta hablar con tu programa (Ollama, LM Studio…) y no contesta.",
    steps: [
      "Abre el programa y espera unos segundos.",
      "Comprueba en Configuración que la dirección es la de tu programa.",
      { text: "Si abriste esta web desde internet, Ollama tiene que permitirlo. En Mac o Linux, ciérralo y ábrelo así desde la terminal:", code: `OLLAMA_ORIGINS=${location.origin} ollama serve` },
      { text: "En Windows: cierra Ollama, busca «variables de entorno» en el menú Inicio, crea una llamada OLLAMA_ORIGINS con este valor y vuelve a abrir Ollama:", code: location.origin },
    ],
    actions: [{ label: "Abrir Configuración", href: "settings.html#h-provider" }],
    keys: "no encontramos programa ollama no conecta conexion",
  },
  {
    id: "le-falta-un-modelo", topic: "server", q: "Me dice «A tu programa le falta un modelo»",
    a: "Tu programa está abierto, pero no tiene ningún modelo (el «cerebro») descargado.",
    steps: [{ text: "Abre la terminal y escribe esto (ocupa unos 2 GB):", code: "ollama pull llama3.2" }, "Vuelve aquí y recarga la página."],
    keys: "falta modelo ollama pull programa",
  },
  {
    id: "que-modelo-descargo", topic: "server", q: "¿Qué modelo descargo?",
    a: "Para empezar, uno pequeño: llama3.2 (unos 2 GB) va bien en casi cualquier ordenador. Para describir fotos necesitas uno que entienda imágenes, como gemma3.\n\nSi tu ordenador es potente, los modelos más grandes responden mejor, pero ocupan y tardan más.",
    steps: [{ text: "Pequeño y rápido:", code: "ollama pull llama3.2" }, { text: "Entiende fotos:", code: "ollama pull gemma3" }],
    keys: "modelo cual elegir mejor llama gemma tamaño",
  },
  {
    id: "lm-studio-u-otro", topic: "server", q: "¿Puedo usar LM Studio u otro programa?",
    a: "Sí. Funciona con cualquier programa que hable «el idioma de OpenAI» (lo dice en su web): LM Studio, llama.cpp, Jan…",
    steps: [
      "Abre tu programa y activa su servidor local (en LM Studio: pestaña Developer → Start Server).",
      "En Configuración → «En un programa de tu equipo», elige LM Studio o escribe su dirección.",
    ],
    actions: [{ label: "Abrir Configuración", href: "settings.html#h-provider" }],
    keys: "lm studio llama cpp jan otro programa openai servidor",
  },
];

// Las más comunes: se ofrecen cuando el buscador no encuentra nada.
const FAQ_COMMON = ["no-funciona-en-mi-navegador", "no-funciona-en-mi-movil", "tengo-chrome-y-no-funciona", "que-es-el-modelo", "por-que-es-lenta"];

// Palabras que significan lo mismo para quien busca (sin tildes, en minúscula).
const FAQ_SYNONYMS = [
  ["movil", "celular", "telefono", "smartphone", "iphone", "android", "tablet", "tableta", "ipad"],
  ["navegador", "chrome", "edge", "explorador", "browser", "internet", "google", "safari", "firefox"],
  ["ordenador", "computadora", "computador", "pc", "portatil", "laptop", "equipo", "mac", "windows"],
  ["modelo", "cerebro", "gemini", "nano"],
  ["funciona", "va", "anda", "sirve", "arranca", "carga", "abre"],
  ["error", "fallo", "falla", "problema", "aviso", "mensaje"],
  ["lento", "lenta", "tarda", "lentitud", "espera", "rapido"],
  ["gratis", "gratuito", "pagar", "precio", "cuesta", "dinero"],
  ["privacidad", "privado", "seguro", "seguridad", "espia", "envia"],
  ["descargar", "descarga", "bajar", "instalar"],
  ["resumir", "resumen", "acortar"],
  ["traducir", "traduccion", "traductor"],
  ["escribir", "redactar", "correo", "email", "carta"],
  ["mejorar", "corregir", "reescribir", "ortografia"],
  ["foto", "imagen", "fotografia", "describir"],
  ["borrar", "eliminar", "quitar", "limpiar"],
  ["historial", "anterior", "guardado"],
  ["ollama", "lmstudio", "programa", "servidor"],
  ["oscuro", "noche", "tema", "claro"],
  ["app", "aplicacion"],
  ["tapar", "ocultar", "anonimizar", "esconder"],
];

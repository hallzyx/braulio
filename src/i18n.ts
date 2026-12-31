export type Lang = "es" | "en";

export const LANG_COOKIE = "braulio-lang";

/** A saved choice wins. Otherwise Spanish only if the browser's first language is Spanish. */
export function resolveLang(saved: string | undefined, acceptLanguage: string | null): Lang {
  if (saved === "es" || saved === "en") return saved;
  const first = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter((l) => l.tag && l.q > 0)
    .sort((a, b) => b.q - a.q)[0];
  return first && /^es(-|$)/.test(first.tag) ? "es" : "en";
}

const es = {
  metaTitle: "Braulio · Cuentos en braille hechos en casa",
  metaDescription:
    "Braulio convierte lo que le cuentas en un cuento en braille que haces en casa, con cartulina y un lapicero sin tinta. Es gratis.",
  switchLabel: "Cambiar a inglés",
  nav: { how: "Cómo funciona", kit: "El kit", voice: "La voz", create: "Crear un cuento" },
  hero: {
    title: "Cuéntalo tú. Que lo lea con sus dedos.",
    text: "Braulio convierte lo que le cuentas en un cuento en braille que haces en casa, con cartulina y un lapicero sin tinta. Es gratis.",
    how: "Ver cómo se hace",
  },
  why: {
    title: "Quieres leerle un cuento y no sabes braille",
    p1: "Un libro en braille, una regleta o un punzón no siempre están al alcance. Y aprender todo el braille antes de empezar parece demasiado.",
    p2: "No tienes que esperar. Empieza con una palabra, sigue con un cuento corto y aprende las letras en el camino.",
  },
  steps: {
    title: "De tu voz a sus dedos",
    items: [
      { title: "Cuéntalo", text: "Un tema o algo que les pasó. Hablando o escribiendo." },
      { title: "Revisa lo que entendió", text: "Quitas, corriges o agregas detalles, y eliges el largo." },
      { title: "Imprime y punza", text: "Sale una plantilla en espejo. Marcas cada punto por atrás." },
      { title: "Voltea y lean juntos", text: "Los puntos quedan en relieve. Una guía te dice cada letra." },
    ],
  },
  kit: {
    title: "El kit se arma con lo que hay en casa",
    text: "Dile cuánto mide tu cartulina y te muestra cuántas hojas A4 salen y por dónde cortar. De una de 50\u00a0×\u00a065\u00a0cm salen cuatro.",
    cta: "Medir mi cartulina",
    items: { card: "Cartulina", pen: "Lapicero sin tinta", cloth: "Trapo doblado", ruler: "Regla y tijeras" },
  },
  voice: {
    title: "Escucha todo lo que cuentas",
    p1: "Con un tema corto hace un cuento sencillo. Con una anécdota, usa sus nombres, su lugar y su final.",
    p2: "Si algo no coincide, te pregunta. No lo inventa.",
    example: "Un ejemplo",
    said: "“Fuimos donde la abuela y sonó un trueno. Lola se asustó, pero Toby se quedó a su lado.”",
    reply: "¿Hacemos un cuento de cómo Toby acompañó a Lola la tarde del trueno?",
  },
  letters: {
    title: "Mientras tanto, aprendan las letras",
    text: "Pega lentejas, botones o bolitas de papel en una celda gigante. Cuando la reconozca con los dedos, pasen a una más pequeña.",
    cta: "Practicar las letras",
  },
  end: {
    title: "¿Qué les pasó hoy?",
    text: "Cuéntaselo a Braulio. Esta noche puede ser su cuento.",
    kit: "Arma tu kit",
    letters: "Aprende las letras",
    read: "Lean juntos",
  },
  soon: { title: "Muy pronto", text: "Estamos construyendo esta parte de Braulio.", back: "Volver al inicio" },
  art: {
    hero: "Maqueta de cartulina: un perrito con capa roja junto a una hoja que dice hola en braille",
    braille: "La palabra hola en braille, con cada letra debajo",
    voice: "Torres de cartulina que suben con la voz",
    list: "Una hoja de cartulina con la lista de detalles del cuento",
    punch: "Un lapicero punza la plantilla de derecha a izquierda, sobre la cartulina y el trapo",
    flip: "La cartulina volteada, con la palabra hola en relieve y al derecho",
    sheets: "Cartulina de 50 por 65 centímetros con cuatro hojas A4 que se levantan de ella",
  },
};

export type Dictionary = typeof es;

const en: Dictionary = {
  metaTitle: "Braulio · Braille stories made at home",
  metaDescription:
    "Braulio turns what you tell it into a braille story you make at home, with card stock and a pen that has no ink. It's free.",
  switchLabel: "Switch to Spanish",
  nav: { how: "How it works", kit: "The kit", voice: "The voice", create: "Create a story" },
  hero: {
    title: "You tell it. Your child reads it by touch.",
    text: "Braulio turns what you tell it into a braille story you make at home, with card stock and a pen that has no ink. It's free.",
    how: "See how it's made",
  },
  why: {
    title: "You want to read them a story, but you don't know braille",
    p1: "A braille book, a slate or a stylus isn't always within reach. And learning all of braille before you start feels like too much.",
    p2: "You don't have to wait. Start with one word, move on to a short story, and learn the letters along the way.",
  },
  steps: {
    title: "From your voice to their fingers",
    items: [
      { title: "Tell it", text: "A topic, or something that happened to you. Speak or type." },
      { title: "Check what it understood", text: "Remove, fix or add details, and choose the length." },
      { title: "Print and punch", text: "You get a mirrored template. Mark each dot from the back." },
      { title: "Flip it and read together", text: "The dots come out raised. A guide tells you each letter." },
    ],
  },
  kit: {
    title: "Build the kit with what you have at home",
    text: "Tell it the size of your card stock and it shows how many A4 sheets you get and where to cut. A 50\u00a0×\u00a065\u00a0cm sheet gives you four.",
    cta: "Measure my card stock",
    items: { card: "Card stock", pen: "Pen with no ink", cloth: "Folded cloth", ruler: "Ruler and scissors" },
  },
  voice: {
    title: "It listens to everything you tell it",
    p1: "From a short topic it makes a simple story. From an anecdote, it uses your names, your place and your ending.",
    p2: "If something doesn't add up, it asks. It doesn't make it up.",
    example: "An example",
    said: "“We went to Grandma's and there was thunder. Lola got scared, but Toby stayed by her side.”",
    reply: "Shall we make a story about how Toby kept Lola company the afternoon of the thunder?",
  },
  letters: {
    title: "Meanwhile, learn the letters together",
    text: "Glue lentils, buttons or paper balls into a giant cell. When they can recognize it by touch, move to a smaller one.",
    cta: "Practice the letters",
  },
  end: {
    title: "What happened today?",
    text: "Tell Braulio. It could be tonight's story.",
    kit: "Build your kit",
    letters: "Learn the letters",
    read: "Read together",
  },
  soon: { title: "Coming soon", text: "We're still building this part of Braulio.", back: "Back to home" },
  art: {
    hero: "Card stock model: a puppy in a red cape next to a sheet that says hello in braille",
    braille: "The word hello in braille, with each letter below",
    voice: "Card stock towers rising with the voice",
    list: "A card stock sheet with the list of story details",
    punch: "A pen punches the template from right to left, over the card stock and the cloth",
    flip: "The card stock flipped over, with the word hello raised and the right way round",
    sheets: "A 50 by 65 centimetre sheet of card stock with four A4 sheets lifting off it",
  },
};

export const dictionaries: Record<Lang, Dictionary> = { es, en };

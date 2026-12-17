import type { ColorName } from './intent';

/** Minúsculas, sin tildes ni puntuación. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Clase COCO -> formas en español (ya normalizadas)
const SPANISH: Record<string, string[]> = {
  person: ['persona', 'gente', 'humano'],
  bicycle: ['bicicleta', 'bici'],
  car: ['coche', 'auto', 'carro'],
  motorcycle: ['moto', 'motocicleta'],
  airplane: ['avion'],
  bus: ['autobus', 'colectivo'],
  train: ['tren'],
  truck: ['camion'],
  boat: ['barco', 'bote'],
  'traffic light': ['semaforo'],
  'fire hydrant': ['hidrante'],
  'stop sign': ['senal de pare'],
  'parking meter': ['parquimetro'],
  bench: ['banco', 'banca'],
  bird: ['pajaro', 'ave'],
  cat: ['gato', 'gata'],
  dog: ['perro', 'perra'],
  horse: ['caballo'],
  sheep: ['oveja'],
  cow: ['vaca'],
  elephant: ['elefante'],
  bear: ['oso'],
  zebra: ['cebra'],
  giraffe: ['jirafa'],
  backpack: ['mochila'],
  umbrella: ['paraguas', 'sombrilla'],
  handbag: ['cartera', 'bolso'],
  tie: ['corbata'],
  suitcase: ['valija', 'maleta'],
  frisbee: [],
  skis: ['esquis'],
  snowboard: [],
  'sports ball': ['pelota', 'balon'],
  kite: ['cometa', 'barrilete'],
  'baseball bat': ['bate'],
  'baseball glove': ['guante'],
  skateboard: ['patineta', 'skate'],
  surfboard: ['tabla de surf'],
  'tennis racket': ['raqueta'],
  bottle: ['botella'],
  'wine glass': ['copa'],
  cup: ['taza', 'vaso'],
  fork: ['tenedor'],
  knife: ['cuchillo'],
  spoon: ['cuchara'],
  bowl: ['bol', 'tazon', 'cuenco'],
  banana: ['platano'],
  apple: ['manzana'],
  sandwich: [],
  orange: ['naranja'],
  broccoli: ['brocoli'],
  carrot: ['zanahoria'],
  'hot dog': ['pancho', 'perro caliente'],
  pizza: [],
  donut: ['dona'],
  cake: ['torta', 'pastel'],
  chair: ['silla'],
  couch: ['sofa', 'sillon'],
  'potted plant': ['planta', 'maceta'],
  bed: ['cama'],
  'dining table': ['mesa'],
  toilet: ['inodoro', 'bano'],
  tv: ['televisor', 'television', 'tele', 'monitor', 'pantalla'],
  laptop: ['notebook', 'portatil', 'computadora', 'ordenador'],
  mouse: ['raton'],
  remote: ['control remoto', 'control'],
  keyboard: ['teclado'],
  'cell phone': ['celular', 'telefono', 'movil'],
  microwave: ['microondas'],
  oven: ['horno'],
  toaster: ['tostadora'],
  sink: ['lavabo', 'pileta', 'fregadero'],
  refrigerator: ['heladera', 'refrigerador', 'nevera'],
  book: ['libro'],
  clock: ['reloj'],
  vase: ['florero', 'jarron'],
  scissors: ['tijera'],
  'teddy bear': ['oso de peluche', 'peluche'],
  'hair drier': ['secador'],
  toothbrush: ['cepillo de dientes', 'cepillo'],
};

const COLOR_WORDS: Record<string, ColorName> = {
  rojo: 'red', roja: 'red', rojos: 'red', rojas: 'red', red: 'red',
  azul: 'blue', azules: 'blue', blue: 'blue',
  verde: 'green', verdes: 'green', green: 'green',
  amarillo: 'yellow', amarilla: 'yellow', amarillos: 'yellow', amarillas: 'yellow', yellow: 'yellow',
};

// Términos más largos primero: "oso de peluche" antes que "oso"
const TERMS = Object.entries(SPANISH)
  .flatMap(([cls, words]) => [cls, ...words].map((term) => ({ term, cls })))
  .sort((a, b) => b.term.length - a.term.length);

/** Busca un objeto conocido como palabra completa (admite plural). */
export function findCocoClass(text: string): string | null {
  const t = ` ${normalize(text)} `;
  for (const { term, cls } of TERMS) {
    if (new RegExp(` ${term}(s|es)? `).test(t)) return cls;
  }
  return null;
}

export function findColor(text: string): ColorName | null {
  for (const word of normalize(text).split(' ')) {
    if (Object.hasOwn(COLOR_WORDS, word)) return COLOR_WORDS[word];
  }
  return null;
}

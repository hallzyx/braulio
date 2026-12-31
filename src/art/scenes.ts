import { walk } from "./drawings";

/*
 * Storybook illustrations in the Cartulina 3D style: isometric cardboard boxes on a tile.
 * x runs down to the right, y down to the left and z up. Boxes are listed back to front.
 */
type Box = [x: number, y: number, z: number, width: number, depth: number, height: number, color: string, front?: number];

const UNIT = 20;
const WHITE = "#FFFFFF", RED = "#C9202F", GOLD = "#FFC629", BLUE = "#1D4FB8", GREEN = "#2E9E5B", LEAF = "#1F7A45";
const TRUNK = "#8A5F22", GRAY = "#A9BACB", WATER = "#3F86D8", FOAM = "#BFE0F7", NIGHT = "#2B4A6B";

const shade = (color: string, by: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * by).toString(16).padStart(2, "0")).join("");

const face = (points: number[][], color: string) => {
  const flat = points.map(([x, y, z]) => `${((x - y) * 0.866 * UNIT).toFixed(1)},${(((x + y) / 2 - z) * UNIT).toFixed(1)}`);
  return `<polygon points="${flat.join(" ")}" fill="${color}" stroke="${color}" stroke-width="0.6" stroke-linejoin="round"/>`;
};

const draw = ([x, y, z, w, d, h, color, front = 0.84]: Box) => {
  const [r, f, t] = [x + w, y + d, z + h];
  return (
    face([[x, f, z], [r, f, z], [r, f, t], [x, f, t]], shade(color, front)) +
    face([[r, y, z], [r, f, z], [r, f, t], [r, y, t]], shade(color, 0.68)) +
    face([[x, y, t], [r, y, t], [r, f, t], [x, f, t]], color)
  );
};

const scene = (floor: string, ...boxes: Box[]) =>
  `<svg aria-hidden="true" viewBox="-132 -92 316 284">${([[0, 0, -0.6, 10, 7, 0.6, floor], ...boxes] as Box[]).map(draw).join("")}</svg>`;

const tree = (x: number, y: number, z = 0): Box[] => [
  [x + 0.35, y + 0.35, z, 0.4, 0.4, 0.7, TRUNK],
  [x, y, z + 0.7, 1.1, 1.1, 1.3, LEAF],
  [x + 0.2, y + 0.2, z + 2, 0.7, 0.7, 0.5, LEAF],
];
const cloud = (x: number, y: number, z: number, color = WHITE): Box[] => [
  [x, y, z, 2.4, 1.1, 0.5, color],
  [x + 0.5, y, z + 0.5, 1.2, 1.1, 0.5, color],
];
const flower = (x: number, y: number, color: string): Box[] => [
  [x + 0.2, y + 0.2, 0, 0.15, 0.15, 0.7, LEAF],
  [x, y, 0.7, 0.55, 0.55, 0.35, color],
];
const dot = (x: number, y: number, color = RED): Box => [x, y, 0, 0.6, 0.6, 0.3, color];
/** A small standing picture: every "x" is one cardboard cube, lit from the front so it reads clearly. */
const sprite = (rows: string[], x: number, y: number, z: number, size: number, color: string): Box[] =>
  [...rows].reverse().flatMap((row, up) =>
    [...row].flatMap((cell, i): Box[] => (cell === "x" ? [[x + i * size, y, z + up * size, size, size, size, color, 1]] : [])),
  );

const HEART = [" xx xx ", "xxxxxxx", "xxxxxxx", " xxxxx ", "  xxx  ", "   x   "];
const MOON = [" xxx ", "xxx  ", "xx   ", "xxx  ", " xxx "];
const SUN = ["x  x  x", "  xxx  ", " xxxxx ", "xxxxxxx", " xxxxx ", "  xxx  ", "x  x  x"];
const BOLT = ["  xx", " xx ", "xxxx", "  x ", " x  "];

const SCENES = {
  dog: { sky: "#D6F0EB", art: walk },
  storm: {
    sky: "#C3D3E2",
    art: scene(GREEN, ...tree(0.6, 0.6), ...sprite(BOLT, 4.4, 2.6, 0.2, 0.62, GOLD), [2.2, 2, 3.3, 5.4, 1.5, 0.6, GRAY], [3, 2, 3.9, 3.2, 1.5, 0.6, GRAY],
      [2.6, 3, 1.9, 0.2, 0.2, 0.7, BLUE], [3.4, 3, 0.8, 0.2, 0.2, 0.7, BLUE], [7.2, 3, 2, 0.2, 0.2, 0.7, BLUE], [7.8, 3, 0.8, 0.2, 0.2, 0.7, BLUE],
      [2, 4.8, 0, 2.8, 1.4, 0.08, WATER], ...flower(8.6, 4.8, RED)),
  },
  night: {
    sky: "#17324D",
    art: scene(NIGHT, ...tree(0.8, 0.8), ...sprite(MOON, 3.4, 2.4, 1.7, 0.72, GOLD), [1.4, 4, 3, 0.35, 0.35, 0.35, WHITE], [7.8, 1.4, 4.2, 0.35, 0.35, 0.35, WHITE], [8, 3, 2.2, 0.35, 0.35, 0.35, WHITE],
      [2.4, 4.4, 0, 3.4, 1.8, 0.4, "#3B5F86"], ...tree(8, 4.8)),
  },
  sea: {
    sky: "#DDF1FA",
    art: scene(WATER, ...cloud(1, 0.6, 3.8), [1, 1.6, 0, 1.8, 0.35, 0.2, FOAM], [6.6, 1, 0, 2, 0.35, 0.2, FOAM],
      [3, 2.6, 0, 4.2, 1.7, 0.4, shade(RED, 0.9)], [2.6, 2.4, 0.4, 5, 2.1, 0.5, RED], [4.9, 3.3, 0.9, 0.22, 0.22, 3.6, TRUNK],
      [5.15, 3.3, 1.3, 2.2, 0.18, 0.7, WHITE], [5.15, 3.3, 2, 1.7, 0.18, 0.7, WHITE], [5.15, 3.3, 2.7, 1.1, 0.18, 0.7, WHITE], [5.15, 3.3, 3.4, 0.6, 0.18, 0.6, GOLD],
      [1, 5.2, 0, 2.2, 0.35, 0.2, FOAM], [5.4, 5.6, 0, 2.4, 0.35, 0.2, FOAM]),
  },
  house: {
    sky: "#FFF0C2",
    art: scene(GREEN, ...tree(0.8, 0.8), [3, 1.4, 0, 4, 3, 2.3, WHITE], [4.4, 4.4, 0, 1, 0.08, 1.5, BLUE], [7, 2.3, 0.8, 0.08, 1.1, 0.9, GOLD],
      [5.9, 1.7, 2.3, 0.6, 0.6, 2.3, GRAY], [2.7, 1.1, 2.3, 4.6, 3.6, 0.45, RED], [3.1, 1.5, 2.75, 3.8, 2.8, 0.45, RED], [3.5, 1.9, 3.2, 3, 2, 0.45, RED],
      dot(4.6, 5, GOLD), dot(4.6, 6, GOLD), ...flower(2, 5.4, GOLD), ...tree(8.2, 4.8)),
  },
  sun: {
    sky: "#D6F0EB",
    art: scene(GREEN, ...tree(0.8, 1), ...sprite(SUN, 3.2, 2, 1.1, 0.56, GOLD), ...flower(1.6, 5, RED), ...flower(4.4, 5.4, WHITE), ...flower(7.6, 4.6, BLUE)),
  },
  love: {
    sky: "#FFE3DC",
    art: scene(GOLD, ...sprite(HEART, 2, 2.6, 0.2, 0.84, RED), dot(1.4, 5, WHITE), dot(3.4, 5.6, WHITE), dot(8, 4.4, WHITE)),
  },
  flowers: {
    sky: "#FFF0C2",
    art: scene(GREEN, ...tree(1, 0.8), ...tree(6.8, 0.6), ...flower(4, 1.4, GOLD), ...flower(2.4, 3.2, RED), ...flower(5.4, 3, WHITE), ...flower(8.2, 3.4, RED), ...flower(3.8, 5, BLUE), ...flower(6.6, 5.2, GOLD), ...flower(1.2, 5.6, WHITE)),
  },
  hills: {
    sky: "#DDF1FA",
    art: scene(GREEN, ...cloud(0.6, 0.6, 3.6), [2.4, 1, 0, 5.6, 4.2, 0.8, "#38AE68"], [3.2, 1.6, 0.8, 4, 3, 0.8, GREEN], [4, 2.2, 1.6, 2.4, 1.8, 0.8, "#38AE68"], ...tree(4.6, 2.5, 2.4), ...flower(1, 5.4, RED), ...tree(8.4, 5)),
  },
  pond: {
    sky: "#D6F0EB",
    art: scene(GREEN, ...tree(0.6, 0.6), ...cloud(4.6, 0.4, 3.2), [2.6, 1.8, 0, 5.4, 3.6, 0.12, WATER], [3.4, 2.6, 0.12, 1.6, 0.3, 0.1, FOAM], [5.4, 4, 0.12, 1.6, 0.3, 0.1, FOAM],
      ...flower(1.2, 4.4, RED), ...flower(3.4, 5.9, GOLD), ...tree(8.5, 4.9)),
  },
  balloon: {
    sky: "#DDF1FA",
    art: scene(GREEN, ...tree(0.8, 0.8), [4.6, 2.8, 0.5, 1, 1, 0.8, TRUNK], [4.7, 2.9, 1.3, 0.12, 0.12, 0.7, WHITE], [5.4, 3.5, 1.3, 0.12, 0.12, 0.7, WHITE],
      [4.3, 2.5, 2, 1.6, 1.6, 0.5, RED], [3.9, 2.1, 2.5, 2.4, 2.4, 0.6, GOLD], [3.7, 1.9, 3.1, 2.8, 2.8, 0.7, RED], [3.9, 2.1, 3.8, 2.4, 2.4, 0.5, GOLD], [4.3, 2.5, 4.3, 1.6, 1.6, 0.4, RED],
      ...flower(1.6, 5.2, WHITE), ...flower(7.6, 4.8, BLUE)),
  },
  path: {
    sky: "#FFE3DC",
    art: scene("#F2D9A0", ...tree(0.6, 0.6), ...tree(3.4, 0.4), ...cloud(6.4, 0.8, 3), dot(1.2, 3.4), dot(2.6, 3.4), dot(4, 4), dot(5.4, 4), dot(6.8, 3.4), dot(8.2, 3.4), ...tree(2, 5.4), ...flower(6.2, 5.6, BLUE)),
  },
};

export type Scene = { sky: string; art: string };
type SceneName = keyof typeof SCENES;

/** Words in Spanish and English, without accents, that call for a drawing. */
const WORDS: [SceneName, RegExp][] = [
  ["storm", /\b(truenos?|lluvias?|llov\w+|llueve|tormentas?|relampagos?|thunder|rain(ed|ing|y)?|storms?|lightning)\b/],
  ["sea", /\b(mar|playas?|olas?|barcos?|barquitos?|peces|pez|arena|conchas?|agua|sea|sand|shells?|water|beach|waves?|boats?|fish|ocean)\b/],
  ["night", /\b(lunas?|noches?|estrellas?|durm\w+|dorm\w+|suenos?|moon|night|stars?|sle(ep|pt)\w*|dreams?)\b/],
  ["dog", /\b(perr[oa]s?|perrit[oa]s?|cachorr\w+|dogs?|pupp(y|ies)|pups?)\b/],
  ["love", /\b(abraz\w+|amor|besos?|bes[oa]|corazon|quer\w+|quiere|hug(s|ged)?|love\w*|kiss\w*|hearts?)\b/],
  ["house", /\b(casas?|casitas?|puertas?|cocinas?|abuel\w+|cuarto|house|home|door|kitchen|grand(ma|pa|mother|father)s?)\b/],
  ["flowers", /\b(flor|flores|jardin|parque|arbol|arboles|flowers?|garden|park|trees?)\b/],
  ["sun", /\b(sol|calor|manana|tibi[oa]|sun(ny|shine)?|warm|morning)\b/],
];
const NEUTRAL: SceneName[] = ["hills", "flowers", "path", "pond", "balloon"];

/** One drawing per text: something it names, unless it was just shown, or else a neutral landscape. */
export function illustrate(texts: string[]): Scene[] {
  const used: SceneName[] = [];
  for (const text of texts) {
    const plain = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    const named = WORDS.filter(([, words]) => words.test(plain)).map(([name]) => name);
    const fresh = named.find((name) => !used.slice(-2).includes(name)) ?? NEUTRAL.find((name) => !used.includes(name));
    // Once everything has appeared, take the one seen longest ago.
    used.push(fresh ?? [...NEUTRAL].sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b))[0]);
  }
  return used.map((name) => SCENES[name]);
}

export const heart: Scene = SCENES.love;
export const door: Scene = SCENES.house;

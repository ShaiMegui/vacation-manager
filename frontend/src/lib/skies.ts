import type { IsoDate } from "@/api/types";

/** The colours of a seaside landscape, from the top of the sky down to the water. */
export interface Sky {
  high: string;
  low: string;
  horizon: string;
  sun: string;
  hills: string;
  sea: string;
  deep: string;
}

const COLOURS = ["high", "low", "horizon", "sun", "hills", "sea", "deep"] as const;

export const SUNSET: Sky = {
  high: "#0f3265",
  low: "#e0705f",
  horizon: "#ffc66d",
  sun: "#ffe2a0",
  hills: "#5a4a6c",
  sea: "#b9646a",
  deep: "#12294f",
};

/** January, April, July and October. */
const SEASONS: Sky[] = [
  { high: "#1a3d70", low: "#4478ad", horizon: "#f9cfae", sun: "#fff0d6", hills: "#56729a", sea: "#3a6c9b", deep: "#143459" },
  { high: "#0c5c86", low: "#207d9e", horizon: "#fbe6ac", sun: "#fff3b8", hills: "#3a7d6b", sea: "#1f7d8f", deep: "#0b4a63" },
  { high: "#0355a5", low: "#1879be", horizon: "#ffeab0", sun: "#fff6c4", hills: "#267565", sea: "#0d7fa6", deep: "#045585" },
  { high: "#2a3c6e", low: "#c25c55", horizon: "#ffbd6b", sun: "#ffdf9c", hills: "#6b4b63", sea: "#94596a", deep: "#252f55" },
];

/** The sky of a month. The months between two seasons blend their colours. */
export function skyOf(date: IsoDate): Sky {
  const month = Number(date.slice(5, 7)) - 1;
  const from = SEASONS[Math.floor(month / 3)]!;
  const to = SEASONS[(Math.floor(month / 3) + 1) % SEASONS.length]!;
  const share = Math.round(((month % 3) / 3) * 100);
  const blend = (key: keyof Sky) => `color-mix(in oklab, ${to[key]} ${share}%, ${from[key]})`;
  return Object.fromEntries(COLOURS.map((key) => [key, blend(key)])) as unknown as Sky;
}

/** Where the sun stands over a month: low in January, high in July. In percent, for a landscape. */
export function sunOf(date: IsoDate): { x: number; y: number } {
  const month = Number(date.slice(5, 7)) - 1;
  return { x: 48 + month * 4, y: 50 - 22 * Math.cos((month / 6) * Math.PI) };
}

/** The same colours as CSS variables, which fade from one sky to the next. */
export const skyVariables = (sky: Sky): Record<string, string> =>
  Object.fromEntries(COLOURS.map((key) => [`--sky-${key}`, sky[key]]));

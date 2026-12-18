import { PLANETS, SIGNS, HOUSES, ASPECTS_MAP, ASTROLOGICAL_POINTS, ASTROLOGICAL_POINTS_MAP,
  ASPECTS_DEGREE_MAP,
} from '../constants/astrology';
import { formatarGraus } from "./formatarGraus";

// export function buildAstrologicalPoints(map: any) {
//   if (!map) return [];

//   const planets = buildPlanets(map);

//   const houses = buildHouses(map).filter((_, index) =>
//     ["1", "10"].includes(HOUSES[index].key)
//   );

//   return [
//     ...planets,
//     ...houses,
//   ];
// }


export function buildPlanets(map: any) {
  if (!map) return [];

  return PLANETS.map((p) => {
    const abs = map?.[p.key]?.abs_pos ?? 0;
    const signIndex = Math.floor(abs / 30);
    const sign = SIGNS[signIndex];

    return {
      simbolo: p.symbol,
      nome: p.name,
      graus: formatarGraus(abs),
      retrograde: map?.[p.key]?.retrograde ? "R" : " ",
      signo: sign.name,
      simboloSigno: sign.symbol,
      casa: map?.[p.key]?.house
    };
  });
}

export function buildHouses(map: any) {
  if (!map) return [];

  return HOUSES.map((h) => {
    const abs = map?.[h.mapKey]?.abs_pos ?? 0;
    const sign = SIGNS[Math.floor(abs / 30)];

    return {
      simbolo: h.symbol,
      nome: h.name,
      graus: formatarGraus(abs),
      signo: sign.name,
      simboloSigno: sign.symbol,
    };
  });
}

export interface AspectData {
  p1: number;
  p2: number;
  orbit: number;
  aspect: number;
  aspect_movement: string;
}

const POINT_ORDER = Object.fromEntries(
  ASTROLOGICAL_POINTS.map((point, index) => [point.key, index])
);

export function buildAspects(list: AspectData[]) {
  return list
    .filter((a) => {
      const aspect = ASPECTS_DEGREE_MAP[a.aspect];

      return aspect?.showByDefault === true;
    })
    .map((a) => {
      const fromPoint = ASTROLOGICAL_POINTS_MAP[a.p1];
      const toPoint = ASTROLOGICAL_POINTS_MAP[a.p2];
      const aspect = ASPECTS_DEGREE_MAP[a.aspect];

      if (!fromPoint || !toPoint || !aspect) {
        return null;
      }

      return {
  from: fromPoint.key,
  to: toPoint.key,

  fromId: fromPoint.id,
  toId: toPoint.id,

  simbolo: aspect.symbol,
  nome: aspect.namePT,
  color: aspect.color,
  orb: formatarGraus(a.orbit),
  movement: a.aspect_movement,
  aspect: a.aspect,

  // Preserva os dados originais da API.
  rawAspect: a,
};

    })
    .filter((a): a is NonNullable<typeof a> => a !== null)
    .sort((a, b) => {
      const fromA = POINT_ORDER[a.from] ?? 999;
      const fromB = POINT_ORDER[b.from] ?? 999;

      if (fromA !== fromB) {
        return fromA - fromB;
      }

      const toA = POINT_ORDER[a.to] ?? 999;
      const toB = POINT_ORDER[b.to] ?? 999;

      return toA - toB;
    });
}

import { AstroMap } from "../contexts/ChartContext";

interface PlanetOrbe {
  abs_pos: number;
  conjunction: number;
  opposition: number;
  trine: number;
  square: number;
  sextile: number;
}

interface AstroAspects {
  sun: Omit<PlanetOrbe, "abs_pos">;
  moon: Omit<PlanetOrbe, "abs_pos">;
  mercury: Omit<PlanetOrbe, "abs_pos">;
  venus: Omit<PlanetOrbe, "abs_pos">;
  mars: Omit<PlanetOrbe, "abs_pos">;
  jupiter: Omit<PlanetOrbe, "abs_pos">;
  saturn: Omit<PlanetOrbe, "abs_pos">;
  uranus: Omit<PlanetOrbe, "abs_pos">;
  neptune: Omit<PlanetOrbe, "abs_pos">;
  pluto: Omit<PlanetOrbe, "abs_pos">;
  true_node: Omit<PlanetOrbe, "abs_pos">;
  chiron: Omit<PlanetOrbe, "abs_pos">;
  first_house: Omit<PlanetOrbe, "abs_pos">;
  tenth_house: Omit<PlanetOrbe, "abs_pos">;
}

const orbes2A: AstroAspects = {
  sun: {
    conjunction: 9,
    opposition: 9,
    trine: 9,
    square: 9,
    sextile: 5,
  },

  moon: {
    conjunction: 9,
    opposition: 9,
    trine: 9,
    square: 9,
    sextile: 5,
  },

  mercury: {
    conjunction: 7,
    opposition: 7,
    trine: 7,
    square: 7,
    sextile: 5,
  },

  venus: {
    conjunction: 7,
    opposition: 7,
    trine: 7,
    square: 7,
    sextile: 5,
  },

  mars: {
    conjunction: 7,
    opposition: 7,
    trine: 7,
    square: 7,
    sextile: 5,
  },

  jupiter: {
    conjunction: 9,
    opposition: 9,
    trine: 9,
    square: 9,
    sextile: 5,
  },

  saturn: {
    conjunction: 9,
    opposition: 9,
    trine: 9,
    square: 9,
    sextile: 5,
  },

  uranus: {
    conjunction: 5,
    opposition: 5,
    trine: 5,
    square: 5,
    sextile: 5,
  },

  neptune: {
    conjunction: 5,
    opposition: 5,
    trine: 5,
    square: 5,
    sextile: 5,
  },

  pluto: {
    conjunction: 5,
    opposition: 5,
    trine: 5,
    square: 5,
    sextile: 5,
  },

  true_node: {
    conjunction: 9,
    opposition: 9,
    trine: 9,
    square: 9,
    sextile: 0,
  },

  chiron: {
    conjunction: 5,
    opposition: 5,
    trine: 5,
    square: 5,
    sextile: 5,
  },

  first_house: {
    conjunction: 0,
    opposition: 0,
    trine: 0,
    square: 0,
    sextile: 0,
  },

  tenth_house: {
    conjunction: 0,
    opposition: 0,
    trine: 0,
    square: 0,
    sextile: 0,
  },
};

const aspectsInfo = {
  conjunction: 0,
  opposition: 180,
  trine: 120,
  square: 90,
  sextile: 60,
};

const listaPlanets = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "pluto",
  "true_node",
  "chiron",
  "first_house",
  "tenth_house",
] as const;

const listaAspects = [
  "conjunction",
  "opposition",
  "trine",
  "square",
  "sextile",
] as const;

export type Planet = typeof listaPlanets[number];
export type Aspect = typeof listaAspects[number];

export interface CalculatedAspect {
  from: Planet;
  to: Planet;
  aspect: Aspect;
  orb: number;
}

export const calculateAspects = (
  mapaNatal: AstroMap
): CalculatedAspect[] => {

  const planetas: Record<Planet, PlanetOrbe> = {} as any;

  for (const key of listaPlanets) {
    planetas[key] = {
      abs_pos: mapaNatal[key]?.abs_pos ?? 0,
      ...orbes2A[key],
    };
  }

  const aspects: CalculatedAspect[] = [];

  for (let a = 0; a < listaAspects.length; a++) {

    for (let i = 0; i < listaPlanets.length; i++) {

      for (let j = i + 1; j < listaPlanets.length; j++) {

        let diff = Math.abs(
          planetas[listaPlanets[i]].abs_pos -
          planetas[listaPlanets[j]].abs_pos
        );

        if (diff > 180) {
          diff = 360 - diff;
        }

        diff = Math.abs(
          diff - aspectsInfo[listaAspects[a]]
        );

        if (
          (
            planetas[listaPlanets[i]][listaAspects[a]] +
            planetas[listaPlanets[j]][listaAspects[a]]
          ) / 2 >= diff
        ) {

          aspects.push({
            from: listaPlanets[i],
            to: listaPlanets[j],
            aspect: listaAspects[a],
            orb: diff,
          });

        }

      }

    }

  }
  
  return aspects;
};
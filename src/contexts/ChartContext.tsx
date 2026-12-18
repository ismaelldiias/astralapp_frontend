import { createContext, useContext, useState, ReactNode } from "react";

export interface PlanetKey {
  sun: PlanetData;
  moon: PlanetData;
  mercury: PlanetData;
  venus: PlanetData;
  mars: PlanetData;
  jupiter: PlanetData;
  saturn: PlanetData;
  uranus: PlanetData;
  neptune: PlanetData;
  pluto: PlanetData;
  true_node: PlanetData;
  chiron: PlanetData;
  mean_lilith: PlanetData;
}

export interface AspectData {
  p1: number;
  p2: number;
  orbit: number;
  aspect: number;
	aspect_movement: string;
}

export interface PlanetData {
  sign_num: number;
  abs_pos: number;
  house: string;
  retrograde: boolean;
}
export interface HouseData {
  sign_num: number;
  abs_pos: number;
}

export interface ChartData {
  nickname: string,
  lng: number,
  lat: number,
  tz_str: string,
  local: string,
  typePlace: string,
  iso_formatted_local_datetime: string,
  iso_formatted_utc_datetime: string,
  day_of_week: string,
  zodiac_type: string,
	houses_system_name: string,
  unknownTime: boolean
}

export interface AstroMap {
  sun: PlanetData;
  moon: PlanetData;
  mercury: PlanetData;
  venus: PlanetData;
  mars: PlanetData;
  jupiter: PlanetData;
  saturn: PlanetData;
  uranus: PlanetData;
  neptune: PlanetData;
  pluto: PlanetData;
  true_node: PlanetData;
  chiron: PlanetData;
  mean_lilith: PlanetData;
  first_house: HouseData;
  second_house: HouseData;
  third_house: HouseData;
  fourth_house: HouseData;
  fifth_house: HouseData;
  sixth_house: HouseData;
  seventh_house: HouseData;
  eighth_house: HouseData;
  ninth_house: HouseData;
  tenth_house: HouseData;
  eleventh_house: HouseData;
  twelfth_house: HouseData;
  chart_information: ChartData;
  aspects: AspectData[];
}

interface ChartContextType {
  mapaNatal: AstroMap | null;
  setMapaNatal: (data: AstroMap | null) => void;
  mapaTransito: AstroMap | null;
  setMapaTransito: (data: AstroMap | null) => void;
  reset: () => void;
}


const ChartContext = createContext<ChartContextType | undefined>(undefined);

export const AstroProvider = ({ children }: { children: ReactNode }) => {
  const [mapaNatal, setMapaNatal] = useState<AstroMap | null>(null);
  const [mapaTransito, setMapaTransito] = useState<AstroMap | null>(null);

  const reset = () => {
    setMapaNatal(null);
    setMapaTransito(null);
  };

  // const aspectsMapaNatal = useMemo(() => {
  //   if (!mapaNatal) return [];
  //   return calculateAspects(mapaNatal);
  // }, [mapaNatal]);

  // const distributionMapaNatal = useMemo(() => {
  //   if (!mapaNatal) return null;

  //   return calculateDistribution([
  //     mapaNatal.sun,
  //     mapaNatal.moon,
  //     mapaNatal.mercury,
  //     mapaNatal.venus,
  //     mapaNatal.mars,
  //     mapaNatal.jupiter,
  //     mapaNatal.saturn,
  //     mapaNatal.uranus,
  //     mapaNatal.neptune,
  //     mapaNatal.pluto,
  //     mapaNatal.true_node,
  //     mapaNatal.chiron,
  //     mapaNatal.mean_lilith,
  //     mapaNatal.first_house,
  //     mapaNatal.tenth_house,
  //   ]);
  // }, [mapaNatal]);

  return (
    <ChartContext.Provider
      value={{ mapaNatal, setMapaNatal, mapaTransito, setMapaTransito, reset }}
    >
      {children}
    </ChartContext.Provider>
  );
};

export const useChart = () => {
  const ctx = useContext(ChartContext);
  if (!ctx) throw new Error("useChart deve ser usado dentro de <AstroProvider>");
  return ctx;
};

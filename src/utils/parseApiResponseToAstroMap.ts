import { AstroMap, PlanetData } from "../contexts/ChartContext";

/**
 * Converte a resposta da API (string JSON) em um objeto AstroMap tipado.
 */
export const parseApiResponseToAstroMap = (dados: string): AstroMap => {
  const json = JSON.parse(dados);

  // Função auxiliar para mapear qualquer planeta/casa/ponto
  const mapPlanet = (planet: any): PlanetData => ({
    name: planet.name,
    emoji: planet.emoji,
    sign: planet.sign,
    position: planet.position,
    sign_num: planet.sign_num,
    quality: planet.quality,
    element: planet.element,
    abs_pos: planet.abs_pos,
    point_type: planet.point_type,
    house: planet.house,
    retrograde: planet.retrograde,
  });

  return {
    sun: mapPlanet(json.sun),
    moon: mapPlanet(json.moon),
    mercury: mapPlanet(json.mercury),
    venus: mapPlanet(json.venus),
    mars: mapPlanet(json.mars),
    jupiter: mapPlanet(json.jupiter),
    saturn: mapPlanet(json.saturn),
    uranus: mapPlanet(json.uranus),
    neptune: mapPlanet(json.neptune),
    pluto: mapPlanet(json.pluto),
    true_node: mapPlanet(json.true_node),
    chiron: mapPlanet(json.chiron),
    mean_lilith: mapPlanet(json.mean_lilith),
    first_house: mapPlanet(json.first_house),
    second_house: mapPlanet(json.second_house),
    third_house: mapPlanet(json.third_house),
    fourth_house: mapPlanet(json.fourth_house),
    fifth_house: mapPlanet(json.fifth_house),
    sixth_house: mapPlanet(json.sixth_house),
    seventh_house: mapPlanet(json.seventh_house),
    eighth_house: mapPlanet(json.eighth_house),
    ninth_house: mapPlanet(json.ninth_house),
    tenth_house: mapPlanet(json.tenth_house),
    eleventh_house: mapPlanet(json.eleventh_house),
    twelfth_house: mapPlanet(json.twelfth_house),
  };
};

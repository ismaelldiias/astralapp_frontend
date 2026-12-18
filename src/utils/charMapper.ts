import { AstroMap } from "../../src/contexts/ChartContext";

export function mapToAstroMap(json: any): AstroMap {
  return {
    sun: json.astrologicalPoints.sun,
    moon: json.astrologicalPoints.moon,
    mercury: json.astrologicalPoints.mercury,
    venus: json.astrologicalPoints.venus,
    mars: json.astrologicalPoints.mars,
    jupiter: json.astrologicalPoints.jupiter,
    saturn: json.astrologicalPoints.saturn,
    uranus: json.astrologicalPoints.uranus,
    neptune: json.astrologicalPoints.neptune,
    pluto: json.astrologicalPoints.pluto,
    true_node: json.astrologicalPoints.true_node,
    chiron: json.astrologicalPoints.chiron,
    mean_lilith: json.astrologicalPoints.mean_lilith,

    first_house: json.houses["1"],
    second_house: json.houses["2"],
    third_house: json.houses["3"],
    fourth_house: json.houses["4"],
    fifth_house: json.houses["5"],
    sixth_house: json.houses["6"],
    seventh_house: json.houses["7"],
    eighth_house: json.houses["8"],
    ninth_house: json.houses["9"],
    tenth_house: json.houses["10"],
    eleventh_house: json.houses["11"],
    twelfth_house: json.houses["12"],

    chart_information: json.chartInformation,
    aspects: json.aspects
  };
}

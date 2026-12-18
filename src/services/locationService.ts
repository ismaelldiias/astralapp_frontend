import { ResultItem } from "../components/SelectPlace";
import { apiFetch } from "./apiFetch";

const chamarApi = async (place: string): Promise<ResultItem[]> => {
  try {

    const dados = {
        place: place
    };

    const response = await apiFetch("/place_report", {
      method: "POST",
      body: JSON.stringify(dados),
    });


    if (!response.ok) {
      throw new Error(`Erro HTTP: ${response.status}`);
    }

    const json = await response.json();
    console.log("JSON bruto:", json);

    for (const key in json) {
      if (json.hasOwnProperty(key)) {
        console.log(`${key.toUpperCase()}---------------------------------------------------------------------------`);
        console.log(json[key]);
      }
    }
  
    // Se vier um array, mapeia cada item para ResultItem
    if (Array.isArray(json)) {
      return json.map((item: any): ResultItem => ({
        id: item.id,
        type: item.type,
        place: item.place,
        latitude: item.latitude,
        longitude: item.longitude,
        tz_name: item.timezone,
      }));
    }

    // Se vier um objeto único, transforma em array com 1 elemento
    return [
      {
        id: json.id,
        type: json.type,
        place: json.place,
        latitude: json.latitude,
        longitude: json.longitude,
        tz_name: json.timezone,
      },
    ];

  } catch (error) {
    console.error("Erro ao chamar a API:", error);
    return [];
  }
};

export default chamarApi;

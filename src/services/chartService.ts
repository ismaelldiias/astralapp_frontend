import { AstroMap } from "../contexts/ChartContext";
import { mapToAstroMap } from "../utils/charMapper";
import { apiFetch } from "./apiFetch";
import { executeApiRequest, ApiResponse } from "../utils/apiWrapper";

type GenerateChartOptions =
  | { mode?: "create" }
  | { mode: "update"; chartId: string; userId?: string };

type GenerateChartResult = {
  astroMap: AstroMap;
  dstStatus: "none" | "nonexistent_time" | "ambiguous_time";
};

export type GenerateChartResponse = ApiResponse<GenerateChartResult>;

const generateChart = async (
  nickname: string, 
  year: string, 
  month: string, 
  day: string, 
  hour: string, 
  minute: string, 
  lat: string, 
  lng: string, 
  timezone: string, 
  place_format: string, 
  unknownTime: boolean, 
  typePlace: string,
  options: GenerateChartOptions = {}
): Promise<GenerateChartResponse | null> => {
  

  const isUpdate = options.mode === "update";
  const chartId = options.mode === "update" ? options.chartId : undefined;
  const userId = options.mode === "update" ? options.userId : undefined;
  const isAdmin = isUpdate && Boolean(userId);

  if (isUpdate && !chartId) {
    throw new Error("chartId é obrigatório para atualizar o mapa natal.");
  }

  const route = isAdmin
    ? "/admin/generate-chart"
    : "/generate-chart";

  const method = isUpdate ? "PUT" : "POST";

  const dados = {
      nickname,
      year: Number(year),
      month: Number(month),
      day: Number(day),
      hour: Number(hour),
      minute: Number(minute),
      lng: Number(lng),
      lat: Number(lat),
      tz_str: timezone,
      local: place_format,
      unknownTime,
      typePlace,
      ...(isUpdate ? { natal_chart_id: chartId } : {}),
      ...(isAdmin ? { user_id: userId } : {}),
  };

  // Usando o wrapper genérico
  const result = await executeApiRequest<any>((signal) => 
      apiFetch(route, {
      method,
      body: JSON.stringify(dados),
      signal,
    })
  );

  // Se falhou na rede/timeout/http, retorna o erro padronizado diretamente
  if (!result.success) {
    return result;
  }

  // Se deu certo, faz o mapeamento específico desta API
  const json = result.data;
  const dstStatus: GenerateChartResult["dstStatus"] = json.dst_status ?? "none";
  const astroMap = mapToAstroMap(json);

  return {
    success: true,
    data: {
      astroMap,
      dstStatus,
    },
  };
};

export default generateChart;
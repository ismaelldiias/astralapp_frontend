// src/services/placesCacheService.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiFetch } from "./apiFetch";
import { executeApiRequest } from "../utils/apiWrapper";

export type PlaceItem = {
  id: string;
  type: string;
  place: string;
  latitude: string;
  longitude: string;
  tz_name: string;
};

type ApiPlace = {
  _id: string;
  type: string;
  place: string;
  latitude: number;
  longitude: number;
  timezone: string;
};

type PlacesResponse = {
  total: number;
  locations: ApiPlace[];
};

type StoredCache = {
  savedAt: number;
  places: PlaceItem[];
};

// Mude a versão (v1 -> v2) para forçar todo mundo a baixar a lista de novo
const CACHE_KEY = "@places_cache_v1";
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias

let memoryCache: PlaceItem[] | null = null;
let inFlight: Promise<PlaceItem[]> | null = null;

const mapApiPlace = (p: ApiPlace): PlaceItem => ({
  id: p._id,
  type: p.type,
  place: p.place,
  latitude: String(p.latitude),
  longitude: String(p.longitude),
  tz_name: p.timezone,
});

const readStorage = async (): Promise<StoredCache | null> => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredCache;
    if (!Array.isArray(parsed?.places)) return null;
    return parsed;
  } catch {
    return null;
  }
};

const writeStorage = async (places: PlaceItem[]) => {
  try {
    const data: StoredCache = { savedAt: Date.now(), places };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // falhou ao salvar: o app segue só com a memória
  }
};

const loadPlaces = async (): Promise<PlaceItem[]> => {
  const cached = await readStorage();
  const fresh = cached && Date.now() - cached.savedAt < CACHE_TTL_MS;

  // Já foi chamado antes e ainda é válido: não bate na API
  if (cached && fresh) {
    memoryCache = cached.places;
    return cached.places;
  }

  // Nunca foi chamado (ou expirou): chama GET /places
  const result = await executeApiRequest<PlacesResponse>(
    (signal) => apiFetch("/places", { method: "GET", signal }),
    { timeoutMs: 20_000 }
  );

  if (result.success) {
    const places = (result.data.locations ?? []).map(mapApiPlace);
    memoryCache = places;
    await writeStorage(places);
    return places;
  }

  // API falhou: usa o cache antigo se existir, melhor que nada
  if (cached) {
    memoryCache = cached.places;
    return cached.places;
  }

  return [];
};

// Retorna a lista de cidades; só chama a API se ainda não tiver cache
export const getPlaces = (): Promise<PlaceItem[]> => {
  if (memoryCache) return Promise.resolve(memoryCache);
  if (!inFlight) {
    inFlight = loadPlaces().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
};

// Útil para logout ou botão "atualizar lista"
export const clearPlacesCache = async () => {
  memoryCache = null;
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {
    // ignora
  }
};
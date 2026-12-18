import periodosJSON from '../data/horarioverao.json';
import { CACHE_KEYS } from '../config/cacheConfig';
import { lerCache, salvarCache } from '../storage/cache';

export async function carregarPeriodos() {
  const cache = await lerCache(CACHE_KEYS.PERIODOS);

  if (cache) {
    console.log("🔥 cache v usado");
    return cache;
  }

  console.log("📄 json v usado");

  await salvarCache(CACHE_KEYS.PERIODOS, periodosJSON);

  return periodosJSON;
}

import type { VisibilityPeriod } from "../components/VisibilityField";
import type { PostVisibilityType } from "../components/PostVisibility";

/**
 * O backend devolve "2026-10-27T00:00:00.000Z" (só a parte da data importa).
 * O VisibilityField (pelo que o create envia) trabalha com o ISO da meia-noite
 * LOCAL (ex.: "2026-10-27T03:00:00.000Z" no Brasil). Aqui reconstruímos esse
 * mesmo formato para a data não "voltar um dia" ao exibir.
 */
export const dateOnlyToLocalIso = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return undefined;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toISOString();
};

export const toVisibilityPeriod = (
  start?: string | null,
  end?: string | null
): VisibilityPeriod => {
  const startDate = dateOnlyToLocalIso(start);
  const endDate = dateOnlyToLocalIso(end);
  if (!startDate && !endDate) return { enabled: false };
  return { enabled: true, startDate, endDate };
};

export const toPostVisibility = (groups?: string[] | null): PostVisibilityType =>
  groups && groups.length > 0
    ? { visibility: groups }
    : { visibility: "public" };

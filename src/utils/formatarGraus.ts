export function formatarGraus(valor?: number): string {
  if (valor === undefined || valor === null) {
    return "--";
  }

  // normaliza para 0–30°
  const normalizado = ((valor % 30) + 30) % 30;

  let graus = Math.floor(normalizado);

  let minutosDecimal = (normalizado - graus) * 60;
  let minutos = Math.floor(minutosDecimal);

  let segundosDecimal = (minutosDecimal - minutos) * 60;
  let segundos = Math.round(segundosDecimal);

  // 🔥 ajuste de overflow dos segundos
  if (segundos === 60) {
    segundos = 0;
    minutos += 1;
  }

  // 🔥 ajuste de overflow dos minutos
  if (minutos === 60) {
    minutos = 0;
    graus += 1;
  }

  const grausFormatados = String(graus).padStart(2, "0");
  const minutosFormatados = String(minutos).padStart(2, "0");
  const segundosFormatados = String(segundos).padStart(2, "0");

  return `${grausFormatados}º${minutosFormatados}'${segundosFormatados}"`;
}


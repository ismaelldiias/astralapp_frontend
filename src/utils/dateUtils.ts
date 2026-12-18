import { DateTimeForm } from "../components/SelecionarDateTime"

type FormattedAstroDate = {
  weekday: string;
  local: string;
  utc: string;
  tzLabel: string;
  offset: string;
  localFull: string;
};

const EMPTY_FORM: DateTimeForm = {
  day: "",
  month: "",
  year: "",
  hour: "",
  minute: "",
  unknownTime: false,
}


export function formatAstroDate(
  isoLocal: string,
  isoUTC: string,
  tz_str: string
): FormattedAstroDate {

  // Extrai a data e a hora diretamente da string ISO,
  // sem conversão para o fuso horário do dispositivo.
  const dateMatch = isoLocal.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/
  );

  if (!dateMatch) {
    throw new Error(`ISO local inválido: ${isoLocal}`);
  }

  const [, year, month, day, hour, minute] = dateMatch;

  // Calcula o dia da semana sem aplicar o fuso do dispositivo.
  const calendarDate = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day))
  );

  const weekdayRaw = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    timeZone: "UTC",
  }).format(calendarDate);

  const weekday = weekdayRaw
    .replace("-feira", "")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());

  // Mantém exatamente a data e a hora recebidas da API.
  const local = `${day}/${month}/${year}, ${hour}:${minute}`;

  // Offset informado no ISO local.
  const offsetMatch = isoLocal.match(/([+-]\d{2}:\d{2})$/);
  const offset = offsetMatch ? offsetMatch[1] : "+00:00";

  // console.log("ISO LOCAL RECEBIDO:", isoLocal);
  // console.log("ISO UTC RECEBIDO:", isoUTC);
  // console.log("FUSO DO LOCAL:", tz_str);
  // console.log("DATA LOCAL FORMATADA:", local);

  return {
    weekday,
    local,
    utc: `${formatAstroUTCDate(isoUTC).utc}`,
    tzLabel: `${tz_str} (GMT${offset})`,
    offset,
    localFull: `${weekday}, ${local}`,
  };
}

export function formatAstroUTCDate(isoUTC: string) {
  const utcDate = new Date(isoUTC);

  const utc = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(utcDate);

  return {
    utc: `${utc} UT`,
  };
}


export function parseDateTime(form: DateTimeForm): {
  isValid: boolean
  date?: Date
} {
  const d = parseInt(form.day)
  const m = parseInt(form.month)
  const y = parseInt(form.year)
  const h = parseInt(form.hour)
  const min = parseInt(form.minute)

  if (
    !Number.isInteger(d) ||
    !Number.isInteger(m) ||
    !Number.isInteger(y) ||
    !Number.isInteger(h) ||
    !Number.isInteger(min)
  ) return { isValid: false }

  if (m < 1 || m > 12) return { isValid: false }
  if (h < 0 || h > 23 || min < 0 || min > 59) return { isValid: false }

  const daysInMonth = [
    31,
    (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28,
    31, 30, 31, 30, 31, 31, 30, 31, 30, 31
  ]

  if (d < 1 || d > daysInMonth[m - 1]) return { isValid: false }

  const date = new Date(y, m - 1, d, h, min)

  return { isValid: true, date }
}

// export function getDateTimeForm(
//   value: string | Date,
//   unknownTime: boolean = false
// ): DateTimeForm {
//   const date = value instanceof Date ? value : new Date(value);

//   if (Number.isNaN(date.getTime())) {
//     return {
//       day: "",
//       month: "",
//       year: "",
//       hour: "",
//       minute: "",
//       unknownTime: false,
//     };
//   }

//   return {
//     day: String(date.getDate()).padStart(2, "0"),
//     month: String(date.getMonth() + 1).padStart(2, "0"),
//     year: String(date.getFullYear()),
//     hour: unknownTime ? "12" : String(date.getHours()).padStart(2, "0"),
//     minute: unknownTime ? "00" : String(date.getMinutes()).padStart(2, "0"),
//     unknownTime,
//   };
// }

export function getDateTimeForm(
  value: string,
  unknownTime: boolean = false
): DateTimeForm {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);

  if (!match) return { ...EMPTY_FORM };

  const [, year, month, day, hour, minute] = match;

  return {
    day,
    month,
    year,
    hour: unknownTime ? "12" : hour,
    minute: unknownTime ? "00" : minute,
    unknownTime,
  };
}

export const daysInMonth = (month: number, year: number) => {
  if (month === 2) {
    const isLeap =
      (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }

  return [31, 30, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
};

export const addHours = (d: AstroDate, hours: number): AstroDate => {

  let minute = d.minute;
  let hour = d.hour + hours;
  let day = d.day;
  let month = d.month;
  let year = d.year;

  // overflow de horas
  while (hour >= 24) { hour -= 24; day++; }
  while (hour < 0) { hour += 24; day--; }

  // ajuste de dias (forward)
  while (day > daysInMonth(month, year)) {
    day -= daysInMonth(month, year);
    month++;
    if (month > 12) { month = 1; year++; }
  }

  // ajuste de dias (backward)
  while (day < 1) {
    month--;
    if (month < 1) { month = 12; year--; }
    day += daysInMonth(month, year);
  }

  return { year, month, day, hour, minute };
};

export const addDays = (d: AstroDate, days: number): AstroDate => {
  return addHours(d, days * 24);
};

export function dateNumberToString(d: AstroDate): AstroDateForm {
    
    return {
      day: String(d.day).padStart(2, "0"),
      month: String(d.month).padStart(2, "0"),
      year: String(d.year),
      hour: String(d.hour).padStart(2, "0"),
      minute: String(d.minute).padStart(2, "0"),
    }

  }

export function dateStringToNumber(d: AstroDateForm): AstroDate {
    
    return {
      day: Number(d.day),
      month: Number(d.month),
      year: Number(d.year),
      hour: Number(d.hour),
      minute: Number(d.minute),
    }

  }

export type AstroDate = {
    year: number;
    month: number; // 1-12
    day: number;   // 1-31
    hour: number;  // 0-23
    minute: number;// 0-59
  };
  
export type AstroDateForm = {
    day: string;
    month: string;
    year: string;
    hour: string;
    minute: string;
  };
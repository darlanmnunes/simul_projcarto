/** Formatação numérica em português, para a interface e a exportação. */

const RAD = 180 / Math.PI;

export function num(valor, casas = 6) {
  if (!Number.isFinite(valor)) return '—';
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

/** Notação compacta para valores de ordem de grandeza muito variada (e, f, g). */
export function cientifico(valor, casas = 6) {
  if (!Number.isFinite(valor)) return '—';
  if (valor === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(valor)));
  if (exp >= -3 && exp < 7) return num(valor, Math.max(0, Math.min(casas, 6 - exp)));
  const mantissa = valor / 10 ** exp;
  return `${num(mantissa, 4)} × 10^${exp}`;
}

export function graus(rad, casas = 4) {
  return `${num(rad * RAD, casas)}°`;
}

/**
 * Latitude/longitude em grau, minuto e segundo.
 * Os segundos são arredondados ANTES da decomposição, para que 15° não vire
 * "14° 59′ 60,00″" quando o arredondamento estoura o minuto.
 */
export function gms(rad, ehLatitude = true) {
  const total = Math.abs(rad * RAD);
  let segundos = Math.round(total * 3600 * 100) / 100;
  const g = Math.floor(segundos / 3600);
  segundos -= g * 3600;
  const m = Math.floor(segundos / 60);
  const s = segundos - m * 60;
  const hemisferio = ehLatitude ? (rad >= 0 ? 'N' : 'S') : rad >= 0 ? 'E' : 'W';
  return `${g}° ${String(m).padStart(2, '0')}′ ${s.toFixed(2).padStart(5, '0')}″ ${hemisferio}`;
}

/** Desvio de escala em partes por milhão — a linguagem da Agrimensura. */
export function ppm(escala) {
  if (!Number.isFinite(escala)) return '—';
  return `${num((escala - 1) * 1e6, 1)} ppm`;
}

export function percentual(valor, casas = 3) {
  if (!Number.isFinite(valor)) return '—';
  return `${num(valor * 100, casas)} %`;
}

export function metros(valor) {
  if (!Number.isFinite(valor)) return '—';
  return `${num(valor, 3)} m`;
}

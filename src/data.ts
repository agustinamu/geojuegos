// Índice de países y rutas de datos. Sin dependencia de d3: los juegos que no
// proyectan geometría (Banderas) importan de aquí y no arrastran d3-geo.
export type LonLat = [number, number];

export interface Country {
  iso: string;
  name: string;
  continent: string;
  centroid: LonLat;
}

// Territorios que no salen como país a adivinar (Siluetas y Banderas): casi nadie
// los reconoce y eran una de cada seis rondas. Se pueden seguir escribiendo.
// Groenlandia y Puerto Rico no están en la lista: son conocidos.
const TERRITORIES = new Set(
  ('ai as aw ax bl bm ck cw eh fk fo gg gs gu hk hm im io je ky ' +
    'mf mo mp ms nc nf nu pf pm pn sh sx tc tf vg vi wf').split(' '),
);

export const isTerritory = (c: Country): boolean => TERRITORIES.has(c.iso);

// Rutas relativas a la página: todos los juegos viven en /<juego>/, un nivel
// bajo la raíz (base './' en vite.config.ts).
export const flagUrl = (iso: string): string => `../flags/${iso}.svg`;
export const flagThumbUrl = (iso: string): string => `../flags/thumb/${iso}.webp`;

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo cargar ${url}: ${res.status}`);
  return res;
}

export async function fetchJson<T>(url: string): Promise<T> {
  return (await fetchOk(url)).json() as Promise<T>;
}

export async function fetchText(url: string): Promise<string> {
  return (await fetchOk(url)).text();
}

export function loadCountries(): Promise<Country[]> {
  return fetchJson<Country[]>('../data/countries.json');
}

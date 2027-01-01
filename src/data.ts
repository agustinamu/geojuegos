// Índice de países y rutas de datos. Sin dependencia de d3: los juegos que no
// proyectan geometría (Banderas) importan de aquí y no arrastran d3-geo.
export type LonLat = [number, number];

export interface Country {
  iso: string;
  name: string;
  continent: string;
  centroid: LonLat;
  alt?: string[]; // otros nombres que entiende el buscador
}

// Otros nombres con los que se busca un país: el de antes, el del inglés, la
// sigla… Solo los que no encuentra ya el nombre visible (sin acentos ni mayúsculas).
const ALT_NAMES: Record<string, string[]> = {
  ae: ['EAU'],
  ba: ['Bosnia Herzegovina'],
  bd: ['Bangladesh'],
  bh: ['Bahréin', 'Bahrain'],
  bt: ['Bhután'],
  bw: ['Botswana'],
  by: ['Belarús'],
  bz: ['Belize'],
  cd: ['Zaire', 'RDC'],
  cw: ['Curaçao'],
  cz: ['Chequia'],
  dj: ['Djibouti'],
  fj: ['Fiji'],
  fk: ['Falkland'],
  gb: ['Inglaterra', 'Gran Bretaña', 'Escocia', 'Gales', 'País de Gales', 'Irlanda del Norte'],
  gw: ['Guinea Bissau', 'Guinea-Bissau', 'Guinea Bisáu'],
  gy: ['Guayana'],
  iq: ['Iraq'],
  ke: ['Kenya'],
  kg: ['Kirguizistán'],
  kz: ['Kazajstán', 'Kazakhstan'],
  lk: ['Ceilán'],
  ls: ['Lesotho'],
  md: ['Moldova'],
  mm: ['Myanmar'],
  mw: ['Malawi'],
  my: ['Malaysia'],
  nl: ['Holanda'],
  nz: ['Nueva Zelandia'],
  pw: ['Palau'],
  qa: ['Qatar'],
  rw: ['Rwanda'],
  sr: ['Suriname'],
  sx: ['San Martín'],
  sz: ['Suazilandia', 'Swazilandia'],
  th: ['Thailandia'],
  tl: ['Timor Leste', 'Timor-Leste'],
  tw: ['República de China'],
  us: ['EEUU', 'EE.UU.', 'EE. UU.', 'USA', 'Estados Unidos de América'],
  vn: ['Viet Nam'],
  zw: ['Zimbabwe'],
};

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

export async function loadCountries(): Promise<Country[]> {
  const countries = await fetchJson<Country[]>('../data/countries.json');
  return countries.map((c) => ({ ...c, alt: ALT_NAMES[c.iso] }));
}

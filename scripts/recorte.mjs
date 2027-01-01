// Territorios lejanos fuera de la silueta. Con ellos dentro, el encuadre deja al
// país como una mota (Francia medía 18 px de 296) y el centroide cae en el mar:
// Siluetas daba mal la distancia y la flecha. Va por lista y no con una distancia
// para todos porque en los archipiélagos (Indonesia, Filipinas…) lo lejano es el país.
import { geoArea, geoCentroid, geoDistance } from 'd3-geo';

// iso → km desde el centro de la masa principal a partir de los que se quita.
const MAX_KM = {
  cl: 2500, // Isla de Pascua
  cr: 300, // Isla del Coco
  ec: 1000, // Galápagos
  es: 1400, // Canarias; Baleares, Ceuta y Melilla se quedan
  fr: 1400, // Guayana, Antillas, Reunión, Mayotte, Clipperton; Córcega se queda
  gq: 500, // Annobón; Bioko se queda
  jp: 1100, // Ryukyu, Ogasawara
  mu: 300, // Rodrigues, Agalega, San Brandón
  nl: 1000, // Bonaire, San Eustaquio, Saba
  no: 1100, // Svalbard, Jan Mayen
  nz: 800, // Kermadec, Chatham, Auckland, Campbell
  pt: 800, // Azores, Madeira
  us: 2600, // Alaska, Hawái
  za: 1000, // Islas del Príncipe Eduardo
};

const polygonsOf = (g) =>
  g.type === 'GeometryCollection'
    ? g.geometries.flatMap(polygonsOf)
    : g.type === 'MultiPolygon'
      ? g.coordinates
      : [g.coordinates];

const polygon = (coordinates) => ({ type: 'Polygon', coordinates });

// Devuelve la geometría (winding gj2008) sin lo lejano; la misma si no está en la lista.
export function trimFar(iso, shape, maxKm = MAX_KM[iso]) {
  if (!maxKm) return shape;
  const polys = polygonsOf(shape);
  const main = polys.reduce((a, b) => (geoArea(polygon(b)) > geoArea(polygon(a)) ? b : a));
  const center = geoCentroid(polygon(main));
  const kept = polys.filter((p) => geoDistance(center, geoCentroid(polygon(p))) * 6371 <= maxKm);
  return { type: 'GeometryCollection', geometries: [{ type: 'MultiPolygon', coordinates: kept }] };
}

export const TRIMMED = Object.keys(MAX_KM);

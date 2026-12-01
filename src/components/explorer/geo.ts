import meta from "../../../public/terrain/meta.json";

export const TERRAIN_META = meta;
export const TERRAIN_ASPECT = meta.height / meta.width;

const mercY = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};

/** [lon, lat] → normalised map coordinates (u: west→east, v: north→south), matching the DEM. */
export function project([lon, lat]: [number, number]) {
  const m = meta.mercator;
  const u = ((lon + 180) / 360 - m.x0) / (m.x1 - m.x0);
  const v = (mercY(lat) - m.y0) / (m.y1 - m.y0);
  return { u, v };
}

import { geoGraticule, geoOrthographic, geoPath } from "d3-geo";
import type { MultiLineString } from "geojson";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import earth from "world-atlas/countries-110m.json";
import detailedWorldUrl from "world-atlas/countries-50m.json?url";
import japanPrefectures from "./assets/maps/japan-prefecture-borders.json";
import usStates from "./assets/maps/us-state-borders.json";

export type Coordinates = [longitude: number, latitude: number];

// The North Pacific view keeps both Japan and the eastern US in sight.
export const initialCenter: Coordinates = [-149, 55];
export const globeSize = 600;
export const globeRadius = 268;

type WorldTopology = Topology<{
  land: GeometryCollection;
  countries: GeometryCollection;
}>;

function mapLayers(topology: WorldTopology) {
  return {
    land: feature(topology, topology.objects.land),
    countries: mesh(topology, topology.objects.countries, (a, b) => a !== b),
  };
}

const world = mapLayers(earth as unknown as WorldTopology);
// Natural Earth v5.1.2 Admin 1 boundary lines at 1:110m (US) and 1:10m (Japan).
const subdivisions: MultiLineString = {
  type: "MultiLineString",
  coordinates: [...usStates.coordinates, ...japanPrefectures.coordinates],
};
const grid = geoGraticule().step([15, 15])();
const sphere = { type: "Sphere" } as const;
let detailedWorld: typeof world | undefined;

export async function loadDetailedWorld() {
  const response = await fetch(detailedWorldUrl);
  if (!response.ok) throw new Error("Could not load detailed map data.");
  detailedWorld = mapLayers(await response.json());
}

export function drawGlobe(
  [longitude, latitude]: Coordinates,
  zoom: number,
  [x, y] = [0, 0],
  showDetail = false,
) {
  const middle = globeSize / 2;
  const projection = geoOrthographic()
    .translate([middle + x, middle + y])
    .rotate([-longitude, -latitude])
    .scale(globeRadius * zoom)
    .clipExtent([
      [0, 0],
      [globeSize, globeSize],
    ]);
  const path = geoPath(projection);
  const layers = (showDetail && detailedWorld) || world;
  return {
    projection,
    grid: path(grid) ?? "",
    ocean: path(sphere) ?? "",
    land: path(layers.land) ?? "",
    countries: path(layers.countries) ?? "",
    subdivisions: path(subdivisions) ?? "",
  };
}

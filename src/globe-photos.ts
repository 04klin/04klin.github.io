import type { Coordinates } from "./globe";

export const regions = {
  japan: { name: "Japan", center: [137.7, 35.4], zoom: 11 },
  "new-mexico": { name: "New Mexico", center: [-106.43, 35.2], zoom: 14 },
  "north-carolina": {
    name: "North Carolina",
    center: [-80.4, 35.95],
    zoom: 18,
  },
  "new-york": { name: "New York", center: [-74, 40.73], zoom: 34 },
} satisfies Record<string, { name: string; center: Coordinates; zoom: number }>;

interface PlacePhoto {
  file: string;
  title: string;
  galleryId?: string;
  alt?: string;
}

interface Place {
  id: string;
  name: string;
  region: keyof typeof regions;
  shortName?: string;
  coordinates?: Coordinates;
  photos: PlacePhoto[];
  note?: string;
}

// Public landmarks and approximate area centers, independent of camera metadata.
export const places: Place[] = [
  {
    id: "tokyo",
    region: "japan",
    name: "Tokyo Skytree",
    coordinates: [139.81, 35.71],
    photos: [
      {
        galleryId: "tokyo-view",
        file: "tokyo_night_view.jpg",
        title: "Thirteen seconds over Tokyo",
      },
    ],
  },
  {
    id: "small-worlds",
    region: "japan",
    name: "Small Worlds, Tokyo",
    shortName: "Small Worlds",
    coordinates: [139.79, 35.64],
    photos: [
      {
        galleryId: "miniature-bakery",
        file: "model_bakery_japan.jpg",
        title: "The miniature bakery",
      },
    ],
  },
  {
    id: "enoshima",
    region: "japan",
    name: "Enoshima",
    coordinates: [139.48, 35.3],
    photos: [
      {
        galleryId: "enoshima-shore",
        file: "enoshima_shore.jpg",
        title: "The red walkway",
      },
      { file: "enoshima_entrance.jpg", title: "At Enoshima’s entrance" },
    ],
  },
  {
    id: "mount-fuji",
    region: "japan",
    name: "Mount Fuji area",
    coordinates: [138.73, 35.36],
    note: "The pin marks Mount Fuji. The town overlook was nearby.",
    photos: [
      {
        galleryId: "fuji",
        file: "mnt_fuji.jpg",
        title: "A break in the clouds",
      },
      { file: "hills.jpg", title: "Looking out over town" },
    ],
  },
  {
    id: "kyoto",
    region: "japan",
    name: "Kyoto",
    coordinates: [135.78, 34.99],
    photos: [
      {
        galleryId: "kiyomizu-zaka",
        file: "marketplace.jpg",
        title: "Last light on the slope",
      },
    ],
  },
  {
    id: "kyoto-osaka-area",
    region: "japan",
    name: "Kyoto–Osaka area",
    coordinates: [135.64, 34.85],
    note: "The pin marks the region. The exact city and street are unconfirmed.",
    photos: [{ file: "alleyway.jpg", title: "The quiet side street" }],
  },
  {
    id: "brooklyn-bridge",
    region: "new-york",
    name: "Brooklyn Bridge, NYC",
    shortName: "Brooklyn Bridge",
    coordinates: [-74, 40.71],
    photos: [{ file: "brooklyn_bridge.jpg", title: "Brooklyn Bridge" }],
  },
  {
    id: "little-island",
    region: "new-york",
    name: "Little Island, NYC",
    shortName: "Little Island",
    coordinates: [-74.01, 40.74],
    photos: [{ file: "little_island.jpg", title: "Little Island" }],
  },
  {
    id: "sandia-mountains",
    region: "new-mexico",
    name: "Sandia Mountains, NM",
    shortName: "Sandia Mountains",
    coordinates: [-106.43, 35.2],
    photos: [
      {
        file: "albuquerque_from_sandia_mountain_top.jpg",
        title: "Albuquerque from the Sandias",
        alt: "Albuquerque stretches across the basin below green ridges and a bright, cloud-streaked sky.",
      },
      {
        file: "sandia_mountain_sunset.jpg",
        title: "Sunset in the Sandias",
        alt: "Orange sunset lights the horizon beneath dark clouds, with tram cables in the foreground.",
      },
    ],
  },
  {
    id: "duke-gardens",
    region: "north-carolina",
    name: "Duke Gardens, Durham",
    shortName: "Duke Gardens",
    coordinates: [-78.93, 36],
    photos: [
      {
        file: "duke_gardens_flowers.jpg",
        title: "Orange blossoms at Duke Gardens",
        alt: "Clusters of orange and yellow flowers catch the light among shaded leaves.",
      },
    ],
  },
  {
    id: "sitting-bear-trail",
    region: "north-carolina",
    name: "Sitting Bear Trail, NC",
    shortName: "Sitting Bear Trail",
    coordinates: [-81.89, 35.93],
    photos: [
      {
        galleryId: "sitting-bear",
        file: "sitting_bear_trail_in_table_rock.jpg",
        title: "Where the ridges recede",
        alt: "A lone hiker stands on a rock ledge above layers of blue ridges.",
      },
      {
        galleryId: "sitting-bear-portrait",
        file: "kevin_in_sitting_bear_trail.jpg",
        title: "Two peace signs from Sitting Bear",
        alt: "Kevin flashes two peace signs from a rock with wooded slopes behind him.",
      },
    ],
  },
  {
    id: "linville-gorge",
    region: "north-carolina",
    name: "Linville Gorge, NC",
    shortName: "Linville Gorge",
    coordinates: [-81.9, 35.88],
    photos: [
      {
        file: "linville_gorge_outlook.jpg",
        title: "Autumn from the gorge rim",
      },
      {
        file: "linville_gorge_squatting_at_outlook.jpg",
        title: "On the ledge",
      },
      { file: "linville_gorge_hanging.jpg", title: "At the cliff edge" },
    ],
  },
  {
    id: "grandfather-mountain",
    region: "north-carolina",
    name: "Grandfather Mountain, NC",
    shortName: "Grandfather Mountain",
    coordinates: [-81.82, 36.1],
    photos: [
      {
        file: "grandfather_mountain_outlook.jpg",
        title: "Spring below the ridge",
      },
      { file: "grandfather_mnt_peak.jpg", title: "At the summit" },
    ],
  },
];

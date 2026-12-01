export type RegionId = "uttarakhand" | "himachal" | "kashmir" | "rajasthan";

export type Region = {
  id: RegionId;
  name: string;
  tagline: string;
  description: string;
  image: string;
  /** true → stock placeholder photo; replace with client photography. */
  placeholderImage?: boolean;
  /** Camera focus point [lon, lat] and zoom distance for the 3D explorer. */
  focus: [number, number];
  zoom: number;
};

/** Regions come from the client's Instagram bio: Uttarakhand | Himachal | Rajasthan | Kashmir. */
export const REGIONS: Region[] = [
  {
    id: "uttarakhand",
    name: "Uttarakhand",
    tagline: "Garhwal Himalaya",
    description:
      "Snow summits, high meadows and old pilgrim trails — Kedarkantha, Har Ki Dun, Brahmatal, Kauri Pass, Dayara Bugyal, Chopta and the Valley of Flowers.",
    image: "/images/site/region-uttarakhand.webp",
    focus: [79.0, 30.6],
    zoom: 3.8,
  },
  {
    id: "himachal",
    name: "Himachal",
    tagline: "Kullu, Kinnaur & Lahaul",
    description: "Packages for Himachal aren't listed yet — message us and we'll plan a custom trip.",
    image: "/images/placeholder/himachal.webp",
    placeholderImage: true,
    focus: [77.3, 32.0],
    zoom: 3.6,
  },
  {
    id: "kashmir",
    name: "Kashmir",
    tagline: "Valley of lakes",
    description: "Packages for Kashmir aren't listed yet — message us and we'll plan a custom trip.",
    image: "/images/placeholder/kashmir.webp",
    placeholderImage: true,
    focus: [74.9, 34.1],
    zoom: 3.8,
  },
  {
    id: "rajasthan",
    name: "Rajasthan",
    tagline: "Forts & the Thar",
    description: "Jaipur, Udaipur, Jodhpur and Jaisalmer — forts, lake palaces, food trails and a night on the Sam Sand Dunes.",
    image: "/images/site/region-rajasthan.webp",
    focus: [73.6, 26.4],
    zoom: 5.4,
  },
];

export const regionById = (id: RegionId) => REGIONS.find((r) => r.id === id)!;

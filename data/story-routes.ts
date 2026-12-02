import type { ChapterColor, LonLat } from "./site";

/**
 * The colored routes drawn on the globe as the story plays.
 * `chapter` is the chapter a leg starts drawing from (it draws while the globe turns to the next one).
 */
export const storyLegs: { from: LonLat; to: LonLat; chapter: number; color: ChapterColor }[] = [
  { from: [-71.06, 42.36], to: [-86.78, 36.16], chapter: 0, color: "nashville" }, // Boston → Nashville
  { from: [-86.78, 36.16], to: [151.21, -33.87], chapter: 1, color: "australia" }, // Nashville → Sydney
  { from: [-86.78, 36.16], to: [-73.95, 40.76], chapter: 3, color: "nyc" }, // Vanderbilt → Cornell Tech
];

/**
 * Chapter 4 ("The world"): an animated trip the globe follows, hop by hop.
 * Edit the stops to change the route; each hop gets equal time.
 */
export type TravelPhoto = { caption: string; sub: string; rotate?: number; src?: string };

/**
 * Chapter 4's places. As the globe turns west, each stop pins in and its photo shows, one at a time.
 * Order doesn't matter (they arrive east to west). Each stop can have a photo, e.g.
 * { name: "Tokyo", at: [...], photo: { caption: "Shibuya at night", sub: "Japan, 2025", src: "/photos/tokyo.webp" } }
 * Stops without one show a placeholder.
 */
export const worldTour: { name: string; at: LonLat; photo?: TravelPhoto }[] = [
  { name: "Sydney", at: [151.21, -33.87] },
  { name: "Tokyo", at: [139.69, 35.69], photo: { caption: "Senso-ji", sub: "Tokyo, Japan", src: "/photos/tokyo.webp" } },
  { name: "Bangkok", at: [100.5, 13.75], photo: { caption: "Wat Pho", sub: "Bangkok, Thailand", src: "/photos/bangkok.webp" } },
  { name: "Hanoi", at: [105.85, 21.03], photo: { caption: "Vietnam", sub: "Northern Vietnam", src: "/photos/vietnam.webp" } },
  { name: "Bali", at: [115.19, -8.65], photo: { caption: "Bali", sub: "Indonesia", src: "/photos/bali.webp" } },
  { name: "Sydney", at: [151.21, -33.87] },
  { name: "Agra", at: [78.04, 27.18], photo: { caption: "Taj Mahal", sub: "Agra, India", src: "/photos/agra.webp" } },
  { name: "Mumbai", at: [72.88, 19.08], photo: { caption: "Gateway of India", sub: "Mumbai, India", src: "/photos/mumbai.webp" } },
  { name: "Croatia", at: [16.44, 43.17], photo: { caption: "Croatia", sub: "Dalmatian coast", src: "/photos/croatia.webp" } },
  { name: "Positano", at: [14.48, 40.63], photo: { caption: "Positano", sub: "Amalfi Coast, Italy", src: "/photos/positano.webp" } },
  { name: "Milan", at: [9.19, 45.46], photo: { caption: "Duomo di Milano", sub: "Milan, Italy", src: "/photos/milan.webp" } },
  { name: "Barcelona", at: [2.17, 41.39], photo: { caption: "Sagrada Família", sub: "Barcelona, Spain", src: "/photos/barcelona.webp" } },
  { name: "Marrakech", at: [-7.99, 31.63], photo: { caption: "The Sahara", sub: "Morocco", src: "/photos/morocco.webp" } },
  { name: "Nashville", at: [-86.78, 36.16] },
];

/** How long the world tour takes to play, in milliseconds. */
export const WORLD_TOUR_MS = 14000; // one smooth turn, ~1.2s per photo

/** The world tour's turn: where the globe faces at the start and end (lon, lat). It turns west between them. */
export const TOUR_FROM: LonLat = [150, -8];
export const TOUR_TO: LonLat = [-78, 32];

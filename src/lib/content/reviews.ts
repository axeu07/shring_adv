/** Traveller stories (client-supplied videos, verbatim quotes, #SAfam photos). Swap for a CMS source later. */
import data from "../../../content/reviews.json";

export type ReviewVideo = { id: string; video: string; poster: string; author?: string; trek?: string; kind: "review" | "moment" };
export type ReviewQuote = { id: string; author?: string; trek?: string; text: string; source?: string };
export type GalleryPhoto = { src: string; alt: string; caption: string };

export const getReviewVideos = () => data.videos as ReviewVideo[];
export const getReviewQuotes = () => data.quotes as ReviewQuote[];
export const getCommunityPhotos = () => data.photos as GalleryPhoto[];

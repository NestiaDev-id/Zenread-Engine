import { HttpError } from "../models/error.js";

export const resolveUrl = (href: string, baseUrl: string): string => {
  return new URL(href, baseUrl).toString();
};

export const idToUrl = (id: string, baseUrl: string): string => {
  if (!id) {
    throw new HttpError(400, "INVALID_CHAPTER_ID", "Chapter id is required");
  }

  const decoded = decodeURIComponent(id);

  if (/^https?:\/\//i.test(decoded)) {
    return decoded;
  }

  return resolveUrl(decoded, baseUrl);
};

export const urlToId = (url: string): string => {
  return encodeURIComponent(url);
};

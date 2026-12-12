import { getCollection } from "@/lib/mongodb";
import type { Document } from "mongodb";

export const SITE_IMAGE_DEFAULTS = {
  "services.samba": "/services/samba-show.jpeg",
  "services.festas": "/services/festa.jpeg",
  "services.repertorio": "/services/repertorio.png",
  "services.corporativo": "/services/eventos.jpeg",
  "about.rafa": "/rafa-braga.jpeg",
} as const;

export type SiteImageKey = keyof typeof SITE_IMAGE_DEFAULTS;
export type SiteImages = Record<SiteImageKey, string>;

interface SiteImageDocument extends Document {
  _id: SiteImageKey;
  url: string;
  fileKey?: string;
}

export async function getSiteImages(): Promise<SiteImages> {
  const images: SiteImages = { ...SITE_IMAGE_DEFAULTS };

  if (!process.env.DATABASE_URL || !process.env.MONGODB_DB) return images;

  try {
    const collection = await getCollection<SiteImageDocument>("site-images");
    const saved = await collection.find({}).toArray();

    for (const image of saved) {
      if (image._id in images && isAllowedImageUrl(image.url)) {
        images[image._id] = image.url;
      }
    }
  } catch (error) {
    console.error("Erro ao carregar imagens do site:", error);
  }

  return images;
}

export function isSiteImageKey(value: string): value is SiteImageKey {
  return Object.hasOwn(SITE_IMAGE_DEFAULTS, value);
}

export function isAllowedImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "ufs.sh" || url.hostname.endsWith(".ufs.sh"));
  } catch {
    return false;
  }
}

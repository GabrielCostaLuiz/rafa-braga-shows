import { NextResponse } from "next/server";
import { getCollection } from "@/lib/mongodb";
import { isValidApiKey, unauthorizedResponse } from "@/lib/auth-util";
import { isAllowedImageUrl, isSiteImageKey, SITE_IMAGE_DEFAULTS, type SiteImageKey } from "@/lib/site-images";
import type { Document } from "mongodb";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface SiteImageDocument extends Document {
  _id: SiteImageKey;
  url: string;
  fileKey?: string;
  updatedAt: Date;
}

const updateSchema = z.object({
  key: z.string().refine(isSiteImageKey, "Imagem desconhecida"),
  url: z.string().url().refine(isAllowedImageUrl, "URL deve ser uma imagem HTTPS do UploadThing"),
  fileKey: z.string().min(1).max(200),
});

export async function GET() {
  if (!process.env.DATABASE_URL || !process.env.MONGODB_DB) {
    return NextResponse.json(SITE_IMAGE_DEFAULTS);
  }

  try {
    const images: Record<string, string> = { ...SITE_IMAGE_DEFAULTS };
    const collection = await getCollection<SiteImageDocument>("site-images");
    const saved = await collection.find({}).toArray();

    for (const image of saved) {
      if (isSiteImageKey(image._id) && isAllowedImageUrl(image.url)) {
        images[image._id] = image.url;
      }
    }

    return NextResponse.json(images);
  } catch (error) {
    console.error("Erro ao carregar imagens do site:", error);
    return NextResponse.json({ error: "Não foi possível carregar as imagens." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!isValidApiKey(request)) return unauthorizedResponse();

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
    }

    const { key, url, fileKey } = parsed.data;
    const collection = await getCollection<SiteImageDocument>("site-images");
    await collection.updateOne(
      { _id: key as SiteImageKey },
      { $set: { url, fileKey, updatedAt: new Date() } },
      { upsert: true },
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao salvar imagem do site:", error);
    return NextResponse.json({ error: "Não foi possível salvar a imagem." }, { status: 500 });
  }
}

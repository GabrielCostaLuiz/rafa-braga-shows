import { createUploadthing } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import type { FileRouter } from "uploadthing/server";
import { isValidApiKey } from "@/lib/auth-util";

const upload = createUploadthing();

export const uploadRouter = {
  siteImage: upload({ image: { maxFileSize: "8MB", maxFileCount: 1 } })
    .middleware(async ({ req }) => {
      if (!isValidApiKey(req)) throw new UploadThingError("Unauthorized");
      return {};
    })
    .onUploadComplete(({ file }) => ({ fileKey: file.key })),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;

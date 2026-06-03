import { z } from "zod";

export const uploadSchema = z.union([
  z.object({
    mode: z.literal("single"),
    singleFile: z.instanceof(File),
  }),
  z.object({
    mode: z.literal("split"),
    baseFile: z.instanceof(File),
    reexecFile: z.instanceof(File),
  }),
]);

export type UploadSchema = z.infer<typeof uploadSchema>;

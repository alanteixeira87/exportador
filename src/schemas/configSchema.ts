import { z } from "zod";

export const configSchema = z.object({
  ciclo: z.string().min(1),
  grupo: z.string().min(1),
  wellKnown: z.string().min(1),
  slaTeste: z.string().min(1),
  cliente: z.literal("1"),
});

export type ConfigSchema = z.infer<typeof configSchema>;

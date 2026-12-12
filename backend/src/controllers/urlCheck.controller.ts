import type { Request, Response } from "express";
import { z } from "zod";
import {
  analyzeUrlWithModel,
  UrlAnalysisServiceError,
} from "../services/urlCheck.service";

const requestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(2048)
    .refine(
      (value) =>
        ![...value].some((character) => {
          const code = character.charCodeAt(0);
          return code <= 0x20 || code === 0x7f;
        }),
    )
    .refine((value) => {
      try {
        const url = new URL(value);
        return (
          (url.protocol === "http:" || url.protocol === "https:") &&
          Boolean(url.hostname)
        );
      } catch {
        return false;
      }
    }),
}).strict();

export async function checkUrl(req: Request, res: Response) {
  const parsed = requestSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid HTTP or HTTPS URL no longer than 2048 characters.",
    });
  }

  try {
    const analysis = await analyzeUrlWithModel(parsed.data.url);
    return res.json(analysis);
  } catch (error) {
    if (error instanceof UrlAnalysisServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    throw error;
  }
}

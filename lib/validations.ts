import { z } from "zod";

export const documentInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(120, "Title must be 120 characters or less."),
  description: z
    .string()
    .trim()
    .max(300, "Description must be 300 characters or less.")
    .optional()
    .or(z.literal("")),
  content: z
    .string()
    .trim()
    .min(20, "Content must be at least 20 characters.")
    .max(20000, "Content must be 20,000 characters or less."),
});

export type DocumentInput = z.infer<typeof documentInputSchema>;

export const questionInputSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Question must be at least 2 characters.")
    .max(1000, "Question must be 1,000 characters or less."),
});

export type QuestionInput = z.infer<typeof questionInputSchema>;

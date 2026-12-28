import { z } from "zod";

export const uuidSchema = z.uuid();

export const languageMetaSchema = z.object({
  code: z.string().min(2).max(10),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1).max(120),
  region: z.string().min(1).max(160),
  variant: z.string().min(1).max(160),
  register: z.string().min(1).max(200),
});

export const unitMetaSchema = z.object({
  number: z.number().int().min(1).max(20),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(1).max(160),
  summary: z.string().min(1).max(400),
});

export const vocabularyItemSchema = z.object({
  term: z.string().min(1).max(160),
  syllables: z.string().min(1).max(160),
  meaning: z.string().min(1).max(200),
  register: z.string().min(1).max(120),
  usage: z.string().min(1).max(320),
  example: z.string().min(1).max(240),
  example_translation: z.string().min(1).max(240),
});

export const dialogueLineSchema = z.object({
  speaker: z.string().min(1).max(80),
  text: z.string().min(1).max(280),
  translation: z.string().min(1).max(280),
});

export const sourceRefSchema = z.object({
  title: z.string().min(1).max(255),
  publisher: z.string().min(1).max(255),
  url: z.url({ protocol: /^https$/ }),
  accessed_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().min(1).max(320),
});

export const lessonContentSchema = z.object({
  schema_version: z.literal(1),
  language: languageMetaSchema,
  unit: unitMetaSchema,
  lesson_number: z.number().int().min(1).max(20),
  objective: z.string().min(1).max(400),
  estimated_minutes: z.number().int().min(1).max(60),
  xp_reward: z.number().int().min(1).max(200),
  cultural_note: z.string().min(1).max(600),
  vocabulary: z.array(vocabularyItemSchema).min(1),
  dialogues: z.array(dialogueLineSchema),
  sources: z.array(sourceRefSchema).min(1),
  audio_available: z.boolean(),
  review_status: z.string().min(1).max(80),
});

const baseExercise = z.object({
  id: uuidSchema,
  language_code: z.string().min(2).max(10),
  prompt: z.string().min(1).max(300),
  explanation: z.string().min(1).max(500),
});

export const multipleChoiceExerciseSchema = baseExercise.extend({
  type: z.literal("multiple_choice"),
  expression: z.string().max(160).nullable().optional(),
  options: z.array(z.string().min(1).max(200)).min(2).max(6),
  correct_index: z.number().int().min(0),
  register_note: z.string().max(120).nullable().optional(),
});

export const matchingExerciseSchema = baseExercise.extend({
  type: z.literal("matching"),
  pairs: z
    .array(
      z.object({
        left_id: z.string().min(1).max(20),
        left: z.string().min(1).max(160),
        right_id: z.string().min(1).max(20),
        right: z.string().min(1).max(200),
      }),
    )
    .min(2)
    .max(6),
});

export const sentenceArrangementExerciseSchema = baseExercise.extend({
  type: z.literal("sentence_arrangement"),
  translation_hint: z.string().min(1).max(240),
  tokens: z.array(z.string().min(1).max(80)).min(2).max(12),
  accepted_sentences: z.array(z.array(z.string().min(1).max(80)).min(2)).min(1),
});

export const fillBlankExerciseSchema = baseExercise.extend({
  type: z.literal("fill_blank"),
  sentence_before: z.string().max(240),
  sentence_after: z.string().max(240),
  translation_hint: z.string().min(1).max(240),
  display_answer: z.string().min(1).max(120),
  accepted_answers: z.array(z.string().min(1).max(120)).min(1),
});

export const translationExerciseSchema = baseExercise.extend({
  type: z.literal("translation"),
  source_text: z.string().min(1).max(240),
  direction: z.enum(["regional_to_id", "id_to_regional"]),
  display_answer: z.string().min(1).max(240),
  accepted_answers: z.array(z.string().min(1).max(240)).min(1),
});

export const storedExerciseSchema = z.discriminatedUnion("type", [
  multipleChoiceExerciseSchema,
  matchingExerciseSchema,
  sentenceArrangementExerciseSchema,
  fillBlankExerciseSchema,
  translationExerciseSchema,
]);

export const quizQuestionsPayloadSchema = z.object({
  schema_version: z.literal(1),
  exercises: z.array(storedExerciseSchema).min(1).max(20),
});

export const submittedAnswerSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("multiple_choice"),
      selected_index: z.number().int().min(0).max(10),
    })
    .strict(),
  z
    .object({
      type: z.literal("matching"),
      pairs: z
        .array(
          z
            .object({
              left_id: z.string().min(1).max(20),
              right_id: z.string().min(1).max(20),
            })
            .strict(),
        )
        .min(1)
        .max(10),
    })
    .strict(),
  z
    .object({
      type: z.literal("sentence_arrangement"),
      tokens: z.array(z.string().trim().min(1).max(80)).min(1).max(15),
    })
    .strict(),
  z
    .object({
      type: z.literal("fill_blank"),
      text: z.string().trim().min(1).max(160),
    })
    .strict(),
  z
    .object({
      type: z.literal("translation"),
      text: z.string().trim().min(1).max(240),
    })
    .strict(),
]);

export const checkExerciseInputSchema = z
  .object({
    exercise_id: uuidSchema,
    quiz_version: z.number().int().min(1).max(1000),
    answer: submittedAnswerSchema,
  })
  .strict();

export const submitQuizAttemptInputSchema = z
  .object({
    quiz_version: z.number().int().min(1).max(1000),
    idempotency_key: z
      .string()
      .trim()
      .min(8)
      .max(128)
      .regex(/^[A-Za-z0-9:_-]+$/)
      .optional(),
    answers: z
      .array(
        z
          .object({
            exercise_id: uuidSchema,
            answer: submittedAnswerSchema,
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict();

export const updateLessonProgressInputSchema = z
  .object({
    status: z.enum(["not_started", "in_progress", "completed"]),
  })
  .strict();

export const courseListQuerySchema = z
  .object({
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    search: z.string().trim().max(120).optional(),
  })
  .strict();

export type LanguageMeta = z.infer<typeof languageMetaSchema>;
export type LessonContent = z.infer<typeof lessonContentSchema>;
export type StoredExercise = z.infer<typeof storedExerciseSchema>;
export type SubmittedAnswer = z.infer<typeof submittedAnswerSchema>;
export type CheckExerciseInput = z.infer<typeof checkExerciseInputSchema>;
export type SubmitQuizAttemptInput = z.infer<
  typeof submitQuizAttemptInputSchema
>;
export type UpdateLessonProgressInput = z.infer<
  typeof updateLessonProgressInputSchema
>;

export type PublicExercise =
  | {
      id: string;
      type: "multiple_choice";
      language_code: string;
      prompt: string;
      expression: string | null;
      options: string[];
      register_note: string | null;
    }
  | {
      id: string;
      type: "matching";
      language_code: string;
      prompt: string;
      left_items: Array<{ id: string; text: string }>;
      right_items: Array<{ id: string; text: string }>;
    }
  | {
      id: string;
      type: "sentence_arrangement";
      language_code: string;
      prompt: string;
      translation_hint: string;
      tokens: string[];
    }
  | {
      id: string;
      type: "fill_blank";
      language_code: string;
      prompt: string;
      sentence_before: string;
      sentence_after: string;
      translation_hint: string;
    }
  | {
      id: string;
      type: "translation";
      language_code: string;
      prompt: string;
      source_text: string;
      direction: "regional_to_id" | "id_to_regional";
    };

export type ExerciseGradeResult = {
  exercise_id: string;
  type: StoredExercise["type"];
  correct: boolean;
  near_match?: boolean;
  note?: string;
  accepted_answer: string;
  explanation: string;
};

export type PublicLandingLanguageItem = {
  lessonId: string;
  slug: string;
  label: string;
  lang: string;
  region: string;
  description: string;
  lessonCount: number;
  syllables: string;
  example: string;
  translation: string;
  register: string;
  exercises: Array<{
    word: string;
    options: [string, string, string];
    correct: number;
  }>;
};

export type EmotionChoice = "Discipline" | "Greed" | "Fear" | "Revenge";

export const EMOTION_OPTIONS: readonly EmotionChoice[] = [
  "Discipline",
  "Greed",
  "Fear",
  "Revenge",
] as const;

export function normalizeEmotionTag(tag: string | null | undefined): string {
  return (tag ?? "").trim().toLowerCase();
}

export function isRevengeStreak(lastThree: { emotion_tag: string | null }[]) {
  if (lastThree.length < 3) return false;
  return lastThree.every(
    (t) => normalizeEmotionTag(t.emotion_tag) === "revenge",
  );
}

export type Status = "todo" | "doing" | "review" | "mastered";

export const statusLabel: Record<Status, string> = {
  todo: "未着手",
  doing: "学習中",
  review: "復習",
  mastered: "定着",
};

export const statusOrder: Status[] = ["todo", "doing", "review", "mastered"];

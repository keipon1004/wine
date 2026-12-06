import type { Lesson } from "./lesson";

export type StudyMode = "read" | "hide" | "solve";

export type RecallKind = "cloze" | "card" | "check";

export type RecallItem = {
  id: string;
  kind: RecallKind;
  section: string;
  before: string;
  after: string;
  prompt: string;
  answer: string;
  source: string;
  choices?: string[];
};

const NUMBER =
  /約?\d{1,4}(?:,\d{3})*(?:\.\d+)?(?:〜約?\d{1,4}(?:,\d{3})*(?:\.\d+)?)?(?:%|％|g|kg|km|m|本|つ|問|倍|度|年|世紀|月|日|品種|村|割|位|種類)?/;

export function buildRecall(lesson: Lesson): RecallItem[] {
  const items: RecallItem[] = [];
  lesson.sections.forEach((section, sectionIndex) => {
    section.points.forEach((point, pointIndex) => {
      items.push(fromPoint(lesson.topicId, section.heading, sectionIndex, pointIndex, point));
    });
  });
  lesson.checks.forEach((check) => {
    items.push({
      id: check.id,
      kind: "check",
      section: "確認",
      before: "",
      after: "",
      prompt: check.prompt,
      answer: check.answer,
      source: check.answer,
    });
  });
  return withChoices(items);
}

function fromPoint(
  topicId: string,
  section: string,
  sectionIndex: number,
  pointIndex: number,
  point: string,
): RecallItem {
  const id = `${topicId}-${sectionIndex}-${pointIndex}`;
  const goro = point.match(/語呂は([^。、]{1,30})/);
  if (goro && goro.index !== undefined) {
    return clozeItem(id, section, point, goro.index, goro[0].length, goro[1]);
  }
  const card = point.match(/^([^。、]{2,24}?)(とは|は)([\s\S]+)$/);
  if (card) {
    const answer = point.slice(card[1].length + card[2].length).trim();
    const leading = answer.match(NUMBER);
    if (leading && leading.index === 0 && salient(leading[0])) {
      const at = point.indexOf(leading[0]);
      return clozeItem(id, section, point, at, leading[0].length, leading[0]);
    }
    return {
      id,
      kind: "card",
      section,
      before: "",
      after: "",
      prompt: card[1],
      answer,
      source: point,
    };
  }
  const number = point.match(NUMBER);
  if (number && number.index !== undefined && salient(number[0])) {
    return clozeItem(id, section, point, number.index, number[0].length, number[0]);
  }
  const comma = point.indexOf("、");
  if (comma >= 4 && comma <= 36 && point.length - comma > 4) {
    return {
      id,
      kind: "card",
      section,
      before: "",
      after: "",
      prompt: point.slice(0, comma),
      answer: point.slice(comma + 1).trim(),
      source: point,
    };
  }
  return {
    id,
    kind: "card",
    section,
    before: "",
    after: "",
    prompt: section,
    answer: point,
    source: point,
  };
}

function clozeItem(
  id: string,
  section: string,
  point: string,
  at: number,
  length: number,
  answer: string,
): RecallItem {
  return {
    id,
    kind: "cloze",
    section,
    before: point.slice(0, at),
    after: point.slice(at + length),
    prompt: "",
    answer,
    source: point,
  };
}

function salient(token: string): boolean {
  const digits = token.replace(/\D/g, "");
  return digits.length >= 2 || /[〜約%％gkm本つ問倍度年割位]/.test(token) || /品種|村|種類|世紀/.test(token);
}

function withChoices(items: RecallItem[]): RecallItem[] {
  const numbers = unique(items.flatMap((item) => numberTokens(item.source)));
  const phrases = unique(
    items
      .filter((item) => item.kind !== "check" && isPhrase(item.answer) && !isNumericAnswer(item.answer))
      .map((item) => item.answer),
  );
  return items.map((item) => {
    if (item.kind === "check" || !isPhrase(item.answer)) return item;
    const pool = isNumericAnswer(item.answer) ? numbers : phrases;
    const distractors = pool.filter((value) => value !== item.answer && item.source.includes(item.answer));
    if (distractors.length < 3) return item;
    const picked = stableShuffle(distractors, item.id).slice(0, 3);
    return { ...item, choices: stableShuffle([item.answer, ...picked], `${item.id}:choices`) };
  });
}

function numberTokens(text: string): string[] {
  return [...text.matchAll(new RegExp(NUMBER.source, "g"))].map((match) => match[0]).filter(salient);
}

function isNumericAnswer(answer: string): boolean {
  const match = answer.match(NUMBER);
  return match?.index === 0 && match[0] === answer && salient(answer);
}

function isPhrase(answer: string): boolean {
  return answer.length > 0 && answer.length <= 40 && !answer.includes("。");
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function stableShuffle(values: string[], seed: string): string[] {
  return values
    .map((value, index) => ({ value, index, rank: hash(`${seed}:${index}:${value}`) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((row) => row.value);
}

function hash(value: string): number {
  let h = 2166136261;
  for (const char of value) {
    h ^= char.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

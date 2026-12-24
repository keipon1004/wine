import type { Lesson } from "./lesson";

export type StudyMode = "read" | "hide" | "solve";

export type RecallKind = "card" | "check";

export type RecallItem = {
  id: string;
  kind: RecallKind;
  section: string;
  prompt: string;
  answer: string;
  source: string;
  choices?: string[];
};

const NUMBER =
  /約?\d{1,4}(?:,\d{3})*(?:\.\d+)?(?:〜約?\d{1,4}(?:,\d{3})*(?:\.\d+)?)?(?:mm|km|kg|cm|%|％|g|m|本|つ|問|倍|度|年|世紀|月(?:\d{1,2}日)?|日|品種|村|割|位|種類)?/g;

const VOICE =
  /(?:だと|と)?講師は(?:述べた|言った|説明した|注意する|注意した|言う)|、?講師は|と言った|と述べた|と注意する|と言う|と位置づける|にも触れる/g;

const VAGUE = new Set(["白", "黒", "赤", "川", "気候", "標高", "出題", "原則", "例外", "甘口", "歴史", "産地", "シノニム", "後者", "前者", "基本", "ほか", "近年", "伝統", "講師"]);

export function buildRecall(lesson: Lesson): RecallItem[] {
  const items: RecallItem[] = [];
  lesson.sections.forEach((section, sectionIndex) => {
    section.points.forEach((point, pointIndex) => {
      const made = fromPoint(section.heading, point);
      made.forEach((question, nth) => {
        const suffix = made.length > 1 ? `-${nth}` : "";
        items.push({
          id: `${lesson.topicId}-${sectionIndex}-${pointIndex}${suffix}`,
          kind: "card",
          section: section.heading,
          prompt: question.prompt,
          answer: question.answer,
          source: point,
        });
      });
    });
  });
  lesson.checks.forEach((check) => {
    items.push({
      id: check.id,
      kind: "check",
      section: "確認",
      prompt: check.prompt,
      answer: check.answer,
      source: check.answer,
    });
  });
  return withChoices(disambiguate(items));
}

function fromPoint(section: string, point: string): { prompt: string; answer: string }[] {
  const parts = sentences(point);
  const made = parts.flatMap((sentence, index) => {
    const question = fromSentence(section, sentence, parts[index - 1]);
    return question ? [question] : [];
  });
  if (made.length > 0) return dedupe(made);
  const fallback = fromSentence(section, clean(point), undefined);
  return fallback ? [fallback] : [];
}

function fromSentence(
  section: string,
  sentence: string,
  previous: string | undefined,
): { prompt: string; answer: string } | null {
  const text = sentence.replace(/^[、]+/, "");
  if (text.length < 6) return null;

  const goro = text.match(/^(.*?)語呂は(.+)$/);
  if (goro) {
    const about = (goro[1] || previous || section).replace(/[、\s]+$/g, "").replace(/の$/g, "");
    const answer = tidy(goro[2]);
    if (!answer) return null;
    const quoted = about.length > 18 ? `「${about}」` : about;
    return { prompt: `${quoted}の語呂は何か。`, answer };
  }

  const synonym = text.match(/^(.{2,40}?)のシノニムは(.+)$/);
  if (synonym && !synonym[1].includes("、")) {
    return { prompt: `${synonym[1]}のシノニムは何か。`, answer: tidy(synonym[2]) };
  }

  const named = text.match(/^(.{4,50}?)を(.{1,24})と呼ぶ$/);
  if (named) return { prompt: `${named[1]}を何と呼ぶか。`, answer: tidy(named[2]) };

  const called = text.match(/^(.{2,40}?)は(.{1,30})と呼ばれる$/);
  if (called && cleanSubject(called[1])) {
    return { prompt: `${called[1]}は何と呼ばれるか。`, answer: tidy(called[2]) };
  }

  const place = text.match(/^(.{2,16})があり、(.{8,})$/);
  if (place) {
    return { prompt: `${place[2]}。そこにあるものは何か。`, answer: tidy(place[1]) };
  }

  if (/西側に/.test(text) && /東側に/.test(text)) {
    return { prompt: "西側と東側には、それぞれ何があるか。", answer: tidy(text) };
  }

  const defined = text.match(/^(.{1,40}?)は(.+)$/);
  if (defined && cleanSubject(defined[1])) {
    const question = definition(section, defined[1], tidy(defined[2]), previous);
    if (question) return question;
  }

  const year = text.match(/^(\d{3,4}年)[、に](.{8,})$/);
  if (year) return { prompt: `${year[2]}。これは何年か。`, answer: year[1] };

  const actor = text.match(/^([ァ-ヶー・]{3,}(?:・[ァ-ヶー]{2,})*)が(.{6,}[たる])$/);
  if (actor) return { prompt: `${actor[2]}のは誰か。`, answer: actor[1] };

  if (/^よく出るのは次の\d+つ$/.test(text)) return null;

  const there = text.match(/^(.{2,40})がある$/);
  if (there && !/[、]/.test(there[1])) {
    return { prompt: `「${section}」にあるものは何か。`, answer: tidy(there[1]) };
  }

  return blankInSentence(section, text, previous);
}

function definition(
  section: string,
  subject: string,
  answer: string,
  previous: string | undefined,
): { prompt: string; answer: string } | null {
  if (!answer || answer === subject) return null;
  if (/^次の\d*つ?$/.test(answer) || answer.length < 2) return null;
  const quoted = previous?.match(/「([^」]{2,24})」/);
  if (quoted && quoted[1].includes(subject) && subject.length <= 6) {
    return { prompt: `語呂「${quoted[1]}」の「${subject}」は何を指すか。`, answer };
  }
  const who = labelSubject(section, subject);
  const number = firstNumber(answer);
  if (number && number.index === 0 && salient(number[0]) && answer.length <= number[0].length + 4) {
    return { prompt: `${who}はいくつか。`, answer: number[0] };
  }
  const not = answer.match(/^(.{2,16})ではない$/);
  if (not) return { prompt: `${who}は、${not[1]}か。`, answer: `違う。${not[1]}ではない` };
  const thin = answer.length <= 4 && !/[\u4e00-\u9fff]/.test(answer) && !/\d/.test(answer);
  if ((thin || isWeak(subject) || needsScene(subject)) && previous && previous.length >= 8) {
    return { prompt: `${previous}。${who}は何か。`, answer };
  }
  if (subject.endsWith("に")) {
    const need = /必要|以上|条件|手摘み|使う/.test(answer);
    return { prompt: need ? `${who}は、何が必要か。` : `${who}は、何があるか。`, answer };
  }
  if (subject.endsWith("で")) return { prompt: `${who}は、どうなっているか。`, answer };
  if (/ない$/.test(answer) && answer.length <= 12) {
    return { prompt: `「${section}」で、${who}はどうか。`, answer };
  }
  return { prompt: `${who}は何か。`, answer };
}

function isWeak(subject: string): boolean {
  return /^(かつては|今は|その前|以前|後者|前者|これ|それ|この|その|ニュー|基本|ほか)$/.test(subject);
}

function labelSubject(section: string, subject: string): string {
  if (VAGUE.has(subject) || isWeak(subject) || needsScene(subject) || subject.length <= 3 || /^\d/.test(subject)) {
    return `「${section}」の${subject}`;
  }
  return subject;
}

function needsScene(subject: string): boolean {
  return /方$/.test(subject) || ["英語", "サブリージョン", "栽培面積", "生産量", "土壌", "全生産量1位"].includes(subject);
}

function cleanSubject(subject: string): boolean {
  if (/^\d/.test(subject)) return false;
  if (/[、が]/.test(subject)) return false;
  return true;
}

function continueSentence(section: string, sentence: string): { prompt: string; answer: string } | null {
  const comma = sentence.indexOf("、");
  if (comma < 6 || sentence.length - comma - 1 < 6) return null;
  const left = sentence.slice(0, comma);
  const right = tidy(sentence.slice(comma + 1));
  if (!right) return null;
  const where = left.length < 12 ? `「${section}」。` : "";
  return { prompt: `${where}${left}。このあとは何か。`, answer: right };
}

function blankInSentence(
  section: string,
  sentence: string,
  previous: string | undefined,
): { prompt: string; answer: string } | null {
  const picked = bestSpan(sentence);
  if (!picked) return continueSentence(section, sentence);
  const before = sentence.slice(0, picked.at);
  const after = sentence.slice(picked.at + picked.text.length);
  const stem = before.replace(/[「『\s]+$/g, "");
  const tail = after.replace(/[」』。\s]/g, "");
  if (/(\d+)は(\d+)の$/.test(stem) && /倍$/.test(picked.text) && tail.length === 0) {
    return { prompt: `${stem}何倍か。`, answer: picked.text };
  }
  const particle = stem.match(/(は|が|を|の|に)$/);
  const head = particle ? stem.slice(0, -particle[1].length) : "";
  if (particle && tail.length <= 8 && !/[は、]/.test(head)) {
    const named = labelSubject(section, head);
    if (head === "英語" && previous) return { prompt: `${previous}。英語は何か。`, answer: picked.text };
    if (tail.includes("引っかけ")) return { prompt: `${named}は、何と引っかけるか。`, answer: picked.text };
    if (tail.length === 0) return { prompt: `${named}は何か。`, answer: picked.text };
  }
  const context = `${before}${after}`.replace(/[「」『』。\s]/g, "");
  if (context.length < 8) return continueSentence(section, sentence);
  let prompt = `${before}＿＿＿${after}`;
  if (before.trim().length < 8) prompt = `「${section}」で、${prompt}`;
  return { prompt: `${prompt}。空欄を埋めよ。`, answer: picked.text };
}

function bestSpan(sentence: string): { at: number; text: string } | null {
  const spans: { at: number; text: string }[] = [];
  for (const match of sentence.matchAll(NUMBER)) {
    if (match.index === undefined || !salient(match[0])) continue;
    spans.push({ at: match.index, text: match[0] });
  }
  for (const match of sentence.matchAll(/[ァ-ヶー・]{4,}|[A-Za-z][A-Za-z0-9.+]{2,}/g)) {
    if (match.index === undefined) continue;
    spans.push({ at: match.index, text: match[0] });
  }
  const usable = spans.filter((span) => span.at >= 4 && sentence.length - span.at - span.text.length >= 0);
  const pool = usable.length > 0 ? usable : spans.filter((span) => span.at >= 2);
  if (pool.length === 0) return null;
  return pool.sort((a, b) => score(sentence, b) - score(sentence, a))[0] ?? null;
}

function score(sentence: string, span: { at: number; text: string }): number {
  const after = sentence.length - span.at - span.text.length;
  return Math.min(span.at, 24) + Math.min(after, 24) + Math.min(span.text.length, 12);
}

function sentences(point: string): string[] {
  return point
    .split("。")
    .map(clean)
    .filter((sentence) => sentence.length >= 6);
}

function clean(text: string): string {
  return text
    .replace(VOICE, "")
    .replace(/\s+/g, "")
    .replace(/^[、]+|[、]+$/g, "")
    .replace(/[、]{2,}/g, "、")
    .trim();
}

function tidy(text: string): string {
  return text.replace(/^[、。\s]+|[。\s]+$/g, "").trim();
}

function firstNumber(text: string): RegExpMatchArray | null {
  return text.match(new RegExp(NUMBER.source.replace(/\/g$/, ""), ""));
}

function salient(token: string): boolean {
  const digits = token.replace(/\D/g, "");
  if (digits.length >= 2) return true;
  return /[〜約%％]|mm|km|kg|cm|g|m|本|つ|問|倍|度|年|世紀|月|日|品種|村|種類|割|位/.test(token);
}

function dedupe(items: { prompt: string; answer: string }[]): { prompt: string; answer: string }[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.prompt}\n${item.answer}`;
    if (seen.has(key) || item.answer.length === 0) return false;
    seen.add(key);
    return true;
  });
}

function disambiguate(items: RecallItem[]): RecallItem[] {
  const withLead = retitle(items, (item) => {
    const lead = leadIn(item);
    if (!lead || item.prompt.startsWith(lead)) return item.prompt;
    return `${lead}。${item.prompt}`;
  });
  return retitle(withLead, (item) => `${sceneHint(item)}${item.prompt}`);
}

function retitle(items: RecallItem[], rewrite: (item: RecallItem) => string): RecallItem[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.kind === "check") continue;
    counts.set(item.prompt, (counts.get(item.prompt) ?? 0) + 1);
  }
  return items.map((item) => {
    if (item.kind === "check" || (counts.get(item.prompt) ?? 0) < 2) return item;
    const prompt = rewrite(item);
    return prompt === item.prompt ? item : { ...item, prompt };
  });
}

function sceneHint(item: RecallItem): string {
  const answer = item.answer.replace(/^違う。/, "");
  const rest = clean(item.source).split(answer).join(" ");
  const words = rest.match(/[ァ-ヶー・]{4,14}|[A-Za-z][A-Za-z0-9.+-]{2,}|[\u4e00-\u9fff]{2,8}/g) ?? [];
  const names = words.filter((token) => /^[ァ-ヶー・]{4,}$/.test(token) || /^[A-Za-z]/.test(token));
  const pool = names.length > 0 ? names : words;
  const word = [...pool].reverse().find((token) => !item.prompt.includes(token) && !answer.includes(token));
  return word ? `${word}の説明では、` : "別の要点。";
}

function leadIn(item: RecallItem): string {
  const parts = item.source.split("。").map(clean).filter((part) => part.length >= 4);
  const key = item.answer.replace(/^違う。/, "").slice(0, 12);
  const index = parts.findIndex((part) => part.includes(key));
  const prev = index > 0 ? parts[index - 1] : "";
  if (prev && !item.prompt.startsWith(prev) && prev.length <= 70) return prev;
  return `「${item.section}」`;
}

function withChoices(items: RecallItem[]): RecallItem[] {
  const usable = items.filter((item) => item.kind !== "check" && choiceAnswer(item.answer));
  const numbers = unique(usable.filter((item) => isNumericAnswer(item.answer)).map((item) => item.answer));
  const names = unique(usable.filter((item) => !isNumericAnswer(item.answer)).map((item) => item.answer));
  return items.map((item) => {
    if (!choiceAnswer(item.answer) || item.prompt.includes("＿＿＿")) return item;
    const pool = isNumericAnswer(item.answer) ? numbers : names;
    const distractors = pool.filter((value) => value !== item.answer && !item.prompt.includes(value));
    if (distractors.length < 3) return item;
    const picked = stableShuffle(distractors, item.id).slice(0, 3);
    return { ...item, choices: stableShuffle([item.answer, ...picked], `${item.id}:choices`) };
  });
}

function choiceAnswer(answer: string): boolean {
  return answer.length > 0 && answer.length <= 16 && !/[。、＿]/.test(answer) && !answer.startsWith("違う");
}

function isNumericAnswer(answer: string): boolean {
  const match = firstNumber(answer);
  return match?.index === 0 && match[0] === answer && salient(answer);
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
    h ^= char.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

import { useMemo } from "react";
import type { Lesson, LessonProgress } from "./lesson";
import { buildRecall, type RecallItem, type StudyMode } from "./recall";
import { emptyRecall, type RecallMark, type RecallSnapshot } from "./storage";

type Mark = RecallMark;

const modes: { id: StudyMode; label: string }[] = [
  { id: "read", label: "読む" },
  { id: "hide", label: "隠す" },
  { id: "solve", label: "解く" },
];

export function LessonView({
  lesson,
  progress,
  recall,
  onRecall,
  onMarkRead,
  onCompleteRound,
}: {
  lesson: Lesson;
  progress: LessonProgress;
  recall: RecallSnapshot;
  onRecall: (next: RecallSnapshot) => void;
  onMarkRead: () => void;
  onCompleteRound: (clean: boolean) => void;
}) {
  const items = useMemo(() => buildRecall(lesson), [lesson]);
  const state = recall ?? emptyRecall();
  const mode = state.mode;
  const open = state.open;
  const marks = state.marks;
  const picks = state.picks;
  const index = Math.min(state.index, Math.max(items.length - 1, 0));

  function patch(next: Partial<RecallSnapshot>) {
    onRecall({ ...state, ...next });
  }

  const checks = items.filter((item) => item.kind === "check");
  const answered = checks.every((item) => marks[item.id]);
  const clean = checks.length > 0 && checks.every((item) => marks[item.id] === "ok");
  const current = items[Math.min(index, items.length - 1)];

  return (
    <div className="lesson stack" data-testid="lesson">
      <div className="filters" role="group" aria-label="同じ内容の見方">
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            className="dads-button"
            data-size="sm"
            data-type={mode === item.id ? "solid-fill" : "outline"}
            data-testid={`mode-${item.id}`}
            aria-pressed={mode === item.id}
            onClick={() => patch({ mode: item.id })}
          >
            {item.label}
          </button>
        ))}
      </div>

      {mode === "read" && (
        <div className="stack" data-testid="read-pane">
          <p>{lesson.intro}</p>
          {lesson.sections.map((section) => (
            <section key={section.heading}>
              <hgroup className="dads-heading" data-size="20">
                <h3 className="dads-heading__heading">{section.heading}</h3>
              </hgroup>
              <ul className="dads-list" data-spacing="4">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {mode === "hide" && (
        <div className="recall-list" data-testid="hide-pane">
          {lesson.sections.map((section) => (
            <section key={section.heading} className="stack">
              <hgroup className="dads-heading" data-size="20">
                <h3 className="dads-heading__heading">{section.heading}</h3>
              </hgroup>
              {items
                .filter((item) => item.section === section.heading && item.kind !== "check")
                .map((item) => (
                  <RecallHide
                    key={item.id}
                    item={item}
                    open={open[item.id] ?? false}
                    onOpen={(next) => patch({ open: { ...open, [item.id]: next } })}
                  />
                ))}
            </section>
          ))}
        </div>
      )}

      {mode === "solve" && current && (
        <div className="stack" data-testid="solve-pane">
          <p>
            {index + 1} / {items.length}
            {checks.length > 0 ? `。確認の演習 ${progress.cleanRounds}/3` : ""}
          </p>
          <RecallSolve
            item={current}
            open={open[current.id] ?? false}
            pick={picks[current.id]}
            mark={marks[current.id]}
            onToggle={() => patch({ open: { ...open, [current.id]: !open[current.id] } })}
            onPick={(value) => patch({ picks: { ...picks, [current.id]: value } })}
            onMark={(mark) => patch({ marks: { ...marks, [current.id]: mark } })}
          />
          <div className="row-actions">
            <button
              type="button"
              className="dads-button"
              data-size="sm"
              data-type="outline"
              disabled={index === 0}
              onClick={() => patch({ index: Math.max(0, index - 1) })}
            >
              前の問題
            </button>
            <button
              type="button"
              className="dads-button"
              data-size="sm"
              data-type="outline"
              disabled={index >= items.length - 1}
              onClick={() => patch({ index: Math.min(items.length - 1, index + 1) })}
            >
              次の問題
            </button>
          </div>
          {checks.length > 0 && (
            <button
              type="button"
              className="dads-button"
              data-size="md"
              data-type="solid-fill"
              disabled={!answered}
              onClick={() => {
                onCompleteRound(clean);
                patch({ marks: {}, picks: {}, open: {}, index: 0 });
              }}
            >
              この周の確認を終える
            </button>
          )}
        </div>
      )}

      <div>
        {progress.read ? (
          <p>1周目は読み終えています。</p>
        ) : (
          <button type="button" className="dads-button" data-size="md" data-type="outline" onClick={onMarkRead}>
            この課を読み終えた
          </button>
        )}
      </div>
    </div>
  );
}

function RecallHide({ item, open, onOpen }: { item: RecallItem; open: boolean; onOpen: (next: boolean) => void }) {
  if (item.kind === "card") {
    return (
      <details className="dads-disclosure">
        <summary className="dads-disclosure__summary" data-testid="reveal">
          <DisclosureIcon />
          {item.prompt}
        </summary>
        <div className="dads-disclosure__content">
          <p data-testid="answer">{item.answer}</p>
        </div>
      </details>
    );
  }
  return (
    <div className="stack">
      <p className="cloze">
        <span>{open ? item.before : clip(item.before, "end")}</span>
        {open ? <strong data-testid="answer">{item.answer}</strong> : null}
        <button
          type="button"
          className="dads-button"
          data-size="sm"
          data-type={open ? "text" : "outline"}
          data-testid="reveal"
          aria-expanded={open}
          onClick={() => onOpen(!open)}
        >
          {open ? "隠す" : "開く"}
        </button>
        <span>{open ? item.after : clip(item.after, "start")}</span>
      </p>
    </div>
  );
}

function clip(text: string, edge: "start" | "end"): string {
  const limit = 18;
  const trimmed = text.trim();
  if (trimmed.length <= limit) return trimmed;
  return edge === "end" ? `…${trimmed.slice(-limit)}` : `${trimmed.slice(0, limit)}…`;
}

function RecallSolve({
  item,
  open,
  pick,
  mark,
  onToggle,
  onPick,
  onMark,
}: {
  item: RecallItem;
  open: boolean;
  pick: string | undefined;
  mark: Mark | undefined;
  onToggle: () => void;
  onPick: (value: string) => void;
  onMark: (mark: Mark) => void;
}) {
  const label = item.kind === "cloze" ? "穴埋め" : item.kind === "card" ? "用語" : "確認";
  return (
    <article className="check">
      <p>
        <span className="dads-chip-label" data-style="outlined" data-color="gray">
          {label}
        </span>
      </p>
      <p>{item.section}</p>
      {item.kind === "cloze" ? (
        <p>
          {clip(item.before, "end")}
          <strong>＿＿＿</strong>
          {clip(item.after, "start")}
        </p>
      ) : (
        <p>{item.prompt}</p>
      )}
      {item.choices ? (
        <div className="choices" role="radiogroup" aria-label="選択肢">
          {item.choices.map((choice) => (
            <label key={choice} className="dads-radio" data-size="md">
              <span className="dads-radio__radio">
                <input
                  className="dads-radio__input"
                  type="radio"
                  name={item.id}
                  value={choice}
                  checked={pick === choice}
                  data-testid="choice"
                  onChange={() => onPick(choice)}
                />
              </span>
              <span className="dads-radio__label">{choice}</span>
            </label>
          ))}
          {pick && (
            <p>
              <span
                className="dads-chip-label"
                data-style="filled-2"
                data-color={pick === item.answer ? "green" : "red"}
                data-testid="grade"
              >
                {pick === item.answer ? "正解" : "不正解"}
              </span>
            </p>
          )}
          {pick && (
            <p data-testid="answer">{pick === item.answer ? item.source : `答えは ${item.answer}。${item.source}`}</p>
          )}
        </div>
      ) : (
        <>
          {open ? (
            <p data-testid="answer">
              <strong>{item.answer}</strong>
            </p>
          ) : (
            <button
              type="button"
              className="dads-button"
              data-size="sm"
              data-type="outline"
              data-testid="show-answer"
              onClick={onToggle}
            >
              答えを見る
            </button>
          )}
          {open && (
            <div className="row-actions">
              <button
                type="button"
                className="dads-button"
                data-size="sm"
                data-type={mark === "ok" ? "solid-fill" : "outline"}
                aria-pressed={mark === "ok"}
                onClick={() => onMark("ok")}
              >
                覚えた
              </button>
              <button
                type="button"
                className="dads-button"
                data-size="sm"
                data-type={mark === "again" ? "solid-fill" : "outline"}
                aria-pressed={mark === "again"}
                onClick={() => onMark("again")}
              >
                まだ
              </button>
            </div>
          )}
        </>
      )}
    </article>
  );
}

function DisclosureIcon() {
  return (
    <svg className="dads-disclosure__icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="currentcolor" />
      <circle className="dads-disclosure__icon-circle" cx="12" cy="12" r="8" fill="currentcolor" />
      <path className="dads-disclosure__icon-triangle" d="M17 10H7L12 15L17 10Z" fill="Canvas" />
    </svg>
  );
}

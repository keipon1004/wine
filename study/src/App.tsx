import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import {
  adviceNote,
  allTopics,
  channel,
  learnerName,
  peersNote,
  playlist,
  requestedNote,
  sections,
  studyCautions,
  studyMethodPlaylist,
  studySteps,
  tocNote,
  topicById,
  type Topic,
} from "./curriculum";
import type { LessonProgress } from "./lesson";
import { lessons } from "./lessonData";
import { LessonView } from "./LessonView";
import {
  emptyRecall,
  emptyStore,
  fetchRemoteStore,
  loadStore,
  putRemoteStore,
  sampleStore,
  saveStore,
  statusOf,
  todayInTokyo,
  type LogEntry,
  type RecallSnapshot,
  type Store,
} from "./storage";
import { statusLabel, statusOrder, type Status } from "./types";

type Tab = "home" | "map" | "review" | "log" | "sources";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "home", label: "ホーム" },
  { id: "map", label: "カリキュラム" },
  { id: "review", label: "復習" },
  { id: "log", label: "記録" },
  { id: "sources", label: "出典" },
];

function Modal({
  titleId,
  title,
  onClose,
  children,
  wide,
}: {
  titleId: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open) el.showModal();
    const onCancel = (event: Event) => {
      event.preventDefault();
      closeRef.current();
    };
    el.addEventListener("cancel", onCancel);
    return () => {
      el.removeEventListener("cancel", onCancel);
      if (el.open) el.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="dads-modal-dialog"
      data-scroll="inner"
      aria-labelledby={titleId}
      style={wide ? ({ "--modal-dialog-width": "48rem" } as CSSProperties) : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeRef.current();
      }}
    >
      <div className="dads-modal-dialog__dialog">
        <div className="dads-modal-dialog__header">
          <h2 id={titleId} className="dads-modal-dialog__heading" tabIndex={-1}>
            {title}
          </h2>
          <button type="button" className="dads-modal-dialog__close" onClick={() => closeRef.current()}>
            閉じる
          </button>
        </div>
        <div className="dads-modal-dialog__body">{children}</div>
      </div>
    </dialog>
  );
}

function formatJaDate(iso: string) {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${year}年${Number(month)}月${Number(day)}日`;
}

function countsOf(store: Store) {
  const counts: Record<Status, number> = { todo: 0, doing: 0, review: 0, mastered: 0 };
  for (const topic of allTopics) counts[statusOf(store, topic.id)] += 1;
  return counts;
}

export default function App() {
  const [store, setStore] = useState<Store>(() => loadStore());
  const [tab, setTab] = useState<Tab>("home");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [logPreset, setLogPreset] = useState<string>("");
  const [confirm, setConfirm] = useState<"reset" | "sample" | null>(null);
  const [ready, setReady] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const storeRef = useRef(store);
  storeRef.current = store;

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const remote = await fetchRemoteStore();
        if (cancel) return;
        if (remote) setStore(remote);
        else await putRemoteStore(storeRef.current);
        if (!cancel) setSyncError(false);
      } catch {
        if (!cancel) setSyncError(true);
      } finally {
        if (!cancel) setReady(true);
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveStore(store);
    const timer = setTimeout(() => {
      putRemoteStore(store).then(() => setSyncError(false)).catch(() => setSyncError(true));
    }, 400);
    return () => clearTimeout(timer);
  }, [store, ready]);

  const counts = useMemo(() => countsOf(store), [store]);
  const selected = selectedId ? topicById(selectedId) : undefined;

  function setStatus(id: string, status: Status) {
    setStore((current) => {
      const statuses = { ...current.statuses };
      if (status === "todo") delete statuses[id];
      else statuses[id] = status;
      return { ...current, statuses };
    });
  }

  function setNote(id: string, note: string) {
    setStore((current) => {
      const notes = { ...current.notes };
      if (note.trim()) notes[id] = note;
      else delete notes[id];
      return { ...current, notes };
    });
  }

  function addLog(entry: Omit<LogEntry, "id">) {
    setStore((current) => ({
      ...current,
      logs: [{ ...entry, id: crypto.randomUUID() }, ...current.logs],
    }));
  }

  function removeLog(id: string) {
    setStore((current) => ({ ...current, logs: current.logs.filter((log) => log.id !== id) }));
  }

  function markRead(id: string) {
    setStore((current) => {
      const prev = current.lessons[id] ?? { read: false, cleanRounds: 0 };
      const statuses = { ...current.statuses };
      if (!statuses[id]) statuses[id] = "doing";
      return {
        ...current,
        statuses,
        lessons: { ...current.lessons, [id]: { ...prev, read: true } },
      };
    });
  }

  function completeRound(id: string, clean: boolean) {
    setStore((current) => {
      const prev = current.lessons[id] ?? { read: true, cleanRounds: 0 };
      const cleanRounds = clean ? prev.cleanRounds + 1 : prev.cleanRounds;
      const statuses = { ...current.statuses };
      if (!clean) statuses[id] = "review";
      else if (cleanRounds >= 3) statuses[id] = "mastered";
      else if (statuses[id] !== "mastered") statuses[id] = "doing";
      return {
        ...current,
        statuses,
        lessons: { ...current.lessons, [id]: { read: true, cleanRounds } },
      };
    });
  }

  function setRecall(id: string, snapshot: RecallSnapshot) {
    setStore((current) => ({ ...current, recall: { ...current.recall, [id]: snapshot } }));
  }

  function goLog(topicId?: string) {
    if (topicId) setLogPreset(topicId);
    setSelectedId(null);
    setTab("log");
  }

  function applyReset() {
    setStore(emptyStore());
    setSelectedId(null);
    setLogPreset("");
    setConfirm(null);
    setTab("home");
  }

  function applySample() {
    setStore(sampleStore());
    setSelectedId(null);
    setConfirm(null);
    setTab("home");
  }

  return (
    <div className="page">
      <header>
        <hgroup className="dads-heading" data-size="32">
          <p className="dads-heading__shoulder">J.S.A. ワインエキスパート</p>
          <h1 className="dads-heading__heading">学習ノート</h1>
        </hgroup>
        <p className="lede">{learnerName}さん。講義の内容をこの画面で読む。動画は開かない。順番は再生リストの37本のまま。</p>
        {syncError && (
          <div className="dads-notice-block" role="alert" data-style="border-rounded" data-testid="sync-error">
            <div className="dads-notice-block__body">
              <p>進捗をサーバーに保存できていません。この画面の記録は、接続が戻ると送り直します。</p>
            </div>
          </div>
        )}
      </header>

      {store.origin === "sample" ? (
        <div className="dads-notice-block" role="status" data-style="fill-rounded" data-color="light-blue">
          <div className="dads-notice-block__header">サンプルの進捗です</div>
          <div className="dads-notice-block__body">
            <p>最初の画面を空にしないための見本で、あなたの記録ではありません。リセットすると、未着手だけの空の状態になります。</p>
            <button type="button" className="dads-button" data-size="sm" data-type="outline" onClick={() => setConfirm("reset")}>
              サンプルを消して空にする
            </button>
          </div>
        </div>
      ) : (
        <div className="dads-notice-block" role="status" data-style="border-rounded">
          <div className="dads-notice-block__body">
            <p>このブラウザに保存しています。ログインはありません。</p>
            <div className="row-actions">
              <button type="button" className="dads-button" data-size="sm" data-type="outline" onClick={() => setConfirm("reset")}>
                記録を空にする
              </button>
              <button type="button" className="dads-button" data-size="sm" data-type="outline" onClick={() => setConfirm("sample")}>
                サンプルを入れ直す
              </button>
            </div>
          </div>
        </div>
      )}

      <main>
        {tab === "home" && (
          <Home
            store={store}
            counts={counts}
            onOpen={setSelectedId}
            onGoLog={goLog}
            onSources={() => setTab("sources")}
          />
        )}
        {tab === "map" && <MapView store={store} onOpen={setSelectedId} onStatus={setStatus} />}
        {tab === "review" && <ReviewView store={store} onOpen={setSelectedId} onStatus={setStatus} />}
        {tab === "log" && (
          <LogView store={store} presetTopicId={logPreset} onAdd={addLog} onRemove={removeLog} />
        )}
        {tab === "sources" && <SourcesView />}
      </main>

      <nav className="nav-dock" aria-label="画面">
        <ul className="dads-horizontal-menu">
          {tabs.map((item) => (
            <li key={item.id} className="dads-horizontal-menu__item">
              <button
                type="button"
                className="dads-horizontal-menu__item-inner"
                aria-current={tab === item.id ? "page" : undefined}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

        {selected && (
          <TopicSheet
            topic={selected}
            store={store}
            onClose={() => setSelectedId(null)}
            onStatus={setStatus}
            onNote={setNote}
            onGoLog={goLog}
            onMarkRead={markRead}
            onCompleteRound={completeRound}
            onRecall={setRecall}
          />
        )}

      {confirm && (
        <Modal titleId="confirm-title" title={confirm === "reset" ? "進捗を空にします" : "サンプルで上書きします"} onClose={() => setConfirm(null)}>
          <p>
            {confirm === "reset"
              ? "状態、メモ、学習記録を消し、すべての単元を未着手に戻します。この操作は元に戻せません。"
              : "今の記録を、サンプルの進捗で置き換えます。"}
          </p>
          <div className="row-actions">
            <button type="button" className="dads-button" data-size="md" data-type="outline" onClick={() => setConfirm(null)}>
              やめる
            </button>
            <button
              type="button"
              className="dads-button"
              data-size="md"
              data-type="solid-fill"
              onClick={confirm === "reset" ? applyReset : applySample}
            >
              {confirm === "reset" ? "空にする" : "サンプルにする"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Home({
  store,
  counts,
  onOpen,
  onGoLog,
  onSources,
}: {
  store: Store;
  counts: Record<Status, number>;
  onOpen: (id: string) => void;
  onGoLog: (id?: string) => void;
  onSources: () => void;
}) {
  const total = allTopics.length;
  const percent = Math.round((counts.mastered / total) * 100);
  const minutes = store.logs.reduce((sum, log) => sum + log.minutes, 0);
  const weak = allTopics.filter((topic) => statusOf(store, topic.id) === "review");
  const hasWork = store.logs.length > 0 || counts.todo !== total;
  const focus = pickFocus(store);
  const recent = [...store.logs].sort(byDateDesc).slice(0, 3);

  return (
    <div className="stack">
      <section className="progress-row">
        <div
          className="dads-progress-indicator"
          data-type="stacked"
          style={{ "--value": String(percent) } as CSSProperties}
          aria-hidden="true"
        >
          <svg className="dads-progress-indicator__linear" width="240" height="4" viewBox="0 0 240 4" stroke="currentColor" fill="none">
            <line className="dads-progress-indicator__track" x1="0" y1="2" x2="240" y2="2" strokeWidth="4" />
            <line className="dads-progress-indicator__bar" x1="0" y1="2" x2="240" y2="2" strokeWidth="4" pathLength={100} />
            <line className="dads-progress-indicator__border" x1="0" y1="3.5" x2="240" y2="3.5" strokeWidth="1" />
          </svg>
        </div>
        <div>
          <hgroup className="dads-heading" data-size="24">
            <p className="dads-heading__shoulder">全体の定着</p>
            <h2 className="dads-heading__heading" data-testid="progress-mastered">
              {counts.mastered} / {total} 単元（{percent}%）
            </h2>
          </hgroup>
          <ul className="dads-list" data-spacing="4">
            <li>学習中 {counts.doing}</li>
            <li>復習 {counts.review}</li>
            <li>未着手 {counts.todo}</li>
            <li>記録 {minutes}分</li>
          </ul>
        </div>
      </section>

      <section data-testid={hasWork ? "today-focus" : "empty-home"}>
        <hgroup className="dads-heading" data-size="24">
          <p className="dads-heading__shoulder">今日の焦点</p>
          <h2 className="dads-heading__heading" data-testid="today-title">
            {focus ? focus.topic.title : "すべて定着"}
          </h2>
        </hgroup>
        {focus ? (
          <>
            <p>
              {focus.topic.sectionTitle}
              {focus.topic.playlistIndex ? ` ・ 再生リスト ${focus.topic.playlistIndex}/37` : " ・ 公開目次のみ"}
            </p>
            <p>{focus.reason}</p>
            {focus.topic.covers && <p>タイトル上の範囲: {focus.topic.covers}</p>}
            <div className="row-actions">
              <button type="button" className="dads-button" data-size="md" data-type="solid-fill" onClick={() => onOpen(focus.topic.id)}>
                この課を読む
              </button>
              <button type="button" className="dads-button" data-size="md" data-type="outline" onClick={() => onGoLog(focus.topic.id)}>
                学習を記録
              </button>
            </div>
          </>
        ) : (
          <p>再生リストと公開目次の単元が、すべて定着になっています。</p>
        )}
      </section>

      <section>
        <hgroup className="dads-heading" data-size="24">
          <p className="dads-heading__shoulder">{weak.length}件</p>
          <h2 className="dads-heading__heading">苦手・復習</h2>
        </hgroup>
        {weak.length === 0 ? (
          <p  data-testid="empty-weak">
            復習中の単元はありません。抜ける単元が出たら、状態を「復習」にしてください。
          </p>
        ) : (
          <ul className="dads-list" data-spacing="4">
            {weak.map((topic) => (
              <li key={topic.id}>
                <button type="button" className="dads-button" data-size="sm" data-type="text" onClick={() => onOpen(topic.id)}>
                  {topic.title}
                  <span>{topic.sectionTitle}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section >
        <div className="dads-heading" data-size="24">
          <h2 className="dads-heading__heading">最近の記録</h2>
        </div>
        {recent.length === 0 ? (
          <p  data-testid="empty-logs">
            学習記録はまだありません。日付、分数、何をやったかを残すと、ここに並びます。
          </p>
        ) : (
          <ul className="dads-list" data-spacing="4">
            {recent.map((log) => (
              <li key={log.id} >
                <span>{formatJaDate(log.date)}</span>
                <strong>
                  {log.minutes}分 ・ {topicById(log.topicId)?.title ?? "単元"}
                </strong>
                <em>{log.memo}</em>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">講義の進め方</p><h2 className="dads-heading__heading">同じ内容を、読む・隠す・解く</h2></hgroup>
        <p>課を開くと、講義の文章・伏せた要点・問題を切り替えられる。確認問題は、その課の中でいつでも解ける。</p>
        <ol className="dads-list" data-spacing="8">
          <li>読むは講義の文章。隠すは要点を伏せて、タップで開く。</li>
          <li>解くは、その要点の選択か一問一答。確認問題も同じ課に入っている。</li>
          <li>確認で全問「覚えた」が3周そろうと定着になる。「まだ」が一つでもある周は数えない。</li>
        </ol>
        <button type="button" className="dads-button" data-size="md" data-type="text" onClick={onSources}>
          字幕の扱いと、別の公開記事を見る
        </button>
      </section>
    </div>
  );
}

function lessonState(store: Store, id: string): LessonProgress {
  return store.lessons[id] ?? { read: false, cleanRounds: 0 };
}

function pickFocus(store: Store): { topic: (typeof allTopics)[number]; reason: string } | null {
  const readable = allTopics.filter((topic) => lessons[topic.id]);
  const unread = readable.find((topic) => !lessonState(store, topic.id).read);
  if (unread) {
    return {
      topic: unread,
      reason: "この課で、読む・隠す・解くを切り替えられます。確認問題も、この課の中で解けます。",
    };
  }
  const review = allTopics.find((topic) => statusOf(store, topic.id) === "review");
  if (review) {
    return { topic: review, reason: "復習が残っています。確認で「まだ」が付いた課を先にやり直します。" };
  }
  const drill = readable.find((topic) => lessonState(store, topic.id).cleanRounds < 3);
  if (drill) {
    const rounds = lessonState(store, drill.id).cleanRounds;
    return { topic: drill, reason: `確認は ${rounds}/3 周です。全問「覚えた」が3周そろうと定着になります。` };
  }
  const todo = allTopics.find((topic) => statusOf(store, topic.id) === "todo");
  if (!todo) return null;
  return { topic: todo, reason: "講義の無い単元です。メモと状態だけ残せます。" };
}

function MapView({
  store,
  onOpen,
  onStatus,
}: {
  store: Store;
  onOpen: (id: string) => void;
  onStatus: (id: string, status: Status) => void;
}) {
  const [filter, setFilter] = useState<Status | "all">("all");

  return (
    <div className="stack">
      <section >
        <p>
          並びは再生リスト「{playlist.title}」の37本。末尾の4単元だけ、同じ作者の note 公開目次にあり、この再生リストには無い。
        </p>
        <div className="filters" role="group" aria-label="状態で絞る">
          <button
            type="button"
            className="dads-button"
            data-size="sm"
            data-type={filter === "all" ? "solid-fill" : "outline"}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            すべて
          </button>
          {statusOrder.map((status) => (
            <button
              key={status}
              type="button"
              className="dads-button"
              data-size="sm"
              data-type={filter === status ? "solid-fill" : "outline"}
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
            >
              {statusLabel[status]}
            </button>
          ))}
        </div>
      </section>
      {sections.map((section) => {
        const visible = section.topics.filter(
          (topic) => filter === "all" || statusOf(store, topic.id) === filter,
        );
        if (visible.length === 0) return null;
        const mastered = section.topics.filter((topic) => statusOf(store, topic.id) === "mastered").length;
        return (
          <section key={section.id} >
            <div className="dads-heading" data-size="24">
              <h2 className="dads-heading__heading">{section.title}</h2>
              <span className="count">
                {mastered}/{section.topics.length}
              </span>
            </div>
            <p >{section.note}</p>
            <ul className="topics">
              {visible.map((topic) => (
                <TopicRow
                  key={topic.id}
                  topic={topic}
                  status={statusOf(store, topic.id)}
                  onOpen={onOpen}
                  onStatus={onStatus}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function TopicRow({
  topic,
  status,
  onOpen,
  onStatus,
}: {
  topic: Topic;
  status: Status;
  onOpen: (id: string) => void;
  onStatus: (id: string, status: Status) => void;
}) {
  return (
    <li className="topic" data-topic={topic.id}>
      <div className="topic-main">
        <button type="button" className="dads-button" data-size="sm" data-type="text" onClick={() => onOpen(topic.id)}>
          {topic.playlistIndex ? `${String(topic.playlistIndex).padStart(2, "0")} ` : "目次 "}
          {topic.title}
          {topic.covers ? `（${topic.covers}）` : ""}
        </button>
      </div>
      <StatusSwitch topicId={topic.id} status={status} onStatus={onStatus} />
    </li>
  );
}

function StatusSwitch({
  topicId,
  status,
  onStatus,
}: {
  topicId: string;
  status: Status;
  onStatus: (id: string, status: Status) => void;
}) {
  return (
    <div className="status-row" role="group" aria-label="学習状態">
      {statusOrder.map((item) => (
        <button
          key={item}
          type="button"
          className="dads-button"
          data-size="xs"
          data-type={status === item ? "solid-fill" : "outline"}
          aria-pressed={status === item}
          onClick={() => onStatus(topicId, item)}
        >
          {statusLabel[item]}
        </button>
      ))}
    </div>
  );
}

function ReviewView({
  store,
  onOpen,
  onStatus,
}: {
  store: Store;
  onOpen: (id: string) => void;
  onStatus: (id: string, status: Status) => void;
}) {
  const active = allTopics.filter((topic) => {
    const status = statusOf(store, topic.id);
    return status === "review" || status === "doing";
  });
  const waiting = allTopics.filter((topic) => statusOf(store, topic.id) === "todo");

  return (
    <div className="stack">
      <section >
        <p>定着していないうち、いま手を動かしている単元（復習・学習中）を先に並べます。未着手は下に分けてあります。</p>
      </section>
      <section >
        <div className="dads-heading" data-size="24">
          <h2 className="dads-heading__heading">復習キュー</h2>
          <span className="count">{active.length}</span>
        </div>
        {active.length === 0 ? (
          <p  data-testid="empty-review">
            キューは空です。学習中か復習にした単元が、ここに並びます。
          </p>
        ) : (
          <ul className="topics">
            {active.map((topic) => (
              <TopicRow
                key={topic.id}
                topic={topic}
                status={statusOf(store, topic.id)}
                onOpen={onOpen}
                onStatus={onStatus}
              />
            ))}
          </ul>
        )}
      </section>
      <section >
        <div className="dads-heading" data-size="24">
          <h2 className="dads-heading__heading">未着手</h2>
          <span className="count">{waiting.length}</span>
        </div>
        {waiting.length === 0 ? (
          <p >未着手の単元はありません。</p>
        ) : (
          <ul className="topics">
            {waiting.map((topic) => (
              <TopicRow
                key={topic.id}
                topic={topic}
                status="todo"
                onOpen={onOpen}
                onStatus={onStatus}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function LogView({
  store,
  presetTopicId,
  onAdd,
  onRemove,
}: {
  store: Store;
  presetTopicId: string;
  onAdd: (entry: Omit<LogEntry, "id">) => void;
  onRemove: (id: string) => void;
}) {
  const [date, setDate] = useState(todayInTokyo);
  const [minutes, setMinutes] = useState("25");
  const [topicId, setTopicId] = useState(presetTopicId || allTopics[0].id);
  const [memo, setMemo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (presetTopicId) setTopicId(presetTopicId);
  }, [presetTopicId]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = Number(minutes);
    if (!topicId) {
      setError("単元を選んでください。");
      return;
    }
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 1440) {
      setError("分数は 1〜1440 で入れてください。");
      return;
    }
    if (!memo.trim()) {
      setError("何を勉強したかを書いてください。");
      return;
    }
    onAdd({ date, minutes: Math.round(parsed), topicId, memo: memo.trim() });
    setMemo("");
    setError("");
  }

  const logs = [...store.logs].sort(byDateDesc);

  return (
    <div className="stack">
      <form  data-testid="log-form" onSubmit={submit}>
        <h2 className="dads-heading" data-size="24">学習を記録</h2>
        <div className="fields">
          <div className="dads-form-control-label" data-size="md">
            <label className="dads-form-control-label__label" htmlFor="log-date">日付</label>
            <div className="dads-form-control-label__field">
              <span className="dads-input-text">
                <input id="log-date" className="dads-input-text__input" data-size="md" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
              </span>
            </div>
          </div>
          <div className="dads-form-control-label" data-size="md">
            <label className="dads-form-control-label__label" htmlFor="log-minutes">分数</label>
            <div className="dads-form-control-label__field">
              <span className="dads-input-text">
                <input
                  id="log-minutes"
                  className="dads-input-text__input"
                  data-size="md"
                  type="number"
                  min={1}
                  max={1440}
                  inputMode="numeric"
                  value={minutes}
                  onChange={(event) => setMinutes(event.target.value)}
                  required
                />
              </span>
            </div>
          </div>
          <div className="dads-form-control-label span-2" data-size="md">
            <label className="dads-form-control-label__label" htmlFor="log-topic">単元</label>
            <div className="dads-form-control-label__field">
              <span className="dads-select">
                <span className="dads-select__control">
                  <select id="log-topic" className="dads-select__select" data-size="md" value={topicId} onChange={(event) => setTopicId(event.target.value)}>
                    {allTopics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.playlistIndex ? `${topic.playlistIndex}. ` : "目次. "}
                        {topic.title}
                      </option>
                    ))}
                  </select>
                  <svg className="dads-select__chevron" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 17L3 8L4 7L12 15L20 7L21 8L12 17Z" fill="currentcolor" />
                  </svg>
                </span>
              </span>
            </div>
          </div>
          <div className="dads-form-control-label span-2" data-size="md">
            <label className="dads-form-control-label__label" htmlFor="log-memo">何を勉強したか</label>
            <div className="dads-form-control-label__field">
              <span className="dads-textarea">
                <textarea
                  id="log-memo"
                  className="dads-textarea__textarea"
                  value={memo}
                  onChange={(event) => setMemo(event.target.value)}
                  rows={4}
                  placeholder="例: 間違えた問題の解説を読み、分からないところだけ教本で確認した"
                />
              </span>
            </div>
          </div>
        </div>
        {error && (
          <p role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="dads-button" data-size="md" data-type="solid-fill">
          記録する
        </button>
      </form>
      <section >
        <div className="dads-heading" data-size="24">
          <h2 className="dads-heading__heading">これまでの記録</h2>
          <span className="count">{logs.length}</span>
        </div>
        {logs.length === 0 ? (
          <p  data-testid="empty-log-list">
            記録はまだありません。
          </p>
        ) : (
          <ul className="dads-list" data-spacing="4" data-testid="log-list">
            {logs.map((log) => (
              <li key={log.id} >
                <span>{formatJaDate(log.date)}</span>
                <strong>
                  {log.minutes}分 ・ {topicById(log.topicId)?.title ?? "不明な単元"}
                </strong>
                <em>{log.memo}</em>
                <button type="button" className="dads-button" data-size="xs" data-type="outline" onClick={() => onRemove(log.id)}>
                  削除
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SourcesView() {
  return (
    <div className="stack">
      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">指定された記事</p><h2 className="dads-heading__heading">本文は取れなかった</h2></hgroup>
        <p>
          <a className="dads-link" href={requestedNote.url}>{requestedNote.url}</a>
        </p>
        <p>{requestedNote.detail}</p>
        <p>そのため、このアプリの単元順は指定記事からではなく、作者の YouTube 再生リストから取っている。</p>
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">カリキュラム</p><h2 className="dads-heading__heading">再生リスト 37本</h2></hgroup>
        <p>
          {channel.name}。{channel.about}
          各講義の自動字幕を、このアプリの課にまとめている。動画は開かない。字幕の聞き間違いが明らかなワイン用語だけ直してあり、確信の持てない数字は省いている。
        </p>
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">同じチャンネルの別リスト</p><h2 className="dads-heading__heading">{studyMethodPlaylist.title}</h2></hgroup>
        <p>
          <a className="dads-link" href={studyMethodPlaylist.url}>{studyMethodPlaylist.title}</a>
        </p>
        <p>
          タイトルは8本ある。学習の手順には使っていない。定着の数え方は、各講義の説明にある「確認を最低3周」に合わせている。確認はその課を開いたときから解ける。
        </p>
        <ol className="dads-list" data-spacing="8">
          {studyMethodPlaylist.videos.map((video) => (
            <li key={video.id}>{video.title}</li>
          ))}
        </ol>
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">再生リストに無い4単元</p><h2 className="dads-heading__heading">公開目次の見出し</h2></hgroup>
        <p>
          <a className="dads-link" href={tocNote.url}>{tocNote.title}</a>
        </p>
        <p>{tocNote.detail}</p>
        <ul>
          <li>テイスティング</li>
          <li>ソムリエの職責、ワインの購入・保管等</li>
          <li>酒類概論・飲料概論</li>
          <li>料理・チーズ</li>
        </ul>
        <p>村名や過去問の中身は、見えていないので追加していない。</p>
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">学習の進め方</p><h2 className="dads-heading__heading">公開記事の手順</h2></hgroup>
        <p>
          <a className="dads-link" href={adviceNote.url}>{adviceNote.title}</a>（{adviceNote.published}）
        </p>
        <ol className="dads-list" data-spacing="8">
          {studySteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <ul className="dads-list" data-spacing="4">
          {studyCautions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">得点の数字は公式ではない</p><h2 className="dads-heading__heading">作者自身が「仮定」と書いている</h2></hgroup>
        <p>
          合格ラインは公式に非公表、と公開記事にある。記事は正答率 60〜65% と仮定し、一次は約110問としている。出題の内訳は公式データではなく、合格者アンケートの主観に基づく説明用の仮定だ、とも書いている。
        </p>
        <figure className="dads-table">
          <figcaption className="dads-table__caption">公開記事のシミュレーション（約110問・作者の仮定）</figcaption>
          <table className="dads-table__table" data-cell-border="bottom">
          <thead>
            <tr>
              <th className="dads-table__col-header" scope="col">置き方</th>
              <th className="dads-table__col-header" scope="col">期待正解</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>基礎 50%（55問）を全問正解</td>
              <td>55</td>
            </tr>
            <tr>
              <td>2択まで絞れる 30%（33問）の半分</td>
              <td>16.5</td>
            </tr>
            <tr>
              <td>初見 20%（22問）の4択相当</td>
              <td>5.5</td>
            </tr>
            <tr>
              <td>合計。期待正答率 70%</td>
              <td>77 / 110</td>
            </tr>
          </tbody>
          </table>
        </figure>
        <p>同じ記事では、基礎の正答率が下がると全体は 95%で67.5%、90%で65%、85%で62.5%、80%で60% になる、と計算している。基礎以外の期待点は固定した表である。</p>
        <p>
          有料ノートの無料で読める冒頭は、別の置き方をしている。約120問のうち基礎50%で60点、残り2割を2択の半分で12点、残り3割を初見の4択相当で9点、合計81点（67.5%）。公開記事（基礎50・2択30・初見20）と内訳が一致しない。どちらも公式の配点ではない。
        </p>
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">日程</p><h2 className="dads-heading__heading">週次・月次の計画は無かった</h2></hgroup>
        <p>
          指定 note、再生リストの説明、公開記事のどれにも、何月にどの地方をやるという表は無かった。今日の焦点は、復習 → 学習中 → 未着手の順で、再生リストの若い番号を選んでいる。これは記事の「間違えた基礎を先に」を画面のルールにしたもので、作者のカレンダーではない。
        </p>
      </section>

      <section >
        <hgroup className="dads-heading" data-size="24"><p className="dads-heading__shoulder">カリキュラムには使っていない公開記事</p><h2 className="dads-heading__heading">受験仲間について</h2></hgroup>
        <p>
          <a className="dads-link" href={peersNote.url}>{peersNote.title}</a>（{peersNote.published}）
        </p>
        <p>
          産地を一通りやったあと最初に戻ると忘れている、という話と、二次のテイスティングは一人だと自分の判断を確かめにくい、という話がある。単元の一覧には入れてない。
        </p>
      </section>
    </div>
  );
}

function TopicSheet({
  topic,
  store,
  onClose,
  onStatus,
  onNote,
  onGoLog,
  onMarkRead,
  onCompleteRound,
  onRecall,
}: {
  topic: Topic & { sectionTitle: string };
  store: Store;
  onClose: () => void;
  onStatus: (id: string, status: Status) => void;
  onNote: (id: string, note: string) => void;
  onGoLog: (id: string) => void;
  onMarkRead: (id: string) => void;
  onCompleteRound: (id: string, clean: boolean) => void;
  onRecall: (id: string, snapshot: RecallSnapshot) => void;
}) {
  const full = topicById(topic.id) ?? topic;
  const note = store.notes[topic.id] ?? "";
  const logs = store.logs.filter((log) => log.topicId === topic.id);
  const lesson = lessons[full.id];

  return (
    <Modal titleId="sheet-title" title={full.title} onClose={onClose} wide>
        <p>{full.sectionTitle}</p>
        <p>
          {full.source === "playlist"
            ? `再生リスト ${full.playlistIndex}/37`
            : "公開目次のみ。この再生リストには無い"}
        </p>
        {full.covers && <p>タイトル上の範囲: {full.covers}</p>}
        {lesson ? (
          <LessonView
            lesson={lesson}
            progress={lessonState(store, full.id)}
            recall={store.recall[full.id] ?? emptyRecall()}
            onRecall={(snapshot) => onRecall(full.id, snapshot)}
            onMarkRead={() => onMarkRead(full.id)}
            onCompleteRound={(clean) => onCompleteRound(full.id, clean)}
          />
        ) : full.source === "playlist" ? (
          <p>この課のノートは、講義の字幕からまだ入れていません。</p>
        ) : (
          <p>この単元は再生リストに無く、公開目次の見出しだけです。講義が無いので、メモと状態だけ残せます。</p>
        )}
        <StatusSwitch topicId={full.id} status={statusOf(store, full.id)} onStatus={onStatus} />
        <div className="dads-form-control-label" data-size="md">
          <label className="dads-form-control-label__label" htmlFor="topic-note">メモ</label>
          <div className="dads-form-control-label__field">
            <span className="dads-textarea">
              <textarea id="topic-note" className="dads-textarea__textarea" value={note} onChange={(event) => onNote(full.id, event.target.value)} rows={5} />
            </span>
          </div>
        </div>
        <button type="button" className="dads-button" data-size="md" data-type="solid-fill" onClick={() => onGoLog(full.id)}>
          この単元の学習を記録
        </button>
        <h3 className="dads-heading" data-size="20">この単元の記録</h3>
        {logs.length === 0 ? (
          <p >まだありません。</p>
        ) : (
          <ul className="dads-list" data-spacing="4">
            {logs.map((log) => (
              <li key={log.id} >
                <span>
                  {formatJaDate(log.date)} ・ {log.minutes}分
                </span>
                <em>{log.memo}</em>
              </li>
            ))}
          </ul>
        )}
    </Modal>
  );
}

function byDateDesc(a: LogEntry, b: LogEntry) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.id < b.id ? 1 : -1;
}

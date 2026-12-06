export type SourceKind = "playlist" | "note-toc";

export type Topic = {
  id: string;
  title: string;
  /** Scope named in the public title or heading. Not expanded. */
  covers?: string;
  youtubeId?: string;
  playlistIndex?: number;
  source: SourceKind;
};

export type Section = {
  id: string;
  title: string;
  note: string;
  topics: Topic[];
};

export const learnerName = "とり もち";

export const channel = {
  name: "語呂ワイン@ソムリエ・ワインエキスパート試験対策",
  url: "https://www.youtube.com/@gorowine",
  about:
    "ソムリエ・ワインエキスパート試験を最短効率で合格を導くことに特化したチャンネル。無料講義のほか、勉強方法や合格体験も出している、とチャンネル説明にある。",
};

export const playlist = {
  id: "PL7OpKtjWhBx6vxo55ztJnITH9ByT1T2XD",
  title: "最新試験対応_ソムリエ・ワインエキスパート試験対策",
  author: channel.name,
  url: "https://www.youtube.com/watch?v=ZPGvCV6zOPI&list=PL7OpKtjWhBx6vxo55ztJnITH9ByT1T2XD",
  description:
    "最新試験に対応したソムリエ・ワインエキスパート試験対策動画になります。ぜひ、ご覧ください！",
  videoCount: 37,
};

/** Titles only. The spoken advice was not transcribed. */
export const studyMethodPlaylist = {
  id: "PL7OpKtjWhBx68t7IwizpWk95dRhGR40T1",
  title: "勉強方法・おすすめ教材など",
  url: "https://www.youtube.com/playlist?list=PL7OpKtjWhBx68t7IwizpWk95dRhGR40T1",
  note: "同じチャンネルのもう一つの公開再生リスト。ここにあるのは動画タイトルだけで、話している中身はアプリの手順には入れていない。合格体験のタイトルを、作者自身の日程表としては扱わない。",
  videos: [
    { id: "LAC_ZYKTEAk", title: "地方在住者が8月から本気を出して実質1か月で最短合格できた事例" },
    { id: "KRoxNqMA5cE", title: "ラスト2週間でD判定からB判定。最強効率勉強方法" },
    { id: "jo77-kzUQsE", title: "最短合格方法／周回勉強法の極意" },
    { id: "DvXSOP0JG7g", title: "合格体験記（東大卒経営者）まず1周して全範囲を見る。それがスタートライン" },
    { id: "b9B67YmNUVI", title: "合格体験記（60代医師）知識の骨組・体系を作れ" },
    { id: "328KGB0jxXs", title: "9割が落ちる勉強法をやめろ。最短合格の効率的な全戦略" },
    { id: "1lc9uXBhf0U", title: "2025年受験生100人にアンケート（おすすめ問題集、勉強法、勉強期間、傾向と対策）" },
    { id: "eexEU0emuo8", title: "これをやれば一発合格。最強の独学勉強法・おすすめ教材。100人にアンケート" },
  ],
};

export const requestedNote = {
  url: "https://note.com/gorowine/n/n9ac41a4665a5",
  found: false as const,
  detail:
    "ページも note の API も 404。Wayback Machine にもコピーは無かった。本文、日程、単元の中身は取得できていない。",
};

export const adviceNote = {
  title:
    "ソムリエ・ワインエキスパート試験は「基礎問題」で決まる！合格ラインを突破するための得点戦略",
  url: "https://note.com/gorowine/n/n1f95bfb31c81",
  published: "2026-11-15",
  author: "語呂ワイン",
};

export const tocNote = {
  title:
    "【2027年合格目標】ソムリエ・ワインエキスパート試験の最強効率の教材「神ノート」・「神問題集」",
  url: "https://note.com/gorowine/n/n815685e2154c",
  detail:
    "有料ノート。公開されている目次の見出しだけを使った。有料本文は読んでいない。",
};

export const peersNote = {
  title: "ワインソムリエ試験、ワインエキスパート試験の受験仲間の重要性について",
  url: "https://note.com/gorowine/n/nff3ffe019968",
  published: "2026-11-01",
};

const playlistUrl = (id: string) =>
  `https://www.youtube.com/watch?v=${id}&list=${playlist.id}`;

export function watchUrl(topic: Topic): string | null {
  return topic.youtubeId ? playlistUrl(topic.youtubeId) : null;
}

export const sections: Section[] = [
  {
    id: "overview",
    title: "ワイン概論",
    note: "再生リストの先頭3本。タイトルに書かれている範囲だけを示す。",
    topics: [
      {
        id: "gai-1",
        title: "ワイン概論①",
        covers: "醸造酒と蒸留酒 / ワイン法",
        youtubeId: "ZPGvCV6zOPI",
        playlistIndex: 1,
        source: "playlist",
      },
      {
        id: "gai-2",
        title: "ワイン概論②",
        covers: "ぶどうの生育サイクル、病虫害、生育障害",
        youtubeId: "xgesV8unTJ0",
        playlistIndex: 2,
        source: "playlist",
      },
      {
        id: "gai-3",
        title: "ワイン概論③",
        covers: "赤ワイン、白ワイン、シャンパーニュの醸造工程",
        youtubeId: "4qU8s_J8r_w",
        playlistIndex: 3,
        source: "playlist",
      },
    ],
  },
  {
    id: "france",
    title: "フランス",
    note: "再生リスト 4〜13本目。地方の並びは動画の順。",
    topics: [
      { id: "bordeaux", title: "ボルドー", youtubeId: "4xBaKwf6BsM", playlistIndex: 4, source: "playlist" },
      { id: "champagne", title: "シャンパーニュ", youtubeId: "uyffuws4Td0", playlistIndex: 5, source: "playlist" },
      { id: "burgundy", title: "ブルゴーニュ", covers: "A.O.C.", youtubeId: "PLcuNUB1XR0", playlistIndex: 6, source: "playlist" },
      { id: "rhone", title: "ローヌ", youtubeId: "JXm7vYDrLb8", playlistIndex: 7, source: "playlist" },
      { id: "loire", title: "ロワール", youtubeId: "6xaik-OqTXc", playlistIndex: 8, source: "playlist" },
      { id: "alsace", title: "アルザス", youtubeId: "XkeXFwaWFAY", playlistIndex: 9, source: "playlist" },
      { id: "jura", title: "ジュラ・サヴォワ", youtubeId: "VbekURK7DK8", playlistIndex: 10, source: "playlist" },
      { id: "southwest", title: "南西地方", youtubeId: "Pw0JuWFvFaA", playlistIndex: 11, source: "playlist" },
      { id: "provence", title: "プロヴァンス・コルス", youtubeId: "oqUifnRhytc", playlistIndex: 12, source: "playlist" },
      { id: "languedoc", title: "ラングドック・ルーション", youtubeId: "xWbRNQPmmSU", playlistIndex: 13, source: "playlist" },
    ],
  },
  {
    id: "core-regions",
    title: "イタリアから日本",
    note: "再生リスト 14〜19本目。",
    topics: [
      { id: "italy", title: "イタリア", covers: "D.O.C.G.", youtubeId: "x0QxC7lh2QE", playlistIndex: 14, source: "playlist" },
      { id: "spain", title: "スペイン", youtubeId: "cSBQUpoMp9g", playlistIndex: 15, source: "playlist" },
      { id: "portugal", title: "ポルトガル", youtubeId: "wx8luXlMDXA", playlistIndex: 16, source: "playlist" },
      { id: "germany", title: "ドイツ", youtubeId: "RYy-Ei7bvGs", playlistIndex: 17, source: "playlist" },
      { id: "austria", title: "オーストリア", youtubeId: "rqDzzCMXDxg", playlistIndex: 18, source: "playlist" },
      {
        id: "japan",
        title: "日本",
        covers: "G.I.（山梨、長野、北海道、山形、岩手他）",
        youtubeId: "6buYGAS1DlI",
        playlistIndex: 19,
        source: "playlist",
      },
    ],
  },
  {
    id: "new-world",
    title: "新世界",
    note: "再生リスト 20〜25本目。",
    topics: [
      { id: "usa", title: "アメリカ", covers: "A.V.A.", youtubeId: "Qi3BkKoXch4", playlistIndex: 20, source: "playlist" },
      { id: "australia", title: "オーストラリア", youtubeId: "JLUFExjU-BI", playlistIndex: 21, source: "playlist" },
      { id: "nz", title: "ニュージーランド", youtubeId: "D5VHH4a9O_Y", playlistIndex: 22, source: "playlist" },
      { id: "chile", title: "チリ", youtubeId: "mWc_PPcSRxA", playlistIndex: 23, source: "playlist" },
      { id: "argentina", title: "アルゼンチン", youtubeId: "xD4KMQv-t2w", playlistIndex: 24, source: "playlist" },
      { id: "south-africa", title: "南アフリカ", youtubeId: "l_JRYzDiNvo", playlistIndex: 25, source: "playlist" },
    ],
  },
  {
    id: "sake",
    title: "日本酒・焼酎",
    note: "再生リスト 26本目。",
    topics: [
      { id: "sake", title: "日本酒・焼酎", youtubeId: "Cz3gwdFNfi0", playlistIndex: 26, source: "playlist" },
    ],
  },
  {
    id: "rest",
    title: "再生リストの残り",
    note: "日本酒・焼酎のあとにカナダ、ウルグアイ、そのあとヨーロッパの残りの国が続く。この順は再生リストのとおり。",
    topics: [
      { id: "canada", title: "カナダ", youtubeId: "37XJm0kfr5k", playlistIndex: 27, source: "playlist" },
      { id: "uruguay", title: "ウルグアイ", youtubeId: "2mn9EmmnUsw", playlistIndex: 28, source: "playlist" },
      { id: "swiss", title: "スイス", youtubeId: "hHqzOpOicYM", playlistIndex: 29, source: "playlist" },
      { id: "greece", title: "ギリシャ", youtubeId: "7S2QxwatKyU", playlistIndex: 30, source: "playlist" },
      { id: "hungary", title: "ハンガリー", youtubeId: "pVj0Wg3mdPU", playlistIndex: 31, source: "playlist" },
      { id: "romania", title: "ルーマニア・モルドバ", youtubeId: "Dqn9-txx5Dg", playlistIndex: 32, source: "playlist" },
      { id: "slovenia", title: "スロヴェニア・クロアチア", youtubeId: "oQUJNLB-EWI", playlistIndex: 33, source: "playlist" },
      { id: "georgia", title: "ジョージア", youtubeId: "BFioA5zTZ84", playlistIndex: 34, source: "playlist" },
      { id: "uk", title: "英国", youtubeId: "8oyx4vgGObM", playlistIndex: 35, source: "playlist" },
      { id: "luxembourg", title: "ルクセンブルク", youtubeId: "8KbUueOsiuQ", playlistIndex: 36, source: "playlist" },
      { id: "bulgaria", title: "ブルガリア", youtubeId: "_M_6iyTcACs", playlistIndex: 37, source: "playlist" },
    ],
  },
  {
    id: "toc-only",
    title: "公開目次にあって、再生リストに無い単元",
    note: "同じ作者の有料ノートの公開目次にある見出し。動画はこの再生リストに無い。中身は有料部分のため載せていない。J.S.A. 教本にも対応する章がある、という以上の細目はここには足していない。",
    topics: [
      { id: "tasting", title: "テイスティング", source: "note-toc" },
      { id: "service", title: "ソムリエの職責、ワインの購入・保管等", source: "note-toc" },
      { id: "beverages", title: "酒類概論・飲料概論", source: "note-toc" },
      { id: "food", title: "料理・チーズ", source: "note-toc" },
    ],
  },
];

export const allTopics: Array<Topic & { sectionId: string; sectionTitle: string }> =
  sections.flatMap((section) =>
    section.topics.map((topic) => ({
      ...topic,
      sectionId: section.id,
      sectionTitle: section.title,
    })),
  );

export function topicById(id: string) {
  return allTopics.find((topic) => topic.id === id);
}

export const studySteps = [
  "まず問題集を解く",
  "間違えた問題の解説を読む",
  "理解できないところだけ教本で確認する",
  "日を空けて同じ問題を解き直す",
  "迷わず正解できるまで繰り返す",
] as const;

export const studyCautions = [
  "教本を最初のページから通読することを、勉強の主軸にしない。教本は辞書として引く。",
  "基礎が終わる前に、教本の細かい知識を追わない。",
  "本番では、分からない問題より、取れる問題を落とさない。『正しいもの』と『誤っているもの』の読み違いに注意する。",
  "何が基礎問題かは、協会が公式に定義していない。作者はそう書いている。",
] as const;

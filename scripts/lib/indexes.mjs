import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "./paths.mjs";

const REGION_LABELS = {
  "indexes/regions/france/bordeaux.md": {
    id: "bordeaux",
    label: "ボルドー",
    country: "フランス",
    kind: "region",
    webPath: "regions/france/bordeaux.html",
    mdPath: "indexes/regions/france/bordeaux.md",
  },
  "indexes/regions/france/burgundy.md": {
    id: "burgundy",
    label: "ブルゴーニュ",
    country: "フランス",
    kind: "region",
    webPath: "regions/france/burgundy.html",
    mdPath: "indexes/regions/france/burgundy.md",
    matchTerms: ["ブルゴーニュ", "bourgogne", "burgundy"],
  },
  "indexes/regions/france/champagne.md": {
    id: "champagne",
    label: "シャンパーニュ",
    country: "フランス",
    kind: "region",
    webPath: "regions/france/champagne.html",
    mdPath: "indexes/regions/france/champagne.md",
    matchTerms: ["シャンパーニュ", "champagne", "マルヌ"],
  },
  "indexes/regions/france/rully.md": {
    id: "rully",
    label: "リュリー",
    country: "フランス",
    kind: "region",
    webPath: "regions/france/rully.html",
    mdPath: "indexes/regions/france/rully.md",
    matchTerms: ["リュリー", "rully"],
  },
  "indexes/regions/japan/yamanashi.md": {
    id: "yamanashi",
    label: "山梨",
    country: "日本",
    kind: "region",
    webPath: "regions/japan/yamanashi.html",
    mdPath: "indexes/regions/japan/yamanashi.md",
  },
  "indexes/regions/italy/marche.md": {
    id: "marche",
    label: "マルチェ",
    country: "イタリア",
    kind: "region",
    webPath: "regions/italy/marche.html",
    mdPath: "indexes/regions/italy/marche.md",
    matchTerms: ["マルチェ", "marche", "レ・マルケ", "イエージ"],
  },
  "indexes/regions/italy/valtellina.md": {
    id: "valtellina",
    label: "バルテッリーナ",
    country: "イタリア",
    kind: "region",
    webPath: "regions/italy/valtellina.html",
    mdPath: "indexes/regions/italy/valtellina.md",
    matchTerms: ["バルテッリーナ", "valtellina", "ヴァルテッリーナ", "ロンバルディア"],
  },
  "indexes/regions/italy/veneto.md": {
    id: "veneto",
    label: "ヴェネト",
    country: "イタリア",
    kind: "region",
    webPath: "regions/italy/veneto.html",
    mdPath: "indexes/regions/italy/veneto.md",
    matchTerms: ["ヴェネト", "veneto", "プロセッコ", "prosecco"],
  },
  "indexes/regions/france/jura.md": {
    id: "jura",
    label: "ジュラ",
    country: "フランス",
    kind: "region",
    webPath: "regions/france/jura.html",
    mdPath: "indexes/regions/france/jura.md",
    matchTerms: ["ジュラ", "jura", "アルボワ", "arbois"],
  },
  "indexes/regions/france/alsace.md": {
    id: "alsace",
    label: "アルザス",
    country: "フランス",
    kind: "region",
    webPath: "regions/france/alsace.html",
    mdPath: "indexes/regions/france/alsace.md",
    matchTerms: ["アルザス", "alsace", "Rangen", "ランゲン", "タン", "Thann"],
  },
  "indexes/regions/portugal/douro.md": {
    id: "douro",
    label: "ドウロ",
    country: "ポルトガル",
    kind: "region",
    webPath: "regions/portugal/douro.html",
    mdPath: "indexes/regions/portugal/douro.md",
    matchTerms: ["ドウロ", "douro", "ポルトガル", "portugal", "Duas Quintas"],
  },
};

const GRAPE_LABELS = {
  "indexes/grapes/pinot-noir.md": {
    id: "pinot-noir",
    label: "ピノ・ノワール",
    kind: "grape",
    webPath: "grapes/pinot-noir.html",
    mdPath: "indexes/grapes/pinot-noir.md",
  },
  "indexes/grapes/pinot-meunier.md": {
    id: "pinot-meunier",
    label: "ピノ・ムニエ",
    kind: "grape",
    webPath: "grapes/pinot-meunier.html",
    mdPath: "indexes/grapes/pinot-meunier.md",
  },
  "indexes/grapes/chardonnay.md": {
    id: "chardonnay",
    label: "シャルドネ",
    kind: "grape",
    webPath: "grapes/chardonnay.html",
    mdPath: "indexes/grapes/chardonnay.md",
  },
  "indexes/grapes/merlot.md": {
    id: "merlot",
    label: "メルロー",
    kind: "grape",
    webPath: "grapes/merlot.html",
    mdPath: "indexes/grapes/merlot.md",
  },
  "indexes/grapes/verdicchio.md": {
    id: "verdicchio",
    label: "ヴェルディッキオ",
    kind: "grape",
    webPath: "grapes/verdicchio.html",
    mdPath: "indexes/grapes/verdicchio.md",
  },
  "indexes/grapes/nebbiolo.md": {
    id: "nebbiolo",
    label: "ネッビオーロ",
    kind: "grape",
    webPath: "grapes/nebbiolo.html",
    mdPath: "indexes/grapes/nebbiolo.md",
    matchTerms: ["ネッビオーロ", "nebbiolo", "キアヴェンナスカ", "chiavennasca"],
  },
  "indexes/grapes/pinot-gris.md": {
    id: "pinot-gris",
    label: "ピノ・グリ",
    kind: "grape",
    webPath: "grapes/pinot-gris.html",
    mdPath: "indexes/grapes/pinot-gris.md",
    matchTerms: ["ピノ・グリ", "ピノグリ", "pinot gris"],
  },
  "indexes/grapes/glera.md": {
    id: "glera",
    label: "グレラ",
    kind: "grape",
    webPath: "grapes/glera.html",
    mdPath: "indexes/grapes/glera.md",
    matchTerms: ["グレラ", "glera", "プロセッコ"],
  },
  "indexes/grapes/touriga-nacional.md": {
    id: "touriga-nacional",
    label: "トウリガ・ナショナル",
    kind: "grape",
    webPath: "grapes/touriga-nacional.html",
    mdPath: "indexes/grapes/touriga-nacional.md",
    matchTerms: ["トウリガ・ナショナル", "トウリガナショナル", "Touriga Nacional"],
  },
  "indexes/grapes/touriga-franca.md": {
    id: "touriga-franca",
    label: "トウリガ・フランカ",
    kind: "grape",
    webPath: "grapes/touriga-franca.html",
    mdPath: "indexes/grapes/touriga-franca.md",
    matchTerms: ["トウリガ・フランカ", "トウリガフランカ", "Touriga Franca"],
  },
};

const TYPE_LABELS = {
  "indexes/types/sparkling.md": {
    id: "sparkling",
    label: "スパークリング",
    country: "スタイル",
    kind: "type",
    webPath: "types/sparkling.html",
    mdPath: "indexes/types/sparkling.md",
    matchTerms: ["スパークリング", "sparkling", "シャンパーニュ", "champagne", "プロセッコ", "prosecco", "extra", "brut"],
  },
  "indexes/types/red.md": {
    id: "red",
    label: "赤",
    country: "スタイル",
    kind: "type",
    webPath: "types/red.html",
    mdPath: "indexes/types/red.md",
    matchTerms: ["赤", "red", "ピノ・ノワール", "pinot noir"],
  },
};

export function listIndexPages() {
  const regions = Object.values(REGION_LABELS);
  const grapes = Object.values(GRAPE_LABELS);
  const types = Object.values(TYPE_LABELS);
  return { regions, grapes, types };
}

export function readIndexMarkdown(relPath) {
  const abs = path.join(REPO_ROOT, relPath);
  return fs.readFileSync(abs, "utf8");
}

export function indexMetaByRel(relPath) {
  return REGION_LABELS[relPath] ?? GRAPE_LABELS[relPath] ?? TYPE_LABELS[relPath] ?? null;
}

/** Parse markdown table rows with optional log links */
export function parseIndexLogLinks(md, logByRel) {
  const rows = [];
  const rowRe = /^\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|/gm;
  let m;
  while ((m = rowRe.exec(md)) !== null) {
    const [_, date, wine, linkCell] = m;
    if (date.includes("---") || date.includes("飲んだ日")) continue;
    const linkMatch = linkCell.match(/\[([^\]]*)\]\(([^)]+)\)/);
    if (!linkMatch) {
      if (date.includes("まだ記録なし")) continue;
      rows.push({ date: date.trim(), wine: wine.trim(), log: null });
      continue;
    }
    const target = linkMatch[2].replace(/^\.\.\//, "").replace(/^(\.\.\/)+/, "");
    const logsMatch = target.match(/logs\/[\w\-./]+\.md/);
    const normalized = logsMatch ? logsMatch[0] : target.replace(/^(\.\.\/)+/, "").replace(/^\//, "");
    const log = logByRel.get(normalized) ?? logByRel.get(target) ?? null;
    rows.push({
      date: date.trim(),
      wine: wine.trim(),
      linkText: linkMatch[1],
      log,
    });
  }
  return rows;
}

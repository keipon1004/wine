import { url } from "./paths.mjs";

const NAV = [
  { href: "index.html", label: "ホーム" },
  { href: "logs/index.html", label: "記録" },
  { href: "regions/index.html", label: "地域" },
  { href: "grapes/index.html", label: "品種" },
  { href: "types/index.html", label: "スタイル" },
  { href: "about.html", label: "About" },
];

export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function layout({ base, title, description, body, extraHead = "", bodyClass = "" }) {
  const siteTitle = "Wine Journal";
  const fullTitle = title ? `${title} — ${siteTitle}` : siteTitle;
  const nav = NAV.map(
    (item) =>
      `<a class="site-nav__link" href="${url(base, item.href)}">${escapeHtml(item.label)}</a>`
  ).join("\n");

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description ?? "個人用ワイン・テイスティング記録")}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600&family=Noto+Serif+JP:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${url(base, "assets/css/main.css")}">
  ${extraHead}
</head>
<body class="${escapeHtml(bodyClass)}">
  <a class="skip-link" href="#main">本文へスキップ</a>
  <header class="site-header">
    <div class="site-header__inner">
      <a class="site-brand" href="${url(base, "index.html")}">
        <span class="site-brand__mark" aria-hidden="true">🍷</span>
        <span class="site-brand__text">Wine Journal</span>
      </a>
      <nav class="site-nav" aria-label="メイン">${nav}</nav>
    </div>
  </header>
  <main id="main" class="site-main">
    ${body}
  </main>
  <footer class="site-footer">
    <p>本文はリポジトリ内の Markdown が正本です。<a href="https://github.com/keipon1004/wine">GitHub</a></p>
  </footer>
  <script src="${url(base, "assets/js/browse.js")}" defer></script>
</body>
</html>`;
}

export function emptyState({ heading, message, hint }) {
  return `<section class="empty-state" aria-live="polite">
    <div class="empty-state__icon" aria-hidden="true">◎</div>
    <h2 class="empty-state__title">${escapeHtml(heading)}</h2>
    <p class="empty-state__text">${escapeHtml(message)}</p>
    ${hint ? `<p class="empty-state__hint">${hint}</p>` : ""}
  </section>`;
}

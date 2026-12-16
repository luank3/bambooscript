import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, "..");
const ROOT_DIR = path.resolve(WEB_DIR, "..");
const DIST_DIR = path.join(WEB_DIR, "dist");
const DOCS_DIR = path.join(ROOT_DIR, "content", "docs");
const EXAMPLES_DIR = path.join(ROOT_DIR, "content", "examples");
const EXERCISES_DIR = path.join(ROOT_DIR, "content", "exercises");

const BASE_URL = "https://bambooscript.io.vn";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, "&#39;");
}

function renderInlineMd(text) {
  let out = escapeHtml(text.replace(/\\\|/g, "|"));
  // Links [label](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, url) => {
    return `<a href="${escapeAttr(url)}">${label}</a>`;
  });
  // Inline code `...`
  out = out.replace(/`([^`]+)`/g, (_m, code) => `<code>${code}</code>`);
  // Bold **...**
  out = out.replace(/\*\*([^*]+)\*\*/g, (_m, b) => `<strong>${b}</strong>`);
  return out;
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      i += 1;
      const codeLines = [];
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(
        `<pre><code class="language-${escapeAttr(lang || "text")}">${escapeHtml(
          codeLines.join("\n"),
        )}</code></pre>`,
      );
      continue;
    }

    if (line.startsWith("### ")) {
      out.push(`<h3>${renderInlineMd(line.slice(4))}</h3>`);
      i += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      out.push(`<h2>${renderInlineMd(line.slice(3))}</h2>`);
      i += 1;
      continue;
    }
    if (line.startsWith("# ")) {
      out.push(`<h1>${renderInlineMd(line.slice(2))}</h1>`);
      i += 1;
      continue;
    }

    // Markdown table
    if (
      line.trim().startsWith("|") &&
      i + 1 < lines.length &&
      lines[i + 1].trim().startsWith("|") &&
      lines[i + 1].includes("---")
    ) {
      const parseCells = (row) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .replace(/\\\|/g, "\u0000")
          .split("|")
          .map((c) => c.trim().replace(/\u0000/g, "|"));

      const headers = parseCells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseCells(lines[i]));
        i += 1;
      }
      out.push(
        `<table><thead><tr>${headers
          .map((h) => `<th>${renderInlineMd(h)}</th>`)
          .join("")}</tr></thead><tbody>${rows
          .map(
            (r) =>
              `<tr>${r
                .map((c) => `<td>${renderInlineMd(c)}</td>`)
                .join("")}</tr>`,
          )
          .join("")}</tbody></table>`,
      );
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      const qLines = [];
      while (i < lines.length && lines[i].startsWith("> ")) {
        qLines.push(lines[i].slice(2));
        i += 1;
      }
      out.push(
        `<blockquote>${qLines.map((q) => `<p>${renderInlineMd(q)}</p>`).join("")}</blockquote>`,
      );
      continue;
    }

    // Unordered list
    if (line.startsWith("- ")) {
      const items = [];
      while (i < lines.length && lines[i].startsWith("- ")) {
        items.push(lines[i].slice(2));
        i += 1;
      }
      out.push(
        `<ul>${items.map((it) => `<li>${renderInlineMd(it)}</li>`).join("")}</ul>`,
      );
      continue;
    }

    if (line.trim().length > 0) {
      out.push(`<p>${renderInlineMd(line)}</p>`);
    }
    i += 1;
  }

  return out.join("\n");
}

function extractDescriptionFromMd(md, fallback) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  for (const line of lines) {
    const t = line.trim();
    if (
      !t ||
      t.startsWith("#") ||
      t.startsWith("```") ||
      t.startsWith("|") ||
      t.startsWith("-") ||
      t.startsWith(">")
    ) {
      continue;
    }
    const clean = t
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    if (clean.length >= 30) {
      return clean.length > 155 ? `${clean.slice(0, 152)}...` : clean;
    }
  }
  return fallback;
}

function buildHtmlPage(template, { title, description, canonicalUrl, rootHtml }) {
  let html = template;

  html = html.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(title)}</title>`,
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeAttr(description)}" />`,
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
  );

  const wrappedRoot = `<div id="root"><main class="seo-prerender" style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6">${rootHtml}</main></div>`;
  html = html.replace(/<div id="root"><\/div>/, wrappedRoot);
  return html;
}

function writeRouteHtml(relPath, html) {
  const outPath = relPath
    ? path.join(DIST_DIR, relPath, "index.html")
    : path.join(DIST_DIR, "index.html");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, "utf8");
}

function main() {
  const templatePath = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(templatePath)) {
    throw new Error("Không tìm thấy web/dist/index.html. Hãy chạy vite build trước.");
  }
  const template = fs.readFileSync(templatePath, "utf8");

  // Đọc danh sách tài liệu, ví dụ, bài tập
  const docFiles = fs
    .readdirSync(DOCS_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();
  const chapters = docFiles.map((file) => {
    const slug = file.replace(/\.md$/, "");
    const md = fs.readFileSync(path.join(DOCS_DIR, file), "utf8");
    const heading = md.match(/^#\s+(.+)$/m)?.[1]?.replace(/`/g, "").trim() || slug;
    const desc = extractDescriptionFromMd(
      md,
      `${heading} — Tài liệu học lập trình Bamboo Script tiếng Việt.`,
    );
    return { slug, heading, desc, md };
  });

  const exampleFiles = fs
    .readdirSync(EXAMPLES_DIR)
    .filter((f) => f.endsWith(".bs"))
    .sort();
  const examples = exampleFiles.map((file) => {
    const slug = file.replace(/\.bs$/, "");
    const code = fs.readFileSync(path.join(EXAMPLES_DIR, file), "utf8");
    const firstComment =
      code.match(/^#\s*(.+)$/m)?.[1]?.trim() || slug;
    return { slug, title: firstComment };
  });

  const gradeMeta = [
    { slug: "lop-5", name: "Lớp 5 — Khởi đầu & Đồ họa bút_vẽ" },
    { slug: "lop-6", name: "Lớp 6 — Thuật toán & Điều khiển" },
    { slug: "lop-7", name: "Lớp 7 — Danh sách, Tìm kiếm & Sắp xếp" },
    { slug: "lop-8", name: "Lớp 8 — Hàm, Đệ quy & Thống kê" },
    { slug: "lop-10", name: "Lớp 10 — Python GDPT 2018, CTDL & OOP" },
  ];

  const gradesData = gradeMeta.map((g) => {
    const dir = path.join(EXERCISES_DIR, g.slug);
    const items = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
    return { ...g, items };
  });

  const sitemapUrls = [];
  const addSitemapUrl = (locPath, priority = "0.8") => {
    const url = locPath === "/" ? `${BASE_URL}/` : `${BASE_URL}${locPath}`;
    sitemapUrls.push({ url, priority });
  };

  // 1. Trang chủ (/)
  const homeRootHtml = `
    <header>
      <h1>Bamboo Script — Ngôn ngữ lập trình tiếng Việt</h1>
      <p>Bamboo Script (.bs) là ngôn ngữ lập trình tiếng Việt thuần túy chạy trực tiếp trên trình duyệt bằng Rust + WebAssembly (WASM), giúp học sinh từ Tiểu học đến THPT học tư duy thuật toán và đồng bộ cú pháp nền tảng với Python 3.</p>
      <nav aria-label="Điều hướng chính">
        <ul>
          <li><a href="/">Playground chạy code trực tuyến</a></li>
          <li><a href="/tai-lieu">Tài liệu học tập (${chapters.length} chương)</a></li>
          <li><a href="/vi-du">Kho Ví dụ (${examples.length} chương trình mẫu)</a></li>
          <li><a href="/bai-tap">Lộ trình 60 Bài tập GDPT 2018</a></li>
          <li><a href="/cong-dong">Thư viện Cộng đồng (Gallery)</a></li>
          <li><a href="/giao-vien">Chế độ Giáo viên &amp; Giao bài tập</a></li>
        </ul>
      </nav>
    </header>
    <section>
      <h2>Cú pháp cốt lõi bằng tiếng Việt</h2>
      <table>
        <thead><tr><th>Khái niệm</th><th>Bamboo Script</th><th>Python 3 tương đương</th></tr></thead>
        <tbody>
          <tr><td>In ra màn hình &amp; Nhập</td><td><code>hiện("Xin chào {tên}")</code>, <code>nhập()</code></td><td><code>print(f"Xin chào {ten}")</code>, <code>input()</code></td></tr>
          <tr><td>Rẽ nhánh</td><td><code>nếu</code> / <code>hoặc_nếu</code> / <code>không_thì</code></td><td><code>if</code> / <code>elif</code> / <code>else</code></td></tr>
          <tr><td>Vòng lặp</td><td><code>lặp N lần:</code>, <code>mỗi i trong dãy_số(...):</code>, <code>khi</code></td><td><code>for ... in range(...):</code>, <code>while</code></td></tr>
          <tr><td>Hàm &amp; OOP</td><td><code>hàm</code>, <code>trả_về</code>, <code>lớp</code>, <code>khởi_tạo</code>, <code>kế_thừa()</code></td><td><code>def</code>, <code>return</code>, <code>class</code>, <code>__init__</code>, <code>super()</code></td></tr>
        </tbody>
      </table>
    </section>
    <section>
      <h2>Thư viện chuẩn tích hợp sẵn</h2>
      <ul>
        <li><strong>bút_vẽ:</strong> Đồ họa Rùa 2D với 11 màu tiếng Việt, hoạt ảnh từng nét và xuất PNG.</li>
        <li><strong>toán:</strong> Các hàm toán học, lượng giác và thống kê (trung bình, trung vị).</li>
        <li><strong>biểu_đồ:</strong> Vẽ biểu đồ cột, đường, tròn và đồ thị hàm số.</li>
        <li><strong>âm_thanh:</strong> Tổng hợp nốt nhạc và hiệu ứng game bằng Web Audio API.</li>
        <li><strong>trò_chơi:</strong> Tạo mini-game 2D trên Canvas với bàn phím và D-pad cảm ứng.</li>
      </ul>
      <p><a href="/tai-lieu/14-tuong-thich-python">Xem chi tiết bảng tương thích với Python 3</a></p>
    </section>
  `;

  writeRouteHtml(
    "",
    buildHtmlPage(template, {
      title: "Bamboo Script — Ngôn ngữ lập trình tiếng Việt | luank3",
      description:
        "Ngôn ngữ lập trình tiếng Việt chạy ngay trên trình duyệt bằng Rust + WASM, đồng bộ cú pháp nền tảng với Python 3, có bút_vẽ, trò_chơi và 60 bài tập chấm tự động.",
      canonicalUrl: `${BASE_URL}/`,
      rootHtml: homeRootHtml,
    }),
  );
  addSitemapUrl("/", "1.0");

  // 2. Trang chỉ mục Tài liệu (/tai-lieu) và từng chương (/tai-lieu/:slug)
  const docsIndexHtml = `
    <h1>Tài liệu học tập Bamboo Script (${chapters.length} chương)</h1>
    <p>Giáo trình tiếng Việt từ cơ bản đến nâng cao dành cho học sinh phổ thông, kèm ví dụ chạy trực tiếp trên Playground.</p>
    <ul>
      ${chapters
        .map(
          (ch) =>
            `<li><a href="/tai-lieu/${escapeAttr(ch.slug)}">${escapeHtml(
              ch.heading,
            )}</a> — ${escapeHtml(ch.desc)}</li>`,
        )
        .join("\n")}
    </ul>
  `;
  writeRouteHtml(
    "tai-lieu",
    buildHtmlPage(template, {
      title: "Tài liệu học tập — Bamboo Script",
      description:
        "Giáo trình 14 chương học lập trình tiếng Việt Bamboo Script từ cơ bản đến nâng cao, bút_vẽ, toán, biểu_đồ, âm_thanh, trò_chơi và tương thích Python 3.",
      canonicalUrl: `${BASE_URL}/tai-lieu`,
      rootHtml: docsIndexHtml,
    }),
  );
  addSitemapUrl("/tai-lieu", "0.9");

  for (const ch of chapters) {
    const chapterHtml = `
      <nav><a href="/tai-lieu">← Mục lục Tài liệu</a></nav>
      <article>${markdownToHtml(ch.md)}</article>
    `;
    writeRouteHtml(
      `tai-lieu/${ch.slug}`,
      buildHtmlPage(template, {
        title: `${ch.heading} — Tài liệu Bamboo Script`,
        description: ch.desc,
        canonicalUrl: `${BASE_URL}/tai-lieu/${ch.slug}`,
        rootHtml: chapterHtml,
      }),
    );
    addSitemapUrl(`/tai-lieu/${ch.slug}`, "0.85");
  }

  // 3. Trang Kho Ví dụ (/vi-du)
  const examplesHtml = `
    <h1>Kho Ví dụ Bamboo Script (${examples.length} chương trình mẫu)</h1>
    <p>Khám phá các chương trình mẫu từ cơ bản, đồ họa bút_vẽ, biểu_đồ, âm_thanh đến mini-game trò_chơi và lập trình hướng đối tượng.</p>
    <ul>
      ${examples
        .map(
          (ex) =>
            `<li><a href="/vi-du/${escapeAttr(ex.slug)}">${escapeHtml(
              ex.title,
            )}</a></li>`,
        )
        .join("\n")}
    </ul>
  `;
  writeRouteHtml(
    "vi-du",
    buildHtmlPage(template, {
      title: "Kho Ví dụ — Bamboo Script",
      description:
        "Tuyển tập ví dụ Bamboo Script (.bs) chạy trực tiếp trên trình duyệt: bút_vẽ nghệ thuật, biểu_đồ hàm số, giai điệu âm_thanh và mini-game trò_chơi.",
      canonicalUrl: `${BASE_URL}/vi-du`,
      rootHtml: examplesHtml,
    }),
  );
  addSitemapUrl("/vi-du", "0.85");

  // 4. Trang Lộ trình Bài tập (/bai-tap và /bai-tap/lop-5..lop-10)
  const exercisesOverviewHtml = `
    <h1>Lộ trình 60 Bài tập Tin học GDPT 2018 — Bamboo Script</h1>
    <p>Hệ thống 60 bài tập thực hành chấm tự động trên trình duyệt bằng WebAssembly, chia theo 5 khối lớp từ Tiểu học đến THPT.</p>
    ${gradesData
      .map(
        (g) => `
      <section>
        <h2><a href="/bai-tap/${escapeAttr(g.slug)}">${escapeHtml(g.name)} (${g.items.length} bài)</a></h2>
        <ul>
          ${g.items
            .map(
              (item) =>
                `<li><a href="/bai-tap/de/${escapeAttr(item.id)}">${escapeHtml(
                  `${item.thứ_tự}. ${item.tiêu_đề}`,
                )}</a> (${escapeHtml(item.chủ_đề)} • ${escapeHtml(item.độ_khó)})</li>`,
            )
            .join("\n")}
        </ul>
      </section>
    `,
      )
      .join("\n")}
  `;
  writeRouteHtml(
    "bai-tap",
    buildHtmlPage(template, {
      title: "Lộ trình 60 Bài tập GDPT 2018 — Bamboo Script",
      description:
        "60 bài tập lập trình tiếng Việt chấm tự động bằng WASM bám sát Tin học GDPT 2018 cho Lớp 5, Lớp 6, Lớp 7, Lớp 8 và Lớp 10.",
      canonicalUrl: `${BASE_URL}/bai-tap`,
      rootHtml: exercisesOverviewHtml,
    }),
  );
  addSitemapUrl("/bai-tap", "0.9");

  for (const g of gradesData) {
    const gradeHtml = `
      <nav><a href="/bai-tap">← Tổng quan 5 Lộ trình GDPT 2018</a></nav>
      <h1>${escapeHtml(g.name)}</h1>
      <p>12 bài tập thực hành chấm tự động dành cho ${escapeHtml(g.name)}.</p>
      <ul>
        ${g.items
          .map(
            (item) =>
              `<li><a href="/bai-tap/de/${escapeAttr(item.id)}">${escapeHtml(
                `${item.thứ_tự}. ${item.tiêu_đề}`,
              )}</a> — ${escapeHtml(item.mô_tả)}</li>`,
          )
          .join("\n")}
      </ul>
    `;
    writeRouteHtml(
      `bai-tap/${g.slug}`,
      buildHtmlPage(template, {
        title: `${g.name} — Bài tập Bamboo Script`,
        description: `12 bài tập thực hành chấm tự động ${g.name} trên Bamboo Script theo chuẩn Tin học GDPT 2018.`,
        canonicalUrl: `${BASE_URL}/bai-tap/${g.slug}`,
        rootHtml: gradeHtml,
      }),
    );
    addSitemapUrl(`/bai-tap/${g.slug}`, "0.8");
  }

  // 5. Trang Cộng đồng (/cong-dong) & Giáo viên (/giao-vien)
  writeRouteHtml(
    "cong-dong",
    buildHtmlPage(template, {
      title: "Thư viện Cộng đồng — Bamboo Script",
      description:
        "Khám phá, thả tim và Remix tranh bút_vẽ, mini-game trò_chơi, giai điệu âm_thanh và biểu đồ do học sinh sáng tạo bằng Bamboo Script.",
      canonicalUrl: `${BASE_URL}/cong-dong`,
      rootHtml: `
        <h1>Thư viện Cộng đồng Bamboo Script</h1>
        <p>Khám phá các tác phẩm bút_vẽ, trò_chơi, âm_thanh và biểu_đồ từ học sinh cả nước. Xem mã nguồn, thả tim và bấm Remix để chỉnh sửa ngay trong Playground.</p>
      `,
    }),
  );
  addSitemapUrl("/cong-dong", "0.85");

  writeRouteHtml(
    "giao-vien",
    buildHtmlPage(template, {
      title: "Chế độ Giáo viên — Bamboo Script",
      description:
        "Công cụ giúp giáo viên Tin học tạo đề bài kèm test case công khai/ẩn, chia sẻ link cho học sinh làm bài chấm tự động và xuất bảng điểm CSV.",
      canonicalUrl: `${BASE_URL}/giao-vien`,
      rootHtml: `
        <h1>Chế độ Giáo viên — Tạo đề &amp; Chấm bài Tự động</h1>
        <p>Giáo viên có thể tạo đề bài tập Bamboo Script kèm test case đầu vào/đầu ra, gửi link cho học sinh nộp bài trực tuyến và theo dõi bảng điểm theo thời gian thực.</p>
      `,
    }),
  );
  addSitemapUrl("/giao-vien", "0.8");

  // 6. Sinh sitemap.xml và robots.txt
  const today = new Date().toISOString().slice(0, 10);
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(u.url)}</loc>
    <lastmod>${today}</lastmod>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), sitemapXml, "utf8");

  const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml
`;
  fs.writeFileSync(path.join(DIST_DIR, "robots.txt"), robotsTxt, "utf8");

  console.log(
    `[prerender-seo] Đã tạo ${sitemapUrls.length} trang HTML tĩnh, sitemap.xml và robots.txt trong web/dist/`,
  );
}

main();

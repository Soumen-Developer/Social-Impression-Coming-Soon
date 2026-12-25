import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeHtmlText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function replaceOrThrow(
  source: string,
  pattern: RegExp,
  replacement: string,
  label: string,
): string {
  if (!pattern.test(source)) {
    throw new Error(
      `haqdaraSeoHtmlPlugin: failed to match ${label} in dist/index.html`,
    );
  }
  return source.replace(pattern, replacement);
}

/**
 * Generates dist/haqdara.html from dist/index.html so non-JS crawlers and social
 * link previews hitting /haqdara receive Haqdara metadata and JSON-LD directly.
 */
function haqdaraSeoHtmlPlugin(): Plugin {
  let outDir = "dist";

  return {
    name: "haqdara-seo-html",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distIndexPath = path.resolve(outDir, "index.html");
      if (!fs.existsSync(distIndexPath)) return;

      const routeSeoPath = path.resolve("src/utils/routeSeo.json");
      const { haqdara } = JSON.parse(
        fs.readFileSync(routeSeoPath, "utf-8"),
      ) as {
        haqdara: {
          lang: string;
          title: string;
          description: string;
          themeColor: string;
          canonical: string;
          icon: string;
          appleTouchIcon: string;
          ogType: string;
          ogUrl: string;
          ogTitle: string;
          ogDescription: string;
          ogImage: string;
          ogImageAlt: string;
          twitterTitle: string;
          twitterDescription: string;
          jsonLd: unknown;
        };
      };

      let html = fs.readFileSync(distIndexPath, "utf-8");
      html = replaceOrThrow(
        html,
        /<html\s+lang="[^"]*">/,
        `<html lang="${escapeHtmlAttr(haqdara.lang)}">`,
        "html[lang]",
      );
      html = replaceOrThrow(
        html,
        /<title>[\s\S]*?<\/title>/,
        `<title>${escapeHtmlText(haqdara.title)}</title>`,
        "title",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
        `<meta name="description" content="${escapeHtmlAttr(haqdara.description)}" />`,
        "meta[name=description]",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+name="author"\s+content="[^"]*"\s*\/>/,
        `<meta name="author" content="Yogiraj Pore & Social Impression" />`,
        "meta[name=author]",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/>/,
        `<meta name="theme-color" content="${escapeHtmlAttr(haqdara.themeColor)}" />`,
        "meta[name=theme-color]",
      );
      html = replaceOrThrow(
        html,
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
        `<link rel="canonical" href="${escapeHtmlAttr(haqdara.canonical)}" />`,
        "link[rel=canonical]",
      );
      html = replaceOrThrow(
        html,
        /<link\s+rel="icon"\s+type="[^"]*"\s+href="[^"]*"\s*\/>/,
        `<link rel="icon" type="image/svg+xml" href="${escapeHtmlAttr(haqdara.icon)}" />`,
        "link[rel=icon]",
      );
      html = replaceOrThrow(
        html,
        /<link\s+rel="apple-touch-icon"\s+sizes="180x180"\s+href="[^"]*"\s*\/>/,
        `<link rel="apple-touch-icon" sizes="180x180" href="${escapeHtmlAttr(haqdara.appleTouchIcon)}" />`,
        "link[rel=apple-touch-icon]",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:type" content="${escapeHtmlAttr(haqdara.ogType)}" />`,
        "og:type",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:url" content="${escapeHtmlAttr(haqdara.ogUrl)}" />`,
        "og:url",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:title" content="${escapeHtmlAttr(haqdara.ogTitle)}" />`,
        "og:title",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:description" content="${escapeHtmlAttr(haqdara.ogDescription)}" />`,
        "og:description",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:image" content="${escapeHtmlAttr(haqdara.ogImage)}" />`,
        "og:image",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:image:secure_url" content="${escapeHtmlAttr(haqdara.ogImage)}" />`,
        "og:image:secure_url",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:image:alt" content="${escapeHtmlAttr(haqdara.ogImageAlt)}" />`,
        "og:image:alt",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
        `<meta name="twitter:title" content="${escapeHtmlAttr(haqdara.twitterTitle)}" />`,
        "twitter:title",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
        `<meta name="twitter:description" content="${escapeHtmlAttr(haqdara.twitterDescription)}" />`,
        "twitter:description",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
        `<meta name="twitter:image" content="${escapeHtmlAttr(haqdara.ogImage)}" />`,
        "twitter:image",
      );
      html = replaceOrThrow(
        html,
        /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/>/,
        `<meta name="twitter:image:alt" content="${escapeHtmlAttr(haqdara.ogImageAlt)}" />`,
        "twitter:image:alt",
      );
      html = replaceOrThrow(
        html,
        /<script\s+id="route-jsonld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
        `<script id="route-jsonld" type="application/ld+json">\n      ${JSON.stringify(haqdara.jsonLd)}\n    </script>`,
        "route-jsonld",
      );
      html = replaceOrThrow(
        html,
        /<noscript>[\s\S]*?<\/noscript>/,
        `<noscript>
      <h1>Haqdara by Yogiraj Pore</h1>
      <p>Yogiraj Pore ka naya gaana, Haqdara (produced by Suprit Chakraborty). Apna email chhodo aur sabse pehle suno.</p>
      <p>
        Follow Yogiraj Pore on <a href="https://open.spotify.com/artist/0LkRQvoXzFq9vtfY2kPjXH">Spotify</a> or return to <a href="/">Social Impression</a>.
      </p>
    </noscript>`,
        "noscript",
      );

      fs.writeFileSync(path.resolve(outDir, "haqdara.html"), html, "utf-8");
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), haqdaraSeoHtmlPlugin()],
  // Haqdara saves through public/haqdara.php on the same site
  define: {
    "import.meta.env.VITE_HAQDARA_API": JSON.stringify("/haqdara.php"),
  },
  server: {
    proxy: {
      // Forwards PHP endpoints to the local PHP server
      "/submit_contact.php": "http://localhost:8001",
      "/geo.php": "http://localhost:8001",
      "/haqdara.php": "http://localhost:8001",
      "/lead.php": "http://localhost:8001",
      // Encrypted demo video (run: php -S localhost:8001 -t public scripts/php-dev-router.php)
      "/video.php": "http://localhost:8001",
      "/demo": "http://localhost:8001",
    },
  },
});

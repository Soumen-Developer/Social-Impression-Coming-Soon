import homeIconUrl from '../assets/icofilelogo.svg';
import routeSeo from './routeSeo.json';
import type { ActiveTab } from '../components/Sidebar/SidebarDrawer';

function setMetaContent(selector: string, content: string): void {
    const el = document.querySelector<HTMLMetaElement>(selector);
    if (el) el.content = content;
}

function setLinkHref(selector: string, href: string): void {
    const el = document.querySelector<HTMLLinkElement>(selector);
    if (el) el.href = href;
}

/**
 * Syncs document title, language, canonical URL, icons, Open Graph/Twitter tags,
 * and JSON-LD structured data for the active route tab.
 */
export function applyRouteSeo(tab: ActiveTab): void {
    const meta = routeSeo[tab];
    document.documentElement.lang = meta.lang;
    document.title = meta.title;

    setMetaContent('meta[name="description"]', meta.description);
    setMetaContent('meta[name="theme-color"]', meta.themeColor);
    setLinkHref('link[rel="canonical"]', meta.canonical);
    setLinkHref('link[rel="icon"]', tab === 'haqdara' ? routeSeo.haqdara.icon : homeIconUrl);
    setLinkHref('link[rel="apple-touch-icon"]', meta.appleTouchIcon);

    setMetaContent('meta[property="og:type"]', meta.ogType);
    setMetaContent('meta[property="og:url"]', meta.ogUrl);
    setMetaContent('meta[property="og:title"]', meta.ogTitle);
    setMetaContent('meta[property="og:description"]', meta.ogDescription);
    setMetaContent('meta[property="og:image"]', meta.ogImage);
    setMetaContent('meta[property="og:image:secure_url"]', meta.ogImage);
    setMetaContent('meta[property="og:image:alt"]', meta.ogImageAlt);

    setMetaContent('meta[name="twitter:title"]', meta.twitterTitle);
    setMetaContent('meta[name="twitter:description"]', meta.twitterDescription);
    setMetaContent('meta[name="twitter:image"]', meta.ogImage);
    setMetaContent('meta[name="twitter:image:alt"]', meta.ogImageAlt);

    const jsonLdEl =
        document.querySelector<HTMLScriptElement>('script#route-jsonld[type="application/ld+json"]') ??
        document.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
    if (jsonLdEl) {
        jsonLdEl.textContent = JSON.stringify(meta.jsonLd);
    }
}

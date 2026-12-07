import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AiRuntimeRiskCheck from "./components/AiRuntimeRiskCheck";
import DiagnosticForm from "./components/DiagnosticForm.jsx";
import Picture from "./components/Picture.jsx";
import WhitepaperDownloadGate from "./components/WhitepaperDownloadGate.jsx";
import { pulseCatalogByPath } from "./data/pulseCatalog.ts";
import { WORKING_WITH_AI } from "./data/workingWithAi";
import { Icon } from "./Icons.jsx";
import { applyDocumentHead } from "./i18n/documentHead.js";
import { useI18n } from "./i18n/LocaleContext";
import { trackEvent } from "./lib/analytics";
import {
  ARTICLE,
  HYBRID_ARTICLE,
} from "./content.js";
import {
  DEDALO_PATH,
  DUAL_KEY_PATH,
  EU_AI_ACT_MAPPING_PATH,
  PRIVACY_PATH,
  RISK_CHECK_PATH,
  WHITEPAPER_PATH,
  hashToPathRoute,
  isAppPath,
  isDedaloPath,
  isDualKeyPath,
  isEuAiActMappingHash,
  isEuAiActMappingPath,
  isHybridProfilesPath,
  isMontesquieuPath,
  isPrivacyPath,
  isRiskCheckPath,
  isWhitepaperPath,
  localeFromPath,
  withLocale,
} from "./routes";

const Whitepaper = lazy(() => import("./Whitepaper.jsx"));
const Article = lazy(() => import("./Article.jsx"));
const HybridProfiles = lazy(() => import("./HybridProfiles.jsx"));
const EuAiActMapping = lazy(() => import("./pages/EuAiActMapping"));
const DualKeyProtocol = lazy(() => import("./pages/DualKeyProtocol"));
const WhitepaperEs = lazy(() => import("./pages/WhitepaperEs.jsx"));
const ArticleEs = lazy(() => import("./pages/ArticleEs.jsx"));
const HybridProfilesEs = lazy(() => import("./pages/HybridProfilesEs.jsx"));
const InsightArticle = lazy(() => import("./pages/InsightArticle.jsx"));
const AiRuntimeRiskCheckPage = lazy(() => import("./pages/AiRuntimeRiskCheckPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const DedaloHub = lazy(() => import("./pages/DedaloHub"));

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollBehavior() {
  return prefersReducedMotion() ? "auto" : "smooth";
}

const ARTICLE_PAGES = {
  [ARTICLE.hash]: "article",
  [HYBRID_ARTICLE.hash]: "hybrid",
};

function viewFromLocation(pathname, hash) {
  if (isRiskCheckPath(pathname)) return "riskcheck";
  if (isPrivacyPath(pathname)) return "privacy";
  if (isEuAiActMappingPath(pathname) || isEuAiActMappingHash(hash)) return "mapping";
  if (isDualKeyPath(pathname)) return "dualkey";
  if (isDedaloPath(pathname)) return "dedalo";
  if (isWhitepaperPath(pathname)) return "whitepaper";
  if (isHybridProfilesPath(pathname)) return "hybrid";
  if (isMontesquieuPath(pathname)) return "article";
  const raw = hash.replace(/^#/, "");
  if (raw === "whitepaper" || /^s\d{2}$/.test(raw)) {
    return "whitepaper";
  }
  if (ARTICLE_PAGES[raw]) {
    return ARTICLE_PAGES[raw];
  }
  if (pulseCatalogByPath(pathname, localeFromPath(pathname))) return "insight";
  if (!isAppPath(pathname)) return "notfound";
  return "home";
}

function scrollToHash() {
  const pathname = window.location.pathname;
  if (
    isRiskCheckPath(pathname) ||
    isPrivacyPath(pathname) ||
    isEuAiActMappingPath(pathname) ||
    isDualKeyPath(pathname) ||
    isDedaloPath(pathname) ||
    isWhitepaperPath(pathname) ||
    isHybridProfilesPath(pathname) ||
    isMontesquieuPath(pathname) ||
    pulseCatalogByPath(pathname, localeFromPath(pathname))
  ) {
    const section = window.location.hash.replace(/^#/, "");
    requestAnimationFrame(() => {
      if (section && document.getElementById(section)) {
        document.getElementById(section).scrollIntoView({ behavior: scrollBehavior(), block: "start" });
        return;
      }
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });
    return;
  }
  const id = window.location.hash.replace(/^#/, "");
  requestAnimationFrame(() => {
    if (!id || id === "whitepaper" || ARTICLE_PAGES[id] || id === "top" || isEuAiActMappingHash(`#${id}`)) {
      if (id === "whitepaper" || ARTICLE_PAGES[id] || !id) {
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
      }
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  });
}

function isInternalHref(href) {
  return typeof href === "string" && (href.startsWith("#") || (href.startsWith("/") && !href.startsWith("//")));
}

function clipLine(text, max = 148) {
  if (!text) return "";
  const sentence = String(text).split(/(?<=[.!?])\s/)[0];
  if (sentence.length <= max) return sentence;
  return `${sentence.slice(0, max - 1).trim()}…`;
}

function GovernanceDiagram() {
  const { t } = useI18n();
  const primary = t.diagram.primary;
  const pipeline = t.diagram.pipeline;

  return (
    <figure className="arch-diagram">
      <figcaption>
        <span className="arch-kicker">{t.diagram.kicker}</span>
        {t.diagram.caption}
      </figcaption>
      <ol className="arch-primary">
        {primary.map((step, index) => (
          <li key={step.label}>
            <span className="arch-index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="arch-label">{step.label}</span>
            <span className="arch-sentence">{step.text}</span>
          </li>
        ))}
      </ol>
      <ol className="arch-pipeline">
        {pipeline.map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ol>
    </figure>
  );
}

function DgomFlow({ model, phases }) {
  return (
    <figure className="dgom-flow" aria-labelledby="dgom-flow-caption">
      <figcaption id="dgom-flow-caption">{model.diagramLabel}</figcaption>
      <ol className="dgom-flow-stack">
        <li>{model.layers.top}</li>
        <li className="dgom-flow-core" aria-current="true">
          {model.layers.model}
        </li>
      </ol>
      <ol className="dgom-flow-phases" aria-label={`${phases[0].title} → ${phases.map((phase) => phase.title).slice(1).join(" → ")}`}>
        {phases.map((phase) => (
          <li key={phase.id}>{phase.title}</li>
        ))}
      </ol>
      <ol className="dgom-flow-stack">
        <li>{model.layers.outputs}</li>
        <li className="dgom-flow-core">{model.layers.runtime}</li>
      </ol>
    </figure>
  );
}

const ENQUIRY_SOURCES = new Set(["dual-key"]);

function enquirySourceFromSearch(search) {
  const value = new URLSearchParams(search).get("source");
  return value && ENQUIRY_SOURCES.has(value) ? value : "";
}

function ExternalLink({ href, children, className }) {
  const { t } = useI18n();
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <Icon name="external" />
      <span className="visually-hidden">{t.opensNewTab}</span>
    </a>
  );
}

function NotFound() {
  const { t, home, localizedPath } = useI18n();
  return (
    <article className="paper">
      <h1>{t.notFound.title}</h1>
      <p>{t.notFound.body}</p>
      <p className="paper-also">
        <a href={`${home}#top`}>{t.notFound.home}</a>
        {" · "}
        <Link to={localizedPath(EU_AI_ACT_MAPPING_PATH)}>{t.hero.mapping}</Link>
      </p>
    </article>
  );
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { locale, t, content, home, localize, localizedPath, switchTo } = useI18n();
  const {
    ABOUT_BLOCKS,
    ABOUT_INTRO,
    ABOUT_SITE,
    ABOUT_WHY,
    APPROACH,
    AUTHORITY_ARCHITECTURE,
    BEST_FIT,
    HERO,
    HERO_PROOF_METRICS,
    LEADERSHIP_MENTORING,
    CAPABILITIES,
    CASE_STUDIES,
    COVER,
    COVER_AVIF,
    COVER_WEBP,
    CREDENTIAL_GROUPS,
    CTA,
    DELIVER,
    DGOM,
    DGOM_MODEL,
    DIAGNOSTIC,
    ENABLEMENT_PROGRAMS,
    ENGAGEMENT,
    EXECUTIVE_BRIEF_PDF,
    FEATURED_HR_COPILOT,
    FRAMEWORKS,
    INSIGHTS,
    LINKS,
    LOCATION,
    MAPPING_TEASER,
    PAIN_SECTION,
    PARTNERS,
    PATH_SELECTOR,
    PROBLEMS,
    PROJECTS,
    SERVICE_LADDER,
    SOCIAL_PROOF,
    WHITEPAPER_PDF,
    WHITEPAPER_PDF_ES,
    WORKFLOW_BRIDGE,
  } = content;
  const paperPdf = locale === "es" ? WHITEPAPER_PDF_ES : WHITEPAPER_PDF;
  const otherLocale = locale === "es" ? "en" : "es";
  const navSections = [
    { id: "services", label: t.nav.services },
    { id: "hr-copilot-case", label: t.nav.demos },
    { id: "case-studies", label: t.nav.caseStudies },
  ];
  const navPages = [
    { to: localizedPath(EU_AI_ACT_MAPPING_PATH), label: t.nav.euDgom, view: "mapping" },
    { to: localizedPath(WHITEPAPER_PATH), label: t.nav.whitepaper, view: "whitepaper" },
  ];
  const resourceNav = [
    { to: localizedPath(DUAL_KEY_PATH), label: t.nav.dualKey, view: "dualkey" },
    { to: localizedPath(DEDALO_PATH), label: t.nav.dedalo, view: "dedalo" },
    { id: "projects", label: t.nav.projects },
    { id: "insights", label: t.insights.title },
    { to: localizedPath(PRIVACY_PATH), label: t.nav.privacy, view: "privacy" },
  ];
  const [view, setView] = useState(() => viewFromLocation(location.pathname, location.hash));
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [enquiryIntent, setEnquiryIntent] = useState("snapshot");
  const [showMobileBar, setShowMobileBar] = useState(false);
  const [pathId, setPathId] = useState("direct");
  const [actId, setActId] = useState("act-1");
  const [caseOpen, setCaseOpen] = useState(null);
  const menuBtnRef = useRef(null);
  const moreBtnRef = useRef(null);
  const moreWrapRef = useRef(null);
  const headerRef = useRef(null);
  const caseDialogRef = useRef(null);

  useEffect(() => {
    applyDocumentHead(location.pathname);
  }, [view, location.pathname]);

  useEffect(() => {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    if (path === "/" || path === "/es") {
      const routed = hashToPathRoute(location.hash);
      if (routed) {
        navigate(
          { pathname: withLocale(routed.pathname, localeFromPath(location.pathname)), hash: routed.hash },
          { replace: true }
        );
        return;
      }
    }
    const next = viewFromLocation(location.pathname, location.hash);
    setView((prev) => {
      if (prev === next) scrollToHash();
      return next;
    });
    setMenuOpen(false);
    setMoreOpen(false);
  }, [location.hash, location.pathname, navigate]);

  useEffect(() => {
    scrollToHash();
  }, [view]);

  useEffect(() => {
    function onKey(event) {
      if (event.key !== "Escape") return;
      if (moreOpen) {
        setMoreOpen(false);
        moreBtnRef.current?.focus();
        return;
      }
      if (menuOpen) {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen, moreOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const root = headerRef.current;
    if (!root) return undefined;

    function focusables() {
      return [...root.querySelectorAll("a[href], button:not([disabled])")].filter((el) => {
        if (el.hasAttribute("hidden") || el.closest("[hidden]")) return false;
        return el.getClientRects().length > 0;
      });
    }

    const first = focusables()[0];
    if (first && !root.contains(document.activeElement)) first.focus();

    function onTab(event) {
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const start = items[0];
      const end = items[items.length - 1];
      if (event.shiftKey && document.activeElement === start) {
        event.preventDefault();
        end.focus();
      } else if (!event.shiftKey && document.activeElement === end) {
        event.preventDefault();
        start.focus();
      }
    }

    root.addEventListener("keydown", onTab);
    return () => root.removeEventListener("keydown", onTab);
  }, [menuOpen]);

  useEffect(() => {
    if (enquirySourceFromSearch(location.search) === "dual-key") {
      setEnquiryIntent("snapshot");
    }
  }, [location.search]);

  useEffect(() => {
    function onPointer(event) {
      if (!moreOpen) return;
      if (!moreWrapRef.current?.contains(event.target)) setMoreOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [moreOpen]);

  useEffect(() => {
    const dialog = caseDialogRef.current;
    if (!dialog?.isConnected) return;
    if (caseOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [caseOpen]);

  useEffect(() => {
    if (view !== "home") return undefined;
    const ids = navSections.map((item) => item.id);
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActiveSection(visible[0].target.id);
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: [0, 0.2, 0.45] }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [view]);

  useEffect(() => {
    if (view !== "home") {
      setShowMobileBar(false);
      return undefined;
    }
    const heroEl = document.getElementById("top");
    const riskEl = document.getElementById("risk-check");
    const diagEl = document.getElementById("diagnostic");
    const state = { hero: true, risk: false, diag: false };
    function sync() {
      setShowMobileBar(!state.hero && !state.risk && !state.diag);
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === heroEl) state.hero = entry.isIntersecting;
          if (entry.target === riskEl) state.risk = entry.isIntersecting;
          if (entry.target === diagEl) state.diag = entry.isIntersecting;
        }
        sync();
      },
      { threshold: 0.08 }
    );
    [heroEl, riskEl, diagEl].filter(Boolean).forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [view]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 769px)");
    function apply() {
      document
        .querySelectorAll("details.mobile-disclose:not(.insights-toggle):not(.cred-toggle)")
        .forEach((el) => {
          el.open = mq.matches;
        });
    }
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [view]);

  function goHomeSection(id) {
    setMenuOpen(false);
    setMoreOpen(false);
    const hash = id || "top";
    if (location.pathname !== home || view !== "home") {
      navigate(`${home}#${hash}`);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  }

  function goToRiskCheck() {
    setMenuOpen(false);
    setMoreOpen(false);
    if (view === "home") {
      goHomeSection("risk-check");
      return;
    }
    navigate(localizedPath(RISK_CHECK_PATH));
  }

  function goToEnquiry(intent = "snapshot") {
    const product = intent === "diagnostic" ? "snapshot" : intent || "snapshot";
    setEnquiryIntent(product);
    goHomeSection("diagnostic");
    requestAnimationFrame(() => {
      document.getElementById("diag-name")?.focus();
    });
  }

  const identityLinks = (
    <>
      <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">
        LinkedIn<span className="visually-hidden">{t.opensNewTab}</span>
      </a>
      <a href={LINKS.github} target="_blank" rel="noopener noreferrer">
        GitHub<span className="visually-hidden">{t.opensNewTab}</span>
      </a>
      <a href={LINKS.medium} target="_blank" rel="noopener noreferrer">
        Medium<span className="visually-hidden">{t.opensNewTab}</span>
      </a>
    </>
  );
  function renderResourceLink(item) {
    const closeMenus = () => {
      setMenuOpen(false);
      setMoreOpen(false);
      if (item.view === "dedalo") {
        trackEvent("workflow_bridge_click", { bridge_placement: "nav", bridge_target: "dedalo" });
      }
    };
    if (item.to) {
      return (
        <Link
          key={item.to}
          to={item.to}
          className={view === item.view ? "is-active" : undefined}
          aria-current={view === item.view ? "page" : undefined}
          onClick={closeMenus}
        >
          {item.label}
        </Link>
      );
    }
    return (
      <a
        key={item.id}
        href={`#${item.id}`}
        className={activeSection === item.id && view === "home" ? "is-active" : undefined}
        aria-current={activeSection === item.id && view === "home" ? "location" : undefined}
        onClick={(event) => {
          event.preventDefault();
          goHomeSection(item.id);
        }}
      >
        {item.label}
      </a>
    );
  }

  const openStudy =
    [...CASE_STUDIES.items, ...(CASE_STUDIES.teardowns || [])].find((item) => item.id === caseOpen) ?? null;

  return (
    <div className={view === "home" ? "site" : "site site-paper"}>
      <a className="skip" href="#main">
        {t.skip}
      </a>
      <header className="top" ref={headerRef}>
        <Link
          className="mark"
          to={`${home}#top`}
          aria-label={t.brand.label}
          onClick={() => {
            setMenuOpen(false);
            setMoreOpen(false);
          }}
        >
          <Icon name="shield" className="icon mark-icon" />
          <span className="mark-text">
            <span className="mark-name">
              <span className="mark-name-full" aria-hidden="true">{t.brand.name}</span>
              <span className="mark-name-short" aria-hidden="true">{t.brand.nameShort}</span>
            </span>
            <small className="mark-sub-full" aria-hidden="true">{t.brand.sub}</small>
            <small className="mark-sub-short" aria-hidden="true">{t.brand.subShort}</small>
          </span>
        </Link>
        <a
          className="nav-cta nav-cta-bar"
          href="#risk-check"
          aria-label={CTA.persistentPrimary || t.discuss}
          onClick={(event) => {
            event.preventDefault();
            goToRiskCheck();
          }}
        >
          <span className="nav-cta-full" aria-hidden="true">{CTA.persistentPrimary || t.discuss}</span>
          <span className="nav-cta-short" aria-hidden="true">{t.nav.ctaShort}</span>
        </a>
        <button
          className="menu-toggle"
          type="button"
          ref={menuBtnRef}
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          onClick={() => {
            setMenuOpen((open) => !open);
            setMoreOpen(false);
          }}
        >
          {menuOpen ? t.close : t.menu}
        </button>
        <nav id="site-nav" className={menuOpen ? "open" : undefined} aria-label={t.nav.primary}>
          <div className="nav-desktop">
            {navSections.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeSection === item.id && view === "home" ? "is-active" : undefined}
                aria-current={activeSection === item.id && view === "home" ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  goHomeSection(item.id);
                }}
              >
                {item.label}
              </a>
            ))}
            {navPages.map((item) => renderResourceLink(item))}
          </div>
          <div className="nav-mobile">
            {navSections.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeSection === item.id && view === "home" ? "is-active" : undefined}
                aria-current={activeSection === item.id && view === "home" ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  goHomeSection(item.id);
                }}
              >
                {item.label}
              </a>
            ))}
            {navPages.map((item) => renderResourceLink(item))}
            <p className="nav-group-label">{t.resources}</p>
            {resourceNav.map((item) => renderResourceLink(item))}
            <div className="nav-secondary">{identityLinks}</div>
          </div>
        </nav>
        <nav className="lang-switch" aria-label={t.language}>
          <Link
            className="lang-btn"
            to={switchTo(otherLocale)}
            hrefLang={otherLocale === "es" ? "es" : "en"}
            lang={otherLocale === "es" ? "es" : "en-GB"}
            aria-label={otherLocale === "es" ? t.switchToEs : t.switchToEn}
            onClick={() => {
              setMenuOpen(false);
              setMoreOpen(false);
            }}
          >
            {otherLocale === "es" ? t.langEs : t.langEn}
          </Link>
        </nav>
      </header>

      <main id="main" tabIndex={-1} inert={menuOpen ? true : undefined}>
        <Suspense fallback={null}>
        {view === "riskcheck" ? (
          <AiRuntimeRiskCheckPage />
        ) : view === "privacy" ? (
          <PrivacyPage />
        ) : view === "mapping" ? (
          <EuAiActMapping />
        ) : view === "dualkey" ? (
          <DualKeyProtocol />
        ) : view === "dedalo" ? (
          <DedaloHub />
        ) : view === "whitepaper" ? (
          locale === "es" ? <WhitepaperEs /> : <Whitepaper />
        ) : view === "article" ? (
          locale === "es" ? <ArticleEs /> : <Article />
        ) : view === "hybrid" ? (
          locale === "es" ? <HybridProfilesEs /> : <HybridProfiles />
        ) : view === "insight" ? (
          <InsightArticle />
        ) : view === "notfound" ? (
          <NotFound />
        ) : (
          <>
            {/* 1. HERO */}
            <section className="hero region-dark" id="top">
              <div className="hero-grid">
                <div className="hero-copy">
                  <p className="eyebrow loc-line">{t.hero.eyebrow}</p>
                  <h1>{HERO.headline}</h1>
                  <p className="value-prop">{HERO.value}</p>
                  <div className="hero-actions">
                    <div className="hero-cta-row">
                      <a
                        className="btn btn-solid"
                        href="#risk-check"
                        onClick={(event) => {
                          event.preventDefault();
                          goHomeSection("risk-check");
                        }}
                      >
                        {CTA.primary}
                      </a>
                      <a
                        className="btn btn-ghost"
                        href="#hr-copilot-case"
                        onClick={(event) => {
                          event.preventDefault();
                          goHomeSection("hr-copilot-case");
                        }}
                      >
                        {CTA.secondary}
                      </a>
                    </div>
                    {HERO.offerLine ? <p className="hero-offer">{HERO.offerLine}</p> : null}
                  </div>
                  {HERO_PROOF_METRICS ? (
                    <ul
                      className="hero-proof-metrics"
                      aria-label={t.hero.proofLabel}
                    >
                      {HERO_PROOF_METRICS.map((item) => (
                        <li key={item.metric}>
                          <a
                            href={item.href}
                            onClick={(event) => {
                              event.preventDefault();
                              goHomeSection(item.href.replace(/^#/, ""));
                            }}
                          >
                            <strong>{item.metric}</strong>
                            <span>{item.detail}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            </section>

            {PATH_SELECTOR?.threeEntries ? (
              <section id="paths" className="region region-light region-mid path-band">
                <div className="region-inner">
                  <div className="section-head">
                    <h2 id="path-selector-title">{PATH_SELECTOR.title}</h2>
                  </div>
                  <div className="path-tabs" role="tablist" aria-labelledby="path-selector-title">
                    {PATH_SELECTOR.threeEntries.map((route) => (
                      <button
                        key={route.id}
                        type="button"
                        role="tab"
                        id={`path-tab-${route.id}`}
                        className={pathId === route.id ? "path-tab is-active" : "path-tab"}
                        aria-selected={pathId === route.id}
                        aria-controls={`path-panel-${route.id}`}
                        tabIndex={pathId === route.id ? 0 : -1}
                        onClick={() => setPathId(route.id)}
                      >
                        {route.tab || route.title}
                      </button>
                    ))}
                  </div>
                  {PATH_SELECTOR.threeEntries.map((route) =>
                    pathId === route.id ? (
                      <div
                        key={route.id}
                        className="path-panel"
                        role="tabpanel"
                        id={`path-panel-${route.id}`}
                        aria-labelledby={`path-tab-${route.id}`}
                      >
                        <p className="path-panel-role">{route.role}</p>
                        <ul>
                          {route.steps.slice(0, 3).map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ul>
                        <a
                          className="btn btn-solid"
                          href={`#${route.target}`}
                          onClick={(event) => {
                            event.preventDefault();
                            if (route.id === "partner") setEnquiryIntent("partners");
                            goHomeSection(route.target);
                          }}
                        >
                          {route.cta}
                        </a>
                      </div>
                    ) : null
                  )}
                </div>
              </section>
            ) : null}

            <section id="risk-check" className="region region-dark risk-check-band risk-check-anchor region-major">
              <div className="region-inner">
                <AiRuntimeRiskCheck
                  embedded={true}
                  onRequestSnapshot={() => goToEnquiry("snapshot")}
                  onViewDemo={() => goHomeSection("hr-copilot-case")}
                />
              </div>
            </section>

            {/* 2. DOLOR — Acceso / Autoridad / Evidencia */}
<section id="why" className="region region-light region-mid">
              <div className="region-inner">
                <div className="section-head">
                  <p className="num">01</p>
                  <h2>{PAIN_SECTION ? PAIN_SECTION.title : t.why.title}</h2>
                </div>
                <p className="why-lead">{PAIN_SECTION ? PAIN_SECTION.lead || PAIN_SECTION.text : t.why.lead}</p>
                <div className="problem-grid pain-cards-grid">
                  {(PAIN_SECTION ? PAIN_SECTION.cards : PROBLEMS).map((item) => (
                    <article className="risk-panel" key={item.title}>
                      <Icon name={item.icon} />
                      <h3>{item.title}</h3>
                      <p className="risk-sub">{item.subtitle || item.question}</p>
                      <p className="risk-text">{item.text || item.detail}</p>
                    </article>
                  ))}
                </div>
                <aside className="workflow-bridge">
                  <p className="workflow-kicker">{WORKFLOW_BRIDGE.kicker}</p>
                  <h3>{WORKFLOW_BRIDGE.title}</h3>
                  <p>{WORKFLOW_BRIDGE.paragraphs[0]}</p>
                  <details className="workflow-more">
                    <summary>{t.why.readMore}</summary>
                    {WORKFLOW_BRIDGE.paragraphs.slice(1).map((paragraph) => (
                      <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                    ))}
                    <p className="workflow-source">{WORKFLOW_BRIDGE.source}</p>
                  </details>
                  <p className="workflow-actions">
                    <Link
                      to={localizedPath(DEDALO_PATH)}
                      onClick={() =>
                        trackEvent("workflow_bridge_click", {
                          bridge_placement: "home_research_block",
                          bridge_target: "dedalo",
                        })
                      }
                    >
                      {t.workflow.governance}
                    </Link>
                    <a
                      href={WORKING_WITH_AI.url}
                      onClick={() =>
                        trackEvent("workflow_bridge_click", {
                          bridge_placement: "home_research_block",
                          bridge_target: "study",
                        })
                      }
                    >
                      {t.workflow.study}
                    </a>
                  </p>
                </aside>
                <div className="layer-block">
                  <h3 id="framework-layers">{t.layers.title}</h3>
                  <div className="layer-grid">
                    {t.layers.cards.map((card) => (
                      <article key={card.name} className="layer-card">
                        <p className="layer-label">{card.label}</p>
                        <h4>
                          {card.link ? (
                            <Link to={localizedPath(DUAL_KEY_PATH)}>{card.name}</Link>
                          ) : card.hub ? (
                            <Link
                              to={localizedPath(DEDALO_PATH)}
                              onClick={() =>
                                trackEvent("workflow_bridge_click", {
                                  bridge_placement: "home_framework_card",
                                  bridge_target: "dedalo",
                                })
                              }
                            >
                              {card.name}
                            </Link>
                          ) : (
                            card.name
                          )}
                        </h4>
                        <p>{card.text}</p>
                      </article>
                    ))}
                  </div>
                  <p className="layer-line">{t.layers.line}</p>
                </div>
                <aside className="callout-pair">
                  <p className="best-fit">
                    <span className="callout-label">{t.why.bestFit}</span>
                    {BEST_FIT.replace(/^(Best fit|Mejor encaje):\s*/i, "")}
                  </p>
                </aside>
              </div>
            </section>

            {/* 4. POR QUÉ T-SHAPED — puente doctrinal (Legal / Ingeniería / Negocio) */}
            <section
              id="why-tshaped"
              className="region region-light region-mist region-mid why-tshaped-band"
              aria-labelledby="why-tshaped-title"
            >
              <div className="region-inner">
                <div className="section-head">
                  <p className="num">02</p>
                  <p className="eyebrow">{t.about.combo}</p>
                  <h2 id="why-tshaped-title">{ABOUT_WHY.title}</h2>
                </div>
                <div className="why-tshaped-body">
                  <p className="about-why why-tshaped-text">{ABOUT_WHY.paragraphs[0]}</p>
                  {ABOUT_WHY.paragraphs.length > 1 ? (
                    <details className="why-tshaped-more">
                      <summary>{t.why.readMore}</summary>
                      {ABOUT_WHY.paragraphs.slice(1).map((paragraph) => (
                        <p key={paragraph.slice(0, 48)} className="about-why why-tshaped-text">
                          {paragraph}
                        </p>
                      ))}
                    </details>
                  ) : null}
                </div>
              </div>
            </section>

            {/* 5. PRUEBA ESTRELLA — HR Copilot (TGI v1) */}
            {FEATURED_HR_COPILOT ? (
              <section id="hr-copilot-case" className="region region-light region-mid hr-copilot-band">
                <div className="region-inner">
                  <div className="section-head">
                    <div>
                      <p className="num">03</p>
                      <p className="eyebrow">{FEATURED_HR_COPILOT.kicker}</p>
                      <h2>{FEATURED_HR_COPILOT.title}</h2>
                    </div>
                  </div>
                  <p className="section-lede">{FEATURED_HR_COPILOT.subtitle}</p>

                  <div className="hr-act-toggle" role="group" aria-label={t.demoActs.label}>
                    {FEATURED_HR_COPILOT.acts.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        className={actId === act.id ? "hr-act-tab is-active" : "hr-act-tab"}
                        aria-pressed={actId === act.id}
                        onClick={() => setActId(act.id)}
                      >
                        {act.id === "act-2" ? t.demoActs.act2 : t.demoActs.act1}
                      </button>
                    ))}
                  </div>
                  <div className="hr-acts-grid">
                    {FEATURED_HR_COPILOT.acts.map((act) => (
                      <article
                        key={act.id}
                        className={`hr-act-card hr-act-${act.tone}${actId === act.id ? " is-selected" : ""}`}
                      >
                        <p className="hr-act-label">{act.label}</p>
                        <h3>{act.title}</h3>
                        <p>{act.text}</p>
                      </article>
                    ))}
                  </div>

                  <details className="hr-controls-disclose">
                    <summary>{FEATURED_HR_COPILOT.controlsTitle}</summary>
                    <ol className="hr-controls-list">
                      {FEATURED_HR_COPILOT.controls.map((ctrl) => (
                        <li key={ctrl}>{ctrl}</li>
                      ))}
                    </ol>
                  </details>
                  {FEATURED_HR_COPILOT.assurance ? (
                    <p className="section-lede">{FEATURED_HR_COPILOT.assurance}</p>
                  ) : null}

                  <div className="hr-copilot-showcase">
                    <div className="hr-controls-panel">
                      <div className="hr-claim-box" role="note">
                        <div className="hr-claim-head">
                          <p className="hr-demo-badge">{t.hrDemo.badge}</p>
                          <p className="hr-claim-headline">{FEATURED_HR_COPILOT.resultClaim}</p>
                        </div>
                        <p className="hr-claim-scope">{FEATURED_HR_COPILOT.scopeNote}</p>
                      </div>
                      <p className="hr-dual-key-link">
                        <Link to={localizedPath(DUAL_KEY_PATH)}>{t.hrDemo.link}</Link>
                      </p>
                      <Link className="btn btn-ghost" to={FEATURED_HR_COPILOT.docsHref}>
                        {FEATURED_HR_COPILOT.docsCta}
                      </Link>
                    </div>

                    <figure className="project-demo hr-video-figure">
                      <video
                        key={`hr-featured-${locale}`}
                        controls
                        playsInline
                        preload="none"
                        poster={FEATURED_HR_COPILOT.poster}
                        width={1280}
                        height={800}
                      >
                        <source src={FEATURED_HR_COPILOT.video} type="video/mp4" />
                        {FEATURED_HR_COPILOT.captions ? (
                          <track
                            kind="subtitles"
                            src={FEATURED_HR_COPILOT.captions}
                            srcLang="es"
                            label={t.captionsEs}
                            default
                          />
                        ) : null}
                      </video>
                      <figcaption>{FEATURED_HR_COPILOT.videoCaption}</figcaption>
                    </figure>
                  </div>
                </div>
              </section>
            ) : null}

            {/* 6. CASOS — evidencia de cliente */}
            <section id="case-studies" className="region region-light region-mist region-mid">
              <div className="region-inner">
                <div className="section-head">
                  <p className="num">04</p>
                  <h2>{t.cases.title}</h2>
                </div>
                <p className="section-lede">{CASE_STUDIES.lede}</p>
                <div className="case-grid">
                  {CASE_STUDIES.items.map((study) => (
                    <article className="case-scan" key={study.id}>
                      <p className="case-kicker">{study.kicker}</p>
                      <h3>
                        {study.client} · {study.title}
                      </h3>
                      <p>
                        <span className="callout-label">{t.cases.problem}</span>
                        {study.scanProblem}
                      </p>
                      <p>
                        <span className="callout-label">{t.cases.outcomes}</span>
                        {study.scanResult}
                      </p>
                      <button type="button" className="btn btn-ghost" onClick={() => setCaseOpen(study.id)}>
                        {t.cases.more}
                      </button>
                    </article>
                  ))}
                </div>
                {CASE_STUDIES.teardowns?.length ? (
                  <>
                    <h3 className="case-group-title">{CASE_STUDIES.teardownsTitle}</h3>
                    <p className="section-lede">{CASE_STUDIES.teardownsLede}</p>
                    <div className="case-grid">
                      {CASE_STUDIES.teardowns.map((study) => (
                        <article className="case-scan" key={study.id}>
                          <p className="case-kicker">{study.kicker}</p>
                          <h3>
                            {study.client} · {study.title}
                          </h3>
                          <p>
                            <span className="callout-label">{t.cases.problem}</span>
                            {study.scanProblem}
                          </p>
                          <p>
                            <span className="callout-label">{t.cases.outcomes}</span>
                            {study.scanResult}
                          </p>
                          <button type="button" className="btn btn-ghost" onClick={() => setCaseOpen(study.id)}>
                            {t.cases.more}
                          </button>
                        </article>
                      ))}
                    </div>
                  </>
                ) : null}
                <dialog
                  className="case-dialog"
                  ref={caseDialogRef}
                  aria-labelledby="case-dialog-title"
                  onClose={() => setCaseOpen(null)}
                >
                  {openStudy ? (
                    <article className="case-study">
                      <button type="button" className="btn btn-ghost case-dialog-close" onClick={() => caseDialogRef.current?.close()}>
                        {t.close}
                      </button>
                      <header className="case-head">
                        <p className="case-kicker">{openStudy.kicker}</p>
                        <p className="case-client">
                          {openStudy.client} · {openStudy.sector}
                        </p>
                        <h3 id="case-dialog-title">{openStudy.title}</h3>
                        <p className="case-role">{openStudy.role}</p>
                      </header>
                      <div className="case-problem">
                        <h4>{t.cases.problem}</h4>
                        <p>{openStudy.problem}</p>
                      </div>
                      <h4 className="case-outcomes-label">{t.cases.outcomes}</h4>
                      <ol className="case-outcomes">
                        {openStudy.outcomes.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ol>
                      <details className="disclose-always case-done">
                        <summary>{t.cases.done}</summary>
                        <ul>
                          {openStudy.approach.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </details>
                      <aside className="case-gov">
                        <h4>{t.cases.governance}</h4>
                        <p>{openStudy.governance}</p>
                      </aside>
                      {openStudy.quote ? (
                        <blockquote className="case-quote">
                          <h4>{t.cases.endorsement}</h4>
                          {(openStudy.quote.paragraphs || [openStudy.quote.text]).map((paragraph) => (
                            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                          ))}
                          {openStudy.quote.note ? <p className="case-quote-note">{openStudy.quote.note}</p> : null}
                          <footer>
                            <cite>{openStudy.quote.cite}</cite>
                          </footer>
                        </blockquote>
                      ) : null}
                      <p className="case-note">{openStudy.note}</p>
                      {openStudy.pdf ? (
                        <a className="btn btn-solid" href={openStudy.pdf} download>
                          {openStudy.downloadLabel || t.cases.download}
                        </a>
                      ) : null}
                      {openStudy.link ? (
                        <a className="btn btn-ghost" href={openStudy.link} target="_blank" rel="noopener noreferrer">
                          {openStudy.linkLabel}
                          <span className="visually-hidden">{t.opensNewTab}</span>
                        </a>
                      ) : null}
                    </article>
                  ) : null}
                </dialog>
              </div>
            </section>

            {/* 7. PROYECTOS — evidencia ejecutable */}
            <section id="projects" className="region region-light region-quiet">
              <div className="region-inner">
                <div className="section-head">
                  <p className="num">05</p>
                  <h2>{t.projects.title}</h2>
                </div>
                <p className="section-lede">{t.projects.lede}</p>
                <p className="project-featured-row">
                  <a
                    href="#hr-copilot-case"
                    onClick={(event) => {
                      event.preventDefault();
                      goHomeSection("hr-copilot-case");
                    }}
                  >
                    {t.projects.featured}
                  </a>
                </p>
                <div className="project-grid">
                  {PROJECTS.filter((project) => project.num !== "01").map((project) => (
                    <article className="project project-scan" key={project.href || project.liveHref || project.name}>
                      <header>
                        <p className="ver">{project.num} · {project.category}</p>
                        <h3>{project.name}</h3>
                      </header>
                      <p>
                        <span className="callout-label">{t.cases.problem}</span>
                        {clipLine(project.lead || project.summary)}
                      </p>
                      <p className="outcome">
                        <strong>{t.projects.outcome}</strong> {clipLine(project.outcome)}
                      </p>
                      <details className="project-disclose">
                        <summary>{t.projects.detail}</summary>
                        <p>{project.summary}</p>
                        {project.controlFlow ? (
                          <div className="project-flow-block" role="group" aria-label={project.controlFlowLabel}>
                            <p className="project-flow-label">{project.controlFlowLabel}</p>
                            <ol className="project-flow">
                              {project.controlFlow.map((step) => (
                                <li key={step}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        ) : null}
                        {project.video ? (
                          <figure className="project-demo">
                            <video
                              key={locale}
                              controls
                              playsInline
                              preload="none"
                              poster={project.poster}
                              width={project.videoWidth || 1280}
                              height={project.videoHeight || 806}
                            >
                              <source src={project.video} type="video/mp4" />
                              {project.captions ? (
                                <track
                                  kind="subtitles"
                                  src={project.captions}
                                  srcLang="es"
                                  label={t.captionsEs}
                                  default
                                />
                              ) : null}
                            </video>
                            <figcaption>{project.videoCaption}</figcaption>
                          </figure>
                        ) : null}
                        {project.schemaVideo ? (
                          <figure className="project-demo">
                            <video
                              key={`${locale}-schema`}
                              controls
                              playsInline
                              preload="none"
                              poster={project.schemaPoster}
                              width={project.schemaVideoWidth || project.videoWidth || 1600}
                              height={project.schemaVideoHeight || project.videoHeight || 948}
                            >
                              <source src={project.schemaVideo} type="video/mp4" />
                            </video>
                            <figcaption>{project.schemaCaption}</figcaption>
                          </figure>
                        ) : null}
                        <ul className="stack-tags">
                          {project.stack.split(" · ").map((tag) => (
                            <li key={tag}>{tag}</li>
                          ))}
                        </ul>
                        <p className="outcome">
                          <strong>{t.projects.outcome}</strong> {project.outcome}
                        </p>
                      </details>
                      <div className="project-actions">
                        {project.liveHref ? (
                          <ExternalLink className="btn btn-solid" href={project.liveHref}>
                            {project.liveCta || t.projects.live}
                          </ExternalLink>
                        ) : null}
                        {project.href ? (
                          <ExternalLink className="project-link" href={project.href}>
                            {t.projects.view}
                          </ExternalLink>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
                <p className="more-repos">
                  <ExternalLink className="btn btn-ghost" href={LINKS.githubRepos}>
                    {t.projects.all}
                  </ExternalLink>
                </p>
              </div>
            </section>

            {/* 8. SERVICIOS — ladder comercial */}
<section id="services" className="region region-light region-mist region-mid">
              <div className="region-inner">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">{SERVICE_LADDER.kicker}</p>
                    <h2>{SERVICE_LADDER.title}</h2>
                  </div>
                </div>
                <p className="section-lede">{SERVICE_LADDER.lead}</p>
                {DIAGNOSTIC.hierarchySteps ? (
                  <div className="service-hierarchy-strip" aria-label={DIAGNOSTIC.hierarchyTitle}>
                    <p className="service-hierarchy-title">{DIAGNOSTIC.hierarchyTitle}</p>
                    <ol className="service-hierarchy-list">
                      {DIAGNOSTIC.hierarchySteps.map((step) => (
                        <li key={step.rank} className="service-hierarchy-item">
                          <a
                            href={`#${step.target}`}
                            onClick={(event) => {
                              event.preventDefault();
                              goHomeSection(step.target);
                            }}
                          >
                            <span className="service-hierarchy-rank">{step.rank}</span>
                            <div className="service-hierarchy-body">
                              <strong>{step.name}</strong>
                              <span className="service-hierarchy-tag">{step.tag}</span>
                              <p>{step.desc}</p>
                            </div>
                          </a>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
                <ul className="service-ladder">
                  {SERVICE_LADDER.items.map((item) => (
                    <li key={item.id}>
                      <article className="service-card">
                        <div className="service-card-top">
                          <p className="service-stage">{item.stage}</p>
                          {item.price ? <p className="service-price-badge">{item.price}</p> : null}
                        </div>
                        <h3>{item.name}</h3>
                        <p className="service-desc">{item.description}</p>
                        <p>
                          <span className="callout-label">{SERVICE_LADDER.problem}</span>
                          {item.problem}
                        </p>
                        <p>
                          <span className="callout-label">{SERVICE_LADDER.outcome}</span>
                          {item.outcome}
                        </p>
                        <p className="service-delivers-label">{SERVICE_LADDER.deliverables}</p>
                        <ul>
                          {item.deliverables.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                        <p className="service-legal-note">
                          <span className="callout-label">{SERVICE_LADDER.audience}</span>
                          {item.audience}
                        </p>
                        {item.intent === "risk-check" ? (
                          <a
                            className="btn btn-solid"
                            href="#risk-check"
                            onClick={(event) => {
                              event.preventDefault();
                              goHomeSection("risk-check");
                            }}
                          >
                            {item.cta}
                          </a>
                        ) : (
                          <a
                            className="btn btn-solid"
                            href="#diagnostic"
                            onClick={(event) => {
                              event.preventDefault();
                              goToEnquiry(item.intent);
                            }}
                          >
                            {item.cta}
                          </a>
                        )}
                      </article>
                    </li>
                  ))}
                </ul>
                <p className="service-expand">{SERVICE_LADDER.expand}</p>
              </div>
            </section>

            {/* 9. ENABLEMENT — Workshop / Hackathon / Briefing */}
            {ENABLEMENT_PROGRAMS ? (
              <section id="enablement" className="region region-light region-mid enablement-band">
                <div className="region-inner">
                  <div className="section-head">
                    <div>
                      <p className="eyebrow">{ENABLEMENT_PROGRAMS.kicker}</p>
                      <h2>{ENABLEMENT_PROGRAMS.title}</h2>
                    </div>
                  </div>
                  <p className="section-lede">{ENABLEMENT_PROGRAMS.lead}</p>
                  <p className="enablement-audience-badge">{ENABLEMENT_PROGRAMS.audienceTag}</p>
                  <ul className="service-ladder enablement-grid">
                    {ENABLEMENT_PROGRAMS.formats
                      .filter((fmt) => fmt.id !== "briefing")
                      .map((fmt) => (
                        <li key={fmt.id}>
                          <article className="service-card enablement-card">
                            <div className="service-card-top">
                              <p className="service-stage">{fmt.badge}</p>
                              <p className="service-price-badge">{fmt.price}</p>
                            </div>
                            <h3>{fmt.title}</h3>
                            <p className="enablement-duration">{fmt.duration}</p>
                            <p className="service-desc">{fmt.hook}</p>
                            <ul className="enablement-topics">
                              {fmt.topics.map((topic) => (
                                <li key={topic}>{topic}</li>
                              ))}
                            </ul>
                            <a
                              className="btn btn-solid"
                              href="#diagnostic"
                              onClick={(event) => {
                                event.preventDefault();
                                goToEnquiry(fmt.intent);
                              }}
                            >
                              {fmt.cta}
                            </a>
                          </article>
                        </li>
                      ))}
                  </ul>
                  {ENABLEMENT_PROGRAMS.formats
                    .filter((fmt) => fmt.id === "briefing")
                    .map((briefing) => (
                      <aside key={briefing.id} className="enablement-briefing-bar">
                        <div className="enablement-briefing-copy">
                          <p className="callout-label">
                            {briefing.badge} · {briefing.duration} · {briefing.price}
                          </p>
                          <h3>{briefing.title}</h3>
                          <p>{briefing.hook}</p>
                        </div>
                        <a
                          className="btn btn-ghost"
                          href="#diagnostic"
                          onClick={(event) => {
                            event.preventDefault();
                            goToEnquiry(briefing.intent);
                          }}
                        >
                          {briefing.cta}
                        </a>
                      </aside>
                    ))}
                  <aside className="enablement-bridge">
                    <p className="callout-label">{ENABLEMENT_PROGRAMS.bridge.kicker}</p>
                    <h3>{ENABLEMENT_PROGRAMS.bridge.title}</h3>
                    <p>{ENABLEMENT_PROGRAMS.bridge.text}</p>
                  </aside>
                </div>
              </section>
            ) : null}

            {/* 9B. LEADERSHIP, MENTORING & APPLIED DELIVERY */}
            {LEADERSHIP_MENTORING ? (
              <section id="leadership" className="region region-dark region-mid leadership-band">
                <div className="region-inner">
                  <div className="section-head">
                    <div>
                      <p className="eyebrow">{LEADERSHIP_MENTORING.kicker}</p>
                      <h2>{LEADERSHIP_MENTORING.title}</h2>
                    </div>
                  </div>
                  <p className="section-lede leadership-lede">{LEADERSHIP_MENTORING.lead}</p>

                  <article className="leadership-offer-card">
                    <div className="leadership-offer-copy">
                      <div className="leadership-offer-top">
                        <span className="leadership-offer-badge">
                          {LEADERSHIP_MENTORING.advisoryOffer.badge}
                        </span>
                        <span className="leadership-offer-price">
                          {LEADERSHIP_MENTORING.advisoryOffer.price}
                        </span>
                      </div>
                      <h3>{LEADERSHIP_MENTORING.advisoryOffer.title}</h3>
                      <p>{LEADERSHIP_MENTORING.advisoryOffer.text}</p>
                      <ul className="leadership-offer-bullets">
                        {LEADERSHIP_MENTORING.advisoryOffer.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                      <div className="hero-cta-row leadership-offer-actions">
                        <a
                          className="btn btn-solid"
                          href="#diagnostic"
                          onClick={(event) => {
                            event.preventDefault();
                            goToEnquiry(LEADERSHIP_MENTORING.advisoryOffer.intent || "mentoring");
                          }}
                        >
                          {LEADERSHIP_MENTORING.advisoryOffer.cta}
                        </a>
                        <ExternalLink className="btn btn-ghost" href={LINKS.linkedin}>
                          {LEADERSHIP_MENTORING.advisoryOffer.secondaryCta}
                        </ExternalLink>
                      </div>
                    </div>
                  </article>

                  <div className="leadership-highlights-grid">
                    {LEADERSHIP_MENTORING.highlights.map((item) => (
                      <article className="leadership-card" key={item.id}>
                        <p className="leadership-kind">{item.kind}</p>
                        <h3>{item.title}</h3>
                        <p className="leadership-org">{item.org}</p>
                        <p className="leadership-text">{item.text}</p>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}

            {/* 10. ENFOQUE — cómo trabajo */}
            <section id="approach" className="region region-light region-quiet">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{t.approach.title}</h2>
                </div>
                <div className="two-level">
                  <article>
                    <p className="level-kicker">{t.approach.business}</p>
                    <p>{t.approach.businessText}</p>
                  </article>
                  <article>
                    <p className="level-kicker">{t.approach.technical}</p>
                    <p>{t.approach.technicalText}</p>
                  </article>
                </div>
                <p className="approach-thesis">{HERO.principle}</p>

                <ol className="arch-flow" aria-label={t.pipeline.svgTitle}>
                  {APPROACH.map((step) => (
                    <li key={step.id}>
                      <Icon name={step.icon} />
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                    </li>
                  ))}
                </ol>

                <details className="mobile-disclose approach-more">
                  <summary>{t.approach.details}</summary>
                  <div className="approach-extra">
                    <div className="frameworks">
                      {FRAMEWORKS.map((item) => (
                        <article key={item.name}>
                          <Icon name={item.icon} />
                          <h3>{item.name}</h3>
                          <p>{item.caption}</p>
                        </article>
                      ))}
                    </div>
                    <p className="reg-line">{t.approach.readiness}</p>

                    <p className="dgom-pointer">
                      <a
                        href="#dgom"
                        onClick={(event) => {
                          event.preventDefault();
                          goHomeSection("dgom");
                        }}
                      >
                        {t.approach.seeModel}
                      </a>
                    </p>

                    <div className="term-grid">
                      <article>
                        <h3>{t.approach.cageTitle}</h3>
                        <p>{t.approach.cageText}</p>
                      </article>
                      <article>
                        <h3>{t.approach.constitutionTitle}</h3>
                        <p>{t.approach.constitutionText}</p>
                      </article>
                    </div>
                  </div>
                </details>
              </div>
            </section>

            {/* 11. ENTREGABLES */}
            <section id="deliver" className="region region-light region-mid">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{t.deliver.title}</h2>
                </div>
                <p className="section-lede">{t.deliver.lede}</p>
                <ul className="capability-strip">
                  {CAPABILITIES.map((item) => (
                    <li key={item.title}>
                      <Icon name={item.icon} />
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="deliver-grid">
                  {DELIVER.map((group) => (
                    <article key={group.title}>
                      <h3>{group.title}</h3>
                      <details className="mobile-disclose deliver-body">
                        <summary>{t.deliver.included}</summary>
                        <ul>
                          {group.items.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </details>
                    </article>
                  ))}
                </div>
                <div className="engagement-block" id="engagement">
                  <h2 id="engagement-heading" className="engagement-title">
                    {ENGAGEMENT.title}
                  </h2>
                  <ol className="engagement-lines">
                    {ENGAGEMENT.lines.map((line) => (
                      <li key={line.label}>
                        <Icon name={line.icon} />
                        <strong>{line.label}</strong>
                        <span>{line.text}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </section>

            {/* 12. DGOM™ — modelo operativo */}
<section id="dgom" className="region region-dark dgom-band region-major">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{DGOM_MODEL.title}</h2>
                </div>
                <p className="dgom-kicker">{DGOM_MODEL.kicker}</p>
                <p className="dgom-lead">{DGOM_MODEL.lead}</p>
                <p className="dgom-designed">{DGOM_MODEL.designed}</p>
                <ol className="dgom-phases" aria-label="PLAN → BUILD → DEPLOY → MONITOR">
                  {DGOM.map((phase) => (
                    <li key={phase.id}>
                      <h3>{phase.title}</h3>
                      <p>{phase.text}</p>
                    </li>
                  ))}
                </ol>
                <DgomFlow model={DGOM_MODEL} phases={DGOM} />
                <p className="dgom-disclaimer">{DGOM_MODEL.disclaimer}</p>
                <div className="hero-cta-row dgom-actions">
                  <a className="btn btn-solid" href={EXECUTIVE_BRIEF_PDF} download>
                    {DGOM_MODEL.briefCta}
                  </a>
                  <a
                    className="btn btn-ghost"
                    href="#diagnostic"
                    onClick={(event) => {
                      event.preventDefault();
                      goToEnquiry("blueprint");
                    }}
                  >
                    {CTA.persistentSecondary || t.discussSecondary}
                  </a>
                </div>
              </div>
            </section>

            {/* 13. DIAGNÓSTICO — formulario y precios */}
<section id="diagnostic" className="region region-dark diagnostic-band region-major">
              <div className="region-inner diagnostic-layout">
                <article className="diag-panel">
                  <p className="eyebrow">{t.diagnostic.kicker}</p>
                  <div className="diag-title-row">
                    <h2>{DIAGNOSTIC.title}</h2>
                    <p className="meta-badge">{DIAGNOSTIC.duration}</p>
                  </div>
                  <p className="diag-lead">{DIAGNOSTIC.lead}</p>
                  <div className="diag-position-block">
                    <ul className="diag-nots">
                      {DIAGNOSTIC.negatives.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                    <p className="diag-hybrid">{DIAGNOSTIC.hybrid}</p>
                    <p className="diag-position">{DIAGNOSTIC.position}</p>
                  </div>
                  <ul className="diag-bands" aria-label={DIAGNOSTIC.bandsLabel}>
                    {DIAGNOSTIC.bands.map((band) => (
                      <li key={band.id}>
                        <p className="diag-band-step">
                          {band.step} — {band.kind}
                        </p>
                        <p className="diag-band-name">{band.name}</p>
                        <p className="diag-band-price">
                          {band.price}{" "}
                          <span className="diag-band-vat">{band.vat}</span>
                        </p>
                        <p className="diag-band-sub">{band.subtitle}</p>
                        <p className="diag-band-includes-label">{DIAGNOSTIC.includesLabel}</p>
                        <ul>
                          {band.includes.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                        <p className="diag-band-includes-label">{DIAGNOSTIC.limitsLabel}</p>
                        <ul>
                          {band.limits.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                        <p>
                          <span className="callout-label">{DIAGNOSTIC.forLabel}</span>
                          {band.for}
                        </p>
                        <a
                          className="btn btn-solid diag-band-cta"
                          href="#diagnostic-form"
                          onClick={(event) => {
                            event.preventDefault();
                            goToEnquiry(band.intent);
                          }}
                        >
                          {band.cta}
                        </a>
                      </li>
                    ))}
                  </ul>
                  <aside className="diag-limits">
                    <h3>{DIAGNOSTIC.limitsTitle}</h3>
                    <p className="diag-nature">{DIAGNOSTIC.nature}</p>
                    <p className="diag-limits-label">{DIAGNOSTIC.clientLabel}</p>
                    <ul>
                      {DIAGNOSTIC.clientProvides.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </aside>
                  <p className="diag-price-note">{DIAGNOSTIC.priceNote}</p>
                  <p className="cta-note cta-note-repeat">{CTA.note}</p>
                </article>
                <DiagnosticForm
                  intent={enquiryIntent}
                  onIntentChange={setEnquiryIntent}
                  enquirySource={enquirySourceFromSearch(location.search)}
                />
              </div>
            </section>

            <aside className="proof-strip region-dark" aria-label={t.proof}>
              <ul>
                {SOCIAL_PROOF.map((item) => (
                  <li key={item.id}>
                    {item.external ? (
                      <a href={item.href} target="_blank" rel="noopener noreferrer">
                        {item.text}
                        <span className="visually-hidden">{t.opensNewTab}</span>
                      </a>
                    ) : item.id === "whitepaper" || item.id === "executive-brief" ? (
                      <a
                        href="#whitepaper-teaser"
                        onClick={(event) => {
                          event.preventDefault();
                          goHomeSection("whitepaper-teaser");
                        }}
                      >
                        {item.text}
                      </a>
                    ) : (
                      <a href={item.href} download={item.download ? true : undefined}>
                        {item.text}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </aside>

            {/* 14. AUTORIDAD — arquitectura de prueba */}
            {AUTHORITY_ARCHITECTURE ? (
              <section id="authority" className="region region-light region-mid authority-band">
                <div className="region-inner">
                  <div className="section-head">
                    <div>
                      <p className="eyebrow">{AUTHORITY_ARCHITECTURE.kicker}</p>
                      <h2>{AUTHORITY_ARCHITECTURE.title}</h2>
                    </div>
                  </div>
                  <p className="section-lede">{AUTHORITY_ARCHITECTURE.lead}</p>
                  <div className="authority-grid">
                    {AUTHORITY_ARCHITECTURE.blocks.map((block) => (
                      <article className="authority-card" key={block.step}>
                        <p className="authority-step">{block.step}</p>
                        <h3>{block.title}</h3>
                        <p className="authority-summary">{block.summary}</p>
                        <ul>
                          {block.items.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}

            {/* 15. GUARDRAILS */}
            <section id="guardrails" className="region region-dark guard-band region-quiet">
              <div className="region-inner guard-inner">
                <div className="section-head">
                  <h2>{t.guard.title}</h2>
                </div>
                <p className="guard-lead">{t.guard.lead}</p>
                <p className="principle-line">{t.guard.principle}</p>
                <details className="mobile-disclose guard-more">
                  <summary>{t.guard.cageSummary}</summary>
                  <div>
                    <p className="guard-determines">{t.guard.determines}</p>
                    <ol className="guard-chain">
                      {t.guard.chain.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ol>
                  </div>
                </details>
              </div>
            </section>

            {/* 16. PARTNERS — despachos / Big 4 */}
            <section id="partners" className="region region-light region-mid">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{PARTNERS.title}</h2>
                </div>
                <p className="partners-kicker">{PARTNERS.kicker}</p>
                <p className="section-lede">{PARTNERS.lead}</p>
                <p className="partners-highlight">{PARTNERS.highlight}</p>
                <div className="partners-split">
                  <article>
                    <h3>{PARTNERS.partnerProvidesTitle}</h3>
                    <ul>
                      {PARTNERS.partnerProvides.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                  <article>
                    <h3>{PARTNERS.practiceProvidesTitle}</h3>
                    <ul>
                      {PARTNERS.practiceProvides.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                </div>
                <p className="partners-models-lead">{PARTNERS.modelsLead}</p>
                <ul className="partners-models">
                  {PARTNERS.models.map((model) => (
                    <li key={model.name}>
                      <h3>{model.name}</h3>
                      <p>{model.text}</p>
                    </li>
                  ))}
                </ul>
                <p className="dgom-disclaimer">{PARTNERS.boundary}</p>
                <a
                  className="btn btn-solid"
                  href="#diagnostic"
                  onClick={(event) => {
                    event.preventDefault();
                    goToEnquiry("partners");
                  }}
                >
                  {PARTNERS.cta}
                </a>
              </div>
            </section>

            <aside className="region region-light region-quiet mapping-teaser-band" aria-labelledby="mapping-teaser-title">
              <div className="region-inner">
                <article className="mapping-teaser">
                  <p className="callout-label">{MAPPING_TEASER.kicker}</p>
                  <h3 id="mapping-teaser-title">{MAPPING_TEASER.title}</h3>
                  <p className="mapping-teaser-text">{MAPPING_TEASER.text}</p>
                  <div className="mapping-teaser-actions">
                    <Link className="btn btn-solid" to={localizedPath(EU_AI_ACT_MAPPING_PATH)}>
                      {MAPPING_TEASER.cta}
                    </Link>
                    <a className="btn btn-ghost mapping-teaser-paper-btn" href={localizedPath(WHITEPAPER_PATH)}>
                      {t.mappingTeaser.whitepaper}
                    </a>
                  </div>
                  <p className="mapping-teaser-refs">
                    <a className="mapping-teaser-paper-inline" href={localizedPath(WHITEPAPER_PATH)}>
                      {t.mappingTeaser.whitepaper}
                    </a>
                    <span className="mapping-teaser-paper-sep"> · </span>
                    {t.mappingTeaser.refs}{" "}
                    <ExternalLink href={PROJECTS.find((project) => project.name === "Porto Seguro Compliance Hub").href}>
                      Porto Seguro Compliance Hub
                    </ExternalLink>
                    {" · "}
                    <ExternalLink href={PROJECTS.find((project) => project.name === "Enterprise AI Risk Console").href}>
                      Enterprise AI Risk Console
                    </ExternalLink>
                  </p>
                </article>
              </div>
            </aside>

            {/* 17. WHITEPAPER */}
            <section id="whitepaper-teaser" className="region region-dark paper-band region-quiet">
              <div className="region-inner paper-teaser">
                <div>
                  <div className="section-head">
                    <h2>{t.paper.title}</h2>
                  </div>
                  <p className="paper-title-line">{t.paper.heading}</p>
                  <p className="paper-sub-line">{t.paper.sub}</p>
                  <div className="prose">
                    <p>{t.paper.body}</p>
                  </div>
                  <WhitepaperDownloadGate
                    source="home_whitepaper_teaser"
                    showReadOnlineButton
                  />
                  <p className="paper-brief-lead">{t.paper.briefLead}</p>
                  <p className="paper-also">
                    {t.paper.also}{" "}
                    <a href={LINKS.medium} target="_blank" rel="noopener noreferrer">
                      {t.paper.medium}
                      <span className="visually-hidden">{t.opensNewTab}</span>
                    </a>
                  </p>
                </div>
                <Picture
                  className="paper-cover-quiet"
                  src={COVER}
                  avif={COVER_AVIF}
                  webp={COVER_WEBP}
                  alt=""
                  width="1024"
                  height="486"
                  lazy
                />
              </div>
            </section>

            {/* 18. INSIGHTS */}
            <section id="insights" className="region region-light region-quiet">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{t.insights.title}</h2>
                </div>
                <p className="section-lede">{t.insights.lede}</p>
                <ul className="insight-grid">
                  {INSIGHTS.map((item, index) => (
                    <li
                      className={[item.featured ? "featured" : "", index >= 2 ? "insight-extra" : ""]
                        .filter(Boolean)
                        .join(" ") || undefined}
                      key={item.href}
                    >
                      <Icon name={item.icon} />
                      <h3>
                        {item.internal ? (
                          <a href={localize(item.href)}>{item.title}</a>
                        ) : (
                          <ExternalLink href={item.href}>{item.title}</ExternalLink>
                        )}
                      </h3>
                      <p>{item.text}</p>
                      {item.internal ? (
                        <p className="insight-read">
                          <a href={localize(item.href)}>{t.insights.read}</a>
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
                <details className="mobile-disclose insights-toggle">
                  <summary>
                    <span className="when-closed">{t.insights.more}</span>
                    <span className="when-open">{t.insights.fewer}</span>
                  </summary>
                </details>
                <p className="more-repos">
                  <ExternalLink className="btn btn-ghost" href={LINKS.medium}>
                    {t.insights.allMedium}
                  </ExternalLink>
                </p>
              </div>
            </section>

            {/* 19. CREDENCIALES */}
            <section id="validation" className="region region-light region-quiet">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{t.creds.title}</h2>
                </div>
                {(() => {
                  let credentialIndex = 0;
                  return CREDENTIAL_GROUPS.map((group) => (
                    <div className="cred-group" key={group.label}>
                      <p className="cred-label">{group.label}</p>
                      {group.quote ? (
                        <blockquote className="epigraph cred-epigraph">
                          {locale === "es" ? `«${group.quote}»` : `“${group.quote}”`}
                          {group.cite ? <cite>{group.cite}</cite> : null}
                        </blockquote>
                      ) : null}
                      {group.intro ? <p className="cred-intro">{group.intro}</p> : null}
                      <ul className="validation-grid">
                        {group.items.map((item) => {
                          const extra = credentialIndex >= 3;
                          credentialIndex += 1;
                          return (
                            <li
                              className={[item.featured ? "featured" : "", extra ? "cred-extra" : ""]
                                .filter(Boolean)
                                .join(" ") || undefined}
                              key={item.title}
                            >
                              <p className="val-kind">
                                {item.kind}
                                {item.inProgress ? <span className="in-progress">{t.creds.inProgress}</span> : null}
                              </p>
                              <h3>
                                {item.href ? (
                                  item.href.endsWith(".pdf") ? (
                                    <a href={item.href} download>
                                      {item.title}
                                    </a>
                                  ) : isInternalHref(item.href) ? (
                                    <a href={localize(item.href)}>{item.title}</a>
                                  ) : (
                                    <ExternalLink href={item.href}>{item.title}</ExternalLink>
                                  )
                                ) : (
                                  item.title
                                )}
                              </h3>
                              <p>{item.detail}</p>
                              {item.note ? <p className="val-note">{item.note}</p> : null}
                              {item.skills ? (
                                <ul className="val-skills">
                                  {item.skills.map((skill) => (
                                    <li key={skill}>{skill}</li>
                                  ))}
                                </ul>
                              ) : null}
                              {item.sourceHref ? (
                                <p className="val-source">
                                  {t.creds.press}{" "}
                                  <a href={item.sourceHref} target="_blank" rel="noopener noreferrer">
                                    {item.sourceLabel}
                                    <span className="visually-hidden">{t.opensNewTab}</span>
                                  </a>
                                </p>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ));
                })()}
                <details className="mobile-disclose cred-toggle">
                  <summary>
                    <span className="when-closed">{t.creds.more}</span>
                    <span className="when-open">{t.creds.fewer}</span>
                  </summary>
                </details>
              </div>
            </section>

            {/* 20. SOBRE ANDRÉS */}
            <section id="about" className="region region-light region-quiet">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{t.about.title}</h2>
                </div>
                <p className="why-lead about-unusual">{t.about.unusual}</p>
                <p className="about-combo">{t.about.combo}</p>
                <p className="about-location">{LOCATION}</p>
                <div className="about-blocks">
                  {ABOUT_BLOCKS.map((item) => (
                    <article key={item.title}>
                      <Icon name={item.icon} />
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </article>
                  ))}
                </div>
                <details className="mobile-disclose about-bio-wrap">
                  <summary>{t.about.bio}</summary>
                  <div className="prose about-bio">
                    <p>{ABOUT_INTRO}</p>
                    <p>{ABOUT_SITE}</p>
                  </div>
                </details>
              </div>
            </section>

            {/* 21. CONTACTO / CIERRE */}
            <section id="contact" className="region region-dark contact-band region-major">
              <div className="region-inner">
                <div className="section-head">
                  <h2>{t.contact.title}</h2>
                </div>
                <p className="closing">
                  {HERO.principle} {t.contact.closing}
                </p>
                <div className="cta-primary">
                  <div className="hero-cta-row">
                    <a
                      className="btn btn-solid"
                      href="#risk-check"
                      onClick={(event) => {
                        event.preventDefault();
                        goHomeSection("risk-check");
                      }}
                    >
                      {CTA.primary}
                    </a>
                    <a
                      className="btn btn-ghost"
                      href="#diagnostic"
                      onClick={(event) => {
                        event.preventDefault();
                        goToEnquiry("snapshot");
                      }}
                    >
                      {CTA.persistentSecondary || t.discussSecondary}
                    </a>
                  </div>
                  <p className="cta-note cta-note-repeat">{CTA.note}</p>
                </div>
              </div>
            </section>

          </>
        )}
        </Suspense>
      </main>

      <footer className="foot" inert={menuOpen ? true : undefined}>
        <div className="foot-main">
          <a
            className="btn btn-solid"
            href="#risk-check"
            onClick={(event) => {
              event.preventDefault();
              goToRiskCheck();
            }}
          >
            {CTA.persistentPrimary || t.discuss}
          </a>
          <p className="cta-note foot-cta-note">{CTA.note}</p>
          <a
            className="foot-email"
            href="#diagnostic"
            onClick={(event) => {
              event.preventDefault();
              goToEnquiry("snapshot");
            }}
          >
            {CTA.persistentSecondary || t.contact.email}
          </a>
        </div>
        <p className="foot-links">
          <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn<span className="visually-hidden">{t.opensNewTab}</span>
          </a>
          <a href={LINKS.github} target="_blank" rel="noopener noreferrer">
            GitHub<span className="visually-hidden">{t.opensNewTab}</span>
          </a>
          <a href={LINKS.medium} target="_blank" rel="noopener noreferrer">
            {t.contact.medium}
            <span className="visually-hidden">{t.opensNewTab}</span>
          </a>
          <Link to={localizedPath(RISK_CHECK_PATH)}>{t.mobile.riskCheck}</Link>
          <a href={`${home}#services`}>{t.nav.services}</a>
          <a href={`${home}#enablement`}>{locale === "es" ? "Talleres In-Company" : "Workshops"}</a>
          <a href={`${home}#leadership`}>{locale === "es" ? "Mentoría y Liderazgo" : "Mentoring & Leadership"}</a>
          <a href={`${home}#hr-copilot-case`}>{t.nav.demos}</a>
          <a href={`${home}#case-studies`}>{t.nav.caseStudies}</a>
          <Link to={localizedPath(EU_AI_ACT_MAPPING_PATH)}>{t.hero.mapping}</Link>
          <Link to={localizedPath(DUAL_KEY_PATH)}>{t.nav.dualKey}</Link>
          <Link to={localizedPath(DEDALO_PATH)}>{t.nav.dedalo}</Link>
          <Link to={localizedPath(WHITEPAPER_PATH)}>{t.nav.whitepaper}</Link>
          <Link to={localizedPath(PRIVACY_PATH)}>{t.nav.privacy}</Link>
        </p>
        <p className="foot-copyright">
          {t.footer.copyright.replace("{year}", String(new Date().getFullYear()))}
        </p>
        <p className="foot-notice">{t.footer.notice}</p>
        <p>{LOCATION}</p>
        <p>{t.contact.tagline}</p>
      </footer>

      {view === "home" && !menuOpen && showMobileBar ? (
        <aside className="mobile-conversion-bar" aria-label={CTA.persistentPrimary || t.discuss}>
          <a
            className="btn btn-solid mobile-bar-primary"
            href="#risk-check"
            onClick={(event) => {
              event.preventDefault();
              goToRiskCheck();
            }}
          >
            {CTA.persistentPrimary || t.discuss}
          </a>
        </aside>
      ) : null}
    </div>
  );
}

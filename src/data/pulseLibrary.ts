import { FLAGSHIP_ARTICLES } from "./flagshipArticles.ts";
import { PULSE_ARTICLES, type PulseArticle } from "./pulseArticles.ts";
import { WORKFLOW_ARTICLES } from "./workflowArticle.ts";

const ARTICLES: PulseArticle[] = [...FLAGSHIP_ARTICLES, ...WORKFLOW_ARTICLES, ...PULSE_ARTICLES];

export function pulseByPath(pathname: string, lang: PulseArticle["lang"]) {
  const match = pathname.replace(/\/+$/, "").match(/\/insights\/([a-z0-9-]+)$/);
  if (!match) return undefined;
  return ARTICLES.find((article) => article.slug === match[1] && article.lang === lang);
}

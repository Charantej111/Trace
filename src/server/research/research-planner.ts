import { ResearchBudget, ResearchInput, ResearchPlan, ResolvedEntity } from './types';
import { extractDomain } from './security';

export function buildResearchPlan(
  input: ResearchInput,
  entity: ResolvedEntity,
  budget: ResearchBudget
): ResearchPlan {
  const name = entity.canonicalName;
  const objective =
    input.researchObjective?.trim() ||
    'Understand customer sentiment, complaints, usability issues, pricing concerns, and expectations.';
  const domain = entity.officialWebsite ? extractDomain(entity.officialWebsite) : null;

  const queries: string[] = [];
  let targetSourceCategories: string[] = [];
  let useAppStores = false;
  let useReddit = true;
  let useHackerNews = false;

  switch (entity.entityType) {
    case 'mobile_app':
      useAppStores = true;
      useReddit = true;
      useHackerNews = false;
      targetSourceCategories = ['app_stores', 'reddit', 'review_sites', 'forums'];
      queries.push(
        `"${name}" app reviews complaints`,
        `"${name}" reddit feedback issues`,
        `"${name}" pricing OR subscription OR bug`
      );
      break;
    case 'saas':
      useAppStores = Boolean(input.playStoreUrl || input.appStoreUrl);
      useReddit = true;
      useHackerNews = true;
      targetSourceCategories = ['reddit', 'hacker_news', 'saas_review_platforms', 'product_forums'];
      queries.push(
        `"${name}" reviews pros cons`,
        `"${name}" site:g2.com OR site:capterra.com OR site:trustpilot.com`,
        `"${name}" reddit complaints pricing`,
        `"${name}" site:news.ycombinator.com`
      );
      break;
    case 'local_business':
      useAppStores = false;
      useReddit = true;
      useHackerNews = false;
      targetSourceCategories = ['public_reviews', 'local_directories', 'reddit', 'business_website'];
      queries.push(
        `"${name}" customer reviews experience`,
        `"${name}" trustpilot OR tripadvisor OR yelp OR google reviews`,
        `"${name}" reddit OR forum review`
      );
      break;
    case 'physical_product':
      useAppStores = false;
      useReddit = true;
      useHackerNews = false;
      targetSourceCategories = ['retailer_reviews', 'reddit', 'product_forums', 'independent_reviews'];
      queries.push(
        `"${name}" product review pros cons`,
        `"${name}" reddit worth it OR issues`,
        `"${name}" complaints durability OR pricing`
      );
      break;
    default:
      useAppStores = true;
      useReddit = true;
      useHackerNews = false;
      targetSourceCategories = ['app_stores', 'reddit', 'public_web', 'review_sites'];
      queries.push(
        `"${name}" customer reviews`,
        `"${name}" complaints OR feedback`,
        `"${name}" reddit`
      );
      break;
  }

  if (domain && queries.length < budget.maxSearchQueries) {
    queries.push(`"${domain}" reviews OR complaints`);
  }

  return {
    entityType: entity.entityType,
    objective,
    targetSourceCategories,
    searchQueries: queries.slice(0, budget.maxSearchQueries),
    useAppStores,
    useReddit,
    useHackerNews,
    useWebSearch: true,
    maxRecordsPerSource: Math.min(100, Math.max(10, Math.floor(budget.maxRecords / 3))),
    stopConditions: [
      `Stop after ${budget.maxSearchQueries} search queries`,
      `Stop after ${budget.maxPages} extracted web pages`,
      `Stop after ${budget.maxRecords} normalized records`,
      `Stop if estimated spend exceeds $${budget.maxEstimatedSpendUsd.toFixed(2)}`,
    ],
    plannerEngine: 'deterministic',
  };
}

import { EntityType, ResearchInput, ResolvedEntity } from './types';
import { extractDomain, validateSafeExternalUrl } from './security';

const MOBILE_APP_HINT = /\b(app|mobile|android|ios|iphone|play store|app store|upi|wallet|game)\b/i;
const SAAS_HINT = /\b(saas|software|platform|crm|workspace|api|dashboard|cloud|notion|linear|stripe|slack|figma)\b/i;
const LOCAL_BUSINESS_HINT = /\b(spa|hotel|restaurant|cafe|salon|clinic|dentist|gym|barber|bakery|resort|store|shop)\b/i;
const PHYSICAL_PRODUCT_HINT = /\b(headphones|laptop|shoes|bottle|watch|chair|camera|keyboard|vacuum|blender|phone case)\b/i;

export function inferEntityTypeDeterministic(input: ResearchInput): EntityType {
  if (input.playStoreUrl || input.appStoreUrl) return 'mobile_app';
  const combined = `${input.subject} ${input.companyName || ''} ${input.researchObjective || ''}`;
  if (LOCAL_BUSINESS_HINT.test(combined)) return 'local_business';
  if (MOBILE_APP_HINT.test(combined)) return 'mobile_app';
  if (PHYSICAL_PRODUCT_HINT.test(combined)) return 'physical_product';
  if (SAAS_HINT.test(combined)) return 'saas';
  if (input.websiteUrl) return 'service';
  return 'unknown';
}

export function resolveEntity(input: ResearchInput): ResolvedEntity {
  const canonicalName = (input.companyName || input.subject).trim();
  const entityType = inferEntityTypeDeterministic(input);

  let playStorePackageId: string | undefined;
  let playStoreUrl: string | undefined;
  if (input.playStoreUrl) {
    const check = validateSafeExternalUrl(input.playStoreUrl);
    if (check.allowed && check.normalizedUrl) {
      playStoreUrl = check.normalizedUrl;
      try {
        const pkg = new URL(check.normalizedUrl).searchParams.get('id');
        if (pkg) playStorePackageId = pkg.trim();
      } catch {
        // ignore
      }
    }
  }

  let appStoreId: string | undefined;
  let appStoreUrl: string | undefined;
  if (input.appStoreUrl) {
    const check = validateSafeExternalUrl(input.appStoreUrl);
    if (check.allowed && check.normalizedUrl) {
      appStoreUrl = check.normalizedUrl;
      const match = check.normalizedUrl.match(/\/id(\d+)/i);
      if (match) appStoreId = match[1];
    }
  }

  let officialWebsite: string | undefined;
  if (input.websiteUrl) {
    const check = validateSafeExternalUrl(input.websiteUrl);
    if (check.allowed && check.normalizedUrl) {
      officialWebsite = check.normalizedUrl;
    }
  }

  const categories: string[] = [];
  if (entityType === 'mobile_app') categories.push('Mobile Application');
  if (entityType === 'saas') categories.push('SaaS / Software');
  if (entityType === 'local_business') categories.push('Local Business / Hospitality');
  if (entityType === 'physical_product') categories.push('Consumer Product');
  if (entityType === 'service') categories.push('Service Business');

  const aliases = Array.from(
    new Set(
      [input.subject.trim(), input.companyName?.trim(), officialWebsite ? extractDomain(officialWebsite).split('.')[0] : undefined]
        .filter((v): v is string => Boolean(v && v.length > 1 && v.toLowerCase() !== canonicalName.toLowerCase()))
    )
  );

  return {
    subject: input.subject.trim(),
    canonicalName,
    entityType,
    confidence: entityType === 'unknown' ? 0.45 : playStorePackageId || appStoreId || officialWebsite ? 0.9 : 0.72,
    officialWebsite,
    playStoreUrl,
    playStorePackageId,
    appStoreUrl,
    appStoreId,
    aliases,
    categories,
    uncertaintyNote:
      entityType === 'unknown'
        ? 'Entity type could not be determined confidently; using broad multi-source discovery.'
        : undefined,
  };
}

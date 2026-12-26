import { ReviewAnalysis, ReviewRecord } from '../types';
import { Classifier } from '@/intelligence/classification/classifier';

const TOPIC_KEYWORDS: Record<string, string[]> = {
  Reliability: ['crash', 'freeze', 'bug', 'error', 'broken', 'fail', 'timeout', 'issue'],
  Performance: ['slow', 'lag', 'fast', 'speed', 'loading', 'latency', 'responsive'],
  Pricing: ['price', 'cost', 'expensive', 'subscription', 'billing', 'refund', 'charge', 'fee'],
  Support: ['support', 'help', 'response', 'service', 'staff', 'agent', 'team'],
  Usability: ['easy', 'intuitive', 'confusing', 'ui', 'ux', 'interface', 'design', 'navigation'],
  Features: ['feature', 'add', 'missing', 'wish', 'update', 'option', 'dark mode', 'export'],
  Delivery: ['shipping', 'delivery', 'late', 'arrived', 'package', 'order'],
};

/**
 * Optional local sentiment & theme analyzer.
 * Runs completely without an external AI API key and strictly references real supporting review IDs.
 * Never invents customer quotes or turns outputs into product decisions.
 */
export function runOptionalLocalAnalysis(
  projectId: string,
  reviews: ReviewRecord[]
): ReviewAnalysis[] {
  const now = new Date().toISOString();
  const nonDuplicate = reviews.filter((r) => !r.isDuplicate && r.reviewText.trim().length > 0);
  const results: ReviewAnalysis[] = [];

  const topicBuckets: Record<string, ReviewRecord[]> = {};
  const positiveIds: string[] = [];
  const negativeIds: string[] = [];
  const complaintIds: string[] = [];
  const expectationIds: string[] = [];

  for (const review of nonDuplicate) {
    const classified = Classifier.classifyContextually(review.reviewText, {
      analysisText: review.analysisText || review.reviewText,
      rating: review.rating,
    });

    const lower = review.reviewText.toLowerCase();
    const matchedTopics = Object.entries(TOPIC_KEYWORDS)
      .filter(([, kws]) => kws.some((kw) => lower.includes(kw)))
      .map(([topic]) => topic);

    matchedTopics.forEach((topic) => {
      if (!topicBuckets[topic]) topicBuckets[topic] = [];
      topicBuckets[topic].push(review);
    });

    const sentimentNormalized: ReviewAnalysis['sentiment'] =
      classified.sentiment === 'positive' ||
      classified.sentiment === 'negative' ||
      classified.sentiment === 'neutral'
        ? classified.sentiment
        : 'mixed';

    if (sentimentNormalized === 'positive') positiveIds.push(review.id);
    if (sentimentNormalized === 'negative') negativeIds.push(review.id);
    if (classified.intent === 'complaint' || classified.intent === 'bug_report') complaintIds.push(review.id);
    if (classified.intent === 'feature_request') expectationIds.push(review.id);

    results.push({
      id: `an-${review.id}`,
      projectId,
      reviewId: review.id,
      analysisType: 'sentiment',
      sentiment: sentimentNormalized,
      sentimentScore: classified.sentimentScore,
      topics: matchedTopics,
      label: classified.intent,
      supportingReviewIds: [review.id],
      confidence: classified.confidence === 'high' ? 0.82 : classified.confidence === 'medium' ? 0.65 : 0.45,
      provider: 'reviewlens_local_nlp',
      model: 'deterministic-classifier-v1',
      createdAt: now,
    });
  }

  Object.entries(topicBuckets).forEach(([topic, bucket]) => {
    results.push({
      id: `an-topic-${projectId.slice(0, 8)}-${topic.toLowerCase()}`,
      projectId,
      analysisType: 'theme_summary',
      topics: [topic],
      label: topic,
      summary: `${bucket.length} review(s) mention ${topic.toLowerCase()}-related keywords.`,
      supportingReviewIds: bucket.map((r) => r.id),
      confidence: 0.72,
      provider: 'reviewlens_local_nlp',
      model: 'keyword-theme-v1',
      createdAt: now,
    });
  });

  if (positiveIds.length > 0) {
    results.push({
      id: `an-pos-${projectId.slice(0, 8)}`,
      projectId,
      analysisType: 'positive_experience',
      sentiment: 'positive',
      topics: ['Positive Feedback'],
      label: 'Positive experiences',
      summary: `${positiveIds.length} review(s) classified as positive.`,
      supportingReviewIds: positiveIds,
      confidence: 0.75,
      provider: 'reviewlens_local_nlp',
      model: 'deterministic-classifier-v1',
      createdAt: now,
    });
  }

  if (negativeIds.length > 0) {
    results.push({
      id: `an-neg-${projectId.slice(0, 8)}`,
      projectId,
      analysisType: 'negative_experience',
      sentiment: 'negative',
      topics: ['Negative Feedback'],
      label: 'Negative experiences',
      summary: `${negativeIds.length} review(s) classified as negative.`,
      supportingReviewIds: negativeIds,
      confidence: 0.75,
      provider: 'reviewlens_local_nlp',
      model: 'deterministic-classifier-v1',
      createdAt: now,
    });
  }

  if (complaintIds.length > 0) {
    results.push({
      id: `an-comp-${projectId.slice(0, 8)}`,
      projectId,
      analysisType: 'complaint',
      topics: ['Complaints & Bugs'],
      label: 'Complaints & bug reports',
      summary: `${complaintIds.length} review(s) flagged as complaints or bug reports.`,
      supportingReviewIds: complaintIds,
      confidence: 0.7,
      provider: 'reviewlens_local_nlp',
      model: 'deterministic-classifier-v1',
      createdAt: now,
    });
  }

  if (expectationIds.length > 0) {
    results.push({
      id: `an-exp-${projectId.slice(0, 8)}`,
      projectId,
      analysisType: 'expectation',
      topics: ['Expectations & Requests'],
      label: 'Customer expectations',
      summary: `${expectationIds.length} review(s) express feature requests or expectations.`,
      supportingReviewIds: expectationIds,
      confidence: 0.68,
      provider: 'reviewlens_local_nlp',
      model: 'deterministic-classifier-v1',
      createdAt: now,
    });
  }

  return results;
}

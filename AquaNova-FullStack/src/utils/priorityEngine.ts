import {
  AffectedFacility,
  DuplicateCandidate,
  IssueCategory,
  PriorityLevel,
  ReportedSeverity,
  WaterIssue,
} from '../types/aquanova';

export interface PrioritySuggestionResult {
  suggestedPriority: PriorityLevel;
  score: number;
  reasons: string[];
}

/**
 * Intelligent priority recommendation engine.
 * Evaluates Issue Category, Reported Severity, Report Age, Affected Facilities,
 * and Supporting Information (photo / detailed description).
 * Note: Suggestions are advisory only; only Service Coordinators finalize priority.
 */
export function computePrioritySuggestion(input: {
  category: IssueCategory;
  reportedSeverity: ReportedSeverity;
  affectedFacility: AffectedFacility;
  submittedAt: string;
  description: string;
  photoUrl?: string;
}): PrioritySuggestionResult {
  let score = 0;
  const reasons: string[] = [];

  // 1. Issue Category weight
  switch (input.category) {
    case 'BROKEN_PIPELINE':
      score += 40;
      reasons.push('Broken pipeline carries high infrastructure failure and rapid loss risk (+40)');
      break;
    case 'PIPELINE_LEAKAGE':
      score += 32;
      reasons.push('Pressurized pipeline leakage requires timely containment (+32)');
      break;
    case 'OVERFLOWING_WATER_TANK':
      score += 28;
      reasons.push('Overflowing storage tank indicates continuous bulk water wastage (+28)');
      break;
    case 'WATER_WASTAGE':
      score += 18;
      reasons.push('Active public water wastage flagged for field verification (+18)');
      break;
    case 'PUBLIC_TAP_LEAKAGE':
      score += 14;
      reasons.push('Public tap leakage typically involves localized valve replacement (+14)');
      break;
    default:
      score += 10;
      reasons.push('General water loss report baseline weight (+10)');
  }

  // 2. Citizen Reported Severity
  switch (input.reportedSeverity) {
    case 'CRITICAL':
      score += 30;
      reasons.push('Reporter observed severe flow or street flooding (+30)');
      break;
    case 'MODERATE':
      score += 18;
      reasons.push('Reporter observed steady continuous flow (+18)');
      break;
    case 'MINOR':
      score += 6;
      reasons.push('Reporter observed slow drip or minor seepage (+6)');
      break;
    case 'UNSURE':
      score += 12;
      reasons.push('Unconfirmed severity requires coordinator triage (+12)');
      break;
  }

  // 3. Affected Facilities
  switch (input.affectedFacility) {
    case 'HOSPITAL':
      score += 28;
      reasons.push('Adjacent to Hospital / Medical Center — critical public health dependency (+28)');
      break;
    case 'SCHOOL':
      score += 22;
      reasons.push('Adjacent to School / Campus — high footfall and sanitation impact (+22)');
      break;
    case 'TRANSIT_HUB':
      score += 18;
      reasons.push('Near Transit Hub — public safety and commuter disruption risk (+18)');
      break;
    case 'RESIDENTIAL_BLOCK':
      score += 14;
      reasons.push('Impacts dense residential water pressure (+14)');
      break;
    case 'PUBLIC_PARK':
      score += 8;
      reasons.push('Located within public recreation area (+8)');
      break;
    default:
      break;
  }

  // 4. Report Age
  const ageHours = Math.max(
    0,
    (Date.now() - new Date(input.submittedAt).getTime()) / (1000 * 60 * 60)
  );
  if (ageHours >= 72) {
    score += 16;
    reasons.push('Report open for over 72 hours (+16)');
  } else if (ageHours >= 24) {
    score += 8;
    reasons.push('Report open for over 24 hours (+8)');
  }

  // 5. Supporting Information
  if (input.photoUrl) {
    score += 6;
    reasons.push('Photographic evidence attached for rapid verification (+6)');
  }
  const urgentTerms = ['burst', 'flood', 'gushing', 'main', 'pressure drop', 'collapsed', 'roadway'];
  const descLower = input.description.toLowerCase();
  if (urgentTerms.some((term) => descLower.includes(term))) {
    score += 10;
    reasons.push('Description references high-impact keywords (burst/flood/main) (+10)');
  }

  let suggestedPriority: PriorityLevel = 'LOW';
  if (score >= 65) {
    suggestedPriority = 'HIGH';
  } else if (score >= 38) {
    suggestedPriority = 'MEDIUM';
  }

  return {
    suggestedPriority,
    score: Math.min(100, score),
    reasons,
  };
}

/**
 * Haversine distance in meters between two geographic coordinates.
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function tokenizeText(text: string): Set<string> {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'water', 'issue', 'there', 'have', 'been',
  ]);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w))
  );
}

/**
 * Intelligent duplicate detection engine comparing category, geographic proximity,
 * description keyword overlap, and unresolved status.
 */
export function findDuplicateCandidates(
  targetReport: WaterIssue,
  allReports: WaterIssue[]
): DuplicateCandidate[] {
  const targetTokens = tokenizeText(`${targetReport.description} ${targetReport.address}`);

  const candidates: DuplicateCandidate[] = [];

  for (const other of allReports) {
    if (other.id === targetReport.id) continue;
    if (other.status === 'RESOLVED') continue;
    if (other.isDuplicate && other.canonicalReportId === targetReport.id) continue;

    const distanceMeters = calculateDistanceMeters(
      targetReport.latitude,
      targetReport.longitude,
      other.latitude,
      other.longitude
    );

    // Only consider reports within 1.5 km or exact same street area
    if (distanceMeters > 1500 && targetReport.area !== other.area) continue;

    let similarity = 0;
    const matchReasons: string[] = [];

    if (other.category === targetReport.category) {
      similarity += 34;
      matchReasons.push('Matching issue category');
    }

    if (distanceMeters <= 80) {
      similarity += 42;
      matchReasons.push(`Very close coordinates (${distanceMeters}m apart)`);
    } else if (distanceMeters <= 250) {
      similarity += 32;
      matchReasons.push(`Nearby coordinates (${distanceMeters}m apart)`);
    } else if (distanceMeters <= 600) {
      similarity += 18;
      matchReasons.push(`Same neighborhood radius (${distanceMeters}m apart)`);
    }

    const otherTokens = tokenizeText(`${other.description} ${other.address}`);
    let overlapCount = 0;
    targetTokens.forEach((tok) => {
      if (otherTokens.has(tok)) overlapCount += 1;
    });
    const unionSize = new Set([...targetTokens, ...otherTokens]).size || 1;
    const jaccard = overlapCount / unionSize;

    if (jaccard >= 0.35) {
      similarity += 24;
      matchReasons.push('High description & street keyword overlap');
    } else if (jaccard >= 0.15) {
      similarity += 14;
      matchReasons.push('Moderate description keyword overlap');
    }

    if (similarity >= 42) {
      candidates.push({
        candidateReport: other,
        similarityPercent: Math.min(99, Math.round(similarity)),
        distanceMeters,
        matchReasons,
      });
    }
  }

  return candidates.sort((a, b) => b.similarityPercent - a.similarityPercent);
}

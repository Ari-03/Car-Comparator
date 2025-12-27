// Decision scoring algorithm

import type {
  CurrentCarInputs,
  LeaseCarInputs,
  CostProjection,
  AnalysisResult,
  DecisionFactor,
  DecisionFactors,
} from '@/lib/types';
import { calculateKeepCosts, calculateLeaseCosts, generateCostProjections } from './tco';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Calculate a normalized score (0-100) based on a value and thresholds
 */
function normalizeScore(value: number, min: number, max: number, inverse = false): number {
  const clamped = Math.max(min, Math.min(max, value));
  const normalized = ((clamped - min) / (max - min)) * 100;
  return inverse ? 100 - normalized : normalized;
}

/**
 * Determine status based on score difference
 */
function getStatus(keepScore: number, leaseScore: number): 'keep-favored' | 'lease-favored' | 'neutral' {
  const diff = keepScore - leaseScore;
  if (diff > 10) return 'keep-favored';
  if (diff < -10) return 'lease-favored';
  return 'neutral';
}

/**
 * Calculate monthly affordability factor
 */
function calculateMonthlyAffordabilityFactor(
  keepMonthly: number,
  leaseMonthly: number
): DecisionFactor {
  // Lower monthly cost = higher score
  const keepScore = normalizeScore(keepMonthly, 200, 1000, true);
  const leaseScore = normalizeScore(leaseMonthly, 200, 1000, true);
  
  const savings = leaseMonthly - keepMonthly;
  let insight: string;
  if (savings > 100) {
    insight = `Keeping saves $${Math.round(savings)}/month compared to leasing`;
  } else if (savings < -100) {
    insight = `Leasing costs $${Math.round(Math.abs(savings))}/month less`;
  } else {
    insight = 'Monthly costs are similar between options';
  }
  
  return {
    id: 'monthlyAffordability',
    name: 'Monthly Affordability',
    description: 'Comparison of monthly out-of-pocket costs',
    keepScore: Math.round(keepScore),
    leaseScore: Math.round(leaseScore),
    weight: 1.2,
    status: getStatus(keepScore, leaseScore),
    insight,
  };
}

/**
 * Calculate equity position factor
 */
function calculateEquityFactor(
  currentValue: number,
  loanBalance: number
): DecisionFactor {
  const equity = currentValue - loanBalance;
  const equityRatio = equity / currentValue;
  
  // Higher equity = more reason to keep
  const keepScore = normalizeScore(equityRatio, -0.2, 0.8) * 100 / 100;
  const leaseScore = equity < 0 ? 80 : 20; // Underwater? Leasing might be escape
  
  let insight: string;
  if (equity > 5000) {
    insight = `$${equity.toLocaleString()} in equity is a valuable asset to keep`;
  } else if (equity < 0) {
    insight = `You're $${Math.abs(equity).toLocaleString()} underwater - consider carefully`;
  } else {
    insight = `$${equity.toLocaleString()} in equity is modest`;
  }
  
  return {
    id: 'equityPosition',
    name: 'Equity Position',
    description: 'Value of your current vehicle minus loan balance',
    keepScore: Math.round(keepScore),
    leaseScore: Math.round(leaseScore),
    weight: 1.0,
    status: getStatus(keepScore, leaseScore),
    insight,
  };
}

/**
 * Calculate reliability risk factor
 */
function calculateReliabilityFactor(
  vehicleYear: number,
  currentMileage: number,
  annualRepairCost: number
): DecisionFactor {
  const vehicleAge = CURRENT_YEAR - vehicleYear;
  
  // Older cars with more miles = higher risk = lower keep score
  const ageScore = normalizeScore(vehicleAge, 0, 15, true);
  const mileageScore = normalizeScore(currentMileage, 0, 150000, true);
  const repairScore = normalizeScore(annualRepairCost, 0, 3000, true);
  
  const keepScore = (ageScore + mileageScore + repairScore) / 3;
  const leaseScore = 85; // New car = high reliability
  
  let insight: string;
  if (vehicleAge > 8 || currentMileage > 100000) {
    insight = 'Higher mileage/age increases repair risk';
  } else if (annualRepairCost > 2000) {
    insight = 'High repair costs suggest reliability concerns';
  } else {
    insight = 'Your vehicle is in a reasonable reliability range';
  }
  
  return {
    id: 'reliabilityRisk',
    name: 'Reliability Risk',
    description: 'Likelihood of unexpected repairs based on age and mileage',
    keepScore: Math.round(keepScore),
    leaseScore: Math.round(leaseScore),
    weight: 1.0,
    status: getStatus(keepScore, leaseScore),
    insight,
  };
}

/**
 * Calculate mileage compatibility factor
 */
function calculateMileageFactor(
  annualMiles: number,
  leaseMileageAllowance: number
): DecisionFactor {
  // If you drive more than lease allows, keeping is better
  const excessMiles = annualMiles - leaseMileageAllowance;
  
  let keepScore: number;
  let leaseScore: number;
  
  if (excessMiles > 3000) {
    keepScore = 90;
    leaseScore = 30;
  } else if (excessMiles > 0) {
    keepScore = 70;
    leaseScore = 50;
  } else {
    keepScore = 50;
    leaseScore = 80;
  }
  
  let insight: string;
  if (excessMiles > 3000) {
    insight = `You drive ${excessMiles.toLocaleString()} miles/year over typical lease limits`;
  } else if (excessMiles > 0) {
    insight = 'You slightly exceed typical lease mileage allowances';
  } else {
    insight = `Your ${annualMiles.toLocaleString()} annual miles fits within lease limits`;
  }
  
  return {
    id: 'mileageCompatibility',
    name: 'Mileage Compatibility',
    description: 'How well your driving habits match lease restrictions',
    keepScore: Math.round(keepScore),
    leaseScore: Math.round(leaseScore),
    weight: 0.9,
    status: getStatus(keepScore, leaseScore),
    insight,
  };
}

/**
 * Calculate total cost advantage factor
 */
function calculateTotalCostFactor(
  keepGrandTotal: number,
  leaseGrandTotal: number
): DecisionFactor {
  const savings = leaseGrandTotal - keepGrandTotal;
  const savingsPercent = (savings / leaseGrandTotal) * 100;
  
  const keepScore = normalizeScore(savingsPercent, -30, 30);
  const leaseScore = 100 - keepScore;
  
  let insight: string;
  if (savings > 5000) {
    insight = `Keeping saves ~$${Math.round(savings).toLocaleString()} over 5 years`;
  } else if (savings < -5000) {
    insight = `Leasing saves ~$${Math.round(Math.abs(savings)).toLocaleString()} over 5 years`;
  } else {
    insight = 'Total 5-year costs are comparable';
  }
  
  return {
    id: 'totalCostAdvantage',
    name: 'Total Cost Advantage',
    description: '5-year total cost of ownership comparison',
    keepScore: Math.round(keepScore),
    leaseScore: Math.round(leaseScore),
    weight: 1.5, // Most important factor
    status: getStatus(keepScore, leaseScore),
    insight,
  };
}

/**
 * Calculate flexibility factor (subjective, based on typical preferences)
 */
function calculateFlexibilityFactor(
  monthsRemaining: number
): DecisionFactor {
  // Owning gives more flexibility (no restrictions)
  // But if loan is almost paid off, that's even better
  const nearPayoff = monthsRemaining < 12;
  
  const keepScore = nearPayoff ? 85 : 60;
  const leaseScore = 70; // Lease gives predictability but less freedom
  
  const insight = nearPayoff
    ? 'Your loan is nearly paid off - true ownership freedom is close'
    : 'Ownership provides more flexibility than leasing';
  
  return {
    id: 'flexibilityValue',
    name: 'Flexibility & Freedom',
    description: 'Ability to customize, sell, or modify your vehicle',
    keepScore,
    leaseScore,
    weight: 0.7,
    status: getStatus(keepScore, leaseScore),
    insight,
  };
}

/**
 * Find break-even year where cumulative costs cross
 */
function findBreakEvenYear(projections: CostProjection[]): number | null {
  let previousDiff = 0;
  
  for (let i = 1; i < projections.length; i++) {
    const currentDiff = projections[i].keepCumulative - projections[i].leaseCumulative;
    
    // Check if sign changed (crossed over)
    if (previousDiff !== 0 && Math.sign(currentDiff) !== Math.sign(previousDiff)) {
      return projections[i].year;
    }
    previousDiff = currentDiff;
  }
  
  return null;
}

/**
 * Main analysis function
 */
export function analyzeDecision(
  currentCarInputs: CurrentCarInputs,
  leaseCarInputs: LeaseCarInputs,
  analysisYears: number = 5
): AnalysisResult {
  // Calculate costs for both scenarios
  const keepCosts = calculateKeepCosts(currentCarInputs, analysisYears);
  const leaseCosts = calculateLeaseCosts(leaseCarInputs, currentCarInputs, analysisYears);
  
  // Generate projections
  const costProjections = generateCostProjections(
    keepCosts,
    leaseCosts,
    currentCarInputs,
    analysisYears
  );
  
  // Calculate average monthly costs for comparison
  const avgKeepMonthly = keepCosts.grandTotal / (analysisYears * 12);
  const avgLeaseMonthly = leaseCosts.grandTotal / (analysisYears * 12);
  
  // Calculate all factors
  const factors: DecisionFactors = {
    monthlyAffordability: calculateMonthlyAffordabilityFactor(avgKeepMonthly, avgLeaseMonthly),
    equityPosition: calculateEquityFactor(currentCarInputs.currentValue, currentCarInputs.loanBalance),
    reliabilityRisk: calculateReliabilityFactor(
      currentCarInputs.vehicleYear,
      currentCarInputs.currentMileage,
      currentCarInputs.annualRepairCost
    ),
    mileageCompatibility: calculateMileageFactor(
      currentCarInputs.annualMiles,
      leaseCarInputs.mileageAllowance
    ),
    totalCostAdvantage: calculateTotalCostFactor(keepCosts.grandTotal, leaseCosts.grandTotal),
    flexibilityValue: calculateFlexibilityFactor(currentCarInputs.monthsRemaining),
  };
  
  // Calculate weighted scores
  let keepWeightedScore = 0;
  let leaseWeightedScore = 0;
  let totalWeight = 0;
  
  for (const factor of Object.values(factors)) {
    keepWeightedScore += factor.keepScore * factor.weight;
    leaseWeightedScore += factor.leaseScore * factor.weight;
    totalWeight += factor.weight;
  }
  
  const keepScore = Math.round(keepWeightedScore / totalWeight);
  const leaseScore = Math.round(leaseWeightedScore / totalWeight);
  
  const recommendation: 'keep' | 'lease' = keepScore >= leaseScore ? 'keep' : 'lease';
  const confidence = Math.min(100, Math.abs(keepScore - leaseScore) + 50);
  
  // Find break-even and savings
  const breakEvenYear = findBreakEvenYear(costProjections);
  const fiveYearSavings = leaseCosts.grandTotal - keepCosts.grandTotal;
  
  // Determine primary reason
  const factorArray = Object.values(factors);
  const mostImpactful = factorArray.reduce((prev, curr) => {
    const prevImpact = Math.abs(prev.keepScore - prev.leaseScore) * prev.weight;
    const currImpact = Math.abs(curr.keepScore - curr.leaseScore) * curr.weight;
    return currImpact > prevImpact ? curr : prev;
  });
  
  return {
    recommendation,
    confidence,
    keepScore,
    leaseScore,
    costProjections,
    keepCosts,
    leaseCosts,
    factors,
    summary: {
      fiveYearSavings,
      breakEvenYear,
      primaryReason: mostImpactful.insight,
    },
  };
}

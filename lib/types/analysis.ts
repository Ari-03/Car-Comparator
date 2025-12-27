// Analysis and decision types

import type { CostProjection, KeepScenarioCosts, LeaseScenarioCosts } from './costs';

export interface DecisionFactor {
  id: string;
  name: string;
  description: string;
  keepScore: number; // 0-100
  leaseScore: number; // 0-100
  weight: number; // importance factor
  status: 'keep-favored' | 'lease-favored' | 'neutral';
  insight: string;
}

export interface DecisionFactors {
  monthlyAffordability: DecisionFactor;
  equityPosition: DecisionFactor;
  reliabilityRisk: DecisionFactor;
  mileageCompatibility: DecisionFactor;
  totalCostAdvantage: DecisionFactor;
  flexibilityValue: DecisionFactor;
}

export interface AnalysisResult {
  recommendation: 'keep' | 'lease';
  confidence: number; // 0-100
  keepScore: number; // 0-100
  leaseScore: number; // 0-100
  
  costProjections: CostProjection[];
  keepCosts: KeepScenarioCosts;
  leaseCosts: LeaseScenarioCosts;
  
  factors: DecisionFactors;
  
  summary: {
    fiveYearSavings: number; // positive = keep saves, negative = lease saves
    breakEvenYear: number | null;
    primaryReason: string;
  };
}

export interface ChartDataPoint {
  year: number;
  keep: number;
  lease: number;
  label?: string;
}

export interface MonthlyBreakdownData {
  category: string;
  keep: number;
  lease: number;
}

export interface DepreciationDataPoint {
  year: number;
  value: number;
  equity: number;
  loanBalance: number;
}

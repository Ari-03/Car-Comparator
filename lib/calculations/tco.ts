// Total Cost of Ownership calculations

import type {
  CurrentCarInputs,
  LeaseCarInputs,
  KeepScenarioCosts,
  LeaseScenarioCosts,
  AnnualCostBreakdown,
  CostProjection,
} from '@/lib/types';
import { calculateDepreciation, projectLoanBalance } from './depreciation';

const CURRENT_YEAR = new Date().getFullYear();

// EV maintenance is significantly cheaper (no oil changes, less brake wear, fewer parts)
const EV_MAINTENANCE_DISCOUNT = 0.5; // 50% of gas car maintenance

/**
 * Calculate annual fuel cost for gasoline vehicles
 */
export function calculateAnnualGasFuelCost(
  annualMiles: number,
  mpg: number,
  fuelPricePerGallon: number
): number {
  if (mpg <= 0) return 0;
  return Math.round((annualMiles / mpg) * fuelPricePerGallon);
}

/**
 * Calculate annual electricity cost for EVs (home charging)
 * @param annualMiles - Miles driven per year
 * @param kwhPer100Miles - Energy consumption in kWh per 100 miles
 * @param electricityPricePerKwh - Price per kWh
 */
export function calculateAnnualElectricityCost(
  annualMiles: number,
  kwhPer100Miles: number,
  electricityPricePerKwh: number
): number {
  if (kwhPer100Miles <= 0) return 0;
  // (annualMiles / 100) * kwhPer100Miles = total kWh per year
  const totalKwh = (annualMiles / 100) * kwhPer100Miles;
  return Math.round(totalKwh * electricityPricePerKwh);
}

/**
 * Calculate annual energy cost (handles both gas and electric)
 */
export function calculateAnnualEnergyCost(
  annualMiles: number,
  isElectric: boolean,
  combinedMpg: number,
  combinedKwhPer100Miles: number,
  fuelPricePerGallon: number,
  electricityPricePerKwh: number
): number {
  if (isElectric) {
    return calculateAnnualElectricityCost(annualMiles, combinedKwhPer100Miles, electricityPricePerKwh);
  }
  return calculateAnnualGasFuelCost(annualMiles, combinedMpg, fuelPricePerGallon);
}

/**
 * Calculate annual fuel cost - backwards compatible alias
 */
export function calculateAnnualFuelCost(
  annualMiles: number,
  mpg: number,
  fuelPrice: number
): number {
  return calculateAnnualGasFuelCost(annualMiles, mpg, fuelPrice);
}

/**
 * Calculate repair cost escalation (repairs increase as car ages)
 * Typically 10% increase per year for older vehicles
 */
export function escalateRepairCost(baseCost: number, yearsFromNow: number): number {
  const escalationRate = 0.10; // 10% per year
  return Math.round(baseCost * Math.pow(1 + escalationRate, yearsFromNow));
}

/**
 * Calculate keep scenario costs
 */
export function calculateKeepCosts(
  inputs: CurrentCarInputs,
  analysisYears: number
): KeepScenarioCosts {
  const vehicleAge = CURRENT_YEAR - inputs.vehicleYear;
  
  // Project depreciation
  const projectedValues = calculateDepreciation(
    inputs.currentValue,
    vehicleAge,
    analysisYears
  );
  
  // Project loan balance
  const projectedBalances = projectLoanBalance(
    inputs.loanBalance,
    inputs.monthlyPayment,
    analysisYears
  );
  
  // Calculate annual energy cost (gas or electric)
  const annualFuelCost = calculateAnnualEnergyCost(
    inputs.annualMiles,
    inputs.isElectric,
    inputs.combinedMpg,
    inputs.combinedKwhPer100Miles,
    inputs.fuelPricePerGallon,
    inputs.electricityPricePerKwh
  );
  
  // EVs have lower maintenance costs
  const maintenanceMultiplier = inputs.isElectric ? EV_MAINTENANCE_DISCOUNT : 1;
  
  let totalLoanPayments = 0;
  let totalRepairs = 0;
  let totalFuel = 0;
  let totalInsurance = 0;
  let totalDepreciation = 0;
  
  const annualBreakdown: AnnualCostBreakdown[] = [];
  
  for (let year = 1; year <= analysisYears; year++) {
    // Loan payment (only if balance remains)
    const loanPaymentThisYear = projectedBalances[year - 1] > 0 
      ? Math.min(inputs.monthlyPayment * 12, projectedBalances[year - 1])
      : 0;
    
    // Escalating repair costs (EVs have lower maintenance)
    const baseRepairCost = inputs.annualRepairCost * maintenanceMultiplier;
    const repairCostThisYear = escalateRepairCost(baseRepairCost, year - 1);
    
    // Add major repairs in year 3 (common timing for transmission, AC, etc.)
    // EVs have fewer major repair needs (no transmission, fewer mechanical parts)
    const majorRepairs = year === 3 ? Math.round(inputs.expectedMajorRepairs * maintenanceMultiplier) : 0;
    
    // Depreciation this year
    const depreciationThisYear = projectedValues[year - 1] - projectedValues[year];
    
    totalLoanPayments += loanPaymentThisYear;
    totalRepairs += repairCostThisYear + majorRepairs;
    totalFuel += annualFuelCost;
    totalInsurance += inputs.annualInsurance;
    totalDepreciation += depreciationThisYear;
    
    annualBreakdown.push({
      year,
      loanPayment: loanPaymentThisYear,
      leasePayment: 0,
      repairs: repairCostThisYear + majorRepairs,
      fuel: annualFuelCost,
      insurance: inputs.annualInsurance,
      depreciation: depreciationThisYear,
      total: loanPaymentThisYear + repairCostThisYear + majorRepairs + annualFuelCost + inputs.annualInsurance,
    });
  }
  
  const residualValue = projectedValues[analysisYears];
  const finalLoanBalance = projectedBalances[analysisYears];
  const equity = residualValue - finalLoanBalance;
  
  // Grand total = all costs - final equity (since you still own something valuable)
  const grandTotal = totalLoanPayments + totalRepairs + totalFuel + totalInsurance - equity;
  
  return {
    annualBreakdown,
    totalLoanPayments,
    totalRepairs,
    totalFuel,
    totalInsurance,
    totalDepreciation,
    residualValue,
    equity,
    grandTotal,
  };
}

/**
 * Calculate lease scenario costs
 */
export function calculateLeaseCosts(
  inputs: LeaseCarInputs,
  currentCarInputs: CurrentCarInputs,
  analysisYears: number
): LeaseScenarioCosts {
  // Calculate annual energy cost for new car (gas or electric)
  const annualFuelCost = calculateAnnualEnergyCost(
    currentCarInputs.annualMiles, // Assume same driving pattern
    inputs.isElectric,
    inputs.combinedMpg,
    inputs.combinedKwhPer100Miles,
    inputs.fuelPricePerGallon,
    inputs.electricityPricePerKwh
  );
  
  // Calculate how many lease terms fit in analysis period
  const leaseTermYears = inputs.leaseTerm / 12;
  
  let totalLeasePayments = 0;
  let totalDownPayments = 0;
  let totalFuel = 0;
  let totalInsurance = 0;
  let dispositionFees = 0;
  
  const annualBreakdown: AnnualCostBreakdown[] = [];
  
  for (let year = 1; year <= analysisYears; year++) {
    // Lease payment for the year
    const leasePaymentThisYear = inputs.monthlyPayment * 12;
    
    // Down payment at start of each lease term
    const isLeaseStart = year === 1 || ((year - 1) % leaseTermYears === 0);
    const downPaymentThisYear = isLeaseStart ? inputs.downPayment : 0;
    
    // Disposition fee at end of each lease term
    const isLeaseEnd = year % leaseTermYears === 0;
    const dispositionFeeThisYear = isLeaseEnd && year < analysisYears ? inputs.dispositionFee : 0;
    
    totalLeasePayments += leasePaymentThisYear;
    totalDownPayments += downPaymentThisYear;
    totalFuel += annualFuelCost;
    totalInsurance += inputs.annualInsurance;
    dispositionFees += dispositionFeeThisYear;
    
    annualBreakdown.push({
      year,
      loanPayment: 0,
      leasePayment: leasePaymentThisYear + downPaymentThisYear,
      repairs: 0, // Warranty covered
      fuel: annualFuelCost,
      insurance: inputs.annualInsurance,
      depreciation: 0, // Not your problem with lease
      total: leasePaymentThisYear + downPaymentThisYear + annualFuelCost + inputs.annualInsurance + dispositionFeeThisYear,
    });
  }
  
  // Calculate excess mileage penalty
  const totalMilesDriven = currentCarInputs.annualMiles * analysisYears;
  const totalMileageAllowance = inputs.mileageAllowance * analysisYears;
  const excessMiles = Math.max(0, totalMilesDriven - totalMileageAllowance);
  const excessMileagePenalty = excessMiles * inputs.excessMileageFee;
  
  // Final disposition fee (at end of last lease)
  const finalDispositionFee = inputs.dispositionFee;
  
  const grandTotal = 
    totalLeasePayments + 
    totalDownPayments + 
    totalFuel + 
    totalInsurance + 
    excessMileagePenalty + 
    dispositionFees +
    finalDispositionFee;
  
  return {
    annualBreakdown,
    totalLeasePayments,
    downPayment: totalDownPayments,
    totalFuel,
    totalInsurance,
    excessMileagePenalty,
    dispositionFee: dispositionFees + finalDispositionFee,
    grandTotal,
  };
}

/**
 * Generate cost projections for charting
 */
export function generateCostProjections(
  keepCosts: KeepScenarioCosts,
  leaseCosts: LeaseScenarioCosts,
  currentCarInputs: CurrentCarInputs,
  analysisYears: number
): CostProjection[] {
  const vehicleAge = CURRENT_YEAR - currentCarInputs.vehicleYear;
  const projectedValues = calculateDepreciation(
    currentCarInputs.currentValue,
    vehicleAge,
    analysisYears
  );
  const projectedBalances = projectLoanBalance(
    currentCarInputs.loanBalance,
    currentCarInputs.monthlyPayment,
    analysisYears
  );
  
  const projections: CostProjection[] = [];
  
  let keepCumulative = 0;
  let leaseCumulative = 0;
  
  // Calculate annual energy cost for Year 0 display (supports both gas and electric)
  const annualEnergyCost = calculateAnnualEnergyCost(
    currentCarInputs.annualMiles,
    currentCarInputs.isElectric,
    currentCarInputs.combinedMpg,
    currentCarInputs.combinedKwhPer100Miles,
    currentCarInputs.fuelPricePerGallon,
    currentCarInputs.electricityPricePerKwh
  );
  
  // EVs have lower maintenance costs
  const maintenanceMultiplier = currentCarInputs.isElectric ? EV_MAINTENANCE_DISCOUNT : 1;
  
  // Year 0 - starting point
  projections.push({
    year: 0,
    keepCumulative: 0,
    leaseCumulative: 0,
    keepMonthly: Math.round(
      (currentCarInputs.monthlyPayment) +
      ((currentCarInputs.annualRepairCost * maintenanceMultiplier) / 12) +
      (annualEnergyCost / 12) +
      (currentCarInputs.annualInsurance / 12)
    ),
    leaseMonthly: 0,
    carValue: currentCarInputs.currentValue,
    equity: currentCarInputs.currentValue - currentCarInputs.loanBalance,
  });
  
  for (let year = 1; year <= analysisYears; year++) {
    const keepAnnual = keepCosts.annualBreakdown[year - 1];
    const leaseAnnual = leaseCosts.annualBreakdown[year - 1];
    
    keepCumulative += keepAnnual.total;
    leaseCumulative += leaseAnnual.total;
    
    projections.push({
      year,
      keepCumulative: Math.round(keepCumulative),
      leaseCumulative: Math.round(leaseCumulative),
      keepMonthly: Math.round(keepAnnual.total / 12),
      leaseMonthly: Math.round(leaseAnnual.total / 12),
      carValue: projectedValues[year],
      equity: projectedValues[year] - projectedBalances[year],
    });
  }
  
  return projections;
}

// Cost calculation types

import type { FuelCategory } from './vehicle';

export interface CurrentCarInputs {
  // Vehicle info (from VIN decode or manual)
  vehicleYear: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleTrim?: string;
  
  // Financial
  currentValue: number;
  loanBalance: number;
  monthlyPayment: number;
  monthsRemaining: number;
  
  // Usage
  currentMileage: number;
  annualMiles: number;
  
  // Costs
  annualRepairCost: number;
  expectedMajorRepairs: number;
  annualInsurance: number;
  
  // Fuel/Energy
  isElectric: boolean;
  fuelCategory: FuelCategory;
  combinedMpg: number;              // For gas vehicles
  combinedKwhPer100Miles: number;   // For electric vehicles (kWh/100mi)
  fuelPricePerGallon: number;       // For gas vehicles
  electricityPricePerKwh: number;   // For electric vehicles
}

export interface LeaseCarInputs {
  // Vehicle info (from VIN decode or manual)
  vehicleYear: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleTrim?: string;
  
  // Lease terms
  monthlyPayment: number;
  leaseTerm: number; // months
  downPayment: number;
  mileageAllowance: number; // annual
  excessMileageFee: number; // per mile
  dispositionFee: number;
  
  // Costs
  annualInsurance: number;
  
  // Fuel/Energy
  isElectric: boolean;
  fuelCategory: FuelCategory;
  combinedMpg: number;              // For gas vehicles
  combinedKwhPer100Miles: number;   // For electric vehicles (kWh/100mi)
  fuelPricePerGallon: number;       // For gas vehicles
  electricityPricePerKwh: number;   // For electric vehicles
}

export interface UserInputs {
  zipCode: string;
  analysisYears: number;
  currentCar: CurrentCarInputs;
  leaseCar: LeaseCarInputs;
}

export interface AnnualCostBreakdown {
  year: number;
  loanPayment: number;
  leasePayment: number;
  repairs: number;
  fuel: number;
  insurance: number;
  depreciation: number;
  total: number;
}

export interface KeepScenarioCosts {
  annualBreakdown: AnnualCostBreakdown[];
  totalLoanPayments: number;
  totalRepairs: number;
  totalFuel: number;
  totalInsurance: number;
  totalDepreciation: number;
  residualValue: number;
  equity: number;
  grandTotal: number;
}

export interface LeaseScenarioCosts {
  annualBreakdown: AnnualCostBreakdown[];
  totalLeasePayments: number;
  downPayment: number;
  totalFuel: number;
  totalInsurance: number;
  excessMileagePenalty: number;
  dispositionFee: number;
  grandTotal: number;
}

export interface CostProjection {
  year: number;
  keepCumulative: number;
  leaseCumulative: number;
  keepMonthly: number;
  leaseMonthly: number;
  carValue: number;
  equity: number;
}

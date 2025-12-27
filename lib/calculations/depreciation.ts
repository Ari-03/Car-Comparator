// Depreciation calculation utilities

/**
 * Standard depreciation rates by vehicle age
 * Based on industry averages from iSeeCars and CarEdge data
 */
const DEPRECIATION_RATES: Record<number, number> = {
  1: 0.20,  // 20% first year
  2: 0.15,  // 15% second year
  3: 0.13,  // 13% third year
  4: 0.11,  // 11% fourth year
  5: 0.10,  // 10% fifth year and beyond
};

/**
 * Get depreciation rate for a specific year of ownership
 */
export function getDepreciationRate(yearOfOwnership: number): number {
  if (yearOfOwnership <= 0) return 0;
  if (yearOfOwnership >= 5) return DEPRECIATION_RATES[5];
  return DEPRECIATION_RATES[yearOfOwnership] || DEPRECIATION_RATES[5];
}

/**
 * Calculate vehicle value after depreciation
 * @param currentValue - Current market value
 * @param currentAge - Current age of vehicle in years
 * @param yearsToProject - Number of years to project forward
 * @returns Array of projected values for each year
 */
export function calculateDepreciation(
  currentValue: number,
  currentAge: number,
  yearsToProject: number
): number[] {
  const projectedValues: number[] = [currentValue];
  let value = currentValue;

  for (let year = 1; year <= yearsToProject; year++) {
    const vehicleAge = currentAge + year;
    const rate = getDepreciationRate(vehicleAge);
    value = value * (1 - rate);
    projectedValues.push(Math.round(value));
  }

  return projectedValues;
}

/**
 * Calculate total depreciation cost over a period
 * @param startValue - Starting value
 * @param endValue - Ending value
 * @returns Total depreciation
 */
export function calculateTotalDepreciation(startValue: number, endValue: number): number {
  return startValue - endValue;
}

/**
 * Calculate equity (value minus loan balance)
 * @param vehicleValue - Current vehicle value
 * @param loanBalance - Remaining loan balance
 * @returns Equity amount
 */
export function calculateEquity(vehicleValue: number, loanBalance: number): number {
  return vehicleValue - loanBalance;
}

/**
 * Project loan balance over time
 * @param currentBalance - Current loan balance
 * @param monthlyPayment - Monthly payment amount
 * @param yearsToProject - Years to project
 * @returns Array of balances at end of each year
 */
export function projectLoanBalance(
  currentBalance: number,
  monthlyPayment: number,
  yearsToProject: number
): number[] {
  const balances: number[] = [currentBalance];
  let balance = currentBalance;

  for (let year = 1; year <= yearsToProject; year++) {
    // Simple calculation - in reality interest would factor in
    balance = Math.max(0, balance - (monthlyPayment * 12));
    balances.push(Math.round(balance));
  }

  return balances;
}

/**
 * Calculate when loan will be paid off
 * @param balance - Current balance
 * @param monthlyPayment - Monthly payment
 * @returns Months until payoff
 */
export function calculateMonthsToPayoff(balance: number, monthlyPayment: number): number {
  if (monthlyPayment <= 0 || balance <= 0) return 0;
  return Math.ceil(balance / monthlyPayment);
}

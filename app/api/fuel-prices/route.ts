import { NextRequest, NextResponse } from 'next/server';
import { getRegionFromZip } from '@/lib/utils/zip-to-region';
import type { RegionalFuelPrices } from '@/lib/types';

// Fallback regional fuel prices (updated periodically)
// These are approximate averages by PADD region - in production you'd fetch from EIA API
// Electricity prices are residential averages per kWh by region (EIA data)
const REGIONAL_FUEL_PRICES: Record<string, Omit<RegionalFuelPrices, 'lastUpdated'>> = {
  '1A': { // New England - highest electricity prices
    region: 'New England',
    regular: 3.45,
    midgrade: 3.95,
    premium: 4.35,
    diesel: 4.15,
    electric: 0.25, // $/kWh - New England has high electricity rates
  },
  '1B': { // Central Atlantic
    region: 'Central Atlantic',
    regular: 3.35,
    midgrade: 3.85,
    premium: 4.25,
    diesel: 4.05,
    electric: 0.18, // $/kWh
  },
  '1C': { // Lower Atlantic
    region: 'Lower Atlantic',
    regular: 3.15,
    midgrade: 3.55,
    premium: 3.95,
    diesel: 3.75,
    electric: 0.14, // $/kWh
  },
  '2': { // Midwest
    region: 'Midwest',
    regular: 3.05,
    midgrade: 3.45,
    premium: 3.85,
    diesel: 3.65,
    electric: 0.14, // $/kWh - lower electricity costs
  },
  '3': { // Gulf Coast
    region: 'Gulf Coast',
    regular: 2.85,
    midgrade: 3.25,
    premium: 3.65,
    diesel: 3.45,
    electric: 0.13, // $/kWh - Texas has cheap electricity
  },
  '4': { // Rocky Mountain
    region: 'Rocky Mountain',
    regular: 3.25,
    midgrade: 3.65,
    premium: 4.05,
    diesel: 3.85,
    electric: 0.12, // $/kWh - cheap hydro power in some areas
  },
  '5': { // West Coast
    region: 'West Coast',
    regular: 4.55,
    midgrade: 4.85,
    premium: 5.15,
    diesel: 4.95,
    electric: 0.22, // $/kWh - California has high electricity rates
  },
};

// National average fallback
const NATIONAL_AVERAGE: Omit<RegionalFuelPrices, 'lastUpdated'> = {
  region: 'National Average',
  regular: 3.25,
  midgrade: 3.65,
  premium: 4.05,
  diesel: 3.85,
  electric: 0.16, // $/kWh - national average
};

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const zipCode = searchParams.get('zip');

  try {
    let fuelPrices: Omit<RegionalFuelPrices, 'lastUpdated'>;

    if (zipCode) {
      // Validate zip code format
      if (!/^\d{5}$/.test(zipCode)) {
        return NextResponse.json(
          { error: 'Invalid ZIP code format. Must be 5 digits.' },
          { status: 400 }
        );
      }

      const region = getRegionFromZip(zipCode);
      
      if (region && REGIONAL_FUEL_PRICES[region.padd]) {
        fuelPrices = REGIONAL_FUEL_PRICES[region.padd];
      } else {
        // Fall back to national average
        fuelPrices = NATIONAL_AVERAGE;
      }
    } else {
      // No zip code provided, return national average
      fuelPrices = NATIONAL_AVERAGE;
    }

    const response: RegionalFuelPrices = {
      ...fuelPrices,
      lastUpdated: new Date().toISOString().split('T')[0],
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Fuel prices error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch fuel prices.' },
      { status: 500 }
    );
  }
}

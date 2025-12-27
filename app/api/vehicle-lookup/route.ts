import { NextRequest, NextResponse } from 'next/server';
import type { EPAVehicle, DecodedVehicle, VehicleFuelEconomy, FuelCategory } from '@/lib/types';

const EPA_API_BASE = 'https://www.fueleconomy.gov/ws/rest/vehicle';

/**
 * Determine the fuel category based on EPA data
 */
function determineFuelCategory(vehicleData: EPAVehicle): FuelCategory {
  const fuelType = (vehicleData.fuelType1 || vehicleData.fuelType || '').toLowerCase();
  const atvType = (vehicleData.atvType || '').toLowerCase();
  
  // Check for electric vehicles
  if (fuelType === 'electricity' || atvType === 'ev' || atvType.includes('electric')) {
    return 'electric';
  }
  
  // Check for diesel
  if (fuelType.includes('diesel')) {
    return 'diesel';
  }
  
  // Default to gasoline
  return 'gasoline';
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const vehicleId = searchParams.get('id');
  const year = searchParams.get('year');
  const make = searchParams.get('make');
  const model = searchParams.get('model');

  try {
    let vehicleData: EPAVehicle | null = null;

    if (vehicleId) {
      // Direct lookup by EPA vehicle ID
      const response = await fetch(`${EPA_API_BASE}/${vehicleId}`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`EPA API error: ${response.status}`);
      }

      vehicleData = await response.json();
    } else if (year && make && model) {
      // Try to find vehicle by year/make/model - get options first
      const optionsUrl = `https://www.fueleconomy.gov/ws/rest/vehicle/menu/options?year=${year}&make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`;
      
      const optionsResponse = await fetch(optionsUrl, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!optionsResponse.ok) {
        return NextResponse.json(
          { error: 'Vehicle not found in EPA database' },
          { status: 404 }
        );
      }

      const optionsData = await optionsResponse.json();
      const options = Array.isArray(optionsData.menuItem) 
        ? optionsData.menuItem 
        : optionsData.menuItem 
          ? [optionsData.menuItem] 
          : [];

      if (options.length === 0) {
        return NextResponse.json(
          { error: 'No vehicle options found' },
          { status: 404 }
        );
      }

      // Get the first option's vehicle data (most common trim)
      const firstOptionId = options[0].value;
      const vehicleResponse = await fetch(`${EPA_API_BASE}/${firstOptionId}`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!vehicleResponse.ok) {
        throw new Error(`EPA API error: ${vehicleResponse.status}`);
      }

      vehicleData = await vehicleResponse.json();
    } else {
      return NextResponse.json(
        { error: 'Either vehicle ID or year/make/model is required' },
        { status: 400 }
      );
    }

    if (!vehicleData) {
      return NextResponse.json(
        { error: 'Vehicle not found' },
        { status: 404 }
      );
    }

    // Determine fuel category
    const fuelCategory = determineFuelCategory(vehicleData);
    const isElectric = fuelCategory === 'electric';

    // Transform EPA data to our format
    const fuelEconomy: VehicleFuelEconomy = {
      // Standard MPG (for gas) or MPGe (for electric)
      cityMpg: vehicleData.city08,
      highwayMpg: vehicleData.highway08,
      combinedMpg: vehicleData.comb08,
      fuelType: vehicleData.fuelType1 || vehicleData.fuelType,
      fuelCategory,
      annualFuelCost: vehicleData.fuelCost08,
      
      // Electric vehicle specific data
      isElectric,
      cityKwhPer100Miles: isElectric ? vehicleData.cityE : undefined,
      highwayKwhPer100Miles: isElectric ? vehicleData.highwayE : undefined,
      combinedKwhPer100Miles: isElectric ? vehicleData.combE : undefined,
      mpge: isElectric ? vehicleData.comb08 : undefined, // For EVs, comb08 is MPGe
      range: isElectric && vehicleData.rangeA ? parseInt(vehicleData.rangeA) : undefined,
    };

    const decodedVehicle: DecodedVehicle = {
      year: vehicleData.year,
      make: vehicleData.make,
      model: vehicleData.model,
      driveType: vehicleData.drive,
      engineCylinders: isElectric ? undefined : vehicleData.cylinders,
      engineDisplacement: isElectric ? undefined : vehicleData.displ,
      fuelType: vehicleData.fuelType1 || vehicleData.fuelType,
      transmission: vehicleData.trany,
      vehicleType: vehicleData.VClass,
      isElectric,
      fuelEconomy,
      epaVehicleId: vehicleData.id,
    };

    return NextResponse.json(decodedVehicle);
  } catch (error) {
    console.error('Vehicle lookup error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch vehicle data. Please try again.' },
      { status: 500 }
    );
  }
}

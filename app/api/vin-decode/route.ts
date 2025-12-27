import { NextRequest, NextResponse } from 'next/server';
import type { DecodedVehicle } from '@/lib/types';

const NHTSA_API_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const vin = searchParams.get('vin');
  const modelYear = searchParams.get('year');

  if (!vin) {
    return NextResponse.json(
      { error: 'VIN is required' },
      { status: 400 }
    );
  }

  // Validate VIN format (17 characters, alphanumeric except I, O, Q)
  const vinRegex = /^[A-HJ-NPR-Z0-9]{17}$/i;
  if (!vinRegex.test(vin)) {
    return NextResponse.json(
      { error: 'Invalid VIN format. Must be 17 characters.' },
      { status: 400 }
    );
  }

  try {
    const url = new URL(`${NHTSA_API_BASE}/DecodeVinValues/${vin}`);
    url.searchParams.set('format', 'json');
    if (modelYear) {
      url.searchParams.set('modelyear', modelYear);
    }

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      throw new Error(`NHTSA API error: ${response.status}`);
    }

    const data = await response.json();
    
    // NHTSA returns results in a flat format for DecodeVinValues
    const result = data.Results?.[0];
    
    if (!result) {
      return NextResponse.json(
        { error: 'No results found for this VIN' },
        { status: 404 }
      );
    }

    // Check for errors in decode
    const errorCode = result.ErrorCode;
    if (errorCode && errorCode !== '0') {
      const errorText = result.ErrorText || 'Unknown error decoding VIN';
      // Some error codes are warnings, not failures
      if (errorCode.includes('1') || errorCode.includes('6')) {
        // These are partial decode warnings, continue with available data
        console.warn('VIN decode warning:', errorText);
      }
    }

    const decodedVehicle: DecodedVehicle = {
      vin: vin.toUpperCase(),
      year: parseInt(result.ModelYear) || 0,
      make: result.Make || '',
      model: result.Model || '',
      trim: result.Trim || result.Series || undefined,
      bodyClass: result.BodyClass || undefined,
      driveType: result.DriveType || undefined,
      engineCylinders: result.EngineCylinders ? parseInt(result.EngineCylinders) : undefined,
      engineDisplacement: result.DisplacementL ? parseFloat(result.DisplacementL) : undefined,
      fuelType: result.FuelTypePrimary || undefined,
      transmission: result.TransmissionStyle || undefined,
      vehicleType: result.VehicleType || undefined,
    };

    // Validate we got minimum required data
    if (!decodedVehicle.year || !decodedVehicle.make || !decodedVehicle.model) {
      return NextResponse.json(
        { error: 'Could not decode vehicle information from this VIN' },
        { status: 400 }
      );
    }

    return NextResponse.json(decodedVehicle);
  } catch (error) {
    console.error('VIN decode error:', error);
    return NextResponse.json(
      { error: 'Failed to decode VIN. Please try again.' },
      { status: 500 }
    );
  }
}

// Vehicle data types

export type FuelCategory = 'gasoline' | 'electric' | 'diesel';

export interface VehicleInfo {
  vin?: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  bodyClass?: string;
  driveType?: string;
  engineCylinders?: number;
  engineDisplacement?: number;
  fuelType?: string;
  transmission?: string;
  vehicleType?: string;
  isElectric?: boolean;
}

export interface VehicleFuelEconomy {
  // For gasoline/diesel vehicles
  cityMpg: number;
  highwayMpg: number;
  combinedMpg: number;
  fuelType: string;
  fuelCategory: FuelCategory;
  annualFuelCost?: number;
  
  // For electric vehicles
  isElectric?: boolean;
  cityKwhPer100Miles?: number;    // kWh per 100 miles (city)
  highwayKwhPer100Miles?: number; // kWh per 100 miles (highway)
  combinedKwhPer100Miles?: number; // kWh per 100 miles (combined)
  mpge?: number;                   // Miles per gallon equivalent
  range?: number;                  // Electric range in miles
}

export interface DecodedVehicle extends VehicleInfo {
  fuelEconomy?: VehicleFuelEconomy;
  epaVehicleId?: number;
}

// NHTSA API response types
export interface NHTSADecodeResult {
  Variable: string;
  Value: string | null;
  ValueId: string | null;
  VariableId: number;
}

export interface NHTSADecodeResponse {
  Count: number;
  Message: string;
  SearchCriteria: string;
  Results: NHTSADecodeResult[];
}

// EPA FuelEconomy.gov API types
export interface EPAMenuItem {
  text: string;
  value: string;
}

export interface EPAMenuResponse {
  menuItem: EPAMenuItem[];
}

export interface EPAVehicle {
  id: number;
  year: number;
  make: string;
  model: string;
  trany: string;
  drive: string;
  cylinders: number;
  displ: number;
  fuelType: string;
  fuelType1: string;
  city08: number;
  highway08: number;
  comb08: number;
  fuelCost08: number;
  co2TailpipeGpm: number;
  VClass: string;
  youSaveSpend: number;
  
  // Electric vehicle fields
  atvType?: string;       // Alternative fuel type (e.g., "EV", "Hybrid")
  cityE?: number;         // City electricity consumption (kWh/100 miles)
  highwayE?: number;      // Highway electricity consumption (kWh/100 miles)
  combE?: number;         // Combined electricity consumption (kWh/100 miles)
  rangeA?: string;        // Electric range
  evMotor?: string;       // Electric motor description
}

// Fuel price types
export interface FuelPrices {
  regular: number;
  midgrade: number;
  premium: number;
  diesel: number;
  electric: number; // Price per kWh
}

export interface RegionalFuelPrices extends FuelPrices {
  region: string;
  lastUpdated: string;
}

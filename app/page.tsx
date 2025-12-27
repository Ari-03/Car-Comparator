'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { VinLookup } from '@/components/car-decision/vin-lookup';
import { VehicleSelector } from '@/components/car-decision/vehicle-selector';
import type { DecodedVehicle, CurrentCarInputs, LeaseCarInputs, AnalysisResult, RegionalFuelPrices } from '@/lib/types';
import { analyzeDecision } from '@/lib/calculations/decision';
import { HugeiconsIcon } from '@hugeicons/react';
import { 
  Car01Icon, 
  FuelStationIcon,
  Settings02Icon,
  ChartLineData03Icon,
  CheckmarkCircle02Icon,
  AlertCircleIcon,
  ArrowRight01Icon,
} from '@hugeicons/core-free-icons';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

const CURRENT_YEAR = new Date().getFullYear();

// Default values for form
const DEFAULT_CURRENT_CAR: CurrentCarInputs = {
  vehicleYear: 2019,
  vehicleMake: '',
  vehicleModel: '',
  vehicleTrim: '',
  currentValue: 18000,
  loanBalance: 5000,
  monthlyPayment: 350,
  monthsRemaining: 14,
  currentMileage: 65000,
  annualMiles: 12000,
  annualRepairCost: 1200,
  expectedMajorRepairs: 2000,
  annualInsurance: 1400,
  // Fuel/Energy fields
  isElectric: false,
  fuelCategory: 'gasoline',
  combinedMpg: 28,
  combinedKwhPer100Miles: 0,
  fuelPricePerGallon: 3.25,
  electricityPricePerKwh: 0.16,
};

const DEFAULT_LEASE_CAR: LeaseCarInputs = {
  vehicleYear: CURRENT_YEAR + 1,
  vehicleMake: '',
  vehicleModel: '',
  vehicleTrim: '',
  monthlyPayment: 400,
  leaseTerm: 36,
  downPayment: 2000,
  mileageAllowance: 12000,
  excessMileageFee: 0.25,
  dispositionFee: 395,
  annualInsurance: 1600,
  // Fuel/Energy fields
  isElectric: false,
  fuelCategory: 'gasoline',
  combinedMpg: 32,
  combinedKwhPer100Miles: 0,
  fuelPricePerGallon: 3.25,
  electricityPricePerKwh: 0.16,
};

export default function CarDecisionPage() {
  // Current car state
  const [currentCarVehicle, setCurrentCarVehicle] = React.useState<DecodedVehicle | null>(null);
  const [currentCarInputs, setCurrentCarInputs] = React.useState<CurrentCarInputs>(DEFAULT_CURRENT_CAR);
  const [currentCarInputMode, setCurrentCarInputMode] = React.useState<'vin' | 'manual'>('vin');

  // Lease car state
  const [leaseCarVehicle, setLeaseCarVehicle] = React.useState<DecodedVehicle | null>(null);
  const [leaseCarInputs, setLeaseCarInputs] = React.useState<LeaseCarInputs>(DEFAULT_LEASE_CAR);
  const [leaseCarInputMode, setLeaseCarInputMode] = React.useState<'vin' | 'manual'>('manual');

  // Analysis state
  const [analysisResult, setAnalysisResult] = React.useState<AnalysisResult | null>(null);
  const [zipCode, setZipCode] = React.useState('');
  const [fuelPrices, setFuelPrices] = React.useState<RegionalFuelPrices | null>(null);

  // Fetch fuel prices when zip code changes
  React.useEffect(() => {
    if (zipCode.length === 5) {
      fetch(`/api/fuel-prices?zip=${zipCode}`)
        .then(res => res.json())
        .then(data => {
          if (!data.error) {
            setFuelPrices(data);
            setCurrentCarInputs(prev => ({ 
              ...prev, 
              fuelPricePerGallon: data.regular,
              electricityPricePerKwh: data.electric,
            }));
            setLeaseCarInputs(prev => ({ 
              ...prev, 
              fuelPricePerGallon: data.regular,
              electricityPricePerKwh: data.electric,
            }));
          }
        })
        .catch(console.error);
    }
  }, [zipCode]);

  // Handle current car vehicle decode
  const handleCurrentCarDecoded = (vehicle: DecodedVehicle) => {
    setCurrentCarVehicle(vehicle);
    const isElectric = vehicle.isElectric || vehicle.fuelEconomy?.isElectric || false;
    const fuelCategory = vehicle.fuelEconomy?.fuelCategory || (isElectric ? 'electric' : 'gasoline');
    setCurrentCarInputs(prev => ({
      ...prev,
      vehicleYear: vehicle.year,
      vehicleMake: vehicle.make,
      vehicleModel: vehicle.model,
      vehicleTrim: vehicle.trim || '',
      isElectric,
      fuelCategory,
      combinedMpg: vehicle.fuelEconomy?.combinedMpg || prev.combinedMpg,
      combinedKwhPer100Miles: vehicle.fuelEconomy?.combinedKwhPer100Miles || prev.combinedKwhPer100Miles,
    }));
  };

  // Handle lease car vehicle decode
  const handleLeaseCarDecoded = (vehicle: DecodedVehicle) => {
    setLeaseCarVehicle(vehicle);
    const isElectric = vehicle.isElectric || vehicle.fuelEconomy?.isElectric || false;
    const fuelCategory = vehicle.fuelEconomy?.fuelCategory || (isElectric ? 'electric' : 'gasoline');
    setLeaseCarInputs(prev => ({
      ...prev,
      vehicleYear: vehicle.year,
      vehicleMake: vehicle.make,
      vehicleModel: vehicle.model,
      vehicleTrim: vehicle.trim || '',
      isElectric,
      fuelCategory,
      combinedMpg: vehicle.fuelEconomy?.combinedMpg || prev.combinedMpg,
      combinedKwhPer100Miles: vehicle.fuelEconomy?.combinedKwhPer100Miles || prev.combinedKwhPer100Miles,
    }));
  };

  // Update current car input
  const updateCurrentCarInput = (field: keyof CurrentCarInputs, value: string | number) => {
    setCurrentCarInputs(prev => ({ ...prev, [field]: value }));
  };

  // Update lease car input
  const updateLeaseCarInput = (field: keyof LeaseCarInputs, value: string | number) => {
    setLeaseCarInputs(prev => ({ ...prev, [field]: value }));
  };

  // Run analysis
  const runAnalysis = () => {
    const result = analyzeDecision(currentCarInputs, leaseCarInputs, 5);
    setAnalysisResult(result);
  };

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <HugeiconsIcon icon={Car01Icon} className="size-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Keep vs. Lease Decision Tool</h1>
              <p className="text-xs text-muted-foreground">
                Compare the true costs of keeping your car vs. leasing a new one
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Inputs */}
          <div className="lg:col-span-1 space-y-4">
            {/* Zip Code */}
            <Card size="sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <HugeiconsIcon icon={FuelStationIcon} className="size-4 text-primary" />
                  Your Location
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input
                    id="zipCode"
                    placeholder="Enter ZIP code"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                    maxLength={5}
                  />
                  {fuelPrices && (
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p>{fuelPrices.region}</p>
                      <p>Regular: {formatCurrency(fuelPrices.regular)}/gal | Electricity: ${fuelPrices.electric.toFixed(2)}/kWh</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Current Car */}
            <Card size="sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <HugeiconsIcon icon={Car01Icon} className="size-4 text-primary" />
                  Your Current Car
                </CardTitle>
                <CardDescription>Enter details about the car you currently own</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Input mode toggle */}
                <div className="flex gap-2">
                  <Button
                    variant={currentCarInputMode === 'vin' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCurrentCarInputMode('vin')}
                  >
                    VIN Lookup
                  </Button>
                  <Button
                    variant={currentCarInputMode === 'manual' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCurrentCarInputMode('manual')}
                  >
                    Select Vehicle
                  </Button>
                </div>

                {currentCarInputMode === 'vin' ? (
                  <VinLookup onVehicleDecoded={handleCurrentCarDecoded} />
                ) : (
                  <VehicleSelector onVehicleSelected={handleCurrentCarDecoded} />
                )}

                {currentCarVehicle && (
                  <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                    <p className="font-medium text-sm">
                      {currentCarVehicle.year} {currentCarVehicle.make} {currentCarVehicle.model}
                    </p>
                    {currentCarVehicle.trim && (
                      <p className="text-xs text-muted-foreground">{currentCarVehicle.trim}</p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {currentCarInputs.isElectric && (
                        <Badge variant="default" className="bg-green-600">Electric</Badge>
                      )}
                      {currentCarVehicle.fuelEconomy && (
                        currentCarInputs.isElectric ? (
                          <>
                            {currentCarVehicle.fuelEconomy.combinedKwhPer100Miles && (
                              <Badge variant="secondary">
                                {currentCarVehicle.fuelEconomy.combinedKwhPer100Miles} kWh/100mi
                              </Badge>
                            )}
                            {currentCarVehicle.fuelEconomy.range && (
                              <Badge variant="outline">
                                {currentCarVehicle.fuelEconomy.range} mi range
                              </Badge>
                            )}
                          </>
                        ) : (
                          <Badge variant="secondary">
                            {currentCarVehicle.fuelEconomy.combinedMpg} MPG combined
                          </Badge>
                        )
                      )}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Financial Inputs */}
                <div className="space-y-3">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Financial Details
                  </Label>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="currentValue" className="text-xs">Current Value ($)</Label>
                      <Input
                        id="currentValue"
                        type="number"
                        value={currentCarInputs.currentValue}
                        onChange={(e) => updateCurrentCarInput('currentValue', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="loanBalance" className="text-xs">Loan Balance ($)</Label>
                      <Input
                        id="loanBalance"
                        type="number"
                        value={currentCarInputs.loanBalance}
                        onChange={(e) => updateCurrentCarInput('loanBalance', parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="monthlyPayment" className="text-xs">Monthly Payment ($)</Label>
                      <Input
                        id="monthlyPayment"
                        type="number"
                        value={currentCarInputs.monthlyPayment}
                        onChange={(e) => updateCurrentCarInput('monthlyPayment', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="annualInsuranceCurrent" className="text-xs">Annual Insurance ($)</Label>
                      <Input
                        id="annualInsuranceCurrent"
                        type="number"
                        value={currentCarInputs.annualInsurance}
                        onChange={(e) => updateCurrentCarInput('annualInsurance', parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Usage Inputs */}
                <div className="space-y-3">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Usage & Costs
                  </Label>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="currentMileage" className="text-xs">Current Mileage</Label>
                      <Input
                        id="currentMileage"
                        type="number"
                        value={currentCarInputs.currentMileage}
                        onChange={(e) => updateCurrentCarInput('currentMileage', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="annualMiles" className="text-xs">Annual Miles</Label>
                      <Input
                        id="annualMiles"
                        type="number"
                        value={currentCarInputs.annualMiles}
                        onChange={(e) => updateCurrentCarInput('annualMiles', parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="annualRepairCost" className="text-xs">Annual Repairs ($)</Label>
                      <Input
                        id="annualRepairCost"
                        type="number"
                        value={currentCarInputs.annualRepairCost}
                        onChange={(e) => updateCurrentCarInput('annualRepairCost', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="expectedMajorRepairs" className="text-xs">Expected Major Repairs ($)</Label>
                      <Input
                        id="expectedMajorRepairs"
                        type="number"
                        value={currentCarInputs.expectedMajorRepairs}
                        onChange={(e) => updateCurrentCarInput('expectedMajorRepairs', parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>

                  {currentCarInputs.isElectric ? (
                    <div className="space-y-1">
                      <Label htmlFor="combinedKwhCurrent" className="text-xs">kWh per 100 miles</Label>
                      <Input
                        id="combinedKwhCurrent"
                        type="number"
                        value={currentCarInputs.combinedKwhPer100Miles}
                        onChange={(e) => updateCurrentCarInput('combinedKwhPer100Miles', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Label htmlFor="combinedMpgCurrent" className="text-xs">Combined MPG</Label>
                      <Input
                        id="combinedMpgCurrent"
                        type="number"
                        value={currentCarInputs.combinedMpg}
                        onChange={(e) => updateCurrentCarInput('combinedMpg', parseInt(e.target.value) || 0)}
                      />
                    </div>
                  )}
                  {currentCarInputs.isElectric && (
                    <div className="space-y-1">
                      <Label htmlFor="electricityPriceCurrent" className="text-xs">Electricity ($/kWh)</Label>
                      <Input
                        id="electricityPriceCurrent"
                        type="number"
                        step="0.01"
                        value={currentCarInputs.electricityPricePerKwh}
                        onChange={(e) => updateCurrentCarInput('electricityPricePerKwh', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Lease Car */}
            <Card size="sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <HugeiconsIcon icon={Settings02Icon} className="size-4 text-primary" />
                  New Car (Lease)
                </CardTitle>
                <CardDescription>Enter details about the car you're considering leasing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Input mode toggle */}
                <div className="flex gap-2">
                  <Button
                    variant={leaseCarInputMode === 'vin' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLeaseCarInputMode('vin')}
                  >
                    VIN Lookup
                  </Button>
                  <Button
                    variant={leaseCarInputMode === 'manual' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLeaseCarInputMode('manual')}
                  >
                    Select Vehicle
                  </Button>
                </div>

                {leaseCarInputMode === 'vin' ? (
                  <VinLookup onVehicleDecoded={handleLeaseCarDecoded} />
                ) : (
                  <VehicleSelector onVehicleSelected={handleLeaseCarDecoded} />
                )}

                {leaseCarVehicle && (
                  <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                    <p className="font-medium text-sm">
                      {leaseCarVehicle.year} {leaseCarVehicle.make} {leaseCarVehicle.model}
                    </p>
                    {leaseCarVehicle.trim && (
                      <p className="text-xs text-muted-foreground">{leaseCarVehicle.trim}</p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {leaseCarInputs.isElectric && (
                        <Badge variant="default" className="bg-green-600">Electric</Badge>
                      )}
                      {leaseCarVehicle.fuelEconomy && (
                        leaseCarInputs.isElectric ? (
                          <>
                            {leaseCarVehicle.fuelEconomy.combinedKwhPer100Miles && (
                              <Badge variant="secondary">
                                {leaseCarVehicle.fuelEconomy.combinedKwhPer100Miles} kWh/100mi
                              </Badge>
                            )}
                            {leaseCarVehicle.fuelEconomy.range && (
                              <Badge variant="outline">
                                {leaseCarVehicle.fuelEconomy.range} mi range
                              </Badge>
                            )}
                          </>
                        ) : (
                          <Badge variant="secondary">
                            {leaseCarVehicle.fuelEconomy.combinedMpg} MPG combined
                          </Badge>
                        )
                      )}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Lease Terms */}
                <div className="space-y-3">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Lease Terms
                  </Label>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="leaseMonthlyPayment" className="text-xs">Monthly Payment ($)</Label>
                      <Input
                        id="leaseMonthlyPayment"
                        type="number"
                        value={leaseCarInputs.monthlyPayment}
                        onChange={(e) => updateLeaseCarInput('monthlyPayment', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="leaseTerm" className="text-xs">Lease Term (months)</Label>
                      <Input
                        id="leaseTerm"
                        type="number"
                        value={leaseCarInputs.leaseTerm}
                        onChange={(e) => updateLeaseCarInput('leaseTerm', parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="downPayment" className="text-xs">Down Payment ($)</Label>
                      <Input
                        id="downPayment"
                        type="number"
                        value={leaseCarInputs.downPayment}
                        onChange={(e) => updateLeaseCarInput('downPayment', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="annualInsuranceLease" className="text-xs">Annual Insurance ($)</Label>
                      <Input
                        id="annualInsuranceLease"
                        type="number"
                        value={leaseCarInputs.annualInsurance}
                        onChange={(e) => updateLeaseCarInput('annualInsurance', parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="mileageAllowance" className="text-xs">Annual Miles Allowed</Label>
                      <Input
                        id="mileageAllowance"
                        type="number"
                        value={leaseCarInputs.mileageAllowance}
                        onChange={(e) => updateLeaseCarInput('mileageAllowance', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    {leaseCarInputs.isElectric ? (
                      <div className="space-y-1">
                        <Label htmlFor="combinedKwhLease" className="text-xs">kWh per 100 miles</Label>
                        <Input
                          id="combinedKwhLease"
                          type="number"
                          value={leaseCarInputs.combinedKwhPer100Miles}
                          onChange={(e) => updateLeaseCarInput('combinedKwhPer100Miles', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Label htmlFor="combinedMpgLease" className="text-xs">Combined MPG</Label>
                        <Input
                          id="combinedMpgLease"
                          type="number"
                          value={leaseCarInputs.combinedMpg}
                          onChange={(e) => updateLeaseCarInput('combinedMpg', parseInt(e.target.value) || 0)}
                        />
                      </div>
                    )}
                  </div>
                  {leaseCarInputs.isElectric && (
                    <div className="space-y-1">
                      <Label htmlFor="electricityPriceLease" className="text-xs">Electricity ($/kWh)</Label>
                      <Input
                        id="electricityPriceLease"
                        type="number"
                        step="0.01"
                        value={leaseCarInputs.electricityPricePerKwh}
                        onChange={(e) => updateLeaseCarInput('electricityPricePerKwh', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Analyze Button */}
            <Button onClick={runAnalysis} className="w-full" size="lg">
              <HugeiconsIcon icon={ChartLineData03Icon} className="size-4" />
              Analyze Decision
              <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
            </Button>
          </div>

          {/* Right Column - Results */}
          <div className="lg:col-span-2 space-y-4">
            {!analysisResult ? (
              <Card className="h-full flex items-center justify-center min-h-[400px]">
                <CardContent className="text-center py-12">
                  <div className="size-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                    <HugeiconsIcon icon={ChartLineData03Icon} className="size-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold mb-2">Enter your details to see results</h3>
                  <p className="text-sm text-muted-foreground max-w-md">
                    Fill in information about your current car and the lease you're considering, 
                    then click "Analyze Decision" to see a detailed comparison.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Recommendation Card */}
                <Card className={`border-2 ${analysisResult.recommendation === 'keep' ? 'border-primary bg-primary/5' : 'border-blue-500 bg-blue-500/5'}`}>
                  <CardContent className="py-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Recommendation</p>
                        <h2 className="text-2xl font-bold">
                          {analysisResult.recommendation === 'keep' ? 'Keep Your Current Car' : 'Consider Leasing'}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-2 max-w-md">
                          {analysisResult.summary.primaryReason}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground mb-1">Confidence</p>
                        <p className="text-4xl font-bold">{analysisResult.confidence}%</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Score Comparison */}
                <div className="grid grid-cols-2 gap-4">
                  <Card size="sm">
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Keep Score</span>
                        <span className="text-2xl font-bold text-primary">{analysisResult.keepScore}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-500"
                          style={{ width: `${analysisResult.keepScore}%` }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                  <Card size="sm">
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Lease Score</span>
                        <span className="text-2xl font-bold text-blue-500">{analysisResult.leaseScore}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 rounded-full transition-all duration-500"
                          style={{ width: `${analysisResult.leaseScore}%` }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Cost Summary */}
                <div className="grid grid-cols-3 gap-4">
                  <Card size="sm">
                    <CardContent className="py-4 text-center">
                      <p className="text-xs text-muted-foreground mb-1">5-Year Keep Cost</p>
                      <p className="text-xl font-bold">{formatCurrency(analysisResult.keepCosts.grandTotal)}</p>
                    </CardContent>
                  </Card>
                  <Card size="sm">
                    <CardContent className="py-4 text-center">
                      <p className="text-xs text-muted-foreground mb-1">5-Year Lease Cost</p>
                      <p className="text-xl font-bold">{formatCurrency(analysisResult.leaseCosts.grandTotal)}</p>
                    </CardContent>
                  </Card>
                  <Card size="sm">
                    <CardContent className="py-4 text-center">
                      <p className="text-xs text-muted-foreground mb-1">
                        {analysisResult.summary.fiveYearSavings > 0 ? 'You Save by Keeping' : 'You Save by Leasing'}
                      </p>
                      <p className={`text-xl font-bold ${analysisResult.summary.fiveYearSavings > 0 ? 'text-primary' : 'text-blue-500'}`}>
                        {formatCurrency(Math.abs(analysisResult.summary.fiveYearSavings))}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Cumulative Cost Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Cumulative Cost Over Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={analysisResult.costProjections}>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis 
                            dataKey="year" 
                            label={{ value: 'Years', position: 'bottom', offset: -5 }}
                            className="text-xs"
                          />
                          <YAxis 
                            tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`}
                            className="text-xs"
                          />
                          <Tooltip 
                            formatter={(value) => [formatCurrency(value as number), '']}
                            labelFormatter={(label) => `Year ${label}`}
                          />
                          <Legend />
                          <Line 
                            type="monotone" 
                            dataKey="keepCumulative" 
                            name="Keep Current Car" 
                            stroke="hsl(var(--primary))"
                            strokeWidth={2}
                            dot={{ fill: 'hsl(var(--primary))' }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="leaseCumulative" 
                            name="Lease New Car" 
                            stroke="#3b82f6"
                            strokeWidth={2}
                            dot={{ fill: '#3b82f6' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Decision Factors */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Decision Factors</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {Object.values(analysisResult.factors).map((factor) => (
                      <div key={factor.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          {factor.status === 'keep-favored' ? (
                            <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-5 text-primary" />
                          ) : factor.status === 'lease-favored' ? (
                            <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-5 text-blue-500" />
                          ) : (
                            <HugeiconsIcon icon={AlertCircleIcon} className="size-5 text-muted-foreground" />
                          )}
                          <div>
                            <p className="font-medium text-sm">{factor.name}</p>
                            <p className="text-xs text-muted-foreground">{factor.insight}</p>
                          </div>
                        </div>
                        <div className="flex gap-4 text-xs">
                          <span className="text-primary">Keep: {factor.keepScore}</span>
                          <span className="text-blue-500">Lease: {factor.leaseScore}</span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Monthly Breakdown Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Average Monthly Cost Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          layout="vertical"
                          data={[
                            { 
                              name: 'Loan/Lease Payment', 
                              keep: Math.round(analysisResult.keepCosts.totalLoanPayments / 60), 
                              lease: Math.round(analysisResult.leaseCosts.totalLeasePayments / 60) 
                            },
                            { 
                              name: 'Repairs', 
                              keep: Math.round(analysisResult.keepCosts.totalRepairs / 60), 
                              lease: 0 
                            },
                            { 
                              name: 'Fuel', 
                              keep: Math.round(analysisResult.keepCosts.totalFuel / 60), 
                              lease: Math.round(analysisResult.leaseCosts.totalFuel / 60) 
                            },
                            { 
                              name: 'Insurance', 
                              keep: Math.round(analysisResult.keepCosts.totalInsurance / 60), 
                              lease: Math.round(analysisResult.leaseCosts.totalInsurance / 60) 
                            },
                          ]}
                        >
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis type="number" tickFormatter={(v) => `$${v}`} className="text-xs" />
                          <YAxis type="category" dataKey="name" width={120} className="text-xs" />
                          <Tooltip formatter={(value) => [formatCurrency(value as number), '']} />
                          <Legend />
                          <Bar dataKey="keep" name="Keep" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                          <Bar dataKey="lease" name="Lease" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-card mt-8">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center text-xs text-muted-foreground">
            <p className="mb-2">Data Sources: NHTSA Vehicle API, EPA FuelEconomy.gov, EIA Fuel Prices</p>
            <p>This tool provides estimates for informational purposes only. Actual costs may vary.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

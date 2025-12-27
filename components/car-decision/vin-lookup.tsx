'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { DecodedVehicle } from '@/lib/types';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon, Loading03Icon, AlertCircleIcon } from '@hugeicons/core-free-icons';

interface VinLookupProps {
  onVehicleDecoded: (vehicle: DecodedVehicle) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
}

export function VinLookup({ onVehicleDecoded, onError, disabled }: VinLookupProps) {
  const [vin, setVin] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleVinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '');
    setVin(value.slice(0, 17));
    setError(null);
  };

  const handleDecode = async () => {
    if (vin.length !== 17) {
      setError('VIN must be exactly 17 characters');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/vin-decode?vin=${vin}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to decode VIN');
      }

      onVehicleDecoded(data);
      
      // Try to get fuel economy data
      if (data.year && data.make && data.model) {
        try {
          const fuelResponse = await fetch(
            `/api/vehicle-lookup?year=${data.year}&make=${encodeURIComponent(data.make)}&model=${encodeURIComponent(data.model)}`
          );
          if (fuelResponse.ok) {
            const fuelData = await fuelResponse.json();
            if (fuelData.fuelEconomy) {
              onVehicleDecoded({ ...data, fuelEconomy: fuelData.fuelEconomy });
            }
          }
        } catch {
          // Fuel economy lookup failed, continue without it
          console.warn('Could not fetch fuel economy data');
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to decode VIN';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && vin.length === 17 && !isLoading) {
      handleDecode();
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="vin">Vehicle Identification Number (VIN)</Label>
      <div className="flex gap-2">
        <Input
          id="vin"
          type="text"
          placeholder="Enter 17-character VIN"
          value={vin}
          onChange={handleVinChange}
          onKeyDown={handleKeyDown}
          disabled={disabled || isLoading}
          className="font-mono flex-1"
          maxLength={17}
        />
        <Button
          onClick={handleDecode}
          disabled={disabled || isLoading || vin.length !== 17}
          variant="default"
        >
          {isLoading ? (
            <HugeiconsIcon icon={Loading03Icon} className="animate-spin" />
          ) : (
            <HugeiconsIcon icon={Search01Icon} />
          )}
          <span className="ml-1">Decode</span>
        </Button>
      </div>
      
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{vin.length}/17 characters</span>
        {vin.length > 0 && vin.length < 17 && (
          <span>{17 - vin.length} more needed</span>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive">
          <HugeiconsIcon icon={AlertCircleIcon} className="size-4" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

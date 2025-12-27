'use client';

import * as React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import type { DecodedVehicle, EPAMenuItem } from '@/lib/types';
import { HugeiconsIcon } from '@hugeicons/react';
import { Loading03Icon } from '@hugeicons/core-free-icons';

interface VehicleSelectorProps {
  onVehicleSelected: (vehicle: DecodedVehicle) => void;
  disabled?: boolean;
}

export function VehicleSelector({ onVehicleSelected, disabled }: VehicleSelectorProps) {
  const [years, setYears] = React.useState<EPAMenuItem[]>([]);
  const [makes, setMakes] = React.useState<EPAMenuItem[]>([]);
  const [models, setModels] = React.useState<EPAMenuItem[]>([]);
  const [options, setOptions] = React.useState<EPAMenuItem[]>([]);

  const [selectedYear, setSelectedYear] = React.useState<string>('');
  const [selectedMake, setSelectedMake] = React.useState<string>('');
  const [selectedModel, setSelectedModel] = React.useState<string>('');
  const [selectedOption, setSelectedOption] = React.useState<string>('');

  const [loadingYears, setLoadingYears] = React.useState(false);
  const [loadingMakes, setLoadingMakes] = React.useState(false);
  const [loadingModels, setLoadingModels] = React.useState(false);
  const [loadingOptions, setLoadingOptions] = React.useState(false);
  const [loadingVehicle, setLoadingVehicle] = React.useState(false);

  // Fetch years on mount
  React.useEffect(() => {
    const fetchYears = async () => {
      setLoadingYears(true);
      try {
        const response = await fetch('/api/vehicle-menus?type=year');
        const data = await response.json();
        if (data.items) {
          // Sort years descending (newest first)
          const sortedYears = data.items.sort((a: EPAMenuItem, b: EPAMenuItem) => 
            parseInt(b.value) - parseInt(a.value)
          );
          setYears(sortedYears);
        }
      } catch (error) {
        console.error('Failed to fetch years:', error);
      } finally {
        setLoadingYears(false);
      }
    };
    fetchYears();
  }, []);

  // Fetch makes when year changes
  React.useEffect(() => {
    if (!selectedYear) {
      setMakes([]);
      return;
    }

    const fetchMakes = async () => {
      setLoadingMakes(true);
      setSelectedMake('');
      setSelectedModel('');
      setSelectedOption('');
      setMakes([]);
      setModels([]);
      setOptions([]);

      try {
        const response = await fetch(`/api/vehicle-menus?type=make&year=${selectedYear}`);
        const data = await response.json();
        if (data.items) {
          // Sort makes alphabetically
          const sortedMakes = data.items.sort((a: EPAMenuItem, b: EPAMenuItem) =>
            a.text.localeCompare(b.text)
          );
          setMakes(sortedMakes);
        }
      } catch (error) {
        console.error('Failed to fetch makes:', error);
      } finally {
        setLoadingMakes(false);
      }
    };
    fetchMakes();
  }, [selectedYear]);

  // Fetch models when make changes
  React.useEffect(() => {
    if (!selectedYear || !selectedMake) {
      setModels([]);
      return;
    }

    const fetchModels = async () => {
      setLoadingModels(true);
      setSelectedModel('');
      setSelectedOption('');
      setModels([]);
      setOptions([]);

      try {
        const response = await fetch(
          `/api/vehicle-menus?type=model&year=${selectedYear}&make=${encodeURIComponent(selectedMake)}`
        );
        const data = await response.json();
        if (data.items) {
          // Sort models alphabetically
          const sortedModels = data.items.sort((a: EPAMenuItem, b: EPAMenuItem) =>
            a.text.localeCompare(b.text)
          );
          setModels(sortedModels);
        }
      } catch (error) {
        console.error('Failed to fetch models:', error);
      } finally {
        setLoadingModels(false);
      }
    };
    fetchModels();
  }, [selectedYear, selectedMake]);

  // Fetch options when model changes
  React.useEffect(() => {
    if (!selectedYear || !selectedMake || !selectedModel) {
      setOptions([]);
      return;
    }

    const fetchOptions = async () => {
      setLoadingOptions(true);
      setSelectedOption('');
      setOptions([]);

      try {
        const response = await fetch(
          `/api/vehicle-menus?type=options&year=${selectedYear}&make=${encodeURIComponent(selectedMake)}&model=${encodeURIComponent(selectedModel)}`
        );
        const data = await response.json();
        if (data.items) {
          setOptions(data.items);
          // If there's only one option, auto-select it
          if (data.items.length === 1) {
            setSelectedOption(data.items[0].value);
          }
        }
      } catch (error) {
        console.error('Failed to fetch options:', error);
      } finally {
        setLoadingOptions(false);
      }
    };
    fetchOptions();
  }, [selectedYear, selectedMake, selectedModel]);

  // Store the callback in a ref to avoid re-triggering the effect
  const onVehicleSelectedRef = React.useRef(onVehicleSelected);
  React.useEffect(() => {
    onVehicleSelectedRef.current = onVehicleSelected;
  }, [onVehicleSelected]);

  // Track if we've already fetched for this option
  const lastFetchedOption = React.useRef<string>('');

  // Fetch full vehicle data when option is selected
  React.useEffect(() => {
    if (!selectedOption) return;
    
    // Prevent duplicate fetches for the same option
    if (lastFetchedOption.current === selectedOption) return;
    lastFetchedOption.current = selectedOption;

    const fetchVehicle = async () => {
      setLoadingVehicle(true);
      try {
        const response = await fetch(`/api/vehicle-lookup?id=${selectedOption}`);
        const data = await response.json();
        if (data && !data.error) {
          onVehicleSelectedRef.current(data);
        }
      } catch (error) {
        console.error('Failed to fetch vehicle:', error);
      } finally {
        setLoadingVehicle(false);
      }
    };
    fetchVehicle();
  }, [selectedOption]);

  const isLoading = loadingYears || loadingMakes || loadingModels || loadingOptions || loadingVehicle;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {/* Year Select */}
        <div className="space-y-1">
          <Label>Year</Label>
          <Select
            value={selectedYear}
            onValueChange={setSelectedYear}
            disabled={disabled || loadingYears}
          >
            <SelectTrigger className="w-full">
              {loadingYears ? (
                <HugeiconsIcon icon={Loading03Icon} className="animate-spin size-3" />
              ) : (
                <SelectValue placeholder="Select year" />
              )}
            </SelectTrigger>
            <SelectContent>
              {years.map((year) => (
                <SelectItem key={year.value} value={year.value}>
                  {year.text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Make Select */}
        <div className="space-y-1">
          <Label>Make</Label>
          <Select
            value={selectedMake}
            onValueChange={setSelectedMake}
            disabled={disabled || !selectedYear || loadingMakes}
          >
            <SelectTrigger className="w-full">
              {loadingMakes ? (
                <HugeiconsIcon icon={Loading03Icon} className="animate-spin size-3" />
              ) : (
                <SelectValue placeholder="Select make" />
              )}
            </SelectTrigger>
            <SelectContent>
              {makes.map((make) => (
                <SelectItem key={make.value} value={make.value}>
                  {make.text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Model Select */}
        <div className="space-y-1">
          <Label>Model</Label>
          <Select
            value={selectedModel}
            onValueChange={setSelectedModel}
            disabled={disabled || !selectedMake || loadingModels}
          >
            <SelectTrigger className="w-full">
              {loadingModels ? (
                <HugeiconsIcon icon={Loading03Icon} className="animate-spin size-3" />
              ) : (
                <SelectValue placeholder="Select model" />
              )}
            </SelectTrigger>
            <SelectContent>
              {models.map((model) => (
                <SelectItem key={model.value} value={model.value}>
                  {model.text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Options Select */}
        <div className="space-y-1">
          <Label>Trim/Options</Label>
          <Select
            value={selectedOption}
            onValueChange={setSelectedOption}
            disabled={disabled || !selectedModel || loadingOptions}
          >
            <SelectTrigger className="w-full">
              {loadingOptions || loadingVehicle ? (
                <HugeiconsIcon icon={Loading03Icon} className="animate-spin size-3" />
              ) : (
                <SelectValue placeholder="Select trim" />
              )}
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading && (
        <div className="text-xs text-muted-foreground flex items-center gap-1">
          <HugeiconsIcon icon={Loading03Icon} className="animate-spin size-3" />
          Loading vehicle data...
        </div>
      )}
    </div>
  );
}

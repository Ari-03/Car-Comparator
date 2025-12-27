import { NextRequest, NextResponse } from 'next/server';
import type { EPAMenuItem } from '@/lib/types';

const EPA_API_BASE = 'https://www.fueleconomy.gov/ws/rest/vehicle/menu';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const menuType = searchParams.get('type'); // 'year', 'make', 'model', 'options'
  const year = searchParams.get('year');
  const make = searchParams.get('make');
  const model = searchParams.get('model');

  if (!menuType) {
    return NextResponse.json(
      { error: 'Menu type is required (year, make, model, or options)' },
      { status: 400 }
    );
  }

  try {
    let url: string;

    switch (menuType) {
      case 'year':
        url = `${EPA_API_BASE}/year`;
        break;
      case 'make':
        if (!year) {
          return NextResponse.json(
            { error: 'Year is required for make menu' },
            { status: 400 }
          );
        }
        url = `${EPA_API_BASE}/make?year=${year}`;
        break;
      case 'model':
        if (!year || !make) {
          return NextResponse.json(
            { error: 'Year and make are required for model menu' },
            { status: 400 }
          );
        }
        url = `${EPA_API_BASE}/model?year=${year}&make=${encodeURIComponent(make)}`;
        break;
      case 'options':
        if (!year || !make || !model) {
          return NextResponse.json(
            { error: 'Year, make, and model are required for options menu' },
            { status: 400 }
          );
        }
        url = `${EPA_API_BASE}/options?year=${year}&make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`;
        break;
      default:
        return NextResponse.json(
          { error: 'Invalid menu type' },
          { status: 400 }
        );
    }

    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`EPA API error: ${response.status}`);
    }

    const data = await response.json();
    
    // EPA API returns { menuItem: [...] } or just an array
    let items: EPAMenuItem[] = [];
    
    if (Array.isArray(data)) {
      items = data;
    } else if (data.menuItem) {
      // Can be a single item or array
      items = Array.isArray(data.menuItem) ? data.menuItem : [data.menuItem];
    }

    return NextResponse.json({ items });
  } catch (error) {
    console.error('Vehicle menu error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch vehicle options. Please try again.' },
      { status: 500 }
    );
  }
}

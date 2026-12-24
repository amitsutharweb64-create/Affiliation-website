'use client';
import { useEffect } from 'react';
import { track } from '@/lib/request';

export function ViewTracker({ product }) {
  useEffect(() => { track({ type: 'view', product }); }, [product]);
  return null;
}

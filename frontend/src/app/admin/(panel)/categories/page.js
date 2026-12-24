'use client';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { RESOURCES } from '@/components/admin/resources';

export default function Page() {
  return <ResourceManager {...RESOURCES.categories} />;
}

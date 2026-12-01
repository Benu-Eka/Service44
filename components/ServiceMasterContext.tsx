'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { type ServiceTypeMaster } from '@/lib/demoData';

interface ServiceMasterContextValue {
  serviceTypes: ServiceTypeMaster[];
  activeServiceTypes: ServiceTypeMaster[];
  loading: boolean;
  refresh: () => Promise<void>;
  addServiceType: (
    payload: Omit<ServiceTypeMaster, 'id' | 'isDemo'>
  ) => Promise<ServiceTypeMaster | null>;
  updateServiceType: (
    id: string | number,
    payload: Partial<Omit<ServiceTypeMaster, 'id' | 'isDemo'>>
  ) => Promise<boolean>;
  toggleServiceTypeStatus: (id: string | number) => Promise<boolean>;
  resetServiceTypes: () => Promise<void>;
}

const ServiceMasterContext = createContext<ServiceMasterContextValue | null>(null);

function mapDbToServiceType(dbItem: {
  id: number;
  code: string;
  name: string;
  intervalKm: number;
  intervalDays: number;
  defaultCost: number;
  description: string | null;
  status: string;
}): ServiceTypeMaster {
  return {
    id: String(dbItem.id),
    code: dbItem.code,
    name: dbItem.name,
    intervalKm: dbItem.intervalKm,
    intervalDays: dbItem.intervalDays,
    defaultCost: dbItem.defaultCost,
    description: dbItem.description || '',
    status: dbItem.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
    isDemo: true,
  };
}

export function ServiceMasterProvider({ children }: { children: React.ReactNode }) {
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeMaster[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/service-types');
        if (res.ok && active) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && active) {
            setServiceTypes(json.data.map(mapDbToServiceType));
          }
        }
      } catch (e) {
        console.warn('Failed to fetch service types from API:', e);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const addServiceType = async (
    payload: Omit<ServiceTypeMaster, 'id' | 'isDemo'>
  ): Promise<ServiceTypeMaster | null> => {
    try {
      const res = await fetch('/api/service-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const item = mapDbToServiceType(json.data);
          setServiceTypes((prev) => [...prev, item]);
          return item;
        }
      }
    } catch (e) {
      console.error('Error adding service type:', e);
    }
    return null;
  };

  const updateServiceType = async (
    id: string | number,
    payload: Partial<Omit<ServiceTypeMaster, 'id' | 'isDemo'>>
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/service-types/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setServiceTypes((prev) =>
          prev.map((item) => (String(item.id) === String(id) ? { ...item, ...payload } : item))
        );
        return true;
      }
    } catch (e) {
      console.error('Error updating service type:', e);
    }
    return false;
  };

  const toggleServiceTypeStatus = async (id: string | number): Promise<boolean> => {
    const current = serviceTypes.find((s) => String(s.id) === String(id));
    if (!current) return false;
    const newStatus = current.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    return updateServiceType(id, { status: newStatus });
  };

  const reload = async () => {
    try {
      const res = await fetch('/api/service-types');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setServiceTypes(json.data.map(mapDbToServiceType));
        }
      }
    } catch (e) {
      console.warn('Failed to fetch service types from API:', e);
    }
  };

  const resetServiceTypes = async () => {
    await reload();
  };

  const activeServiceTypes = serviceTypes.filter((item) => item.status === 'Aktif');

  return (
    <ServiceMasterContext.Provider
      value={{
        serviceTypes,
        activeServiceTypes,
        loading,
        refresh: reload,
        addServiceType,
        updateServiceType,
        toggleServiceTypeStatus,
        resetServiceTypes,
      }}
    >
      {children}
    </ServiceMasterContext.Provider>
  );
}

export function useServiceMaster() {
  const ctx = useContext(ServiceMasterContext);
  if (!ctx) {
    throw new Error('useServiceMaster must be used inside ServiceMasterProvider');
  }
  return ctx;
}

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@thewhileloop/whileui';
import { formatTemp, useLiveFiring, type LiveFiring } from './use-live-firing';

interface FiringAlerts {
  /** Whether the member hears when cone 10 drops. One setting, shown on Studio and Me. */
  enabled: boolean;
  setEnabled: (next: boolean) => void;
}

const FiringContext = createContext<LiveFiring | null>(null);
const FiringAlertsContext = createContext<FiringAlerts | null>(null);

/**
 * The one kiln every screen reads, and the one firing-alert setting. The reading changes
 * every second, so it lives in its own context: screens that only read the alert setting
 * do not re-render on each tick.
 */
export function StudioProvider({ children }: { children: React.ReactNode }) {
  const firing = useLiveFiring();
  const { toast } = useToast();
  const [enabled, setEnabled] = useState(true);

  // Fire the alert the setting promises once, on the tick the kiln reaches peak.
  const wasAtPeak = useRef(firing.atPeak);
  useEffect(() => {
    if (firing.atPeak && !wasAtPeak.current && enabled) {
      toast({
        title: 'Cone 10 is down',
        description: `Kiln 2 reached ${formatTemp(firing.temp)}. Soaking for 15 minutes.`,
        variant: 'success',
      });
    }
    wasAtPeak.current = firing.atPeak;
  }, [enabled, firing.atPeak, firing.temp, toast]);

  const alerts = useMemo(() => ({ enabled, setEnabled }), [enabled]);

  return (
    <FiringAlertsContext.Provider value={alerts}>
      <FiringContext.Provider value={firing}>{children}</FiringContext.Provider>
    </FiringAlertsContext.Provider>
  );
}

export function useFiring(): LiveFiring {
  const firing = useContext(FiringContext);
  if (!firing) throw new Error('useFiring needs a StudioProvider above it');
  return firing;
}

export function useFiringAlerts(): FiringAlerts {
  const alerts = useContext(FiringAlertsContext);
  if (!alerts) throw new Error('useFiringAlerts needs a StudioProvider above it');
  return alerts;
}

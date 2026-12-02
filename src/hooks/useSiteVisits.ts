import { useEffect, useRef, useState } from 'react';
import { resolveApiUrl } from '../lib/apiClient';

export interface SiteVisitStats {
  totalVisits: number;
  todayVisits: number;
  activeNow: number;
}

const LOCAL_VISITS_KEY = 'synapse_site_visits_v1';
const VISITOR_ID_KEY = 'synapse_visitor_id_v1';

let lastHitTimestamp = 0;
let sharedStats: SiteVisitStats | null = null;
const listeners = new Set<(stats: SiteVisitStats) => void>();

function getOrCreateVisitorId(): string {
  try {
    const existing = sessionStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return `v_${Date.now().toString(36)}`;
  }
}

function readLocalFallback(): SiteVisitStats {
  try {
    const raw = localStorage.getItem(LOCAL_VISITS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        totalVisits: Math.max(1, Number(parsed?.totalVisits) || 1),
        todayVisits: Math.max(1, Number(parsed?.todayVisits) || 1),
        activeNow: 1
      };
    }
  } catch {}
  return { totalVisits: 1, todayVisits: 1, activeNow: 1 };
}

function writeLocalFallback(stats: SiteVisitStats): void {
  try {
    localStorage.setItem(LOCAL_VISITS_KEY, JSON.stringify(stats));
  } catch {}
}

function notifyAll(next: SiteVisitStats) {
  sharedStats = next;
  writeLocalFallback(next);
  listeners.forEach((cb) => cb(next));
}

async function pingVisitEndpoint(countHit: boolean): Promise<void> {
  const visitorId = getOrCreateVisitorId();
  try {
    const res = await fetch(resolveApiUrl('/api/site/visits/hit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId, countHit })
    });
    if (!res.ok) throw new Error('visit endpoint unavailable');
    const data = await res.json();
    if (typeof data?.totalVisits === 'number') {
      notifyAll({
        totalVisits: Math.max(1, Number(data.totalVisits) || 1),
        todayVisits: Math.max(1, Number(data.todayVisits) || 1),
        activeNow: Math.max(1, Number(data.activeNow) || 1)
      });
      return;
    }
  } catch {
    if (countHit) {
      const prev = sharedStats || readLocalFallback();
      notifyAll({
        totalVisits: prev.totalVisits + 1,
        todayVisits: prev.todayVisits + 1,
        activeNow: 1
      });
    } else if (!sharedStats) {
      notifyAll(readLocalFallback());
    }
  }
}

export function useSiteVisits() {
  const [stats, setStats] = useState<SiteVisitStats>(() => sharedStats || readLocalFallback());
  const [displayedTotal, setDisplayedTotal] = useState<number>(() => (sharedStats || readLocalFallback()).totalVisits);
  const animRef = useRef<number | null>(null);
  const currentValRef = useRef<number>(displayedTotal);

  useEffect(() => {
    const onUpdate = (next: SiteVisitStats) => setStats(next);
    listeners.add(onUpdate);

    const now = Date.now();
    // Deduplicate React StrictMode double mount & multi-consumer initial mounts
    const shouldCountHit = now - lastHitTimestamp > 3000;
    if (shouldCountHit) {
      lastHitTimestamp = now;
      void pingVisitEndpoint(true);
    } else if (sharedStats) {
      setStats(sharedStats);
    }

    const heartbeat = window.setInterval(() => {
      void pingVisitEndpoint(false);
    }, 12000);

    return () => {
      listeners.delete(onUpdate);
      window.clearInterval(heartbeat);
    };
  }, []);

  useEffect(() => {
    const target = stats.totalVisits;
    const startVal = currentValRef.current;
    if (startVal === target) return;

    if (animRef.current) cancelAnimationFrame(animRef.current);
    const startTime = performance.now();
    const duration = Math.min(700, Math.max(220, Math.abs(target - startVal) * 60));

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = Math.round(startVal + (target - startVal) * eased);
      currentValRef.current = nextVal;
      setDisplayedTotal(nextVal);
      if (t < 1) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        currentValRef.current = target;
        setDisplayedTotal(target);
      }
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [stats.totalVisits]);

  return {
    totalVisits: stats.totalVisits,
    displayedTotal,
    todayVisits: stats.todayVisits,
    activeNow: stats.activeNow
  };
}

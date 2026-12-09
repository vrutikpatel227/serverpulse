import {
  MOCK_CHANNELS,
  MOCK_DELIVERY_LOGS,
  MOCK_INCIDENTS,
  MOCK_MONITORS,
  type DeliveryLog,
  type Incident,
  type Monitor,
  type NotificationChannel,
} from "@/lib/mock-data";

/**
 * In-memory fallback store used when Supabase env vars are not yet populated.
 * Allows all backend APIs (probing, incident creation, notification logs) to
 * run end-to-end locally with zero configuration.
 */
interface MemoryStore {
  monitors: Monitor[];
  incidents: Incident[];
  channels: NotificationChannel[];
  deliveryLogs: DeliveryLog[];
}

const globalForStore = globalThis as unknown as { __serverPulseStore?: MemoryStore };

export function getMemoryStore(): MemoryStore {
  if (!globalForStore.__serverPulseStore) {
    globalForStore.__serverPulseStore = {
      monitors: structuredClone(MOCK_MONITORS),
      incidents: structuredClone(MOCK_INCIDENTS),
      channels: structuredClone(MOCK_CHANNELS),
      deliveryLogs: structuredClone(MOCK_DELIVERY_LOGS),
    };
  }
  return globalForStore.__serverPulseStore;
}

import React, { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';

export interface PremiumRequest {
  email: string;
  displayName: string;
  uid: string;
  plan: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  isRenewal?: boolean;
}

export interface PremiumSubscriptionInfo {
  activatedAt: string;
  expiresAt: string;
  plan: string;
}

interface PremiumContextType {
  hasPremiumAccess: boolean;
  isAdmin: boolean;
  approvedEmails: string[];
  requests: PremiumRequest[];
  subscriptions: Record<string, PremiumSubscriptionInfo>;
  mySubscription: PremiumSubscriptionInfo | null;
  pendingRequestsCount: number;
  myRequest: PremiumRequest | null;
  submitPremiumRequest: () => { ok: boolean; message: string };
  renewPremiumPlan: () => { ok: boolean; message: string };
  approveUserPremium: (email: string, isRenewal?: boolean) => void;
  revokeUserPremium: (email: string) => void;
  dailyQuotaLimit: number;
  dailyQuotaUsed: number;
  dailyQuotaRemaining: number;
  consumeDailyQuota: (amount?: number) => boolean;
}

const PremiumContext = createContext<PremiumContextType | null>(null);

const NOOP_ARRAY: string[] = [];
const NOOP_REQUESTS: PremiumRequest[] = [];
const NOOP_SUBS: Record<string, PremiumSubscriptionInfo> = {};

export const PremiumProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <PremiumContext.Provider
      value={{
        hasPremiumAccess: true,
        isAdmin,
        approvedEmails: NOOP_ARRAY,
        requests: NOOP_REQUESTS,
        subscriptions: NOOP_SUBS,
        mySubscription: null,
        pendingRequestsCount: 0,
        myRequest: null,
        submitPremiumRequest: () => ({
          ok: true,
          message: 'Tất cả phòng lab, mô phỏng 2D/3D/4D và Syn AI Pro đã được mở miễn phí cho mọi người dùng.'
        }),
        renewPremiumPlan: () => ({
          ok: true,
          message: 'Tất cả tính năng đã được mở hoàn toàn.'
        }),
        approveUserPremium: () => {},
        revokeUserPremium: () => {},
        dailyQuotaLimit: 999,
        dailyQuotaUsed: 0,
        dailyQuotaRemaining: 999,
        consumeDailyQuota: () => true
      }}
    >
      {children}
    </PremiumContext.Provider>
  );
};

export const usePremium = (): PremiumContextType => {
  const ctx = useContext(PremiumContext);
  if (!ctx) {
    throw new Error('usePremium must be used within PremiumProvider');
  }
  return ctx;
};

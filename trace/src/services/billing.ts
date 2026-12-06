export type Plan = 'monthly' | 'yearly';

export const PLANS: Record<Plan, { price: string; per: string; note: string }> = {
  monthly: { price: '£3.99', per: 'month', note: 'Cancel any time' },
  yearly: { price: '£29.99', per: 'year', note: '£2.50 a month. Save 37%' },
};

/**
 * Checkout hook-up point. No payment provider is connected in this build, so this
 * resolves with `configured: false` and the UI says so honestly.
 * Replace the body with your provider's checkout session call.
 */
export async function startCheckout(_plan: Plan): Promise<{ configured: boolean }> {
  return { configured: false };
}

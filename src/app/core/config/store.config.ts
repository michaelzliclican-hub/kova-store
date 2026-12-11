export const STORE_CONFIG = {
  brandName: 'KOVA Studio',
  shortName: 'KOVA',
  tagline: 'Architectural essentials crafted for everyday permanence.',
  supportEmail: 'hello@kovastudio.co',
  currencyCode: 'USD',
  currencySymbol: '$',
  freeShippingThresholdCents: 15000, // $150.00
  flatShippingCents: 1200, // $12.00
} as const;

export function formatMoney(cents: number): string {
  const amount = (cents / 100).toFixed(2);
  return `${STORE_CONFIG.currencySymbol}${amount}`;
}

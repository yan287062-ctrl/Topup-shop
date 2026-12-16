export const MMQR_FIXED_FEE = 100;
export const MMQR_PERCENT_FEE = 0;

export function calculateMmqrFee(baseAmount: number): number {
  const amt = Math.max(0, Math.floor(Number(baseAmount) || 0));
  if (amt <= 0) return 0;
  if (MMQR_PERCENT_FEE > 0) {
    return Math.ceil((amt * MMQR_PERCENT_FEE) / 100);
  }
  return MMQR_FIXED_FEE;
}

export function getMmqrFeeLabel(): string {
  if (MMQR_PERCENT_FEE > 0) return `+${MMQR_PERCENT_FEE}%`;
  return MMQR_FIXED_FEE > 0 ? `+${MMQR_FIXED_FEE.toLocaleString()} MMK` : 'Free';
}
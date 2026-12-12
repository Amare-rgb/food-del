export const CURRENCY = 'ETB';

export const formatAmount = (
  amount: number | string | undefined | null
): string => {
  const n = Number(amount ?? 0);
  if (!Number.isFinite(n)) return '0.00';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const formatPrice = (
  amount: number | string | undefined | null
): string => {
  return `${CURRENCY} ${formatAmount(amount)}`;
};

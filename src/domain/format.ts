// Indian Number & Unit Formatting Helpers

export function formatInr(amount: number): string {
  // Format as Indian Rupee, e.g. ₹1,250 or ₹45.50
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const rounded = absAmount >= 100 ? Math.round(absAmount) : absAmount.toFixed(1);
  const parts = rounded.toString().split('.');
  let integerPart = parts[0];
  const decimalPart = parts[1] ? `.${parts[1]}` : '';

  // Indian number grouping: last 3 digits, then groups of 2 digits
  if (integerPart.length > 3) {
    const lastThree = integerPart.substring(integerPart.length - 3);
    const otherDigits = integerPart.substring(0, integerPart.length - 3);
    integerPart = otherDigits.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  }

  return `${isNegative ? '−' : ''}₹${integerPart}${decimalPart}`;
}

export function formatKwh(kwh: number, decimals = 1): string {
  return `${kwh.toFixed(decimals)} kWh`;
}

export function formatWhPerKm(whPerKm: number): string {
  return `${Math.round(whPerKm)} Wh/km`;
}

export function formatKm(km: number, decimals = 1): string {
  if (km >= 100) return `${Math.round(km)} km`;
  return `${km.toFixed(decimals)} km`;
}

export function formatMinutes(mins: number): string {
  const rounded = Math.round(mins);
  const hours = Math.floor(rounded / 60);
  const remainingMins = rounded % 60;
  if (hours === 0) return `${remainingMins} min`;
  if (remainingMins === 0) return `${hours} hr`;
  return `${hours} hr ${remainingMins} min`;
}

export function formatPercent(pct: number, decimals = 0): string {
  return `${pct.toFixed(decimals)}%`;
}

export function formatSigned(val: number, unit = '', decimals = 1): string {
  const sign = val > 0 ? '+' : val < 0 ? '−' : '';
  const abs = Math.abs(val).toFixed(decimals);
  return `${sign}${abs}${unit ? ' ' + unit : ''}`;
}

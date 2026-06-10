const inrFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatINR(amount: number): string {
  return '₹' + inrFormatter.format(amount)
}

export function formatUnits(units: number): string {
  return units.toFixed(3)
}

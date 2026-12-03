export function calculateMortality(initialBirds, cumulativeMortality) {
  const initial = Number(initialBirds) || 0;
  const deaths = Number(cumulativeMortality) || 0;
  return { liveBirds: Math.max(0, initial - deaths), mortalityPercent: initial > 0 ? Number((deaths / initial * 100).toFixed(2)) : 0 };
}

export function utcDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

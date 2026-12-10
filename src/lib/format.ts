export function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

// "solar-power" -> "Solar power"
export function humanize(slug: string): string {
  return capitalize(slug.replace(/-/g, ' '))
}

// 1.5 -> "1,5" (Ukrainian decimal comma)
export function formatDecimal(value: number): string {
  return String(value).replace('.', ',')
}

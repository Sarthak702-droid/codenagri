const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3B82F6',
  JavaScript: '#F59E0B',
  Python: '#10B981',
  Rust: '#EA580C',
  Go: '#06B6D4',
  Java: '#D97706',
  Kotlin: '#8B5CF6',
  Swift: '#F97316',
  C: '#71717A',
  'C++': '#EC4899',
  'C#': '#22C55E',
  HTML: '#EF4444',
  CSS: '#6366F1',
  SCSS: '#DB2777',
  Shell: '#84CC16',
  Bash: '#84CC16',
  Dart: '#0EA5E9',
  Ruby: '#E11D48',
  PHP: '#818CF8',
  Vue: '#34D399',
  Svelte: '#FB7185',
  Astro: '#F43F5E',
  MDX: '#A855F7',
  Markdown: '#94A3B8',
  JSON: '#A1A1AA',
  YAML: '#94A3B8',
  SQL: '#38BDF8',
  R: '#2563EB',
  Scala: '#DC2626',
  Elixir: '#9333EA',
  Haskell: '#7C3AED',
  Lua: '#60A5FA',
  Zig: '#FBBF24',
  Solidity: '#78716C',
  Dockerfile: '#0284C7',
  'Jupyter Notebook': '#F97316',
  PowerShell: '#3B82F6',
  Other: '#52525B',
}

const FALLBACK_PALETTE = [
  '#10B981',
  '#3B82F6',
  '#F59E0B',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
  '#84CC16',
  '#F97316',
]

export function getLanguageColor(language: string | null | undefined): string {
  const clean = language?.trim()
  if (!clean) return LANGUAGE_COLORS.Other
  const direct = LANGUAGE_COLORS[clean]
  if (direct) return direct

  let hash = 0
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0
  }
  return FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length]
}

export function formatBytesCompact(bytes: number): string {
  if (bytes >= 1_000_000) {
    return `${(bytes / 1_000_000).toFixed(1)} MB`
  }
  if (bytes >= 1000) {
    const kb = bytes / 1000
    return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`
  }
  return `${Math.max(0, Math.round(bytes))} B`
}

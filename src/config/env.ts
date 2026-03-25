import dotenv from 'dotenv'

dotenv.config()

interface SourceEnvConfig {
  key: string
  sourceUrl: string
  sourceApiBaseUrl: string | null
  sourceTargetRoot: string | null
  sourceVariantPrefixes: string[]
  sourceVariantSuffixes: string[]
  sourceProbeLabels: string[]
  sourceProbeNumericRange: {
    start: number
    end: number
    padWidth: number
  } | null
  formatId: string | null
}

const portRaw = process.env.PORT
const sourcesJsonRaw = process.env.SOURCES_JSON

const parseList = (value: string | undefined): string[] => {
  if (!value) {
    return []
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const parseNumericRange = (
  rangeRaw: string | undefined,
  padWidthRaw: string | undefined
): SourceEnvConfig['sourceProbeNumericRange'] => {
  if (!rangeRaw) {
    return null
  }

  const match = rangeRaw.trim().match(/^(\d+)-(\d+)$/)
  if (!match) {
    throw new Error('Probe numeric range must be in format "start-end" (e.g. "0-99")')
  }

  const start = Number.parseInt(match[1], 10)
  const end = Number.parseInt(match[2], 10)
  const padWidth = padWidthRaw ? Number.parseInt(padWidthRaw, 10) : 2

  if (Number.isNaN(start) || Number.isNaN(end) || start > end) {
    throw new Error('Probe numeric range is invalid')
  }

  if (Number.isNaN(padWidth) || padWidth <= 0) {
    throw new Error('Probe pad width must be a positive integer')
  }

  return { start, end, padWidth }
}

const parseSourceUrl = (sourceUrl: string): string => {
  return new URL(sourceUrl).toString()
}

const normalizeSource = (raw: {
  key?: string
  sourceUrl: string
  sourceApiBaseUrl?: string | null
  sourceTargetRoot?: string | null
  sourceVariantPrefixes?: string[] | string
  sourceVariantSuffixes?: string[] | string
  sourceProbeLabels?: string[] | string
  sourceProbeNumericRange?: string
  sourceProbePadWidth?: number | string
  formatId?: string
}): SourceEnvConfig => {
  const key = raw.key?.trim()
  if (!key) {
    throw new Error('Each source must have a non-empty "key"')
  }

  const sourceUrl = parseSourceUrl(raw.sourceUrl)
  const listFrom = (value: string[] | string | undefined): string[] => {
    if (Array.isArray(value)) {
      return value.map((v) => v.trim()).filter(Boolean)
    }
    return parseList(value)
  }

  return {
    key,
    sourceUrl,
    sourceApiBaseUrl: raw.sourceApiBaseUrl?.trim() || null,
    sourceTargetRoot: raw.sourceTargetRoot?.trim() || null,
    sourceVariantPrefixes: listFrom(raw.sourceVariantPrefixes),
    sourceVariantSuffixes: listFrom(raw.sourceVariantSuffixes),
    sourceProbeLabels: listFrom(raw.sourceProbeLabels),
    sourceProbeNumericRange: parseNumericRange(
      raw.sourceProbeNumericRange,
      raw.sourceProbePadWidth?.toString()
    ),
    formatId: raw.formatId?.trim() || null
  }
}

const loadSources = (): SourceEnvConfig[] => {
  if (sourcesJsonRaw) {
    const parsed = JSON.parse(sourcesJsonRaw) as unknown
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('SOURCES_JSON must be a non-empty JSON array')
    }

    return parsed.map((item) =>
      normalizeSource(item as {
        key?: string
        sourceUrl: string
        sourceApiBaseUrl?: string | null
        sourceTargetRoot?: string | null
        sourceVariantPrefixes?: string[] | string
        sourceVariantSuffixes?: string[] | string
        sourceProbeLabels?: string[] | string
        sourceProbeNumericRange?: string
        sourceProbePadWidth?: number | string
        formatId?: string
      })
    )
  }

  const sourceUrl = process.env.SOURCE_URL
  if (!sourceUrl) {
    throw new Error('Missing source config. Set SOURCES_JSON or SOURCE_URL')
  }

  return [
    normalizeSource({
      key: process.env.SOURCE_KEY || 'default',
      sourceUrl,
      sourceApiBaseUrl: process.env.SOURCE_API_BASE_URL,
      sourceTargetRoot: process.env.SOURCE_TARGET_ROOT,
      sourceVariantPrefixes: process.env.SOURCE_VARIANT_PREFIXES,
      sourceVariantSuffixes: process.env.SOURCE_VARIANT_SUFFIXES,
      sourceProbeLabels: process.env.SOURCE_PROBE_LABELS,
      sourceProbeNumericRange: process.env.SOURCE_PROBE_NUMERIC_RANGE,
      sourceProbePadWidth: process.env.SOURCE_PROBE_PAD_WIDTH,
      formatId: process.env.SOURCE_FORMAT_ID
    })
  ]
}

const sources = loadSources()
const sourceKeys = new Set<string>()
for (const source of sources) {
  if (sourceKeys.has(source.key)) {
    throw new Error(`Duplicate source key: ${source.key}`)
  }
  sourceKeys.add(source.key)
}

const port = portRaw ? Number.parseInt(portRaw, 10) : 3000
if (Number.isNaN(port) || port <= 0) {
  throw new Error('PORT must be a positive integer')
}

export const env = {
  port,
  sources,
  defaultSourceKey: sources[0].key
}

import type { MetricKind } from '../../progressLogic'
import { distanceUnit, formatDuration, metresToDisplay } from '../../trackLogic'
import { formatTotal, type WeightUnit } from '../../weightLogic'

/** Stored value (kg / count / seconds / metres) -> label in the user's units. */
export const formatMetric = (kind: MetricKind, value: number, unit: WeightUnit): string => {
  switch (kind) {
    case 'weight':
      return `${formatTotal(value, unit)} ${unit}`
    case 'count':
      return String(value)
    case 'time':
      return formatDuration(Math.round(value))
    case 'distance':
      return `${metresToDisplay(value, unit)} ${distanceUnit(unit)}`
  }
}

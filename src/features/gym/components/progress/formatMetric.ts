import type { MetricKind } from '../../progress/progressLogic'
import { distanceUnit, formatDuration, metresToDisplay } from '../../progress/trackLogic'
import { formatTotal, type WeightUnit } from '../../weight/weightLogic'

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

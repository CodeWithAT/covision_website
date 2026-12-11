/**
 * Return balanced responsive grid column classes based on actual item count so
 * 1-item or 2-item sections never leave awkward empty column gaps on desktop.
 */
export function getBalancedGridClass(count: number, maxCols: 2 | 3 | 4 = 3): string {
  if (count <= 1) {
    return 'grid-cols-1'
  }
  if (count === 2 || maxCols === 2) {
    return 'grid-cols-1 md:grid-cols-2'
  }
  if (maxCols === 4 && count >= 4) {
    return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
  }
  return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
}

/**
 * Return balanced grid column classes for bordered `divide-x` metric strips
 * so the divider container never renders an empty trailing cell.
 */
export function getBalancedDividerGridClass(count: number, maxCols: 3 | 4 = 3): string {
  if (count <= 1) {
    return 'grid-cols-1'
  }
  if (count === 2) {
    return 'grid-cols-1 sm:grid-cols-2'
  }
  if (maxCols === 4 && count >= 4) {
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
  }
  return 'grid-cols-1 sm:grid-cols-3'
}

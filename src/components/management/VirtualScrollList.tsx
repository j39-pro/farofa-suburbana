import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

export interface VirtualScrollListProps<T> {
  items: T[];
  getItemKey: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => React.ReactNode;
  estimateSize: number;
  /** Responsive multi-column grid support (e.g., 1 on mobile, 2 on md+) */
  columns?: number;
  mdColumns?: number;
  lgColumns?: number;
  gap?: number;
  overscan?: number;
  /** Scroll viewport constraint class (e.g. 'max-h-[72dvh]') */
  maxHeightClassName?: string;
  className?: string;
  rowClassName?: string;
  ariaLabel?: string;
}

function useResponsiveColumns(
  baseColumns: number,
  mdColumns?: number,
  lgColumns?: number
): number {
  const resolveColumns = () => {
    if (typeof window === 'undefined') return baseColumns;
    if (lgColumns && window.matchMedia('(min-width: 1024px)').matches) {
      return lgColumns;
    }
    if (mdColumns && window.matchMedia('(min-width: 768px)').matches) {
      return mdColumns;
    }
    return baseColumns;
  };

  const [cols, setCols] = useState<number>(resolveColumns);

  useEffect(() => {
    if (typeof window === 'undefined' || (!mdColumns && !lgColumns)) return;

    const mdQuery = window.matchMedia('(min-width: 768px)');
    const lgQuery = window.matchMedia('(min-width: 1024px)');
    const update = () => setCols(resolveColumns());

    update();
    mdQuery.addEventListener('change', update);
    lgQuery.addEventListener('change', update);
    return () => {
      mdQuery.removeEventListener('change', update);
      lgQuery.removeEventListener('change', update);
    };
  }, [baseColumns, mdColumns, lgColumns]);

  return cols;
}

/**
 * Reusable dynamic-height virtual scrolling container backed by @tanstack/react-virtual.
 * Automatically measures variable-height items (including expandable inline edit drawers)
 * and supports responsive multi-column grids without DOM bottlenecks on large datasets.
 */
export function VirtualScrollList<T>({
  items,
  getItemKey,
  renderItem,
  estimateSize,
  columns = 1,
  mdColumns,
  lgColumns,
  gap = 8,
  overscan = 5,
  maxHeightClassName = 'max-h-[72dvh]',
  className = '',
  rowClassName = '',
  ariaLabel,
}: VirtualScrollListProps<T>) {
  const parentRef = useRef<HTMLDivElement | null>(null);
  const activeColumns = useResponsiveColumns(columns, mdColumns, lgColumns);

  const rows = useMemo(() => {
    if (activeColumns <= 1) {
      return items.map((item, index) => [{ item, index }]);
    }
    const grouped: { item: T; index: number }[][] = [];
    for (let i = 0; i < items.length; i += activeColumns) {
      const slice: { item: T; index: number }[] = [];
      for (let j = i; j < Math.min(i + activeColumns, items.length); j++) {
        slice.push({ item: items[j], index: j });
      }
      grouped.push(slice);
    }
    return grouped;
  }, [items, activeColumns]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimateSize + gap,
    overscan,
    getItemKey: (rowIndex) => {
      const row = rows[rowIndex];
      if (!row || row.length === 0) return rowIndex;
      return row.map((entry) => getItemKey(entry.item, entry.index)).join('__');
    },
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  const gridColsClass =
    activeColumns >= 3
      ? 'grid grid-cols-3'
      : activeColumns === 2
        ? 'grid grid-cols-2'
        : 'block';

  return (
    <div
      ref={parentRef}
      role={ariaLabel ? 'region' : undefined}
      aria-label={ariaLabel}
      className={`overflow-y-auto will-change-scroll ${maxHeightClassName} ${className}`}
    >
      <div
        className="relative w-full"
        style={{ height: `${totalSize}px` }}
      >
        {virtualRows.map((virtualRow) => {
          const rowEntries = rows[virtualRow.index];
          if (!rowEntries) return null;
          const isLastRow = virtualRow.index === rows.length - 1;
          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={rowVirtualizer.measureElement}
              className="absolute top-0 left-0 w-full"
              style={{
                transform: `translate3d(0, ${virtualRow.start}px, 0)`,
                paddingBottom: isLastRow ? 0 : `${gap}px`,
              }}
            >
              {activeColumns > 1 ? (
                <div
                  className={`${gridColsClass} ${rowClassName}`}
                  style={{ gap: `${gap}px` }}
                >
                  {rowEntries.map(({ item, index }) => (
                    <React.Fragment key={getItemKey(item, index)}>
                      {renderItem(item, index)}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <div className={rowClassName}>
                  {renderItem(rowEntries[0].item, rowEntries[0].index)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

/**
 * Jadval oynasi: bir vaqtda `rows` ta qator ko‘rinadi, qolgani shu oyna ichida suriladi.
 * Qatorlar balandligi har xil (uzun ism ikki qatorga tushadi), shuning uchun balandlik o‘lchab olinadi.
 */
export function RowsScroll({ rows, label, onEnd, children }: {
  rows: number;
  label: string;
  /** Oxiriga yaqinlashganda chaqiriladi (keyingi qismni yuklash); berilmasa — hammasi yuklangan. */
  onEnd?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    const table = box?.querySelector('table');
    if (!box || !table) return;
    const fit = () => {
      const next = table.tBodies[0]?.rows[rows]; // ko‘rinmaydigan birinchi qator
      const frame = box.offsetHeight - box.clientHeight; // hoshiya va gorizontal scroll
      box.style.maxHeight = next
        ? `${Math.ceil(next.getBoundingClientRect().top - table.getBoundingClientRect().top + frame)}px`
        : '';
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(table);
    return () => observer.disconnect();
  }, [rows]);

  const onScroll = () => {
    const box = ref.current;
    if (box && box.scrollHeight - box.scrollTop - box.clientHeight < 600) onEnd?.();
  };

  return (
    <div ref={ref} className="tw gt-rows-scroll" role="region" aria-label={label} tabIndex={0} onScroll={onScroll}>
      {children}
    </div>
  );
}

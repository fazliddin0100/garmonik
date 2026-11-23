'use client';

/**
 * Uzun sahifani bo'limlarga ajratib ko'rsatuvchi yopishqoq navigatsiya.
 *
 * Komponent o'z ota elementi ichidagi bo'limlarni (masalan, `form#f > fieldset` yoki `.card`)
 * DOM dan o'qiydi — bo'limlarning o'zi, tartibi va id/name lari o'zgarmaydi.
 * Yashirin (`hidden`) bo'limlar ro'yxatga kirmaydi; ular ochilganda ro'yxat o'zi yangilanadi.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

type Item = { el: HTMLElement; title: string; step: string | null };

type Props = {
  /** Ota element ichidagi bo'limlar selektori (`:scope` bilan). */
  itemsSelector: string;
  /** Bo'lim sarlavhasi elementi (bo'lim ichida). */
  titleSelector: string;
  /** Kamida nechta bo'lim bo'lsa ko'rsatiladi. */
  minItems?: number;
  ariaLabel: string;
};

/** Sarlavhadan qisqa nom: izohlar (<small>) va emoji siz. */
function readTitle(el: HTMLElement, titleSelector: string): { title: string; step: string | null } {
  const head = el.querySelector<HTMLElement>(titleSelector);
  if (!head) return { title: '', step: null };
  const step = head.querySelector<HTMLElement>('.gt-step')?.dataset.step ?? null;
  const clone = head.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('small, .gt-step, svg').forEach((n) => n.remove());
  const title = (clone.textContent ?? '')
    .replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '')
    .replace(/^\s*\d+\.\s*/, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { title, step };
}

export default function SectionNav({ itemsSelector, titleSelector, minItems = 3, ariaLabel }: Props) {
  const navRef = useRef<HTMLElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(0);

  const collect = useCallback(() => {
    const parent = navRef.current?.parentElement;
    if (!parent) return;
    // Yashirin bo'lim (yoki hali ochilmagan tab ichidagisi) ro'yxatga kirmaydi.
    const els = Array.from(parent.querySelectorAll<HTMLElement>(itemsSelector)).filter(
      (el) => !el.hidden && el.getClientRects().length > 0,
    );
    const next = els
      .map((el) => ({ el, ...readTitle(el, titleSelector) }))
      .filter((it) => it.title);
    setItems((prev) =>
      prev.length === next.length && prev.every((p, i) => p.el === next[i].el && p.title === next[i].title) ?
        prev
      : next,
    );
  }, [itemsSelector, titleSelector]);

  // Bo'limlar ro'yxati: dastlab va DOM o'zgarganda (bo'lim ochilganda/yashirilganda).
  useEffect(() => {
    const parent = navRef.current?.parentElement;
    if (!parent) return;
    collect();
    const mo = new MutationObserver(() => collect());
    mo.observe(parent, { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true });
    // Tab almashganda (ota bo'lim ko'rinib qolganda) qayta o'qish.
    const section = parent.closest('section') ?? parent;
    const mo2 = new MutationObserver(() => collect());
    mo2.observe(section, { attributes: true, attributeFilter: ['hidden'] });
    return () => {
      mo.disconnect();
      mo2.disconnect();
    };
  }, [collect]);

  // Hozir ko'rinib turgan bo'limni belgilash.
  useEffect(() => {
    if (items.length === 0) return;
    // Navigatsiya ostidagi chiziqdan yuqoriga o'tgan oxirgi bo'lim — faol.
    let scroller: HTMLElement | null = navRef.current?.parentElement ?? null;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    const target: HTMLElement | Window = scroller ?? window;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = (navRef.current?.getBoundingClientRect().bottom ?? 0) + 40;
      let current = 0;
      items.forEach((it, i) => {
        if (it.el.getBoundingClientRect().top <= line) current = i;
      });
      // Oxirigacha aylantirilganda — oxirgi bo'lim.
      if (scroller && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
        const lastVisible = items.findLastIndex((it) => it.el.getBoundingClientRect().top < window.innerHeight);
        if (lastVisible > current) current = lastVisible;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [items]);

  // Faol tugmani navigatsiya ichida ko'rinadigan qilish (telefonda gorizontal aylantirish).
  useEffect(() => {
    // scrollIntoView ishlatilmaydi: u sahifaning o'zini ham aylantirib, bo'limga o'tishni to'xtatadi.
    const nav = navRef.current;
    const btn = nav?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!nav || !btn) return;
    const left = btn.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    if (left < nav.scrollLeft || left + btn.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollTo({ left: Math.max(0, left - 16), behavior: 'smooth' });
    }
  }, [active]);

  const go = (i: number) => {
    const it = items[i];
    if (!it) return;
    setActive(i);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    it.el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // Klaviatura foydalanuvchisi uchun fokus bo'limning birinchi maydoniga — faqat aylantirish
    // tugagach (Chrome'da focus() silliq aylantirishni to'xtatib qo'yadi).
    const first = it.el.querySelector<HTMLElement>('input:not([type=hidden]):not([hidden]), select, textarea, button');
    if (!first) return;
    let scroller: HTMLElement | null = it.el.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    const target: HTMLElement | Window = scroller ?? window;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      target.removeEventListener('scrollend', finish);
      first.focus({ preventScroll: true });
    };
    if (reduce) {
      finish();
      return;
    }
    target.addEventListener('scrollend', finish, { once: true });
    window.setTimeout(finish, 1200);
  };

  const show = items.length >= minItems;

  return (
    <nav ref={navRef} className="gt-secnav" aria-label={ariaLabel} hidden={!show}>
      {show &&
        items.map((it, i) => (
          <button
            key={i}
            type="button"
            data-i={i}
            aria-current={i === active ? 'step' : undefined}
            onClick={() => go(i)}>
            {it.step && <span className="gt-secnav-no">{it.step}</span>}
            {it.title}
          </button>
        ))}
    </nav>
  );
}

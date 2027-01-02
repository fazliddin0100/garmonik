'use client';

/**
 * Shifokor kabineti → «Gormonik Plus» sahifasi: «Ташхис ва даво — Гормоник Плюс».
 *
 * Gormonik_Tashxis/src/tashxis_template.html ning Next.js versiyasi:
 *  - belgilash (inputlar, tugmalar, bo‘limlar) asl HTML bilan bir xil — id, name va matnlar o‘zgarmagan;
 *  - dizayn Tailwind CSS da (utility klasslar + components/gormonik-tashxis/tashxis.css);
 *  - mantiq lib/gormonik-tashxis/legacy-app.ts da, ma’lumotlar Next.js API lari orqali PostgreSQL da,
 *    AI so‘rovlari server orqali .env dagi ANTHROPIC_API_KEY bilan.
 *
 * Komponent bir marta chiziladi (state yo‘q) — keyingi o‘zgarishlarni dastur mantiqi DOM da qiladi.
 */

import { memo, useEffect, useRef, useState } from 'react';
import { TashxisHub } from '@/lib/gormonik-tashxis/bridge';
import { createTashxisClaude, fetchTashxisMe, type TashxisSample } from '@/lib/gormonik-tashxis/client-adapter';
import VersionBadge from './VersionBadge';
import PatientCard from './PatientCard';
import LabSystemImport from './LabSystemImport';
import SectionNav from './SectionNav';
import BirthYearPicker from './BirthYearPicker';
import TasdiqChips from './TasdiqChips';
import TiroidUziCard from './TiroidUziCard';
import TezkorDrugSearch from './TezkorDrugSearch';
import TezkorOptions from './TezkorOptions';
import HamshiraAnamnezCard from './HamshiraAnamnezCard';
import { loadImageDataUrl, loadTashxisLibs } from '@/lib/gormonik-tashxis/load-libs';
import type { LabOrderPayload } from '@/lib/gormonik-tashxis/legacy-app';
import {
  BedDouble,
  ChevronDown,
  ClipboardCheck,
  MapPin,
  Pill,
  RotateCcw,
  Save,
  TrendingUp,
  ScanHeart,
  SlidersHorizontal,
  TestTubes,
  UserRound,
  Zap,
} from 'lucide-react';

/** Bir xil buyurtmani (masalan, Word qayta yuklanganda) ikki marta yubormaslik uchun. */
const sentLabOrders = new Set<string>();

/**
 * «Таҳлил буюртмаси» → klinikaning laboratoriya buyurtmalari (/api/lab-orders).
 * Laboratoriya navbati va shifokor «Hisobotlar»i shu yozuvlardan foydalanadi.
 */
async function sendLabOrder(order: LabOrderPayload): Promise<string | null> {
  if (!order.patient_name.trim() || order.items.length === 0) return null;
  const key = JSON.stringify([order.patient_name.trim().toLowerCase(), order.patient_byear, order.items.map((i) => i.item_id).sort()]);
  if (sentLabOrders.has(key)) return null;
  try {
    const res = await fetch('/api/lab-orders', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(order),
    });
    if (res.status === 403) return 'Laboratoriyaga yuborilmadi: buyurtmani faqat shifokor bera oladi.';
    if (!res.ok) return 'Laboratoriyaga yuborib bo‘lmadi — qayta urinib ko‘ring.';
    sentLabOrders.add(key);
    return 'Laboratoriyaga buyurtma yuborildi.';
  } catch {
    return 'Laboratoriyaga yuborib bo‘lmadi — internetni tekshiring.';
  }
}

/** Қўлда ёзиладиган майдон ёнидаги шаблон тугмалари: рўйхатдан танлаш ва матнни шаблон қилиб сақлаш */
function TplButtons({ field, label }: { field: string; label: string }) {
  return (
    <div className="ctplBtns">
      <button
        type="button"
        className="ctplIcon"
        data-tpl-act="list"
        data-tpl-field={field}
        data-tpl-label={label}
        title="Сақланган шаблонлар"
        aria-label={`«${label}» учун сақланган шаблонлар`}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>
      </button>
      <button
        type="button"
        className="ctplIcon ctplAdd"
        data-tpl-act="add"
        data-tpl-field={field}
        data-tpl-label={label}
        title="Ёзилган матнни шаблон сифатида сақлаш"
        aria-label={`«${label}» матнини шаблон сифатида сақлаш`}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      </button>
    </div>
  );
}

function GormonikTashxis() {
  const rootRef = useRef<HTMLDivElement>(null);

  // Стационар дорилари: юкланган файл саҳифасини босганда тўлиқ ўлчамда очиш (ўқиш учун).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const img = (e.target as HTMLElement | null)?.closest?.('#sd_review img') as HTMLImageElement | null;
      if (img?.src) window.open(img.src, '_blank', 'noopener');
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, []);
  /** Dastur (legacy-app) ↔ bemor kartasi (React) ko‘prigi — komponent umri davomida bitta. */
  const [hub] = useState(() => new TashxisHub());

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let unmount: (() => void) | null = null;
    let dispose: (() => void) | null = null;

    void (async () => {
      const [me, HDR, PLATE, { mountTashxis }] = await Promise.all([
        fetchTashxisMe(),
        loadImageDataUrl('/gormonik-tashxis/letterhead.jpg'),
        loadImageDataUrl('/gormonik-tashxis/plate.jpg'),
        import('@/lib/gormonik-tashxis/legacy-app'),
        loadTashxisLibs(),
      ]);
      if (cancelled) return;
      const claude = createTashxisClaude(me, {
        onDownload: (filename, blob) => hub.emit({ type: 'download', filename, blob }),
      });
      dispose = claude.dispose;
      hub.HDR = HDR;
      unmount = mountTashxis(root, {
        claude, HDR, PLATE, onLabOrder: sendLabOrder,
        onReady: (bridge) => {
          hub.bridge = bridge;
          hub.emit({ type: 'ready' });
        },
        onChange: (why) => hub.emit({ type: 'change', why }),
        onApprove: () => hub.emit({ type: 'approve' }),
        onFiles: (files) => hub.emit({ type: 'files', files }),
        getPatient: () => hub.patient,
        branch: me?.branch, branchLocked: !me?.canEdit,
      });
      hub.sample = (await claude.use('sample')) as TashxisSample | null;
    })();

    return () => {
      cancelled = true;
      hub.bridge = null;
      unmount?.();
      dispose?.();
    };
  }, [hub]);

  return (
    <div ref={rootRef} className="gt-root">
      <header className="gt-hero">
        {/* Gormon ritmini eslatuvchi nozik chiziq — sarlavhaning yagona bezagi */}
        <svg className="gt-hero-wave" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden>
          <path d="M0 78 C 60 78, 80 30, 130 30 S 200 96, 250 96 S 320 22, 372 22 S 444 84, 494 84 S 560 50, 600 50" />
          <path className="gt-hero-wave-soft" d="M0 96 C 70 96, 96 58, 150 58 S 226 108, 282 108 S 350 52, 404 52 S 470 98, 520 98 S 574 76, 600 76" />
        </svg>
        <div className="gt-hero-top">
          <div className="flex min-w-0 items-center gap-4">
            <div className="gt-logo" aria-hidden>Г+</div>
            <div className="min-w-0">
              <h1>Ташхис ва даво</h1>
              <p className="gt-hero-sub">Таҳлиллардан тайёр Word бланкагача — бир жойда</p>
              <VersionBadge />
            </div>
          </div>
          <label className="gt-branch-wrap">
            <MapPin className="gt-branch-pin" aria-hidden />
            <span className="sr-only">Филиал</span>
            <select id="branch" className="gt-branch" defaultValue="tash">
              <option value="tash">Тошкент филиали</option>
              <option value="bux">Бухоро филиали</option>
            </select>
            <ChevronDown className="gt-branch-caret" aria-hidden />
          </label>
        </div>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected="true" data-tab="pat"><UserRound aria-hidden />Бемор</button>
          <button role="tab" aria-selected="false" data-tab="drugs"><Pill aria-hidden />Дорилар рўйхати</button>
          <button role="tab" aria-selected="false" data-tab="sets"><SlidersHorizontal aria-hidden />Созламалар</button>
          <button role="tab" aria-selected="false" data-tab="lab"><TestTubes aria-hidden />Лаборатория</button>
          <button role="tab" aria-selected="false" data-tab="exam"><ScanHeart aria-hidden />Текширувлар</button>
          <button role="tab" aria-selected="false" data-tab="stat"><BedDouble aria-hidden />Стационар</button>
          <button role="tab" aria-selected="false" data-tab="rev" id="revTab" hidden><ClipboardCheck aria-hidden />Назорат</button>
        </div>
      </header>

      <main className="gt-main">
        <div id="cl_banner" hidden />
        {/* ============================ Бемор ============================ */}
        <section id="pat" className="view grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-5 max-[1200px]:grid-cols-1">
          {/* Бемор карточкаси: қидириш, қабуллар (эпизодлар), автоматик сақлаш, тарих, динамика, ҳужжатлар, эпикриз */}
          <PatientCard hub={hub} />

          <form className="card" id="f" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
            <SectionNav itemsSelector=":scope > fieldset" titleSelector=":scope > legend" minItems={4} ariaLabel="Бемор формаси бўлимлари" />
            {/* Tezkor 5.12: ҳамшира тўлдирган анамнез (ҳамшира кабинетидан) — кўриш ва формага қўшиш */}
            <HamshiraAnamnezCard hub={hub} />
            <fieldset>
              <legend><span className="gt-step" data-step="1" aria-hidden>1</span>Бемор маълумотлари</legend>
              <label className="mb-2.5">
                Шифокор (Ф.И.Ш.) — бланкада имзо остида чиқади
                <input name="doctor" id="doctor" placeholder="масалан: Умуров Бобир Умарович" />
              </label>
              <div className="gt-grid">
                <label>Ф.И.Ш.<input name="name" placeholder="Фамилия Исм Шарифи" /></label>
                <label>
                  Туғилган йили
                  <span className="gt-date-field">
                    <input name="byear" type="number" inputMode="numeric" placeholder="масалан: 1985" />
                    <BirthYearPicker inputName="byear" />
                  </span>
                </label>
                <label>Ёши<input name="age" type="number" inputMode="numeric" /></label>
                <label>
                  Жинси
                  <select name="sex" defaultValue="">
                    <option value="">—</option>
                    <option value="эркак">эркак</option>
                    <option value="аёл">аёл</option>
                  </select>
                </label>
                <label>Телефон<input name="phone" type="tel" inputMode="tel" placeholder="+998 90 123 45 67" /></label>
                <label>ЖШШИР (ПИНФЛ)<input name="jshshir" inputMode="numeric" maxLength={14} placeholder="14 рақам" /></label>
                <label>Манзили<input name="address" placeholder="Бемор манзили" /></label>
                <label>Аллергия<input name="allergy" placeholder="йўқ" /></label>
              </div>
              <div id="ageNote" className="al amber" role="status" hidden />
            </fieldset>

            <fieldset id="revisitBox" hidden>
              <legend><span className="gt-step gt-step-icon" aria-hidden><RotateCcw /></span>Қайта кўрикдаги ўзгаришлар <small>бемордан аҳволида нималар ўзгарганини сўранг</small></legend>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 max-[700px]:grid-cols-1">
                <div className="ctplRow">
                  <label>Яхшиланган белгилар<textarea name="rv_better" placeholder="масалан: ҳолсизлик камайди, шишлар камайди, кечаси яхши ухлаяпман" /></label>
                  <TplButtons field="rv_better" label="Яхшиланган белгилар" />
                </div>
                <div className="ctplRow">
                  <label>Ўзгармаган белгилар<textarea name="rv_same" placeholder="масалан: соч тўкилиши ҳали ҳам бор" /></label>
                  <TplButtons field="rv_same" label="Ўзгармаган белгилар" />
                </div>
                <div className="ctplRow">
                  <label>Кучайган белгилар<textarea name="rv_worse" placeholder="масалан: бош оғриғи кучайди" /></label>
                  <TplButtons field="rv_worse" label="Кучайган белгилар" />
                </div>
                <div className="ctplRow">
                  <label>Янги пайдо бўлган шикоятлар<textarea name="rv_new" placeholder="масалан: қабзият" /></label>
                  <TplButtons field="rv_new" label="Янги пайдо бўлган шикоятлар" />
                </div>
                <div className="ctplRow">
                  <label>Дори ножўя таъсирлари<textarea name="rv_side" placeholder="масалан: семаглутиддан кейин 2 кун кўнгил айниди" /></label>
                  <TplButtons field="rv_side" label="Дори ножўя таъсирлари" />
                </div>
                <div className="flex flex-col gap-2.5">
                  <label>
                    Давога риоя қилиш ҳолати
                    <select name="rv_adh" defaultValue="">
                      <option value="">—</option>
                      <option>тўлиқ риоя қилди</option>
                      <option>қисман риоя қилди</option>
                      <option>риоя қилмади</option>
                    </select>
                  </label>
                  <label>Изоҳ<input name="rv_adh_note" placeholder="масалан: метформинни 2 ҳафта ичмаган" /></label>
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend><span className="gt-step" data-step="2" aria-hidden>2</span>Шикоятлар</legend>
              <div className="ctplRow">
                <label>
                  Нима безовта қиляпти? Қандай муаммо билан келди?
                  <textarea name="complaint" rows={4} placeholder="масалан: қорни оғрияпти; ҳолсизлик; танаси шишяпти; кўп сув ичяпти; ўтган йили 100 кг эди, ҳозир 120 кг; сочи тўкиляпти" />
                </label>
                <TplButtons field="complaint" label="Шикоятлар" />
              </div>
              {/* шаблон сақланди/ўчирилди хабари (овозли ёзиш тугмалари олиб ташланган) */}
              <span className="hint mt-1.5 block" id="micMsg" />
            </fieldset>

            <fieldset>
              <legend><span className="gt-step" data-step="3" aria-hidden>3</span>Анамнез <small>мавжуд касалликлар, ривожланиши, ҳаёт тарзи</small></legend>
              <div className="ctplRow mb-2.5">
                <label>
                  Мавжуд касалликлар ва ҳозир қабул қилаётган дорилари
                  <textarea name="chronic" rows={2} placeholder="масалан: АГ 5 йил, амлодипин 5 мг; гастрит" />
                </label>
                <TplButtons field="chronic" label="Мавжуд касалликлар ва дорилар" />
              </div>
              <TasdiqChips />
              <div className="gt-grid">
                <label>Касаллик қачондан (йил/ой)<input name="an_dur" placeholder="масалан: 5 йил" /></label>
                <label>
                  Гипогликемия
                  <select name="an_hypo" defaultValue="">
                    <option value="">—</option>
                    <option>бўлмаган</option>
                    <option>енгил, кам</option>
                    <option>ҳафтада 1 ва кўп</option>
                    <option>оғир (бегона ёрдам керак бўлган)</option>
                  </select>
                </label>
                <label>
                  Чекиш
                  <select name="an_smoke" defaultValue="">
                    <option value="">—</option>
                    <option>чекмайди</option>
                    <option>чекади</option>
                    <option>ташлаган</option>
                  </select>
                </label>
                <label>
                  Алкоголь
                  <select name="an_alc" defaultValue="">
                    <option value="">—</option>
                    <option>йўқ</option>
                    <option>вақти-вақти билан</option>
                    <option>мунтазам</option>
                  </select>
                </label>
                <label>
                  Жисмоний фаоллик
                  <select name="an_act" defaultValue="">
                    <option value="">—</option>
                    <option>жуда кам</option>
                    <option>ўртача</option>
                    <option>юқори</option>
                  </select>
                </label>
                <label>
                  Фарзанд режаси (1 йил ичида)
                  <select name="an_fert" defaultValue="">
                    <option value="">—</option>
                    <option>йўқ</option>
                    <option>бор</option>
                    <option>ҳомиладор</option>
                    <option>эмизяпти</option>
                  </select>
                </label>
              </div>
              <div className="ctplRow mt-2">
                <label>
                  Касаллик қандай ривожланган, олдинги даво ва самараси
                  <textarea name="an_course" rows={3} placeholder="масалан: 2021 да аниқланган, метформин билан HbA1c 8–9%, 2024 да гликлазид қўшилган — гипогликемия бўлган" />
                </label>
                <TplButtons field="an_course" label="Касаллик қандай ривожланган" />
              </div>
              <div className="gt-grid mt-2">
                <div className="ctplRow">
                  <label>Оғир ҳолатлар<input name="an_events" placeholder="кетоацидоз, госпитализация, инфаркт, инсульт" /></label>
                  <TplButtons field="an_events" label="Оғир ҳолатлар" />
                </div>
                <label>Операциялар<input name="an_surg" placeholder="масалан: тиреоидэктомия 2019" /></label>
                <label>Ирсият<input name="an_fam" placeholder="онасида 2-тур диабет, отасида инфаркт" /></label>
                <label>Аёлларда: ҳайз, ҳомиладорлик<input name="an_gyn" placeholder="цикл мунтазам эмас; 3 та туғруқ; ГСД бўлган" /></label>
              </div>
            </fieldset>

            <fieldset>
              <legend><span className="gt-step" data-step="4" aria-hidden>4</span>Объектив кўрик</legend>
              <div className="gt-grid">
                <label>Қон босими<input name="bp" placeholder="130/80" /></label>
                <label>Пульс, /дақ<input name="pulse" type="number" /></label>
                <label>Бўй, см<input name="height" type="number" /></label>
                <label>Вазн, кг<input name="weight" type="number" step="0.1" /></label>
                <label>Тана ҳарорати, °C<input name="temp" type="number" step="0.1" /></label>
                <label>Бел айланаси, см<input name="waist" type="number" /></label>
                <label>Қорин айланаси, см<input name="abd" type="number" /></label>
                <label>
                  Умумий ҳолати
                  <select name="general" defaultValue="">
                    <option value="">—</option>
                    <option>қониқарли</option>
                    <option>ўрта оғирликда</option>
                    <option>оғир</option>
                  </select>
                </label>
              </div>
              <div className="mt-2.5 text-[12.5px] text-gt-muted">Кўрикда аниқланган белгилар</div>
              <div className="gt-signs">
                <label><input type="checkbox" name="sg_eye" /> кўз остида шиш</label>
                <label><input type="checkbox" name="sg_face" /> юзда шиш</label>
                <label><input type="checkbox" name="sg_hands" /> қўлларда шиш</label>
                <label><input type="checkbox" name="sg_legs" /> оёқларда шиш</label>
                <label><input type="checkbox" name="sg_skin" /> теридаги ўзгаришлар</label>
                <label><input type="checkbox" name="sg_thyroid" /> қалқонсимон бездаги ўзгаришлар</label>
              </div>
              {/* Тезкор 5.14: қалқонсимон без УЗИ — shadcn карта (мантиқ tiroid_usi.js да); [УЗИ] қатори қуйидаги майдонга ёзилади */}
              <div className="mt-2.5">
                <TiroidUziCard hub={hub} />
                {/* Тезкор бланкасидаги «+ Томчи / укол», «+ БАД», «+ Базадан дори» рўйхатларига қидирув */}
                <TezkorDrugSearch />
              </div>
              <div className="ctplRow">
                <label>
                  Бошқа клиник белгилар ва изоҳ
                  <input name="objective" placeholder="масалан: тери қуруқ, стриялар; қалқонсимон без II даража, тугунсиз" />
                </label>
                <TplButtons field="objective" label="Бошқа клиник белгилар ва изоҳ" />
              </div>
              <div id="exAttached" />
            </fieldset>

            <fieldset>
              <legend><span className="gt-step" data-step="5" aria-hidden>5</span>Керакли таҳлиллар <small>шикоят ва объектив кўрикдан кейин — нархи билан</small></legend>
              <div className="actions mt-0">
                <button type="button" className="primary" id="labPick">Керакли таҳлилларни танлаш</button>
                <span className="hint" id="labMsg" />
              </div>
              <div id="labList" className="mt-2.5" />
              <div id="labEdit" hidden>
                <div className="row mt-2">
                  <label>Нархномадан таҳлил қўшиш<input id="labAdd" list="labNames" placeholder="номини ёзинг ва рўйхатдан танланг" /></label>
                  <datalist id="labNames" />
                </div>
                <div className="row mt-2">
                  <label>Изоҳ (қайта тайёрлаш учун)<input id="labNote" placeholder="масалан: гормонлар тўлиқ бўлсин, қимматларини камайтир" /></label>
                  <button type="button" id="labRedo">Қайта тайёрлаш</button>
                </div>
              </div>
              <div className="actions" id="labAct" hidden>
                <button type="button" className="primary" id="labWord">Рўйхатни нархи билан чоп этиш (Word)</button>
                <span className="hint" id="labTotal" />
              </div>
            </fieldset>

            <fieldset>
              <legend><span className="gt-step" data-step="6" aria-hidden>6</span>Таҳлил натижалари <small>қўлда, PDF, расм ёки лаборатория тизимидан</small></legend>
              <div className="drop" id="drop">
                <div className="dropText">
                  <b>Таҳлил натижасини шу ерга ташланг</b>
                  <span>PDF, расм, скриншот (Ctrl+V), Word (.docx), ЭхоКГ Excel ёки матн — кўрсаткичлар ўзи тўлади, асл файл карточкада сақланади</span>
                </div>
                <input type="file" id="file" accept="image/*,application/pdf,.txt,.csv,.docx,.xlsx,.xls" multiple hidden />
                <button type="button" id="pick">Файл танлаш</button>
              </div>
              <div className="files" id="fileList" />
              <div id="extractOut" />
              <LabSystemImport hub={hub} />
              <div className="gt-grid mt-3">
                <label>
                  Диабет тури
                  <select name="dmtype" defaultValue="">
                    <option value="">номаълум</option>
                    <option>1-тур</option>
                    <option>2-тур</option>
                    <option>LADA</option>
                    <option>MODY</option>
                    <option>Гестацион</option>
                    <option>Предиабет</option>
                    <option>Иккиламчи</option>
                  </select>
                </label>
                <label>HbA1c, %<input name="hba1c" type="number" step="0.1" /></label>
                <label>Глюкоза, ммоль/л<input name="glu" type="number" step="0.01" /></label>
                <label className="gt-wide">
                  С-пептид
                  <span className="unit">
                    <input name="cpep" type="number" step="0.01" />
                    <select name="cpepu" defaultValue="ng">
                      <option value="ng">нг/мл</option>
                      <option value="nmol">нмоль/л</option>
                    </select>
                  </span>
                </label>
                <label>Инсулин, мкМЕ/мл<input name="ins" type="number" step="0.1" /></label>
                <label>ТТГ, мМЕ/л<input name="tsh" type="number" step="0.01" /></label>
                <label>Гемоглобин, г/л<input name="hb" type="number" /></label>
                <label>Креатинин, мкмоль/л<input name="cr" type="number" /></label>
              </div>
              <details id="more">
                <summary>Бошқа таҳлиллар</summary>
                <div className="gt-grid">
                  <label>
                    Ҳомиладорлик
                    <select name="preg" defaultValue="">
                      <option value="">йўқ</option>
                      <option value="ҳа">ҳа</option>
                    </select>
                  </label>
                  <label>Анти-GAD<input name="gad" /></label>
                  <label>Кетон, ммоль/л<input name="ket" type="number" step="0.1" /></label>
                  <label>Эркин Т4, пмоль/л<input name="ft4" type="number" step="0.1" /></label>
                  <label>Анти-ТПО, МЕ/мл<input name="tpo" type="number" /></label>
                  <label>Ферритин, нг/мл<input name="ferr" type="number" step="0.1" /></label>
                  <label>MCV, фл<input name="mcv" type="number" /></label>
                  <label>B12, пг/мл<input name="b12" type="number" /></label>
                  <label>Калий, ммоль/л<input name="k" type="number" step="0.01" /></label>
                  <label>Натрий, ммоль/л<input name="na" type="number" step="0.1" /></label>
                  <label>Кальций, ммоль/л<input name="ca" type="number" step="0.01" /></label>
                  <label>Фосфор, ммоль/л<input name="p" type="number" step="0.01" /></label>
                  <label>Альбумин/креатинин, мг/ммоль<input name="acr" type="number" step="0.1" /></label>
                  <label>ЛПНП, ммоль/л<input name="ldl" type="number" step="0.01" /></label>
                  <label>АЛТ, Б/л<input name="alt" type="number" /></label>
                  <label>АСТ, Б/л<input name="ast" type="number" /></label>
                  <label>Тромбоцитлар, ×10⁹/л<input name="plt" type="number" /></label>
                  <label>Тестостерон, нмоль/л<input name="testo" type="number" step="0.1" /></label>
                  <label>Пролактин, мМЕ/л<input name="prl" type="number" /></label>
                  <label>Гематокрит, %<input name="hct" type="number" step="0.1" /></label>
                  <label>D витамин 25-OH, нг/мл<input name="vitd" type="number" step="0.1" /></label>
                  <label>Ёғ массаси, % (InBody)<input name="pbf" type="number" step="0.1" /></label>
                  <label>Скелет мушаги, кг (InBody)<input name="smm" type="number" step="0.1" /></label>
                  <label>Висцерал ёғ даражаси<input name="vfl" type="number" step="1" /></label>
                  <label>Ҳайз цикли / соч ҳолати<input name="hair" placeholder="масалан: соч кўп тўкилади 4 ой" /></label>
                </div>
                <div className="ctplRow mt-2.5">
                  <label>Бошқа натижалар (УТТ, ҳар қандай таҳлил)<textarea name="other" /></label>
                  <TplButtons field="other" label="Бошқа натижалар" />
                </div>
              </details>
              <div className="calc" id="calc" />
            </fieldset>

            <fieldset>
              <legend><span className="gt-step" data-step="7" aria-hidden>7</span>Даволаш мақсади ва этаплари</legend>
              <label className="mb-2.5">
                Тайёр шаблон (этап ва мақсадни тўлдиради — кейин тузатиш мумкин)
                <select id="preset" defaultValue="">
                  <option value="">— танланг —</option>
                </select>
              </label>
              <div className="ctplRow">
                <label>
                  Мақсад
                  <textarea name="goal" placeholder="масалан: HbA1c ни 7% га тушириш, 3 ойда 6 кг вазн камайтириш, гипогликемияни бартараф қилиш" />
                </label>
                <TplButtons field="goal" label="Мақсад" />
              </div>
              <label className="mt-2.5">
                Режа муддати
                <select name="period" defaultValue="2 ой">
                  <option value="">белгиланмаган</option>
                  <option>10 кун</option>
                  <option>2 ҳафта</option>
                  <option>3 ҳафта</option>
                  <option>1 ой</option>
                  <option>2 ой</option>
                  <option>3 ой</option>
                  <option>6 ой</option>
                </select>
              </label>
              <div className="ctplRow mt-2.5">
                <label>
                  Даво этаплари (қисқача — дозани дастур тўлдиради)
                  <textarea name="plan" id="plan" placeholder="масалан: метформин тўхтатилади; линаглиптин; инсулин 30% камайтирилади; темир вена ичига" />
                </label>
                <TplButtons field="plan" label="Даво этаплари" />
              </div>
              <div className="chips" id="chips" />
              <span className="hint">Рўйхатдаги дорини босинг — этапларга қўшилади.</span>
              <div className="gt-grid mt-3">
                <label>
                  Бланка ёзуви
                  <select name="script" defaultValue="cyr">
                    <option value="cyr">Кирилл</option>
                    <option value="lat">Lotin</option>
                  </select>
                </label>
                <label className="flex-row items-center gap-2 text-gt-ink">
                  <input type="checkbox" name="titr" className="w-auto" /> Инсулин титрлаш жадвалини қўшиш
                </label>
              </div>
            </fieldset>

            <fieldset id="tm_box">
              <legend><span className="gt-step" data-step="8" aria-hidden>8</span>Мавзу модуллари <small>керак бўлганини танланг — бир нечтаси бирга бўлиши мумкин</small></legend>
              <div className="tmToggles" id="tm_toggles" />
              <div id="tm_mods" />
            </fieldset>

            <div className="actions">
              {/* «Сақлаш»: формадаги барча маълумот (1–8-бўлимлар, танланган таҳлиллар, шаблон тугмалари,
                  мавзу модуллари, УЗИ, Тезкор ойнасидаги танловлар, режа) бемор карточкасига — базага ёзилади */}
              <button type="button" className="gt-ico-btn" id="gtSave"><Save aria-hidden />Сақлаш</button>
              {/* ⚡ Тезкор — клиника протоколи бўйича (сунъий интеллектсиз ҳам ишлайди) */}
              <button type="button" id="tez" className="gt-tez"><Zap aria-hidden />Тезкор</button>
              <button type="button" className="primary" id="go">Ташхис ва даволаш режасини тузиш</button>
              <span className="hint" id="tm_warn" />
              <span className="hint" title="Режа: ташхис, босқич, асоратлар, хавф омиллари, дорилар, овқатланиш, ҳаракат, уйқу, назорат ва қайта кўрик санаси.">Режа: ташхис, босқич, асоратлар, хавф омиллари, дорилар, овқатланиш, ҳаракат, уйқу, назорат ва қайта кўрик санаси.</span>
            </div>
            {/* Тезкор 5.16: клиника танловлари (базада) — фақат бош шифокорга кўринади */}
            <TezkorOptions />
          </form>

          {/* Шикоят шаблонлари — модаллар формадан ташқарида (майдонлари бемор маълумотига қўшилмасин) */}
          <div className="gt-modal" id="ctplSaveModal" hidden role="dialog" aria-modal="true" aria-labelledby="ctplSaveTitle">
            <div className="gt-modal-box ctplBox">
              <header className="ctplHead">
                <h3 id="ctplSaveTitle">Шаблонни сақлаш</h3>
                <button type="button" className="ctplX" data-close aria-label="Ёпиш">×</button>
              </header>
              <label>Шаблон номи<input id="ctplName" maxLength={80} placeholder="масалан: 2-тур қандли диабет — назорат (бўш қолса, матн бошидан олинади)" /></label>
              <label>Шаблон матни<textarea id="ctplText" rows={7} placeholder="шаблон матни" /></label>
              <div className="actions" style={{ marginTop: 0 }}>
                <button type="button" className="primary" id="ctplSave">Сақлаш</button>
                <button type="button" className="ctplDanger" id="ctplDel">Ўчириш</button>
                <span className="hint" id="ctplMsg" />
              </div>
            </div>
          </div>
          <div className="gt-modal" id="ctplListModal" hidden role="dialog" aria-modal="true" aria-labelledby="ctplListTitle">
            <div className="gt-modal-box ctplBox">
              <header className="ctplHead">
                <h3 id="ctplListTitle">Сақланган шаблонлар</h3>
                <button type="button" className="ctplX" data-close aria-label="Ёпиш">×</button>
              </header>
              <input id="ctplSearch" type="search" placeholder="Шаблонни қидириш…" />
              <div className="gt-modal-body ctplList" id="ctplList" />
              <div className="ctplFoot">
                <span className="hint" id="ctplSelInfo">Бир нечта шаблонни белгиланг — матнлари майдонга қўшилади.</span>
                <button type="button" className="primary" id="ctplInsert" disabled>Танланганларни қўшиш</button>
              </div>
            </div>
          </div>

          <div className="gt-aside-col">
            <div className="alerts" id="alerts" />
            <div className="sheet">
              <div className="sheet-head">
                <h2>Бланка кўриниши</h2>
                <span className="who" id="who" />
              </div>
              <div className="sheet-body" id="out" />
              <div className="addbox" id="addbox" hidden>
                <label>
                  Шифокор қўшимчаси
                  <textarea id="addtxt" placeholder="масалан: асоратга ретинопатия қўш; гликлазидни олиб ташла; назорат 2 ҳафтада" />
                </label>
                <button type="button" id="redo">Қўшиб, қайта ёзиш</button>
              </div>
              <div className="sheet-foot">
                <button type="button" className="primary" id="word">Word бланкани юклаб олиш</button>
                <button type="button" id="gtEditPlan" disabled>Режани таҳрирлаш</button>
                <button type="button" id="saveDiagnosis">Режани тасдиқлаш</button>
                <button type="button" id="nurse" disabled>Муолажа варақаси</button>
                <span className="hint" id="status" />
                <button type="button" id="copy" disabled>Ташхисдан нусха</button>
                <button type="button" id="stop" hidden>Тўхтатиш</button>
              </div>
            </div>
          </div>
        </section>

        {/* ======================== Дорилар рўйхати ======================== */}
        <section id="drugs" hidden>
          <div className="card px-[18px] py-4">
            <p className="hint mt-0">
              Дастур даво тузганда аввал «Аптекада» белгили дориларни, кейин рўйхатдаги бошқа дориларни ишлатади. Аптекада йўқ, лекин керак дорини алоҳида таклиф қилади.
            </p>
            <div className="drop mb-[14px]" id="pdrop">
              <div className="dropText">
                <b>Клиника аптекаси рўйхатини ташланг</b>
                <span>Excel, CSV, PDF ёки расм — дорилар ўзи ажратилади, базага қўшилади ва «Аптекада» деб белгиланади</span>
              </div>
              <input type="file" id="pfile" accept=".xlsx,.xls,.ods,.csv,.txt,.docx,application/pdf,image/*" multiple hidden />
              <label className="flex-row items-center gap-1.5 text-gt-ink">
                <input type="checkbox" id="preplace" className="w-auto" /> Эски аптека белгиларини алмаштириш
              </label>
              <button type="button" id="ppick">Файл танлаш</button>
            </div>
            <div id="p_msg" className="hint mx-0 -mt-1.5 mb-3" />
            <div className="row">
              <label>Халқаро номи<input id="d_inn" placeholder="Метформин" /></label>
              <label>Савдо номлари<input id="d_trade" placeholder="Глюкофаж, Сиофор" /></label>
              <label>Шакли ва дозалари<input id="d_dose" placeholder="таб. 500/850/1000 мг" /></label>
              <label className="flex-[0_0_120px]">Макс. курс, ой<input id="d_max" type="number" min="0" placeholder="чекланмаган" /></label>
              <label className="flex-[0_0_150px]">Макс. суткалик доза, мг<input id="d_maxd" type="number" min="0" step="any" /></label>
              <label>Гуруҳ<input id="d_group" placeholder="Диабет / Инфузия / Укол" /></label>
              <label className="basis-full">
                Кўрсатма ва қарши кўрсатма (дастур шунга таянади)
                <input id="d_note" placeholder="масалан: энцефалопатия, полинейропатия, жигар; бермаслик — эмизиш, ўта сезувчанлик" />
              </label>
              <button type="button" className="primary" id="d_add">Қўшиш</button>
            </div>
            <details>
              <summary>Рўйхатни бир йўла қўшиш</summary>
              <p className="hint">Ҳар қаторда битта дори: Халқаро номи ; Савдо номлари ; Дозалар ; Гуруҳ ; Кўрсатма ва қарши кўрсатма ; Макс. курс (ой)</p>
              <textarea id="d_bulk" className="min-h-[110px]" placeholder="Метформин ; Глюкофаж, Сиофор ; таб. 500/850/1000 мг ; Диабет" />
              <div className="actions"><button type="button" id="d_bulkadd">Қаторларни қўшиш</button></div>
            </details>
            <div className="row my-3">
              <label>Қидириш<input id="d_q" placeholder="ном ёки гуруҳ" /></label>
              <label className="flex-[0_0_auto] flex-row items-center gap-1.5 text-gt-ink">
                <input type="checkbox" id="d_only" className="w-auto" /> Фақат аптекадагилар
              </label>
              <span className="hint" id="d_count" />
            </div>
            <div className="drugwrap">
              <table className="dlist">
                <thead>
                  <tr>
                    <th>Халқаро номи</th><th>Савдо номлари</th><th>Дозалар</th><th>Курс, ой</th><th>Макс. мг/сут</th>
                    <th>Аптекада</th><th>Гуруҳ</th><th>Кўрсатма / қарши кўрсатма</th><th />
                  </tr>
                </thead>
                <tbody id="d_body" />
              </table>
            </div>
            <p className="hint" id="d_msg" />
          </div>
        </section>

        {/* ========================== Лаборатория ========================== */}
        <section id="lab" hidden>
          <div className="card px-[18px] py-4">
            <p className="hint mt-0">Лаборатория нархномаси. Дастур таҳлил буюртмасини фақат шу рўйхатдан тузади ва нархини ҳисоблайди.</p>
            <div className="drop mb-3" id="ldrop">
              <div className="dropText">
                <b>Лаборатория нархномасини ташланг — <span id="ldropBr" /></b>
                <span>Excel, CSV, PDF ёки расм — таҳлиллар, нархлар ва тайёргарлик ўзи ажратилади</span>
              </div>
              <input type="file" id="lfile" accept=".xlsx,.xls,.ods,.csv,.txt,.docx,application/pdf,image/*" multiple hidden />
              <label className="flex-row items-center gap-1.5 text-gt-ink">
                <input type="checkbox" id="lreplace" className="w-auto" /> Эски нархномани алмаштириш
              </label>
              <button type="button" id="lpick">Файл танлаш</button>
            </div>
            <div id="l_msg" className="hint mx-0 -mt-1 mb-3" />
            <div className="row">
              <label>Таҳлил номи<input id="l_name" /></label>
              <label className="flex-[0_0_130px]">Тошкент нархи<input id="l_price" type="number" /></label>
              <label className="flex-[0_0_130px]">Бухоро нархи<input id="l_price_b" type="number" /></label>
              <label className="flex-[0_0_180px]">Гуруҳ<input id="l_group" placeholder="Гормонлар" /></label>
              <label>Тайёргарлик<input id="l_prep" placeholder="оч қоринга, эрталаб" /></label>
              <button type="button" className="primary" id="l_add">Қўшиш</button>
            </div>
            <div className="row my-3">
              <label>Қидириш<input id="l_q" /></label>
              <span className="hint" id="l_count" />
            </div>
            <div className="drugwrap">
              <table className="dlist">
                <thead>
                  <tr><th>Таҳлил</th><th>Тошкент, сўм</th><th>Бухоро, сўм</th><th>Гуруҳ</th><th>Тайёргарлик</th><th /></tr>
                </thead>
                <tbody id="l_body" />
              </table>
            </div>
          </div>
        </section>

        {/* =========================== Стационар =========================== */}
        <section id="stat" hidden>
          <div className="stWrap">
            <SectionNav itemsSelector=":scope > .card" titleSelector="h3" ariaLabel="Стационар бўлимлари" />
            <div className="card px-[18px] py-4">
              <div className="stHead">
                <h3 className="m-0">Бемор (вазн мажбурий)</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" id="st_fill">Асосий формадан олиш</button>
                  <button type="button" id="st_new">Янги варақа</button>
                </div>
              </div>
              <p className="hint mt-1">Маълумотлар даволаш режасида ҳам, шошилинч протоколларда ҳам ишлатилади. <span id="st_fillmsg" /></p>
              <div className="gt-grid">
                <label>Ф.И.Ш.<input id="st_name" /></label>
                <label>Вазн, кг *<input id="st_w" type="number" step="0.1" inputMode="decimal" /></label>
                <label>Ёши<input id="st_age" type="number" inputMode="numeric" /></label>
                <label>
                  Жинси
                  <select id="st_sex" defaultValue="m">
                    <option value="m">эркак</option>
                    <option value="f">аёл</option>
                  </select>
                </label>
                <label>Глюкоза, ммоль/л<input id="st_glu" type="number" step="0.1" inputMode="decimal" /></label>
                <label>Кетон (қон), ммоль/л<input id="st_ket" type="number" step="0.1" inputMode="decimal" /></label>
                <label>pH<input id="st_ph" type="number" step="0.01" inputMode="decimal" /></label>
                <label>HCO₃, ммоль/л<input id="st_hco3" type="number" step="0.1" inputMode="decimal" /></label>
                <label>Калий, ммоль/л<input id="st_k" type="number" step="0.1" inputMode="decimal" /></label>
                <label>Натрий, ммоль/л<input id="st_na" type="number" step="0.1" inputMode="decimal" /></label>
                <label>Мочевина, ммоль/л<input id="st_urea" type="number" step="0.1" inputMode="decimal" /></label>
                <label>Креатинин, мкмоль/л<input id="st_cr" type="number" inputMode="numeric" /></label>
                <label>Кальций (умумий), ммоль/л<input id="st_ca" type="number" step="0.01" inputMode="decimal" /></label>
                <label>Альбумин, г/л<input id="st_alb" type="number" inputMode="numeric" /></label>
                <label>Гемоглобин, г/л<input id="st_hb" type="number" inputMode="numeric" /></label>
                <label>АБ, мм с.у.<input id="st_bp" placeholder="90/60" /></label>
                <label>Пульс<input id="st_hr" type="number" inputMode="numeric" /></label>
                <label>Ҳарорат, °C<input id="st_t" type="number" step="0.1" inputMode="decimal" /></label>
                <label>
                  Онг
                  <select id="st_gcs" defaultValue="">
                    <option value="">аниқ</option>
                    <option value="confused">хира</option>
                    <option value="coma">кома / ютолмайди</option>
                  </select>
                </label>
                <label>
                  Юрак/буйрак етишмовчилиги, кекса
                  <select id="st_risk" defaultValue="">
                    <option value="">йўқ</option>
                    <option value="1">бор</option>
                  </select>
                </label>
                <label>
                  Ҳомиладорлик
                  <select id="st_preg" defaultValue="">
                    <option value="">йўқ</option>
                    <option value="1">ҳа</option>
                  </select>
                </label>
              </div>
              <div className="calc" id="st_calc" />
              <details className="mt-3" id="fz_flags">
                <summary>Физиотерапия учун белгилар <small className="hint">(муолажа режага тушишидан олдин қатъий текширилади)</small></summary>
                <div className="gt-signs">
                  <label><input type="checkbox" id="fz_pacer" /> кардиостимулятор / электрон имплант</label>
                  <label><input type="checkbox" id="fz_metal" /> металл имплант (муолажа соҳасида)</label>
                  <label><input type="checkbox" id="fz_tumor" /> фаол ўсма</label>
                  <label><input type="checkbox" id="fz_fever" /> иситма &gt;37,5</label>
                  <label><input type="checkbox" id="fz_infect" /> ўткир инфекция / йиринг (соҳада)</label>
                  <label><input type="checkbox" id="fz_dvt" /> чуқур вена тромбози / тромбофлебит</label>
                  <label><input type="checkbox" id="fz_bleed" /> қон кетишга мойиллик</label>
                  <label><input type="checkbox" id="fz_epi" /> эпилепсия</label>
                  <label><input type="checkbox" id="fz_ag" /> назоратсиз АГ (≥180/110)</label>
                  <label><input type="checkbox" id="fz_hf" /> декомпенсацияли юрак етишмовчилиги</label>
                  <label><input type="checkbox" id="fz_skin" /> тери зарарланиши / очиқ яра (соҳада)</label>
                  <label><input type="checkbox" id="fz_sens" /> сезувчанлик кескин пасайган</label>
                  <label><input type="checkbox" id="fz_ischemia" /> ишемия</label>
                  <label><input type="checkbox" id="fz_acute" /> ўткир яллиғланиш</label>
                  <label><input type="checkbox" id="fz_ulcer" /> фаол яра оёқда</label>
                  <label><input type="checkbox" id="fz_unstable" /> нотурғун ҳолат</label>
                  <label><input type="checkbox" id="fz_hypo" /> оғир гипогликемия хавфи</label>
                </div>
              </details>
            </div>

            <div className="card px-[18px] py-4" id="ku_box">
              <h3 className="mt-0 mb-1.5">Стационар даволаш режаси (кунлар бўйича)</h3>
              <p className="hint mt-0">Касалликларни белгиланг, кунлар сонини танланг — режа кунлар бўйича тузилади, дастур уни қатъий қоидалар билан текширади.</p>
              <div className="chips stChips" id="ku_dx" />
              <div className="gt-grid mt-2.5">
                <label>
                  Курс, кун
                  <select id="ku_days" defaultValue="7">
                    <option>5</option>
                    <option>7</option>
                    <option>10</option>
                    <option>14</option>
                  </select>
                </label>
                <label>Аллергия<input id="ku_alg" placeholder="йўқ" /></label>
                <label>Уйда ичаётган дорилари<input id="ku_home" placeholder="масалан: метформин 1000×2, лозартан 50" /></label>
              </div>
              <label className="mt-2">Шифокор кўрсатмаси (ихтиёрий)<input id="ku_note" placeholder="масалан: томчи кунига 1 тадан ошмасин; инсулин базал-болюс; тиоктик кислота 10 кун" /></label>
              <div className="stSrc mt-3">
                <span className="hint">Режа манбаи:</span>
                <label className="stCheck"><input type="radio" name="ku_src" id="ku_src_tpl" value="tpl" defaultChecked /> Шаблон асосида (тавсия)</label>
                <label className="stCheck"><input type="radio" name="ku_src" id="ku_src_ai" value="ai" /> Шаблонсиз (сунъий интеллект ўзи)</label>
                <label className="stCheck">Курс боши<input id="ku_start" type="date" className="w-auto" /></label>
              </div>
              <div id="ku_tplBox" className="mt-2">
                <div className="actions mt-0">
                  <button type="button" id="ku_tpl_find">Режани шаблондан тузиш</button>
                  <span className="hint" id="ku_tpl_msg" />
                </div>
                <div id="ku_tpl_match" className="mt-2" />
                <div id="ku_tpl_check" className="mt-2" />
              </div>
              <div className="actions">
                <button type="button" className="primary" id="ku_go">Даволаш режасини тузиш</button>
                <span className="hint" id="ku_msg" />
              </div>
              <div id="ku_alerts" className="alerts mt-2.5" />
              <div id="ku_out" />
              <div className="actions" id="ku_act" hidden>
                <button type="button" className="primary" id="ku_word">Даволаш варақаси (Word)</button>
                <button type="button" id="ku_day_word">Кун тартиби (Word)</button>
                <button type="button" id="ku_fz_word">Физиотерапия йўлланмаси (Word)</button>
                <input id="ku_fix" className="min-w-[220px] flex-1" placeholder="тузатиш: масалан «актовегинни олиб ташла»" />
                <button type="button" id="ku_redo">Тузатиб қайта тузиш</button>
              </div>
            </div>

            <div className="card mb-4 px-[18px] py-4" id="kr_box">
              <h3 className="mt-0 mb-1.5 flex items-center gap-2"><TrendingUp className="size-4 text-gt-brand" aria-hidden />Курс натижаси (беморга кўрсатилади)</h3>
              <p className="hint mt-0">1-кунни қабулда, охирги кунни чиқишда тўлдиринг. Ўзгариш ўзи ҳисобланади ва беморга Word варақ чиқарилади.</p>
              <div className="tw"><table className="t" id="kr_tbl" /></div>
              <div className="row mt-2">
                <label>Қўшимча кўрсаткич<input id="kr_new" placeholder="масалан: шиш (0–3)" /></label>
                <button type="button" id="kr_add">Қўшиш</button>
              </div>
              <div className="actions">
                <button type="button" className="primary" id="kr_word">Курс натижаси (Word)</button>
                <span className="hint" id="kr_msg" />
              </div>
            </div>
            <div className="card px-[18px] py-4">
              <h3 className="mt-0 mb-1.5">Эндокрин шошилинч ҳолатлар</h3>
              <div id="st_banner" className="al red mb-3">⚠ СИНОВ РЕЖИМИ: протоколлар клиника реаниматологи томонидан ҳали тасдиқланмаган. Ҳар бир дозани шифокор текширади.</div>
              <div id="st_apprBox" className="stAppr" hidden>
                <label className="stCheck"><input type="checkbox" id="st_appr" /> Протоколлар реаниматолог томонидан тасдиқланган</label>
                <input id="st_apprby" placeholder="Тасдиқлаган: Ф.И.Ш., лавозими" />
                <button type="button" id="st_apprsave">Сақлаш</button>
                <span className="hint" id="st_apprmsg" />
              </div>
              <p className="hint mt-0">Дозаларни сунъий интеллект эмас, қатъий формулалар ҳисоблайди. Сунъий интеллект фақат ҳолатни таҳлил қилиб, протоколни таклиф қилади.</p>
              <label>Клиник ҳолат (қисқача)<input id="st_note" placeholder="масалан: 1-тур диабет, 2 кун қусиш, қорин оғриғи" /></label>
              <div className="actions">
                <button type="button" id="st_ai">Ҳолатни таҳлил қилиш (AI)</button>
                <span className="hint" id="st_aimsg" />
              </div>
              <div id="st_aiout" />
              <div className="chips stChips mt-3" id="st_protos" />
              <div id="st_plan" className="mt-3" />
              <div className="actions" id="st_act" hidden>
                <button type="button" className="primary" id="st_word">Тайинлаш варақаси (Word)</button>
                <button type="button" id="st_save">Сақлаш</button>
                <span className="hint" id="st_msg" />
              </div>
            </div>

            <div className="card px-[18px] py-4">
              <h3 className="mt-0 mb-1.5">Инфузия калькулятори</h3>
              <div className="gt-grid">
                <label>Дори миқдори<input id="ic_amt" type="number" step="any" placeholder="50" /></label>
                <label>
                  Бирлиги
                  <select id="ic_u" defaultValue="ЕД">
                    <option value="ЕД">ЕД</option>
                    <option value="мг">мг</option>
                    <option value="мкг">мкг</option>
                    <option value="ммоль">ммоль</option>
                  </select>
                </label>
                <label>Умумий ҳажм, мл<input id="ic_vol" type="number" step="any" placeholder="50" /></label>
                <label>Доза<input id="ic_dose" type="number" step="any" placeholder="0.1" /></label>
                <label>
                  Доза бирлиги
                  <select id="ic_du" defaultValue="kgh">
                    <option value="kgh">…/кг/соат</option>
                    <option value="h">…/соат</option>
                    <option value="kgmin">…/кг/дақиқа</option>
                    <option value="min">…/дақиқа</option>
                  </select>
                </label>
                <label>
                  Томчи/мл
                  <select id="ic_drop" defaultValue="20">
                    <option value="20">20 (макро)</option>
                    <option value="60">60 (микро)</option>
                  </select>
                </label>
              </div>
              <div className="note mt-2" id="ic_out">Миқдор, ҳажм ва дозани киритинг.</div>
            </div>

            <div className="card px-[18px] py-4">
              <div className="stHead">
                <h3 className="m-0">Сақланган варақалар</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="stCheck"><input type="checkbox" id="st_histMine" defaultChecked /> фақат очиқ бемор: <b id="st_histPt">—</b></label>
                  <button type="button" id="st_histRefresh">Янгилаш</button>
                  <span className="hint" id="st_histMsg" />
                </div>
              </div>
              <div id="st_hist" className="stHist mt-2.5" />
            </div>
          </div>
        </section>

        {/* =========================== Созламалар =========================== */}
        <section id="sets" hidden>
          <SectionNav itemsSelector=":scope > .card" titleSelector="h3" ariaLabel="Созламалар бўлимлари" />
          <div className="card px-[18px] py-4">
            <h3 className="mt-0 mb-1.5">Видео ҳаволалар (QR-код)</h3>
            <p className="hint mt-0">
              Беморга эслатмада QR-код чиқади: ташхисга қараб тегишли видеога олиб боради. Ҳавола бўш бўлса, умумий канал ҳаволаси ишлатилади; у ҳам бўш бўлса — QR чиқмайди.
            </p>
            <div className="gt-grid grid-cols-1">
              <label>Умумий канал (YouTube/Instagram)<input id="v_general" placeholder="https://youtube.com/@..." /></label>
              <label>Қандли диабет (E10–E14, R73)<input id="v_diabet" /></label>
              <label>Қалқонсимон без (E01–E07)<input id="v_thyroid" /></label>
              <label>Семизлик (E66)<input id="v_obesity" /></label>
              <label>Анемия (D50–D64)<input id="v_anemia" /></label>
              <label>Эркаклар саломатлиги (N48, F52, E29, E23)<input id="v_men" /></label>
              <label>Буйрак (N18)<input id="v_kidney" /></label>
            </div>
            <div className="actions">
              <button type="button" className="primary" id="v_save">Сақлаш</button>
              <span className="hint" id="v_msg" />
            </div>
          </div>
          <div className="card mt-4 px-[18px] py-4">
            <h3 className="mt-0 mb-1.5">Бухоро филиали бланкаси</h3>
            <p className="hint mt-0">
              Бухоро филиали учун шапка расмини юкланг (Тошкент бланкаси каби, кенг PNG/JPG). Юкланмагунча Бухоро ҳужжатларида стандарт Бухоро бланкаси чиқади.
            </p>
            <div className="actions mt-0">
              <input type="file" id="buxLogo" accept="image/*" className="w-auto" />
              <span className="hint" id="buxMsg" />
            </div>
          </div>
          <div className="card mt-4 px-[18px] py-4">
            <h3 className="mt-0 mb-1.5">Клиника протоколлари</h3>
            <p className="hint mt-0">Дастур ташхис ва даво тузганда шу қоидаларга қатъий амал қилади. Ҳар бир протоколни алоҳида сарлавҳа билан ёзинг.</p>
            <textarea id="proto" className="min-h-80 text-[13.5px]" />
            <div className="actions">
              <button type="button" className="primary" id="proto_save">Протоколларни сақлаш</button>
              <span className="hint" id="proto_msg" />
            </div>
          </div>
          <div className="card mt-4 px-[18px] py-4" id="sd_box">
            <h3 className="mt-0 mb-1.5">Стационар дорилари</h3>
            <p className="hint mt-0">Стационар режаси ФАҚАТ шу базадаги дорилардан тузилади. Амбулатор «Дорилар рўйхати»дан алоҳида. Ёзиш — муҳаррир (бош шифокор ёки катта ҳамшира).</p>
            <div className="drop" id="sd_drop">
              <div className="dropText"><b>Рўйхатни файлдан юклаш</b><span>Excel, CSV, Word, PDF ёки расм — дастур ажратади, сақлашдан олдин текширасиз</span></div>
              <label className="stCheck"><input type="checkbox" id="sd_replace" /> эски рўйхатни алмаштириш</label>
              <input type="file" id="sd_file" multiple accept=".xlsx,.xls,.ods,.csv,.txt,.docx,.pdf,image/*" className="w-auto" />
            </div>
            <div className="hint mt-2" id="sd_fmsg" aria-live="polite" />
            <div id="sd_review" className="mt-2" />
            <div className="gt-grid mt-3">
              <label>Халқаро номи<input id="sd_inn" placeholder="Тиоктик кислота" /></label>
              <label>Савдо номи<input id="sd_savdo" placeholder="Берлитион 600" /></label>
              <label>Шакли<select id="sd_shakl" defaultValue="ампула"><option>ампула</option><option>флакон</option><option>шприц-ручка</option><option>эритма</option></select></label>
              <label>Кучи<input id="sd_kuch" placeholder="600 мг / 24 мл" /></label>
              <label>Йўллар<input id="sd_yol" placeholder="в/и томчилаб, в/и оқимда" /></label>
              <label>Гуруҳ<input id="sd_guruh" placeholder="Нейропатия" /></label>
              <label>Далил<select id="sd_dalil" defaultValue="B"><option>A</option><option>B</option><option>C</option></select></label>
              <label>Қарши кўрсатма<input id="sd_qarshi" placeholder="ҳомиладорлик, эмизиш" /></label>
              <label>Эритма мослиги<input id="sd_mos" placeholder="фақат NaCl 0,9%" /></label>
              <label>Нарх<input id="sd_narx" type="number" min="0" /></label>
              <label>Қолдиқ (бўш — номаълум)<input id="sd_qoldiq" type="number" min="0" /></label>
            </div>
            <div className="actions">
              <button type="button" className="primary" id="sd_add">Қўшиш</button>
              <button type="button" id="sd_pick">Дорилар рўйхатидан танлаш</button>
              <span className="hint" id="sd_msg" />
            </div>
            <div id="sd_pickbox" className="mt-2" />
            <div className="drugwrap mt-2">
              <table className="dlist">
                <thead><tr><th>Халқаро номи</th><th>Савдо</th><th>Шакл / кучи</th><th>Йўл</th><th>Далил</th><th>Қолдиқ</th><th>Ҳолат</th><th /></tr></thead>
                <tbody id="sd_body" />
              </table>
            </div>
          </div>
          <div className="card mt-4 px-[18px] py-4" id="tp_box">
            <h3 className="mt-0 mb-1.5">Стационар курс шаблонлари</h3>
            <p className="hint mt-0">Бош шифокорнинг тайёр курслари (масалан «Полинейропатия — 10 кун»). Дастур ҳар бир беморга шу шаблонлар асосида шахсий режа тузади. Ёзиш — муҳаррир, ўқиш — барча шифокорлар.</p>
            <div className="drop" id="tp_drop">
              <div className="dropText"><b>Шаблон файлини ташланг</b><span>Word (.docx), PDF, Excel/CSV, расм ёки матн — бир файлда бир нечта шаблон бўлиши мумкин</span></div>
              <input type="file" id="tp_file" multiple accept=".docx,.pdf,.xlsx,.xls,.ods,.csv,.txt,image/*" className="w-auto" />
            </div>
            <span className="hint" id="tp_msg" />
            <div id="tp_review" className="mt-2" />
            <div id="tp_lib" className="mt-3" />
          </div>
          <div className="card mt-4 px-[18px] py-4" id="fa_box">
            <h3 className="mt-0 mb-1.5">Физиотерапия аппаратлари</h3>
            <p className="hint mt-0">Режага фақат шу реестрдаги ФАОЛ аппаратлар тушади. Ёзиш — муҳаррир.</p>
            <div className="gt-grid">
              <label>Аппарат номи<input id="fa_nomi" placeholder="Алмаг-01" /></label>
              <label>Тури<select id="fa_turi" defaultValue="магнитотерапия" /></label>
              <label>Хона<input id="fa_xona" placeholder="Физио-1" /></label>
              <label>Сони<input id="fa_soni" type="number" min="1" defaultValue="1" /></label>
              <label>Одатий сеанс, дақ<input id="fa_seans" type="number" min="1" defaultValue="15" /></label>
              <label>Иш вақти<input id="fa_vaqt" placeholder="09:00–17:00" defaultValue="09:00–17:00" /></label>
              <label>Кўрсатма<input id="fa_kursatma" placeholder="полинейропатия, шиш" /></label>
              <label>Қарши кўрсатма<input id="fa_qarshi" placeholder="кардиостимулятор, ўсма" /></label>
              <label>Далил<select id="fa_dalil" defaultValue="C"><option>A</option><option>B</option><option>C</option></select></label>
            </div>
            <div className="actions">
              <button type="button" className="primary" id="fa_add">Қўшиш</button>
              <span className="hint" id="fa_msg" />
            </div>
            <div className="drugwrap mt-2">
              <table className="dlist">
                <thead><tr><th>Номи</th><th>Тури</th><th>Хона</th><th>Сони</th><th>Сеанс</th><th>Иш вақти</th><th>Далил</th><th>Ҳолат</th><th /></tr></thead>
                <tbody id="fa_body" />
              </table>
            </div>
          </div>
        </section>

        {/* =========================== Текширувлар =========================== */}
        <section id="exam" hidden>
          <div className="card px-[18px] py-4">
            <div className="tabs mb-3 inline-flex" id="exType">
              <button type="button" aria-selected="true" data-t="report">УТТ / рентген / МРТ / КТ хулосаси</button>
              <button type="button" aria-selected="false" data-t="inbody">InBody</button>
              <button type="button" aria-selected="false" data-t="image">Снимок (тасвир)</button>
            </div>
            <p className="hint mt-0" id="exHint" />
            <div className="drop" id="exDrop">
              <div className="dropText">
                <b>Файлни шу ерга ташланг</b>
                <span>расм, скриншот (Ctrl+V), PDF, Word (.docx) ёки матн</span>
              </div>
              <input type="file" id="exFile" accept="image/*,application/pdf,.txt,.docx" multiple hidden />
              <button type="button" id="exPick">Файл танлаш</button>
            </div>
            <label className="mt-2.5">
              Клиник савол ёки изоҳ (ихтиёрий)
              <input id="exQ" placeholder="масалан: қалқонсимон без тугуни назорати, семизлик дастурининг 2-ойи" />
            </label>
            <div className="files" id="exList" />
            <div id="exOut" className="mt-[14px]" />
            <div className="actions" id="exAct" hidden>
              <button type="button" className="primary" id="exWord">Word хулоса</button>
              <button type="button" id="exAdd">Бемор маълумотига қўшиш</button>
              <span className="hint" id="exMsg" />
            </div>
          </div>
        </section>

        {/* ============================= Назорат ============================= */}
        <section id="rev" hidden>
          <div className="card mb-4 px-[18px] py-4" id="tzj_box">
            <h3 className="mt-0 mb-1.5 flex items-center gap-2"><Zap className="size-4 text-gt-brand" aria-hidden />Тезкор журнали</h3>
            <p className="hint mt-0">Ҳар бир Word бланка — бир қатор (исмсиз): режим, протоколлар, МКБ, шифокор қўшган ва олиб ташлаган дорилар, огоҳлантиришлар. Ойда бир марта Excel га юкланг.</p>
            <div className="gt-grid">
              <label>Дан<input id="tzj_from" type="date" /></label>
              <label>Гача<input id="tzj_to" type="date" /></label>
            </div>
            <div className="actions">
              <button type="button" className="primary" id="tzj_xlsx">Excel га юклаш</button>
              <span className="hint" id="tzj_msg" />
            </div>
          </div>
          <div className="card mb-4 px-[18px] py-4" id="cl_box">
            <h3 className="mt-0 mb-1.5">Ўзгаришлар журнали</h3>
            <p className="hint mt-0">Ҳар бир чиқаришдан кейин бир қатор: нима ўзгарди, синов натижаси ва ким чиқарди. Шифокорларга қисқа хабар «Ташхис ва даво» тепасида кўрсатилади.</p>
            <div className="gt-grid">
              <label>Сана<input id="cl_date" type="date" /></label>
              <label>Версия<input id="cl_ver" placeholder="масалан: v1.1" /></label>
              <label>Чиқарди<input id="cl_by" placeholder="Ф.И.Ш." /></label>
              <label>Синов беморлари (5 тадан)<select id="cl_pat" defaultValue="5"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option><option>0</option></select></label>
            </div>
            <label className="mt-2.5">Нима ўзгарди *<textarea id="cl_sum" rows={3} placeholder="масалан: Принстон + ФДЭ-5, тестостерон текширувлари, E11.9" /></label>
            <label className="mt-2.5">Шифокорларга хабар (нимага эътибор бериш керак)<textarea id="cl_note" rows={2} placeholder="масалан: юрак хавфи ўрта бўлса ФДЭ-5 олдидан кардиолог — дастур қизил огоҳлантиради" /></label>
            <div className="mt-2.5 text-[12.5px] font-medium text-gt-muted">Ҳар қадамдан кейин текшириш</div>
            <div className="gt-signs" id="cl_checks" />
            <div className="actions">
              <button type="button" className="primary" id="cl_save">Журналга ёзиш</button>
              <span className="hint" id="cl_msg" />
            </div>
            <div className="tw mt-3"><table className="t"><thead><tr><th>Сана</th><th>Версия</th><th>Нима ўзгарди</th><th>Синов</th><th>Чиқарди</th><th /></tr></thead><tbody id="cl_list" /></table></div>
          </div>
          <div className="card px-[18px] py-4">
            <h3 className="mt-0 mb-1.5">Бланкалар ва текширувлар</h3>
            <p className="hint mt-0">Шифокорлар юклаб олган бланкалар ва беморлар бўйича текширувлар.</p>
            <div className="row mb-2.5">
              <label>
                Шифокор бўйича
                <select id="r_doc" defaultValue="">
                  <option value="">барчаси</option>
                </select>
              </label>
              <span className="hint" id="r_count" />
            </div>
            <div className="drugwrap">
              <table className="dlist">
                <thead>
                  <tr><th>Сана</th><th>Шифокор</th><th>Бемор</th><th>Туғилган йили</th><th>Кўриш</th></tr>
                </thead>
                <tbody id="r_body" />
              </table>
            </div>
          </div>
          <div className="card mt-4 px-[18px] py-4">
            <h3 className="mt-0 mb-1.5">Энг кўп таклиф қилинган дорилар</h3>
            <p className="hint mt-0">Стационар базасида йўқлиги учун режага ёзилмаган, лекин дастур таклиф қилган дорилар — қайсини стационарга сотиб олиш кераклигини кўрсатади.</p>
            <div className="tw"><table className="t"><thead><tr><th>Дори</th><th>Неча марта</th><th>Охирги сана</th></tr></thead><tbody id="r_taklif" /></table></div>
          </div>
        </section>
      </main>
      <div id="reviewModal" className="gt-review-overlay" hidden>
        <section className="gt-review-dialog" role="dialog" aria-modal="true" aria-labelledby="reviewTitle">
          <header className="gt-review-dialog-head">
            <h2 id="reviewTitle">Бемор бланкаси</h2>
            <button type="button" id="reviewClose" aria-label="Ёпиш">Ёпиш</button>
          </header>
          <div id="reviewPreview" className="gt-review-dialog-body" />
        </section>
      </div>
    </div>
  );
}

export default memo(GormonikTashxis);

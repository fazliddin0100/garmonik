'use client';

import { useEffect, useMemo, useState } from 'react';
import LabOrderPanel from '@/components/laboratory/LabOrderPanel';
import { parseOtherLabResults } from '@/lib/gormonik-plus/other-lab-results';
import { downloadGormonikDocx, loadGormonikDocxAssets, type GormonikWordBlock } from '@/lib/gormonik-plus/word-export';
import { buildPatientPlanBlocks } from '@/lib/gormonik-plus/word-plan-template';
import { BookOpen, CheckCircle2, ClipboardList, FileImage, FileText, LoaderCircle, Pill, Settings, ShieldCheck, Sparkles, Stethoscope, Table2, Trash2, Upload } from 'lucide-react';
import type { PharmacyProduct } from '@/lib/pharmacy/types';

type Tab = 'qabul' | 'dorilar' | 'laboratoriya' | 'tekshiruv' | 'arxiv' | 'nazorat' | 'sozlama';
type Visit = { id: string; patient_name: string; patient_byear: string; category: string; pending: boolean; clinical_data: Record<string, unknown>; diagnosis_data: Record<string, unknown>; created_at: string };
type Drug = { id?: string; inn: string; trade: string; dose: string; group_name: string; note: string; pharmacy: boolean; max_months: number | null; max_daily_dose: number | null };
type PrescriptionItem = { id: string; product_id: string; name: string; unit: string; type: string; dose: string; route: string; schedule: string; duration: string; quantity: string; instructions: string };
type FieldTemplate = { id: string; title: string; content: string };
type DiagnosisSuggestion = { diagnosis: string; category: string; goal: string; period: string; plan: string; report: string; basis: string };
const emptyDiagnosis = { diagnosis: '', goal: '', period: '', plan: '', category: 'Консультация', report: '' };
const blankDrug: Drug = { inn: '', trade: '', dose: '', group_name: '', note: '', pharmacy: false, max_months: null, max_daily_dose: null };
function normalizePrescriptions(value: unknown): PrescriptionItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Partial<PrescriptionItem>;
    if (typeof row.name !== 'string' || !row.name.trim()) return [];
    return [{
      id: typeof row.id === 'string' ? row.id : `prescription-${index}`,
      product_id: typeof row.product_id === 'string' ? row.product_id : '',
      name: row.name,
      unit: typeof row.unit === 'string' ? row.unit : '',
      type: typeof row.type === 'string' ? row.type : '',
      dose: typeof row.dose === 'string' ? row.dose : '',
      route: typeof row.route === 'string' ? row.route : '',
      schedule: typeof row.schedule === 'string' ? row.schedule : '',
      duration: typeof row.duration === 'string' ? row.duration : '',
      quantity: typeof row.quantity === 'string' ? row.quantity : '',
      instructions: typeof row.instructions === 'string' ? row.instructions : '',
    }];
  });
}
const fields = [
  ['age','Ёши'], ['sex','Жинси'], ['weight','Вазн, кг'], ['height','Бўй, см'], ['waist','Бел айланаси, см'], ['bp','Қон босими'], ['pulse','Пульс, /дақ'], ['allergy','Аллергия'], ['complaint','Шикоят ва анамнез'], ['objective','Объектив кўрик (қисқача)'], ['dmtype','Диабет тури'], ['preg','Ҳомиладорлик'], ['hair','Ҳайз цикли / соч ҳолати'],
  ['hba1c','HbA1c, %'], ['glucose','Глюкоза, ммоль/л'], ['insulin','Инсулин, мкМЕ/мл'], ['c_peptide','С-пептид'], ['tsh','ТТГ, мМЕ/л'], ['ft4','Эркин Т4'], ['tpo','Анти-ТПО'], ['hemoglobin','Гемоглобин, г/л'], ['creatinine','Креатинин, мкмоль/л'], ['ferritin','Ферритин'], ['mcv','MCV'], ['b12','B12'], ['vitamin_d','D витамин 25-OH'], ['gad','Анти-GAD'], ['ketones','Кетон, ммоль/л'], ['potassium','Калий, ммоль/л'], ['sodium','Натрий, ммоль/л'], ['calcium','Кальций, ммоль/л'], ['phosphorus','Фосфор'], ['acr','Альбумин/креатинин'], ['ldl','ЛПНП'], ['alt','АЛТ'], ['testosterone','Тестостерон'], ['prolactin','Пролактин'], ['hematocrit','Гематокрит, %'], ['pbf','Ёғ массаси, % (InBody)'], ['smm','Скелет мушаги, кг (InBody)'], ['visceral_fat','Висцерал ёғ даражаси'], ['other_labs','Бошқа натижалар'],
] as const;
const resultKeys = new Set(['hba1c','glucose','insulin','c_peptide','tsh','ft4','tpo','hemoglobin','creatinine','ferritin','mcv','b12','vitamin_d','gad','ketones','potassium','sodium','calcium','phosphorus','acr','ldl','alt','testosterone','prolactin','hematocrit','pbf','smm','visceral_fat']);
const missingResultSuggestions = (label:string) => [`Юкланган ҳужжатда «${label}» натижаси топилмади`, `«${label}» натижасини ҳужжатдан қўлда текшириш керак`, `«${label}» натижасини қўлда киритиш кутилмоқда`];
const templateFields = new Set(['allergy','complaint','objective']);
function normalizeFieldTemplates(value:unknown):Record<string,FieldTemplate[]> {
  if(!value||typeof value!=='object'||Array.isArray(value))return {};
  const allowed=new Set(['allergy','complaint','objective']);
  return Object.fromEntries(Object.entries(value as Record<string,unknown>).filter(([key])=>allowed.has(key)).map(([key,items])=>[key,Array.isArray(items)?items.flatMap((item,index)=>{
    if(typeof item==='string'&&item.trim())return [{id:`legacy-${key}-${index}`,title:`Шаблон ${index+1}`,content:item.trim()}];
    if(!item||typeof item!=='object')return [];
    const template=item as Partial<FieldTemplate>;
    if(typeof template.content!=='string'||!template.content.trim())return [];
    return [{id:typeof template.id==='string'?template.id:`${key}-${index}`,title:typeof template.title==='string'&&template.title.trim()?template.title.trim():`Шаблон ${index+1}`,content:template.content.trim()}];
  }).slice(0,30):[]]));
}
const tabs: { id: Tab; label: string; icon: typeof Stethoscope }[] = [
  { id:'qabul',label:'Бемор',icon:Stethoscope }, { id:'dorilar',label:'Дорилар рўйхати',icon:Pill }, { id:'sozlama',label:'Созламалар',icon:Settings }, { id:'laboratoriya',label:'Лаборатория',icon:Table2 }, { id:'tekshiruv',label:'Текширувлар',icon:FileText }, { id:'arxiv',label:'Архив',icon:BookOpen }, { id:'nazorat',label:'Назорат',icon:ClipboardList },
];
const cls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500';
const card = 'rounded-2xl border border-slate-200 bg-white p-4 sm:p-5';

export default function DoctorGormonikPlusPanel() {
  const [tab,setTab] = useState<Tab>('qabul');
  const [clinical,setClinical] = useState<Record<string,string>>({});
  const [diagnosis,setDiagnosis] = useState<Record<string,string>>({ ...emptyDiagnosis });
  const [diagnosisSuggestions,setDiagnosisSuggestions] = useState<DiagnosisSuggestion[]>([]);
  const [diagnosisSuggestBusy,setDiagnosisSuggestBusy] = useState(false);
  const [diagnosisSuggestNote,setDiagnosisSuggestNote] = useState('');
  const [patient,setPatient] = useState({name:'',year:''});
  const [visits,setVisits] = useState<Visit[]>([]);
  const [drugs,setDrugs] = useState<Drug[]>([]);
  const [pharmacyProducts,setPharmacyProducts] = useState<PharmacyProduct[]>([]);
  const [prescriptions,setPrescriptions] = useState<PrescriptionItem[]>([]);
  const [drug,setDrug] = useState<Drug>(blankDrug);
  const [search,setSearch] = useState('');
  const [pharmacySearch,setPharmacySearch] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [settings,setSettings] = useState<{protocols:Record<string,string>;videos:Record<string,string>}>({protocols:{},videos:{}});
  const [fieldTemplates,setFieldTemplates] = useState<Record<string,FieldTemplate[]>>({});
  const [templateSavingKey,setTemplateSavingKey] = useState<string | null>(null);
  const [templateMessage,setTemplateMessage] = useState<Record<string,string>>({});
  const [templateSaveField,setTemplateSaveField] = useState<string | null>(null);
  const [templateName,setTemplateName] = useState('');
  const [reviews,setReviews] = useState<{id:string;patient_name:string;reviewed:boolean;note:string}[]>([]);
  const [extractBusy,setExtractBusy] = useState(false);
  const [extractMessage,setExtractMessage] = useState('');
  const [hasExtractedReport,setHasExtractedReport] = useState(false);
  const [extractedFields,setExtractedFields] = useState<Set<string>>(new Set());
  const [activeSuggestion,setActiveSuggestion] = useState<string | null>(null);
  const num = (k:string) => {
    const raw = clinical[k]?.trim().replace(',', '.');
    if (!raw) return Number.NaN;
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) ? value : Number.NaN;
  };
  const bmi = num('weight') && num('height') ? num('weight') / ((num('height')/100) ** 2) : 0;
  const homa = num('glucose') && num('insulin') ? num('glucose') * num('insulin') / 22.5 : 0;
  const age=num('age'), cr=num('creatinine')/88.4, female=clinical.sex?.toLowerCase().startsWith('a') || clinical.sex?.toLowerCase().startsWith('f');
  const egfr = age && cr ? 142 * Math.min(cr/(female?0.7:0.9),1) ** (female?-0.241:-0.302) * Math.max(cr/(female?0.7:0.9),1) ** -1.2 * 0.9938 ** age * (female?1.012:1) : 0;
  const alerts = [
    num('glucose') < 3.9 && 'Glyukoza 3.9 mmol/L dan past: shoshilinch klinik baholash zarur.',
    num('glucose') > 15 && 'Glyukoza 15 mmol/L dan yuqori: ketoatsidoz xavfini shifokor baholasin.',
    num('ketones') >= 1.5 && 'Keton 1.5 mmol/L yoki yuqori: zudlik bilan klinik baholash zarur.',
    num('potassium') >= 6 && 'Kaliy 6 mmol/L yoki yuqori: shoshilinch klinik baholash zarur.',
    num('hemoglobin') < 70 && 'Gemoglobin 70 g/L dan past: shoshilinch klinik baholash zarur.',
    egfr > 0 && egfr < 15 && 'eGFR 15 dan past: shoshilinch mutaxassis baholashi zarur.',
    num('hematocrit') > 54 && 'Gematokrit 54% dan yuqori: rejani shifokor qayta baholasin.',
  ].filter((x): x is string => Boolean(x));
  const filteredDrugs = useMemo(()=>drugs.filter(d=>`${d.inn} ${d.trade} ${d.group_name}`.toLowerCase().includes(search.toLowerCase())),[drugs,search]);
  const matchingPharmacyProducts = useMemo(()=>{
    const q=pharmacySearch.trim().toLocaleLowerCase();
    return pharmacyProducts.filter(product=>`${product.name} ${product.group} ${product.type} ${product.category}`.toLocaleLowerCase().includes(q));
  },[pharmacyProducts,pharmacySearch]);
  const filteredPharmacyProducts = matchingPharmacyProducts.slice(0,100);
  async function load() {
    const [v,d,s,r,p] = await Promise.all([
      fetch('/api/doctor/gormonik-plus/visits').then(x=>x.json()), fetch('/api/doctor/gormonik-plus/drugs').then(x=>x.json()), fetch('/api/doctor/gormonik-plus/settings').then(x=>x.json()), fetch('/api/doctor/gormonik-plus/reviews').then(x=>x.json()), fetch('/api/clinic-data/pharmacy-products',{cache:'no-store'}).then(x=>x.json()),
    ]).catch(()=>[{}, {}, {}, {}, {}]);
    setVisits(v.visits ?? []); setDrugs(d.items ?? []); setSettings({protocols:(s.settings?.protocols ?? {}) as Record<string,string>,videos:(s.settings?.videos ?? {}) as Record<string,string>}); setFieldTemplates(normalizeFieldTemplates(s.settings?.field_templates)); setReviews(r.reviews ?? []);
    setPharmacyProducts(Array.isArray(p.data)?p.data:[]);
  }
  useEffect(()=>{ void load(); },[]);
  function openVisit(v:Visit) {
    setHasExtractedReport(false);
    setActiveSuggestion(null);
    setDiagnosisSuggestions([]);
    setDiagnosisSuggestNote('');
    setPatient({name:v.patient_name,year:v.patient_byear});
    setClinical(Object.fromEntries(Object.entries(v.clinical_data ?? {}).map(([k,x])=>[k,String(x ?? '')])));
    setDiagnosis({
      ...emptyDiagnosis,
      ...Object.fromEntries(Object.entries(v.diagnosis_data ?? {}).filter(([key])=>key!=='prescriptions').map(([k,x])=>[k,String(x ?? '')])),
    } as Record<string,string>);
    setPrescriptions(normalizePrescriptions(v.diagnosis_data?.prescriptions));
    setTab('qabul');
  }
  function hasLabFindings(data: Record<string, string>) {
    return Object.entries(data).some(([key, value]) => (resultKeys.has(key) || key === 'other_labs') && String(value ?? '').trim());
  }
  function clearDiagnosisFields() {
    const hadFindings = hasLabFindings(clinical) || Boolean(clinical.complaint?.trim() || clinical.objective?.trim());
    setDiagnosis({ ...emptyDiagnosis, category: diagnosis.category || 'Консультация' });
    setDiagnosisSuggestions([]);
    setDiagnosisSuggestNote(hadFindings
      ? 'Аввалги ташхис тозаланди. Натижалар асосида AI қораламаси олинмоқда…'
      : 'Аввалги ташхис тозаланди. Натижалар бўлса, «AI: ташхис таклифи»ни босинг.');
    if (hadFindings) {
      window.setTimeout(() => { void suggestDiagnosisFromResults(); }, 0);
    }
  }
  async function suggestDiagnosisFromResults() {
    if (!hasLabFindings(clinical) && !clinical.complaint?.trim() && !clinical.objective?.trim()) {
      setDiagnosisSuggestNote('Аввал таҳлил натижаларини юкланг ёки клиник майдонларни тўлдиринг.');
      return;
    }
    setDiagnosisSuggestBusy(true);
    setDiagnosisSuggestNote('');
    try {
      const form = new FormData();
      form.set('action', 'suggest-diagnosis');
      form.set('clinical', JSON.stringify({
        patient_name: patient.name,
        patient_byear: patient.year,
        clinical_data: clinical,
        previous_diagnosis_cleared: !diagnosis.diagnosis?.trim(),
        current_category: diagnosis.category,
      }));
      const response = await fetch('/api/doctor/gormonik-plus/assist', { method: 'POST', body: form });
      const data = await response.json() as { suggestions?: DiagnosisSuggestion[]; review_note?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? 'AI ташхис таклифини олиб бўлмади');
      setDiagnosisSuggestions(data.suggestions ?? []);
      setDiagnosisSuggestNote(data.review_note || ((data.suggestions?.length ?? 0) ? 'Қораламалар тайёр. Қўллаш, ўзгартириш ёки ўчириш мумкин.' : 'Етарли маълумот йўқ — қўлда киритинг.'));
    } catch (error) {
      setDiagnosisSuggestNote(error instanceof Error ? error.message : 'AI ташхис таклифини олиб бўлмади');
    } finally {
      setDiagnosisSuggestBusy(false);
    }
  }
  function applyDiagnosisSuggestion(item: DiagnosisSuggestion) {
    setDiagnosis(previous => ({
      ...previous,
      diagnosis: item.diagnosis || previous.diagnosis,
      category: item.category || previous.category,
      goal: item.goal || previous.goal,
      period: item.period || previous.period,
      plan: item.plan || previous.plan,
      report: item.report || previous.report,
    }));
    setDiagnosisSuggestNote('Таклиф майдонларга қўйилди. Керак бўлса қўлда тўлдиринг ёки ўзгартиринг.');
  }
  async function extractResults(files: File[]) {
    if (!files.length) return;
    setExtractBusy(true);
    setHasExtractedReport(false);
    setExtractMessage('PDF/расм таҳлил қилинмоқда…');
    try {
      const form = new FormData();
      form.set('action', 'extract-results');
      files.forEach(file => form.append('files', file));
      const response = await fetch('/api/doctor/gormonik-plus/assist', { method: 'POST', body: form });
      const data = await response.json() as {
        patient_name?: string;
        patient_byear?: string;
        clinical?: Record<string, string>;
        review_note?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? 'PDF/расмдан маълумот олинмади');
      const values = Object.entries(data.clinical ?? {}).filter(([, value]) => typeof value === 'string' && value.trim());
      setClinical(previous => ({ ...previous, ...Object.fromEntries(values) }));
      setExtractedFields(new Set(values.map(([key]) => key)));
      setHasExtractedReport(true);
      if (data.patient_name || data.patient_byear) {
        setPatient(previous => ({ name: data.patient_name?.trim() || previous.name, year: data.patient_byear?.trim() || previous.year }));
      }
      setExtractMessage(`${values.length} та майдон тўлдирилди. ${data.review_note ?? 'Қийматларни асл ҳужжат билан солиштиринг.'}`);
    } catch (error) {
      setExtractMessage(error instanceof Error ? error.message : 'AI хизматига уланиб бўлмади');
    } finally {
      setExtractBusy(false);
    }
  }
  async function saveCurrentFieldTemplate(key:string) {
    const content=clinical[key]?.trim();
    const title=templateName.trim();
    if(!content)return;
    if(!title){setTemplateMessage(previous=>({...previous,[key]:'Шаблон номини киритинг'}));return;}
    const current=fieldTemplates[key]??[];
    if(current.some(item=>item.content===content)){setTemplateMessage(previous=>({...previous,[key]:'Бу матн аллақачон шаблон сифатида сақланган'}));return;}
    const template:FieldTemplate={id:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,title,content};
    const next={...fieldTemplates,[key]:[...current,template].slice(-30)};
    setTemplateSavingKey(key);setTemplateMessage(previous=>({...previous,[key]:''}));
    try {
      const response=await fetch('/api/doctor/gormonik-plus/settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({field_templates:next})});
      const data=await response.json().catch(()=>({})) as {error?:string};
      if(!response.ok)throw new Error(data.error??'Шаблонни сақлаб бўлмади');
      setFieldTemplates(next);
      setTemplateMessage(previous=>({...previous,[key]:'Шаблон базага сақланди'}));
      setTemplateSaveField(null);setTemplateName('');
    } catch(error) { setTemplateMessage(previous=>({...previous,[key]:error instanceof Error?error.message:'Шаблонни сақлаб бўлмади'})); }
    finally { setTemplateSavingKey(null); }
  }
  async function saveVisit(pending=false) {
    if (!patient.name.trim()) { setMessage('Bemor ismini kiriting'); return; }
    setBusy(true); setMessage('');
    try { const res=await fetch('/api/doctor/gormonik-plus/visits',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({patient_name:patient.name,patient_byear:patient.year,category:diagnosis.category,pending,clinical_data:clinical,diagnosis_data:{...diagnosis,prescriptions}})}); const data=await res.json(); if(!res.ok) throw new Error(data.error); setMessage('Tashrif bazaga saqlandi'); await load(); }
    catch(e){setMessage(e instanceof Error?e.message:'Saqlashda xatolik');} finally{setBusy(false);}
  }
  function addPrescription(product:PharmacyProduct) {
    setPrescriptions(previous=>previous.some(item=>item.product_id===product.id)?previous:[...previous,{id:`rx-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,product_id:product.id,name:product.name,unit:product.unit,type:product.type,dose:'',route:'',schedule:'',duration:'',quantity:'',instructions:''}]);
  }
  function updatePrescription(id:string,key:Exclude<keyof PrescriptionItem,'id'|'product_id'|'name'|'unit'|'type'>,value:string) {
    setPrescriptions(previous=>previous.map(item=>item.id===id?{...item,[key]:value}:item));
  }
  async function saveDrug() {
    if(!drug.inn.trim()){setMessage('Dori nomi (INN)ni kiriting');return;}
    const res=await fetch('/api/doctor/gormonik-plus/drugs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:drug})}); const data=await res.json(); if(res.ok){setDrugs(data.items??[]);setDrug(blankDrug);setMessage('Dori saqlandi');}else setMessage(data.error??'Xatolik');
  }
  async function importSheet(file:File) {
    try { const XLSX=await import('xlsx'); const wb=XLSX.read(await file.arrayBuffer()); const rows=XLSX.utils.sheet_to_json<Record<string,unknown>>(wb.Sheets[wb.SheetNames[0]]); const items=rows.map(r=>({inn:String(r.INN??r.inn??r['Dori nomi']??r.name??'').trim(),trade:String(r.trade??r['Savdo nomi']??''),dose:String(r.dose??r['Doza']??''),group_name:String(r.group_name??r['Guruh']??''),note:String(r.note??r['Izoh']??''),pharmacy:false,max_months:null,max_daily_dose:null})).filter(x=>x.inn); const res=await fetch('/api/doctor/gormonik-plus/drugs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items})});const data=await res.json();if(!res.ok)throw new Error(data.error);setDrugs(data.items);setMessage(`${items.length} ta dori import qilindi`); }catch(e){setMessage(e instanceof Error?e.message:'Faylni o‘qib bo‘lmadi');}
  }
  async function saveSettings(){const res=await fetch('/api/doctor/gormonik-plus/settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(settings)});setMessage(res.ok?'Sozlamalar saqlandi':'Sozlamalar saqlanmadi');}
  async function addReview(){if(!patient.name.trim()){setMessage('Avval bemor ismini kiriting');return;}const r=await fetch('/api/doctor/gormonik-plus/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({patient_name:patient.name})});if(r.ok){setMessage('Blankalar nazoratiga qo‘shildi');await load();}}
  async function exportWord(){
    if(!patient.name.trim()){setMessage('Word ҳужжати учун бемор исмини киритинг');return;}
    const blocks=buildPatientPlanBlocks({
      patient:{name:patient.name,year:patient.year},
      clinical,
      diagnosis,
      prescriptions,
      alerts,
      includePatientMemo:true,
    });
    downloadGormonikDocx(blocks,`Gormonik-${patient.name.replace(/[\\/:*?"<>|]/g,'-')||'bemor'}.docx`,await loadGormonikDocxAssets());
    setMessage('Word ҳужжат клиника намунаси бўйича юклаб олинди');
  }
  async function exportPrescriptionWord(){
    if(!prescriptions.length){setMessage('Retseptga avval dori qo‘shing');return;}
    if(!patient.name.trim()){setMessage('Retsept uchun bemor ismini kiriting');return;}
    const blocks:GormonikWordBlock[]=[
      {type:'table',headers:[],rows:[[`Ф.И.Ш.: ${patient.name}`,`Сана: ${new Date().toLocaleDateString('uz-UZ')}`],[`Туғилган йили: ${patient.year||'—'}`,`Ташхис: ${diagnosis.diagnosis||'—'}`]]},
      {type:'heading',text:'ДОРИ ТАЙИНЛОВИ'},
      {type:'table',headers:['Дори','Доза','Қабул йўли','Қабул тартиби','Муддати','Миқдори','Кўрсатма'],rows:prescriptions.map(item=>[`${item.name} ${item.type}`.trim(),item.dose,item.route,item.schedule,item.duration,`${item.quantity} ${item.unit}`.trim(),item.instructions])},
      {type:'paragraph',text:'Шифокор: ____________________     Сана: ______________'},
    ];
    downloadGormonikDocx(blocks,`Retsept-${patient.name.replace(/[\\/:*?"<>|]/g,'-')||'bemor'}.docx`,await loadGormonikDocxAssets());
  }

  return <section className="gormonik-plus-page space-y-4">
    <header className={`${card} ui-card-lift flex flex-wrap items-center justify-between gap-3`}><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-700 to-teal-600 text-sm font-bold text-white shadow-md shadow-emerald-700/25">Г+</span><div><h1 className="font-display text-xl font-bold text-slate-900">Ташхис ва даво</h1><p className="mt-1 text-sm text-slate-500">Гормоник Плюс — таҳлилдан ташхис, дори тайинлови ва Word бланкагача</p></div></div><div className="flex flex-wrap gap-2"><button onClick={()=>void exportWord()} className="ui-btn ui-btn-primary cta-pulse">Word ҳужжат</button><button onClick={()=>void exportPrescriptionWord()} disabled={!prescriptions.length} className="ui-btn ui-btn-ghost disabled:cursor-not-allowed disabled:opacity-50">Рецептни Word’га</button></div></header>
    <nav className="flex gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white/90 p-1 shadow-sm">{tabs.map(t=><button key={t.id} onClick={()=>setTab(t.id)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition duration-300 ${tab===t.id?'bg-gradient-to-r from-emerald-800 to-emerald-600 text-white shadow-md shadow-emerald-700/20':'text-slate-600 hover:-translate-y-0.5 hover:bg-emerald-50'}`}><t.icon className="size-3.5"/>{t.label}</button>)}</nav>
    {message&&<p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
    {alerts.length>0&&tab==='qabul'&&<div className="space-y-2">{alerts.map(a=><p key={a} className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">⚠ {a}</p>)}</div>}
    {tab==='qabul'&&<div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="space-y-4">
      <div className={`${card} overflow-hidden border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/70`}>
        <div className="relative rounded-xl border-2 border-dashed border-emerald-200 bg-white/80 px-4 py-6 text-center transition-colors hover:border-emerald-500 hover:bg-emerald-50/50 sm:px-6 sm:py-8">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
            <Upload className="size-7" strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-lg font-bold text-slate-900">
            <FileImage className="size-5 text-emerald-700" aria-hidden="true" />
            <span>Таҳлилни шу ерга ташланг</span>
          </div>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">PDF ёки расмдан натижалар майдонларга ажратилади. AI тўлдирган сариқ майдонларни шифокор текширади.</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2" aria-label="Қўлланадиган файл турлари">
            {['PDF', 'JPG', 'PNG', 'WEBP'].map(format=><span key={format} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold tracking-wide text-slate-500">{format}</span>)}
          </div>
          <label className={`relative mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-within:ring-4 focus-within:ring-emerald-200 ${extractBusy?'pointer-events-none opacity-60':''}`}>
            {extractBusy?<LoaderCircle className="size-4 animate-spin" aria-hidden="true"/>:<Upload className="size-4" aria-hidden="true"/>}
            {extractBusy?'Таҳлил қилинмоқда…':'Файл танлаш'}
            <input className="sr-only" type="file" accept="application/pdf,image/jpeg,image/png,image/webp,image/gif" multiple disabled={extractBusy} onChange={event=>{const files=Array.from(event.target.files??[]);if(files.length)void extractResults(files);event.currentTarget.value='';}} />
          </label>
          <p className="mt-3 text-xs text-slate-500">Бир нечта файлни бирга танлаш мумкин</p>
        </div>
        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3 text-left">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <p className="text-xs leading-5 text-slate-600">AI файлдаги маълумотларни Claude API орқали ажратади. Натижаларни ва клиник қарорни шифокор тасдиқлайди.</p>
        </div>
        {extractBusy&&<p role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"><Sparkles className="size-4" aria-hidden="true"/>Файл таҳлил қилиниб, натижалар ажратилмоқда…</p>}
        {!extractBusy&&extractMessage&&<p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true"/>{extractMessage}</p>}
      </div>
      <div className={`${card} grid gap-3 sm:grid-cols-2`}>
        <label className="text-sm">Ф.И.Ш.<input className={`${cls} mt-1`} value={patient.name} onChange={e=>setPatient({...patient,name:e.target.value})}/></label>
        <label className="text-sm">Туғилган йили<input className={`${cls} mt-1`} value={patient.year} onChange={e=>setPatient({...patient,year:e.target.value})}/></label>
      </div>
      <div className={`${card} grid gap-3 sm:grid-cols-2 lg:grid-cols-3`}>
        {fields.map(([key,label])=>{
          const wide=['allergy','complaint','objective','other_labs'].includes(key);
          const showSuggestions=activeSuggestion===key&&!clinical[key]?.trim()&&resultKeys.has(key)&&hasExtractedReport;
          return <div key={key} className={`text-sm text-slate-600 ${wide?'sm:col-span-2 lg:col-span-3':''}`}>
            <label htmlFor={`clinical-${key}`}>{label}</label>
            {key==='sex'||key==='dmtype'||key==='preg'?<select id={`clinical-${key}`} className={`${cls} mt-1 ${extractedFields.has(key)?'bg-yellow-50 border-amber-400':''}`} value={clinical[key]??''} onChange={e=>setClinical({...clinical,[key]:e.target.value})}>{(key==='sex'?['','эркак','аёл']:key==='dmtype'?['','номаълум','1-тур','2-тур','LADA','MODY','Гестацион','Предиабет','Иккиламчи']:['йўқ','ҳа']).map(option=><option key={option} value={option}>{option||'—'}</option>)}</select>:['complaint','objective','allergy','other_labs'].includes(key)?<textarea id={`clinical-${key}`} className={`${cls} mt-1 resize-y leading-6 ${key==='other_labs'?'min-h-72 whitespace-pre-wrap':''} ${extractedFields.has(key)?'bg-yellow-50 border-amber-400':''}`} rows={key==='other_labs'?12:4} placeholder={key==='other_labs'?'Қолган таҳлил натижалари, меъёрлари ва изоҳлар шу ерда кўринади…':''} value={clinical[key]??''} onFocus={()=>setActiveSuggestion(null)} onChange={e=>setClinical({...clinical,[key]:e.target.value})}/>:<input id={`clinical-${key}`} className={`${cls} mt-1 ${extractedFields.has(key)?'bg-yellow-50 border-amber-400':''}`} value={clinical[key]??''} onFocus={()=>{if(resultKeys.has(key)&&!clinical[key]?.trim())setActiveSuggestion(key);else setActiveSuggestion(null);}} onChange={e=>setClinical({...clinical,[key]:e.target.value})}/>}
            {key==='other_labs'&&Boolean(clinical.other_labs?.trim())&&<div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-emerald-50/70 px-3 py-2"><div><p className="text-xs font-semibold text-emerald-900">Бошқа натижалар — тушунарли жадвал</p><p className="mt-0.5 text-[11px] text-slate-500">Изоҳлар натижани талқин қилмайди; қийматларни лаборатория меъёрлари билан шифокор баҳолайди.</p></div><span className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-slate-600">{parseOtherLabResults(clinical.other_labs).length} та кўрсаткич</span></div><div className="overflow-x-auto"><table className="min-w-[760px] w-full text-left text-xs"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">Таҳлил</th><th className="px-3 py-2">Натижа ва бирлик</th><th className="px-3 py-2">Гуруҳ</th><th className="px-3 py-2">Содда изоҳ</th></tr></thead><tbody className="divide-y divide-slate-100">{parseOtherLabResults(clinical.other_labs).map((item,index)=><tr key={`${item.name}-${index}`} className="align-top"><td className="whitespace-normal px-3 py-2 font-semibold text-slate-800">{item.name}</td><td className="whitespace-normal px-3 py-2 font-medium tabular-nums text-slate-700">{item.value||'—'}</td><td className="whitespace-normal px-3 py-2 text-slate-600">{item.group}</td><td className="min-w-72 whitespace-normal px-3 py-2 leading-5 text-slate-600">{item.purpose}</td></tr>)}</tbody></table></div></div>}
            {showSuggestions&&<div className="mt-1.5 rounded-xl border border-emerald-100 bg-white p-2 shadow-lg" role="group" aria-label={`${label}: киритиш вариантлари`}>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Киритиш вариантлари · натижа қиймати эмас</p>
              {missingResultSuggestions(label).map(suggestion=><button key={suggestion} type="button" onClick={()=>{setClinical(previous=>({...previous,[key]:suggestion}));setActiveSuggestion(null);}} className="block w-full rounded-lg px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-800">{suggestion}</button>)}
            </div>}
            {templateFields.has(key)&&<div className="mt-2 space-y-2">
              {(fieldTemplates[key]??[]).length>0&&<select aria-label={`${label}: сақланган шаблонни танлаш`} className={`${cls} text-xs`} value="" onChange={event=>{const template=fieldTemplates[key].find(item=>item.id===event.target.value);if(template)setClinical(previous=>({...previous,[key]:template.content}));}}><option value="">Сақланган шаблондан танлаш…</option>{fieldTemplates[key].map(template=><option key={template.id} value={template.id}>{template.title}</option>)}</select>}
              {Boolean(clinical[key]?.trim())&&<div className="flex flex-wrap items-center gap-2">
                {templateSaveField===key?<div className="flex w-full flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-2">
                  <input autoFocus className="min-w-48 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500" value={templateName} onChange={event=>setTemplateName(event.target.value)} placeholder="Шаблон номи (масалан: қалқонсимон без шикояти)"/>
                  <button type="button" disabled={templateSavingKey===key} onClick={()=>void saveCurrentFieldTemplate(key)} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">{templateSavingKey===key?'Сақланмоқда…':'Шаблонни сақлаш'}</button>
                  <button type="button" onClick={()=>{setTemplateSaveField(null);setTemplateName('');}} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">Бекор қилиш</button>
                </div>:<button type="button" onClick={()=>{setTemplateSaveField(key);setTemplateName('');setTemplateMessage(previous=>({...previous,[key]:''}));}} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">Шаблон сифатида сақлаш</button>}
                {templateMessage[key]&&<span role="status" className="text-xs text-emerald-700">{templateMessage[key]}</span>}
              </div>}
            </div>}
          </div>;
        })}
      </div>
      <section className={`${card} space-y-4`} aria-labelledby="doctor-prescriptions-title">
        <div><div className="flex items-center gap-2"><Pill className="size-5 text-emerald-700"/><h2 id="doctor-prescriptions-title" className="font-semibold text-slate-900">Дори тайинлови</h2></div><p className="mt-1 text-xs leading-5 text-slate-500">Дорихона каталогидан танланг. Доза, қабул тартиби ва муддатни шифокор киритади; каталог бу қийматларни автоматик белгиламайди.</p></div>
        <div className="relative">
          <label htmlFor="prescription-product-search" className="text-sm font-medium text-slate-700">Дори қидириш <span className="font-normal text-slate-500">({pharmacyProducts.length.toLocaleString('uz-UZ')} та каталог ёзуви)</span></label>
          <input id="prescription-product-search" className={`${cls} mt-1`} placeholder="Дори номи, гуруҳи ёки турини ёзинг…" value={pharmacySearch} onChange={event=>setPharmacySearch(event.target.value)} />
          {pharmacySearch.trim()&&<div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            {filteredPharmacyProducts.map(product=>{const added=prescriptions.some(item=>item.product_id===product.id);return <div key={product.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5 last:border-0"><div className="min-w-0"><p className="text-sm font-medium text-slate-800">{product.name}</p><p className="mt-0.5 text-xs text-slate-500">{[product.type,product.group,product.unit&&`Ўлчов: ${product.unit}`,product.packageCount>1&&`№${product.packageCount}`].filter(Boolean).join(' · ')}</p></div><button type="button" disabled={added} onClick={()=>addPrescription(product)} className="shrink-0 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50">{added?'Рецептда бор':'Рецептга қўшиш'}</button></div>;})}
            {!matchingPharmacyProducts.length&&<p className="px-3 py-4 text-sm text-slate-500">Бу ном бўйича дори топилмади.</p>}
            {matchingPharmacyProducts.length>100&&<p className="sticky bottom-0 bg-slate-50 px-3 py-2 text-xs text-slate-500">{matchingPharmacyProducts.length.toLocaleString('uz-UZ')} та натижадан дастлабки 100 таси кўрсатилди. Қидирувни аниқлаштиринг.</p>}
          </div>}
          {!pharmacyProducts.length&&<p className="mt-2 text-xs text-amber-700">Дорихона каталоги юкланмади. Саҳифани янгилаб кўринг.</p>}
        </div>
        <div className="space-y-3">
          {prescriptions.map((item,index)=><article key={item.id} className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3 sm:p-4">
            <div className="mb-3 flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-slate-900">{index+1}. {item.name}</p><p className="mt-0.5 text-xs text-slate-500">{[item.type,item.unit].filter(Boolean).join(' · ')}</p></div><button type="button" onClick={()=>setPrescriptions(previous=>previous.filter(row=>row.id!==item.id))} className="rounded-lg px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50">Олиб ташлаш</button></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs text-slate-600">Доза<input className={`${cls} mt-1`} value={item.dose} placeholder="Шифокор киритади" onChange={event=>updatePrescription(item.id,'dose',event.target.value)}/></label>
              <label className="text-xs text-slate-600">Қабул йўли<select className={`${cls} mt-1`} value={item.route} onChange={event=>updatePrescription(item.id,'route',event.target.value)}><option value="">Танланг</option>{['Ичиш учун','Инъекция','Томчилатиб юбориш','Суртиш учун','Ингаляция','Бошқа'].map(option=><option key={option}>{option}</option>)}</select></label>
              <label className="text-xs text-slate-600">Қабул тартиби<input className={`${cls} mt-1`} value={item.schedule} placeholder="Масалан, шифокор белгилайди" onChange={event=>updatePrescription(item.id,'schedule',event.target.value)}/></label>
              <label className="text-xs text-slate-600">Давомийлиги<input className={`${cls} mt-1`} value={item.duration} placeholder="Муддатни киритинг" onChange={event=>updatePrescription(item.id,'duration',event.target.value)}/></label>
              <label className="text-xs text-slate-600">Миқдори<input className={`${cls} mt-1`} value={item.quantity} placeholder="Сони ва ўлчов бирлиги" onChange={event=>updatePrescription(item.id,'quantity',event.target.value)}/></label>
              <label className="text-xs text-slate-600">Қўшимча кўрсатма<input className={`${cls} mt-1`} value={item.instructions} placeholder="Ихтиёрий" onChange={event=>updatePrescription(item.id,'instructions',event.target.value)}/></label>
            </div>
          </article>)}
          {!prescriptions.length&&<p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500">Ҳали дори тайинлови қўшилмаган.</p>}
        </div>
        {prescriptions.length>0&&<p className="text-xs text-slate-500">{prescriptions.length} та дори тайинлови. Ташрифни сақлаганда бемор тарихига қўшилади.</p>}
      </section>
      {(() => {
        const readyForDiagnosis = hasLabFindings(clinical) || hasExtractedReport;
        const hasLoadedDiagnosis = Boolean(diagnosis.diagnosis?.trim());
        if (readyForDiagnosis) {
          return (
            <div className={`${card} flex flex-wrap items-center justify-between gap-3 border-violet-100 bg-violet-50/40`}>
              <div>
                <p className="text-sm font-semibold text-violet-950">2-қабул: лабораториядан қайтиб келди</p>
                <p className="mt-1 text-xs leading-5 text-violet-900/80">
                  {hasLoadedDiagnosis
                    ? 'Сақланган ташхис ва таҳлил натижалари бор. Кейинги қадам — ташхис қўйиш / янгилаш.'
                    : 'Таҳлил натижалари юкланган. Бемор ташхис олиш учун қайтиб келган.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const section = document.getElementById('doctor-diagnosis-section');
                  section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  if (!diagnosis.diagnosis?.trim()) void suggestDiagnosisFromResults();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                Ташхис қўйиш
              </button>
            </div>
          );
        }
        return (
          <div className={card}>
            <LabOrderPanel
              mode="order"
              patient={{
                name: patient.name,
                year: patient.year,
                complaint: clinical.complaint ?? '',
                objective: clinical.objective ?? '',
                clinical_data: clinical,
              }}
              onOrderSaved={() => { void saveVisit(true); }}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-500">Нархнома ва буюртмалар тарихи «Лаборатория» бўлимида.</p>
              <button type="button" onClick={()=>setTab('laboratoriya')} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Лабораторияга ўтиш
              </button>
            </div>
          </div>
        );
      })()}
      </div>
      <div className="space-y-4">
      <div className={`${card} grid gap-3 sm:grid-cols-3`}>
        <div className="rounded-xl bg-sky-50 p-3">BMI: <b>{bmi?bmi.toFixed(1):'—'}</b></div>
        <div className="rounded-xl bg-amber-50 p-3">HOMA-IR: <b>{homa?homa.toFixed(2):'—'}</b></div>
        <div className="rounded-xl bg-violet-50 p-3">eGFR (taxminiy): <b>{egfr?egfr.toFixed(1):'—'}</b></div>
        <p className="sm:col-span-3 text-xs text-slate-500">Ҳисоблар клиник қарор ўрнини босмайди; натижани шифокор текширади.</p>
      </div>
      <div id="doctor-diagnosis-section" className={`${card} grid gap-3 sm:grid-cols-2`}>
        <div className="sm:col-span-2 rounded-xl border border-violet-100 bg-violet-50/60 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-violet-950">2-қабул: таҳлил натижаларидан ташхис қораламаси</p>
              <p className="mt-1 text-xs leading-5 text-violet-900/80">Аввалги ташхисни тозаланг → AI натижаларни ўқиб қоралама беради. Қўшиш, ўзгартириш ва ўчириш сизда.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={clearDiagnosisFields} className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-50">Ташхисни тозалаш</button>
              <button type="button" disabled={diagnosisSuggestBusy} onClick={()=>void suggestDiagnosisFromResults()} className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-60">
                {diagnosisSuggestBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                {diagnosisSuggestBusy ? 'AI ўқияпти…' : 'AI: ташхис таклифи'}
              </button>
            </div>
          </div>
          {diagnosisSuggestNote ? <p className="mt-2 text-xs leading-5 text-violet-900">{diagnosisSuggestNote}</p> : null}
          {diagnosisSuggestions.length > 0 ? (
            <div className="mt-3 space-y-2">
              {diagnosisSuggestions.map((item, index) => (
                <div key={`${item.diagnosis}-${index}`} className="rounded-xl border border-violet-100 bg-white p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-2">
                      <input className={cls} value={item.diagnosis} onChange={e=>setDiagnosisSuggestions(prev=>prev.map((row,i)=>i===index?{...row,diagnosis:e.target.value}:row))} placeholder="Ташхис қораламаси" />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <select className={cls} value={item.category} onChange={e=>setDiagnosisSuggestions(prev=>prev.map((row,i)=>i===index?{...row,category:e.target.value}:row))}>{['Консультация','Диабет','Қалқонсимон без','Семизлик','Текширув','Бошқа'].map(x=><option key={x}>{x}</option>)}</select>
                        <input className={cls} value={item.goal} onChange={e=>setDiagnosisSuggestions(prev=>prev.map((row,i)=>i===index?{...row,goal:e.target.value}:row))} placeholder="Мақсад" />
                        <input className={cls} value={item.period} onChange={e=>setDiagnosisSuggestions(prev=>prev.map((row,i)=>i===index?{...row,period:e.target.value}:row))} placeholder="Назорат муддати" />
                        <input className={cls} value={item.basis} onChange={e=>setDiagnosisSuggestions(prev=>prev.map((row,i)=>i===index?{...row,basis:e.target.value}:row))} placeholder="Асос (қайси натижа)" />
                      </div>
                      <textarea className={cls} rows={2} value={item.plan} onChange={e=>setDiagnosisSuggestions(prev=>prev.map((row,i)=>i===index?{...row,plan:e.target.value}:row))} placeholder="Даволаш режаси қораламаси" />
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={()=>applyDiagnosisSuggestion(item)} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800">Қўллаш</button>
                      <button type="button" aria-label="Таклифни ўчириш" onClick={()=>setDiagnosisSuggestions(prev=>prev.filter((_,i)=>i!==index))} className="rounded-lg border border-slate-200 px-2.5 py-2 text-slate-400 hover:border-rose-200 hover:text-rose-600"><Trash2 className="size-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={()=>setDiagnosisSuggestions([])} className="text-xs font-semibold text-violet-800 hover:underline">Барча таклифларни ўчириш</button>
            </div>
          ) : null}
        </div>
        <label className="text-sm">Бўлим/тур<select className={`${cls} mt-1`} value={diagnosis.category} onChange={e=>setDiagnosis({...diagnosis,category:e.target.value})}>{['Консультация','Диабет','Қалқонсимон без','Семизлик','Текширув','Бошқа'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="text-sm">Ташхис<input className={`${cls} mt-1`} value={diagnosis.diagnosis} onChange={e=>setDiagnosis({...diagnosis,diagnosis:e.target.value})}/></label>
        <label className="text-sm">Даволаш мақсади<input className={`${cls} mt-1`} value={diagnosis.goal} onChange={e=>setDiagnosis({...diagnosis,goal:e.target.value})}/></label>
        <label className="text-sm">Назорат муддати<input className={`${cls} mt-1`} value={diagnosis.period} onChange={e=>setDiagnosis({...diagnosis,period:e.target.value})}/></label>
        <label className="text-sm sm:col-span-2">Даволаш режаси<textarea className={`${cls} mt-1`} rows={4} value={diagnosis.plan} onChange={e=>setDiagnosis({...diagnosis,plan:e.target.value})}/></label>
        <label className="text-sm sm:col-span-2">Қўшимча ҳисобот / кўрик натижаси<textarea className={`${cls} mt-1`} rows={3} value={diagnosis.report} onChange={e=>setDiagnosis({...diagnosis,report:e.target.value})}/></label>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <button disabled={busy} onClick={()=>void saveVisit()} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">{busy?'Сақланмоқда…':'Ташрифни сақлаш'}</button>
          <button onClick={()=>void saveVisit(true)} className="rounded-xl border px-4 py-2 text-sm">Таҳлил кутилмоқда</button>
          <button onClick={()=>void addReview()} className="rounded-xl border px-4 py-2 text-sm">Назоратга қўшиш</button>
        </div>
      </div>
      </div>
    </div>}
    {tab==='dorilar'&&<div className="space-y-4">
      <div className={`${card} grid gap-2 sm:grid-cols-2 lg:grid-cols-4`}><h2 className="sm:col-span-2 lg:col-span-4 font-semibold">Шифокорнинг қўшимча дори маълумотлари</h2>{(['inn','trade','dose','group_name','note'] as const).map(k=><input key={k} className={cls} placeholder={{inn:'INN / dori nomi *',trade:'Savdo nomi',dose:'Doza',group_name:'Guruh',note:'Izoh'}[k]} value={drug[k]} onChange={e=>setDrug({...drug,[k]:e.target.value})}/>)}<input className={cls} type="number" placeholder="Maks. muddat (oy)" value={drug.max_months??''} onChange={e=>setDrug({...drug,max_months:Number(e.target.value)||null})}/><input className={cls} type="number" placeholder="Maks. sutkalik doza" value={drug.max_daily_dose??''} onChange={e=>setDrug({...drug,max_daily_dose:Number(e.target.value)||null})}/><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={drug.pharmacy} onChange={e=>setDrug({...drug,pharmacy:e.target.checked})}/> Dorixona belgisi</label><button onClick={()=>void saveDrug()} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm text-white">Dori saqlash</button><label className="cursor-pointer rounded-xl border px-3 py-2 text-sm">Excel/CSV import<input className="hidden" type="file" accept=".xlsx,.xls,.csv" onChange={e=>e.target.files?.[0]&&void importSheet(e.target.files[0])}/></label></div>
      <div className={card}><h2 className="font-semibold">Шифокорнинг қўшимча дорилари</h2><input className={`${cls} mt-3`} placeholder="Qo‘shimcha dori qidirish" value={search} onChange={e=>setSearch(e.target.value)}/><div className="mt-3 divide-y">{filteredDrugs.map(d=><div key={d.id??d.inn} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span><b>{d.inn}</b> {d.trade&&`· ${d.trade}`} <span className="text-slate-500">{d.dose} {d.group_name}</span>{d.pharmacy&&<span className="ml-2 text-emerald-700">Dorixonada</span>}</span><button onClick={async()=>{await fetch(`/api/doctor/gormonik-plus/drugs?id=${d.id}`,{method:'DELETE'});await load();}} className="text-rose-600">O‘chirish</button></div>)}</div>{!filteredDrugs.length&&<p className="mt-3 text-sm text-slate-500">Qo‘shimcha dori yozuvi topilmadi.</p>}</div>
      <div className={`${card} space-y-3`}><div><h2 className="font-semibold">Дорихонадаги дорилар каталоги</h2><p className="mt-1 text-xs text-slate-500">Юкланган каталогдан қидиринг ва бемор қабулидаги дори тайинловига қўшинг.</p></div><input className={cls} placeholder="Дори номи, гуруҳи ёки тури бўйича қидиринг" value={pharmacySearch} onChange={event=>setPharmacySearch(event.target.value)}/><p className="text-xs text-slate-500">{pharmacyProducts.length.toLocaleString('uz-UZ')} та ёзув · қидирувда {matchingPharmacyProducts.length.toLocaleString('uz-UZ')} та мос келди</p><div className="divide-y rounded-xl border border-slate-100">{filteredPharmacyProducts.map(product=>{const added=prescriptions.some(item=>item.product_id===product.id);return <div key={product.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5"><div className="min-w-0"><p className="text-sm font-medium text-slate-800">{product.name}</p><p className="mt-0.5 text-xs text-slate-500">{[product.type,product.group,product.unit,product.packageCount>1&&`№${product.packageCount}`].filter(Boolean).join(' · ')}</p></div><button type="button" disabled={added} onClick={()=>addPrescription(product)} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50">{added?'Retseptda bor':'Retseptga qo‘shish'}</button></div>;})}{pharmacySearch.trim()&&!matchingPharmacyProducts.length&&<p className="px-3 py-4 text-sm text-slate-500">Mos dori topilmadi.</p>}</div>{matchingPharmacyProducts.length>100&&<p className="text-xs text-slate-500">Биринчи 100 та кўрсатилмоқда; аниқроқ қидиринг.</p>}</div>
    </div>}
    {tab==='laboratoriya'&&(
      <LabOrderPanel
        mode="all"
        patient={{
          name: patient.name,
          year: patient.year,
          complaint: clinical.complaint ?? '',
          objective: clinical.objective ?? '',
          clinical_data: clinical,
        }}
      />
    )}
    {tab==='tekshiruv'&&<div className={card}><h2 className="font-semibold">Текширувлар ва ҳисобот</h2><p className="my-2 text-sm text-slate-500">PDF ёки расмдаги таҳлил натижасини «Бемор» бўлимида юкланг. AI кўрсаткичларни ажратади; ҳар бир қийматни шифокор текширади. Матн/CSV натижаларини қуйида қўшиш мумкин.</p><label className="mb-3 block text-sm">Текширув тури<select className={`${cls} mt-1`} value={diagnosis.category} onChange={e=>setDiagnosis({...diagnosis,category:e.target.value})}>{['Консультация','InBody','Расм натижаси','Таҳлил ҳисоботи','Бошқа'].map(x=><option key={x}>{x}</option>)}</select></label><input className={`${cls} mb-3`} type="file" accept=".txt,.csv,text/plain,text/csv" onChange={e=>{const file=e.target.files?.[0];if(file)void file.text().then(text=>setDiagnosis(prev=>({...prev,report:`${prev.report}${prev.report?'\n':''}${text}`})));}}/><textarea className={cls} rows={8} placeholder="Шифокор киритадиган кўрик / текширув хулосаси" value={diagnosis.report} onChange={e=>setDiagnosis({...diagnosis,report:e.target.value})}/><button onClick={()=>void saveVisit()} className="mt-3 rounded-xl bg-emerald-700 px-4 py-2 text-sm text-white">Бемор маълумотини сақлаш</button></div>}
    {tab==='arxiv'&&<div className={`${card} divide-y`}><h2 className="mb-2 font-semibold">Tashriflar arxivi</h2>{visits.map(v=><div key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><b>{v.patient_name}</b><span className="ml-2 text-sm text-slate-500">{v.patient_byear} · {v.category} · {new Date(v.created_at).toLocaleString('uz-UZ')}</span>{v.pending&&<span className="ml-2 text-xs text-amber-700">kutilmoqda</span>}</div><div className="flex gap-2"><button onClick={()=>openVisit(v)} className="rounded-lg border px-3 py-1.5 text-sm">Ochish</button><button onClick={async()=>{await fetch(`/api/doctor/gormonik-plus/visits?id=${v.id}`,{method:'DELETE'});await load();}} className="rounded-lg border px-3 py-1.5 text-sm text-rose-600">O‘chirish</button></div></div>)}{!visits.length&&<p className="py-6 text-sm text-slate-500">Arxiv bo‘sh.</p>}</div>}
    {tab==='nazorat'&&<div className={`${card} divide-y`}><h2 className="mb-2 font-semibold">Blankalar nazorati</h2>{reviews.map(r=><div key={r.id} className="flex items-center justify-between gap-3 py-3"><span>{r.patient_name}</span><button onClick={async()=>{await fetch(`/api/doctor/gormonik-plus/reviews?id=${r.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({reviewed:!r.reviewed,note:r.note})});await load();}} className="rounded-lg border px-3 py-1.5 text-sm">{r.reviewed?'Ko‘rib chiqildi':'Ko‘rib chiqildi deb belgilash'}</button></div>)}{!reviews.length&&<p className="py-6 text-sm text-slate-500">Nazorat ro‘yxati bo‘sh.</p>}</div>}
    {tab==='sozlama'&&<div className={`${card} grid gap-4 md:grid-cols-2`}><label className="text-sm">Protokollar<textarea className={`${cls} mt-1`} rows={10} value={settings.protocols.text??''} onChange={e=>setSettings({...settings,protocols:{...settings.protocols,text:e.target.value}})}/></label><label className="text-sm">Foydali video havolalari<textarea className={`${cls} mt-1`} rows={10} value={settings.videos.text??''} onChange={e=>setSettings({...settings,videos:{...settings.videos,text:e.target.value}})}/></label><button onClick={()=>void saveSettings()} className="w-fit rounded-xl bg-emerald-700 px-4 py-2 text-sm text-white">Sozlamalarni saqlash</button></div>}
  </section>;
}

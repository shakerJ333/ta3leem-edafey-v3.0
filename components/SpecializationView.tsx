
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import DataTable from './DataTable';

const SUBJECTS = [
  "اللغة العربية", "اللغة الإنجليزية", "التربية الإسلامية", "الاجتماعيات", 
  "التاريخ", "الجغرافيا", "الرياضيات", "العلوم", "الاحياء", "الكيمياء", 
  "الفيزياء", "علوم الأرض", "الحاسوب", "التربية المهنية", "التربية الرياضية", 
  "التربية الفنية", "معلم صف", "تربية طفل", "الثقافة المالية", "التجميل", "التربية الخاصة"
];

const DEFAULT_COLUMNS = [
  "الرقم", "الاسم", "الرقم الوطني", "اللواء", "المنطقة", "المؤهل العلمي", 
  "التخصص", "دبلوم تأهيل", "علامة الامتحان", "سنة التخرج", "علامة المؤهل", 
  "الحالة الاجتماعية", "رقم الهاتف1", "رقم الهاتف2", "المدرسة", "سبب التكليف", 
  "تاريخ المباشرة", "تاريخ الانفكاك", "قبل عامين", "قبل عام", "أيام العمل", "أيام العمل الكلي"
];

const STORAGE_KEY_PREFIX = 'bawabat_qasr_faqqu_v2_';
const FINANCIAL_STORAGE_KEY = 'bawabat_financial_claims_v1_store';

const createInitialRows = (count: number) => 
  Array.from({ length: count }, (_, i) => ({
    id: String(i + 1),
    ...Object.fromEntries(DEFAULT_COLUMNS.slice(1).map(col => [col, '']))
  }));

interface SpecializationViewProps {
  title: string;
  color?: string;
  initialSubject?: string;
  initialSearch?: string;
  columnWidths: Record<string, number>;
  onColumnWidthChange: (newWidths: Record<string, number>) => void;
  onBack: () => void;
}

const SpecializationView: React.FC<SpecializationViewProps> = ({ 
  title, color, initialSubject, initialSearch, columnWidths, onColumnWidthChange, onBack 
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubject || SUBJECTS[0]);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch || '');
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [filters, setFilters] = useState({ district: '', area: '', school: '', reason: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(new Date());
  
  const storageKey = `${STORAGE_KEY_PREFIX}${title}`;
  const saveTimeoutRef = useRef<any>(null);
  const isDirtyRef = useRef(false);
  
  const [dataStore, setDataStore] = useState<Record<string, any[]>>(() => {
    const savedData = localStorage.getItem(storageKey);
    if (savedData) {
      try { return JSON.parse(savedData); } catch (e) { console.error(e); }
    }
    return {};
  });

  // نظام الطوارئ: الحفظ فوراً عند محاولة إغلاق الصفحة
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current) {
        // حفظ فوري قبل الإغلاق
        localStorage.setItem(storageKey, JSON.stringify(dataStore));
        syncToFinancialClaims(dataStore[selectedSubject] || []);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dataStore, selectedSubject, storageKey]);

  useEffect(() => {
    if (initialSubject) setSelectedSubject(initialSubject);
    if (initialSearch) setSearchQuery(initialSearch);
  }, [initialSubject, initialSearch]);

  const currentRows = useMemo(() => {
    return dataStore[selectedSubject] || createInitialRows(200);
  }, [dataStore, selectedSubject]);

  const syncToFinancialClaims = useCallback((updatedRows: any[]) => {
    const savedFinancial = localStorage.getItem(FINANCIAL_STORAGE_KEY);
    let financialStore: Record<string, any[]> = {};
    if (savedFinancial) {
      try { financialStore = JSON.parse(savedFinancial); } catch (e) {}
    }

    let hasGlobalChanges = false;
    updatedRows.forEach(row => {
      const hasName = row["الاسم"] && row["الاسم"].trim() !== "";
      const hasSchool = row["المدرسة"] && row["المدرسة"].trim() !== "";
      const hasStartDate = row["تاريخ المباشرة"] && row["تاريخ المباشرة"] !== "";
      if (hasName && hasSchool && hasStartDate) {
        const schoolName = row["المدرسة"].trim();
        if (!financialStore[schoolName]) financialStore[schoolName] = Array.from({ length: 50 }, (_, i) => ({ id: String(i + 1) }));
        const schoolData = [...financialStore[schoolName]];
        let existingIndex = schoolData.findIndex(f => (row["الرقم الوطني"] && f["الرقم الوطني"] === row["الرقم الوطني"]) || (f["الاسم"] && f["الاسم"].trim() === row["الاسم"].trim()));
        if (existingIndex === -1) existingIndex = schoolData.findIndex(f => !f["الاسم"] || f["الاسم"].trim() === "");
        if (existingIndex !== -1) {
          const original = JSON.stringify(schoolData[existingIndex]);
          schoolData[existingIndex] = { ...schoolData[existingIndex], "الاسم": row["الاسم"].trim(), "الرقم الوطني": row["الرقم الوطني"], "اللواء": row["اللواء"] || (title.includes("القصر") ? "القصر" : "فقوع"), "التخصص": selectedSubject, "المدرسة": schoolName, "سبب التكليف": row["سبب التكليف"], "تاريخ المباشرة": row["تاريخ المباشرة"], "تاريخ الانفكاك": row["تاريخ الانفكاك"] };
          if (original !== JSON.stringify(schoolData[existingIndex])) { financialStore[schoolName] = schoolData; hasGlobalChanges = true; }
        }
      }
    });
    if (hasGlobalChanges) {
      localStorage.setItem(FINANCIAL_STORAGE_KEY, JSON.stringify(financialStore));
      window.dispatchEvent(new StorageEvent('storage', { key: FINANCIAL_STORAGE_KEY, newValue: JSON.stringify(financialStore) }));
    }
  }, [selectedSubject, title]);

  const performSave = useCallback((data: Record<string, any[]>) => {
    setIsSaving(true);
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      syncToFinancialClaims(data[selectedSubject] || []);
      setLastSaved(new Date());
      isDirtyRef.current = false;
      setTimeout(() => setIsSaving(false), 300);
    } catch (e) {
      console.error(e);
      setIsSaving(false);
    }
  }, [storageKey, selectedSubject, syncToFinancialClaims]);

  const handleDataUpdate = useCallback((newRows: any[]) => {
    isDirtyRef.current = true;
    setDataStore(prev => ({ ...prev, [selectedSubject]: newRows }));
  }, [selectedSubject]);

  // محرك الحفظ التلقائي الفائق (بزمن 500ms فقط)
  useEffect(() => {
    if (!isDirtyRef.current) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      performSave(dataStore);
    }, 500); 
    return () => clearTimeout(saveTimeoutRef.current);
  }, [dataStore, performSave]);

  const themeBaseColor = color ? color.split(' ')[0].replace('from-', '') : 'indigo-600';
  const textThemeColor = `text-${themeBaseColor}`;

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-col lg:flex-row items-center justify-between shadow-sm z-30 gap-4">
        <div className="flex items-center gap-4 w-full lg:w-auto">
          <button onClick={onBack} className={`p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:${textThemeColor} transition-colors`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          </button>
          <div className="flex flex-col">
            <h2 className="text-lg font-black text-slate-900 leading-tight flex items-center gap-2">
              <span className={`w-2 h-6 rounded-full bg-gradient-to-b ${color || 'from-indigo-500 to-indigo-700'}`}></span>
              {title}
            </h2>
            <div className="flex items-center gap-3">
               <span className={`text-[9px] ${textThemeColor} font-black uppercase tracking-widest`}>تخزين فائق الأمان</span>
               <div className="flex items-center gap-1.5 min-w-[120px]">
                 {isSaving ? (
                   <><span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse"></span><span className="text-[8px] font-bold text-amber-500 uppercase">جاري الحفظ الدائم...</span></>
                 ) : (
                   <div className="flex items-center gap-1.5 text-emerald-500">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                     <span className="text-[8px] font-bold uppercase">تم الحفظ: {lastSaved?.toLocaleTimeString('ar-EG', {hour: '2-digit', minute:'2-digit', second:'2-digit'})}</span>
                   </div>
                 )}
               </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:flex-none lg:w-64">
            <input type="text" placeholder="ابحث بالاسم أو الرقم..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`w-full bg-slate-100 border border-slate-200 text-sm font-bold pr-10 pl-4 py-2 rounded-xl focus:bg-white transition-all outline-none`} />
          </div>
          <div className={`flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200 shadow-inner`}>
            <select value={selectedSubject} onChange={(e) => { setSelectedSubject(e.target.value); setFilters({district:'', area:'', school:'', reason:''}); }} className={`bg-transparent ${textThemeColor} font-black py-1 px-3 text-xs outline-none cursor-pointer hover:bg-white/50 rounded-lg transition-all`}>
              {SUBJECTS.map((subject) => ( <option key={subject} value={subject}>{subject}</option> ))}
            </select>
          </div>
        </div>
      </div>

      <main className="flex-1 p-3 overflow-hidden flex flex-col bg-slate-50/50">
        <div className={`flex-1 bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden relative`}>
          <DataTable key={selectedSubject} specialization={selectedSubject} columns={DEFAULT_COLUMNS} initialRows={currentRows} onRowsChange={handleDataUpdate} searchQuery={searchQuery} filters={filters} columnWidths={columnWidths} onColumnWidthChange={onColumnWidthChange} onSelectionChange={setSelectedRowIds} />
        </div>
      </main>
    </div>
  );
};

export default SpecializationView;

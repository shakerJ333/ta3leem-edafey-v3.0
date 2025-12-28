
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import DataTable from './DataTable';

const SCHOOLS = [
  "اريحا وأبو ترابة المختلطة", "اريحا وأبو ترابة للبنين", "العالية الأساسية المختلطة", 
  "مغير الأساسية المختلطة", "مغير الثانوية للبنات", "مغير الثانوية للبنين", 
  "مغير الأساسية للبنين", "مسعر الأساسية المختلطة", "عمر بن الخطاب الثانوية", 
  "الجدعا الأساسية للبنين", "الجدعا الثانوية للبنات", "الجدعا الأساسية المختلطة", 
  "ام سلمة الأساسية المختلطة", "المنصورة الأساسية المختلطة", "شيحان الأساسية المختلطة", 
  "عبدالله بن توفيق للبنين", "القصرالأساسية الثانية", "عبد الوهاب المجالي الثانوية", 
  "القصر الثانوية للبنات", "القصر الأساسية الاولى", "صفية بنت عبد المطلب الأساسية المختلطة", 
  "الخنساء الأساسية المختلطة", "حي مشهور الأساسية المختلطة", "حي مشهور الأساسية للبنين", 
  "المستقبل المهنية الشاملة", "داوود الثانوية للبنين", "الياروت الأساسية المختلطة", 
  "الياروت الثانوية للبنات", "دمنة الأساسية المختلطة", "دمنة الثانوية للبنين", 
  "خديجة بنت خويلد المختلطة", "عثمان بن عفان الأساسية للبنين", "الربة الأساسية للبنين", 
  "الربة الثانوية للبنين", "الأمير زيد بن الحسين المهنية", "الربة الثانوية للبنات", 
  "الربة الأساسية المختلطة الأولى", "الربة الأساسية المختلطة الثانية", "الربة الغربية الثانوية للبنات", 
  "ذات النطاقين الأساسية المختلطة", "الروضة الأساسية المختلطة", "الروضة الأساسية للبنين", 
  "عائشة بنت ابي بكر المختلطة", "حمود الثانوية للبنين", "حمود الأساسية المختلطة", 
  "السماكية الأساسية للبنين", "مصعب بن عمير الأساسية للبنين", "السماكية الثانوية للبنات", 
  "الرشايدة الأساسية المختلطة", "فقوع الأساسية للبنين", "فقوع الأساسية المختلطة", 
  "خالد بن الوليد الثانوية", "ام سدرة الأساسية المختلطة", "ام هلال الأساسية المختلطة", 
  "أسماء بنت ابي بكر المختلطة", "فقوع الثانوية للبنات", "آمنة بنت وهب المختلطة", 
  "الزهراء الثانوية للبنين", "الزهراء الثانوية للبنات", "امرع الأساسية المختلطة", 
  "امرع الثانوية للبنات", "امرع الثانوية للبنين", "شحتور الأساسية المختلطة", 
  "صرفا الأساسية المختلطة", "صرفا الثانوية للبنات", "صرفا لثانوية للبنين", 
  "صرفا الأساسية للبنين", "رفيدة الاسلمية المختلطة", "النويعم الأساسية المختلطة", 
  "فاطمة الزهراء المختلطة", "رابعة العدوية المختلطة"
];

const INITIAL_FINANCIAL_COLUMNS = [ "الرقم", "الاسم", "الرقم الوطني", "اللواء", "التخصص", "المدرسة", "سبب التكليف", "تاريخ المباشرة", "تاريخ الانفكاك", "شهر 9", "شهر 10", "شهر 11", "شهر 12", "شهر 1" ];
const CORE_COLUMNS = ["الرقم", "الاسم", "الرقم الوطني", "اللواء", "التخصص", "المدرسة", "سبب التكليف", "تاريخ المباشرة", "تاريخ الانفكاك"];
const STORAGE_KEY_PREFIX = 'bawabat_financial_claims_v1_';
const COLUMNS_STORAGE_KEY = 'bawabat_financial_columns_v1';

const createInitialRows = (count: number, columns: string[]) => Array.from({ length: count }, (_, i) => ({ id: String(i + 1), ...Object.fromEntries(columns.slice(1).map(col => [col, ''])) }));

interface FinancialClaimsViewProps {
  initialSchool?: string;
  initialSearch?: string;
  columnWidths: Record<string, number>;
  onColumnWidthChange: (newWidths: Record<string, number>) => void;
  onBack: () => void;
}

const FinancialClaimsView: React.FC<FinancialClaimsViewProps> = ({ initialSchool, initialSearch, columnWidths, onColumnWidthChange, onBack }) => {
  const [selectedSchool, setSelectedSchool] = useState<string>(initialSchool || SCHOOLS[0]);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch || '');
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(new Date());
  
  const saveTimeoutRef = useRef<any>(null);
  const isDirtyRef = useRef(false);

  const [columns, setColumns] = useState<string[]>(() => {
    const savedCols = localStorage.getItem(COLUMNS_STORAGE_KEY);
    return savedCols ? JSON.parse(savedCols) : INITIAL_FINANCIAL_COLUMNS;
  });

  const [dataStore, setDataStore] = useState<Record<string, any[]>>(() => {
    const savedData = localStorage.getItem(`${STORAGE_KEY_PREFIX}store`);
    if (savedData) { try { return JSON.parse(savedData); } catch (e) { return {}; } }
    return {};
  });

  // نظام الحفظ الطارئ
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isDirtyRef.current) {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}store`, JSON.stringify(dataStore));
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dataStore]);

  useEffect(() => {
    if (initialSchool) setSelectedSchool(initialSchool);
    if (initialSearch) setSearchQuery(initialSearch);
  }, [initialSchool, initialSearch]);

  const currentRows = useMemo(() => {
    return dataStore[selectedSchool] || createInitialRows(50, columns);
  }, [dataStore, selectedSchool, columns]);

  const performSave = useCallback((data: Record<string, any[]>) => {
    setIsSaving(true);
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}store`, JSON.stringify(data));
      setLastSaved(new Date());
      isDirtyRef.current = false;
      setTimeout(() => setIsSaving(false), 300);
    } catch (e) { setIsSaving(false); }
  }, []);

  const handleDataUpdate = useCallback((newRows: any[]) => {
    isDirtyRef.current = true;
    setDataStore(prev => ({ ...prev, [selectedSchool]: newRows }));
  }, [selectedSchool]);

  useEffect(() => {
    if (!isDirtyRef.current) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      performSave(dataStore);
    }, 500);
    return () => clearTimeout(saveTimeoutRef.current);
  }, [dataStore, performSave]);

  return (
    <div className="flex h-[calc(100vh-80px)] overflow-hidden bg-slate-50">
      <aside className="w-64 bg-white border-l border-slate-200 flex flex-col shadow-xl z-20">
        <div className="p-6 border-b border-slate-100 bg-gradient-to-br from-violet-600 to-purple-800 text-white">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={onBack} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <h2 className="font-black text-lg">المطالبات المالية</h2>
          </div>
          <div className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-1">الحالة الأمنية</div>
          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
            {isSaving ? <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></div> : <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>}
            <span className="text-[9px] font-bold">{isSaving ? 'جاري الحفظ الدائم...' : `تم الحفظ: ${lastSaved?.toLocaleTimeString()}`}</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
          {SCHOOLS.map((school) => (
            <button key={school} onClick={() => setSelectedSchool(school)} className={`w-full text-right px-4 py-3 rounded-xl text-[11px] font-bold transition-all flex items-center justify-between group ${selectedSchool === school ? 'bg-violet-50 text-violet-700 border-violet-100 shadow-sm' : 'text-slate-600 hover:bg-slate-50 border border-transparent'}`}>
              <span className="truncate">{school}</span>
              {selectedSchool === school && <div className="w-1.5 h-1.5 bg-violet-600 rounded-full"></div>}
            </button>
          ))}
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <div className="bg-white border-b border-slate-200 px-8 py-4 flex flex-col gap-4 shadow-sm z-10">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-900">{selectedSchool}</h3>
            <div className="flex items-center gap-3">
              <button onClick={() => {}} className="bg-slate-900 text-white px-5 py-2 rounded-xl text-xs font-black shadow-lg hover:scale-105 transition-all">طباعة الكشوفات</button>
              <div className="relative w-48"><input type="text" placeholder="بحث بالاسم..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-100 border border-slate-200 rounded-xl pr-10 pl-4 py-2 text-xs font-bold outline-none" /><div className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div></div>
            </div>
          </div>
        </div>
        <div className="flex-1 p-4 overflow-hidden">
          <div className="h-full bg-white rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden">
            <DataTable key={selectedSchool} specialization={selectedSchool} columns={columns} initialRows={currentRows} onRowsChange={handleDataUpdate} searchQuery={searchQuery} columnWidths={columnWidths} onColumnWidthChange={onColumnWidthChange} onSelectionChange={setSelectedRowIds} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default FinancialClaimsView;

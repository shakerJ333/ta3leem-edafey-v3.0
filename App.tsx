
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Region, Gender, NavItem, AppView, IncompleteMonthData } from './types';
import ActionButton from './components/ActionButton';
import AIAssistant from './components/AIAssistant';
import SpecializationView from './components/SpecializationView';
import FinancialClaimsView from './components/FinancialClaimsView';
import FinancialStatusView from './components/FinancialStatusView';

const COLUMN_WIDTHS_STORAGE_KEY = 'bawabat_column_widths_v1';
const FINANCIAL_STORAGE_KEY = 'bawabat_financial_claims_v1_store';
const SPECIALIZATION_STORAGE_PREFIX = 'bawabat_qasr_faqqu_v2_';
const FINANCIAL_COLUMNS = ["شهر 9", "شهر 10", "شهر 11", "شهر 12", "شهر 1"];

interface SearchResult {
  id: string;
  name: string;
  nationalId: string;
  sourceType: 'specialization' | 'financial';
  sourceTitle: string; 
  subSource: string;   
  navItem?: NavItem;
}

const normalizeArabic = (text: string) => {
  if (!text) return "";
  return text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [selectedItem, setSelectedItem] = useState<NavItem | null>(null);
  const [incompleteMonths, setIncompleteMonths] = useState<IncompleteMonthData[]>([]);
  const [targetSubject, setTargetSubject] = useState<string | undefined>(undefined);
  const [targetSchool, setTargetSchool] = useState<string | undefined>(undefined);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem(COLUMN_WIDTHS_STORAGE_KEY);
    return saved ? JSON.parse(saved) : { "الرقم": 64, "الاسم": 200, "المدرسة": 200 };
  });

  const navItems: NavItem[] = [
    { id: 'qasr-males', label: 'ذكور القصر', region: Region.AL_QASR, gender: Gender.MALE, icon: '🧔', color: 'from-blue-600 via-indigo-600 to-indigo-800' },
    { id: 'qasr-females', label: 'اناث القصر', region: Region.AL_QASR, gender: Gender.FEMALE, icon: '👩', color: 'from-pink-500 via-rose-600 to-rose-700' },
    { id: 'faqqu-males', label: 'ذكور فقوع', region: Region.FAQQU, gender: Gender.MALE, icon: '🧔‍♂️', color: 'from-emerald-500 via-teal-600 to-teal-800' },
    { id: 'faqqu-females', label: 'اناث فقوع', region: Region.FAQQU, gender: Gender.FEMALE, icon: '👩‍💼', color: 'from-amber-500 via-orange-600 to-orange-700' },
    { id: 'financial-claims', label: 'المطالبات المالية', region: Region.AL_QASR, gender: Gender.MALE, icon: '💰', color: 'from-violet-600 via-purple-700 to-purple-900' }
  ];

  const handleBackup = () => {
    const backupData: any = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith(SPECIALIZATION_STORAGE_PREFIX) || key === FINANCIAL_STORAGE_KEY || key === COLUMN_WIDTHS_STORAGE_KEY)) {
        backupData[key] = localStorage.getItem(key);
      }
    }
    const blob = new Blob([JSON.stringify(backupData)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_bawabat_qasr_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (window.confirm("تحذير: استيراد نسخة احتياطية سيؤدي لمسح البيانات الحالية. هل أنت متأكد؟")) {
          Object.entries(data).forEach(([key, value]) => {
            localStorage.setItem(key, value as string);
          });
          window.location.reload();
        }
      } catch (err) {
        alert("فشل في قراءة ملف النسخة الاحتياطية.");
      }
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (globalSearchQuery.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    const results: SearchResult[] = [];
    const normalizedQuery = normalizeArabic(globalSearchQuery);
    navItems.filter(item => item.id !== 'financial-claims').forEach(item => {
      const storageKey = `${SPECIALIZATION_STORAGE_PREFIX}${item.label}`;
      const savedData = localStorage.getItem(storageKey);
      if (savedData) {
        try {
          const dataStore = JSON.parse(savedData);
          Object.entries(dataStore).forEach(([subject, rows]: [string, any]) => {
            rows.forEach((row: any) => {
              const name = row["الاسم"] || "";
              const nationalId = row["الرقم الوطني"] || "";
              if (normalizeArabic(name).includes(normalizedQuery) || nationalId.includes(normalizedQuery)) {
                results.push({ id: row.id, name: name, nationalId: nationalId, sourceType: 'specialization', sourceTitle: item.label, subSource: subject, navItem: item });
              }
            });
          });
        } catch (e) {}
      }
    });
    const savedFinancial = localStorage.getItem(FINANCIAL_STORAGE_KEY);
    if (savedFinancial) {
      try {
        const financialStore = JSON.parse(savedFinancial);
        Object.entries(financialStore).forEach(([school, rows]: [string, any]) => {
          rows.forEach((row: any) => {
            const name = row["الاسم"] || "";
            const nationalId = row["الرقم الوطني"] || "";
            if (normalizeArabic(name).includes(normalizedQuery) || nationalId.includes(normalizedQuery)) {
              results.push({ id: row.id, name: name, nationalId: nationalId, sourceType: 'financial', sourceTitle: 'المطالبات المالية', subSource: school });
            }
          });
        });
      } catch (e) {}
    }
    setSearchResults(results.slice(0, 15));
    setShowSearchResults(true);
  }, [globalSearchQuery]);

  const handleSearchResultClick = (result: SearchResult) => {
    setShowSearchResults(false);
    setGlobalSearchQuery(result.name);
    if (result.sourceType === 'specialization' && result.navItem) {
      setSelectedItem(result.navItem);
      setTargetSubject(result.subSource);
      setCurrentView(AppView.SPECIALIZATION_DETAILS);
    } else if (result.sourceType === 'financial') {
      const financialItem = navItems.find(i => i.id === 'financial-claims');
      if (financialItem) {
        setSelectedItem(financialItem);
        setTargetSchool(result.subSource);
        setCurrentView(AppView.FINANCIAL_CLAIMS);
      }
    }
  };

  useEffect(() => {
    const checkFinancialStatus = () => {
      const savedData = localStorage.getItem(FINANCIAL_STORAGE_KEY);
      if (!savedData) return;
      try {
        const store = JSON.parse(savedData);
        const monthlyData: Record<string, string[]> = {};
        FINANCIAL_COLUMNS.forEach(m => monthlyData[m] = []);
        Object.entries(store).forEach(([schoolName, schoolRows]: [string, any]) => {
          const rowsWithName = schoolRows.filter((r: any) => r["الاسم"] && r["الاسم"].trim() !== "");
          if (rowsWithName.length === 0) return;
          FINANCIAL_COLUMNS.forEach(month => {
            const isMonthComplete = rowsWithName.every((r: any) => r[month] === 'true' || r[month] === '1');
            if (!isMonthComplete) monthlyData[month].push(schoolName);
          });
        });
        const sortedOrder = [9, 10, 11, 12, 1];
        const formattedData: IncompleteMonthData[] = FINANCIAL_COLUMNS
          .map(month => ({ month, schools: monthlyData[month] }))
          .filter(d => d.schools.length > 0)
          .sort((a, b) => {
            const numA = parseInt(a.month.replace('شهر ', ''));
            const numB = parseInt(b.month.replace('شهر ', ''));
            return sortedOrder.indexOf(numA) - sortedOrder.indexOf(numB);
          });
        setIncompleteMonths(formattedData);
      } catch (e) {}
    };
    checkFinancialStatus();
    window.addEventListener('storage', checkFinancialStatus);
    const interval = setInterval(checkFinancialStatus, 30000);
    return () => {
      window.removeEventListener('storage', checkFinancialStatus);
      clearInterval(interval);
    };
  }, [currentView]);

  const handleColumnWidthChange = (newWidths: Record<string, number>) => {
    setColumnWidths(newWidths);
    localStorage.setItem(COLUMN_WIDTHS_STORAGE_KEY, JSON.stringify(newWidths));
  };

  const handleActionClick = (item: NavItem) => {
    setSelectedItem(item);
    setTargetSubject(undefined);
    setTargetSchool(undefined);
    if (item.id === 'financial-claims') {
      setCurrentView(AppView.FINANCIAL_CLAIMS);
    } else {
      setCurrentView(AppView.SPECIALIZATION_DETAILS);
    }
  };

  const renderDashboard = () => (
    <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full relative animate-in fade-in zoom-in-95 duration-700">
      <div className="max-w-3xl mx-auto mb-16 relative" ref={searchRef}>
        <div className="relative group">
           <div className="absolute inset-y-0 right-0 pr-6 flex items-center pointer-events-none text-blue-500">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 group-focus-within:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
             </svg>
           </div>
           <input 
             type="text" 
             placeholder="ابحث عن معلم بالاسم أو الرقم الوطني في كافة السجلات..." 
             value={globalSearchQuery}
             onChange={(e) => setGlobalSearchQuery(e.target.value)}
             onFocus={() => globalSearchQuery.length >= 2 && setShowSearchResults(true)}
             className="w-full bg-white border-2 border-slate-100 rounded-[2rem] pr-16 pl-6 py-6 text-lg font-bold shadow-2xl shadow-blue-500/5 focus:border-blue-400 outline-none transition-all placeholder-slate-400"
           />
        </div>
        {showSearchResults && searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-4 bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden z-[100] animate-in slide-in-from-top-4 duration-300">
             <div className="p-4 bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest flex justify-between">
                <span>نتائج البحث ({searchResults.length})</span>
                <span>انقر للانتقال الفوري</span>
             </div>
             <div className="max-h-96 overflow-y-auto custom-scrollbar">
                {searchResults.map((result, idx) => (
                  <button key={`${result.sourceTitle}-${result.subSource}-${idx}`} onClick={() => handleSearchResultClick(result)} className="w-full text-right p-5 hover:bg-blue-50 border-b border-slate-50 last:border-0 transition-colors flex items-center justify-between group">
                    <div>
                      <div className="text-slate-900 font-black text-base group-hover:text-blue-700 transition-colors">{result.name}</div>
                      <div className="text-slate-400 text-xs font-bold mt-1">الرقم الوطني: {result.nationalId}</div>
                    </div>
                    <div className="text-left flex flex-col items-end">
                       <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-[10px] font-black mb-1">{result.sourceTitle}</span>
                       <span className="text-slate-500 text-[10px] font-bold">{result.subSource}</span>
                    </div>
                  </button>
                ))}
             </div>
          </div>
        )}
      </div>

      <div className="mb-12">
        <button onClick={() => setCurrentView(AppView.FINANCIAL_STATUS)} className={`w-full bg-white rounded-[2.5rem] p-6 flex flex-col md:flex-row items-center justify-between shadow-2xl shadow-slate-200/50 border border-slate-100 group hover:scale-[1.01] transition-all duration-500 overflow-hidden relative`}>
          <div className={`absolute top-0 right-0 w-32 h-32 ${incompleteMonths.length > 0 ? 'bg-rose-50' : 'bg-emerald-50'} rounded-full -mr-16 -mt-16 opacity-50 group-hover:scale-150 transition-transform duration-700`}></div>
          <div className="flex items-center gap-6 relative z-10">
            <div className={`w-16 h-16 ${incompleteMonths.length > 0 ? 'bg-rose-500' : 'bg-emerald-500'} rounded-[1.5rem] flex items-center justify-center text-white text-2xl shadow-xl transition-transform duration-500 group-hover:rotate-6`}>
              {incompleteMonths.length > 0 ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
              )}
            </div>
            <div className="text-right">
              <h4 className="text-slate-900 font-black text-xl mb-0.5">نقص المطالبات الذكية</h4>
              <p className={`text-sm font-bold ${incompleteMonths.length > 0 ? 'text-rose-500' : 'text-emerald-600'}`}>
                {incompleteMonths.length > 0 ? `يوجد ${incompleteMonths.length} شهور تحتوي على مطالبات معلقة بحاجة لمراجعة.` : 'جميع المطالبات المالية مكتملة وجاهزة للتدقيق النهائي.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4 md:mt-0 relative z-10">
            <span className={`text-[11px] font-black uppercase tracking-widest ${incompleteMonths.length > 0 ? 'text-rose-500' : 'text-emerald-500'} bg-white border border-current px-5 py-2 rounded-2xl group-hover:bg-current group-hover:text-white transition-all`}>
              {incompleteMonths.length > 0 ? 'عرض المطالبات المعلقة' : 'عرض التفاصيل'}
            </span>
          </div>
        </button>
      </div>

      <div className="text-center mb-16 space-y-4">
        <h2 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter leading-tight">
          منصة <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 animate-gradient-x">التعليم الإضافي</span> الذكية
        </h2>
        <p className="text-slate-500 text-lg md:text-2xl font-medium max-w-3xl mx-auto">النظام المتكامل لإدارة ومتابعة شؤون التعليم الإضافي في مديرية لواء القصر وفقوع.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-8">
        {navItems.map((item) => (
          <ActionButton key={item.id} item={item} onClick={handleActionClick} />
        ))}
      </div>
    </main>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-2xl border-b border-slate-200/60 px-8 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/20 rotate-3 hover:rotate-0 transition-transform duration-500">
            <span className="text-white text-3xl font-black">ق</span>
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tighter leading-none mb-1">ادارة التعليم الاضافي الذكي</h1>
            <div className="flex items-center gap-2">
               <span className="bg-slate-100 text-slate-500 text-[10px] px-2 py-0.5 rounded-full font-black border border-slate-200">النسخة 4.0</span>
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">برمجة : ربيع المصاروة</span>
            </div>
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-4">
          {/* أزرار النسخ الاحتياطي الفائقة */}
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
             <button onClick={handleBackup} className="text-[10px] font-black bg-white text-blue-600 px-4 py-2 rounded-xl border border-blue-100 hover:bg-blue-600 hover:text-white transition-all shadow-sm">تصدير نسخة احتياطية</button>
             <label className="text-[10px] font-black bg-white text-emerald-600 px-4 py-2 rounded-xl border border-emerald-100 hover:bg-emerald-600 hover:text-white transition-all shadow-sm cursor-pointer">
               استيراد بيانات
               <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
             </label>
          </div>
          <div className="h-10 w-[1px] bg-slate-200"></div>
          <div className="flex flex-col items-end">
             <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">التخزين المحلي</span>
             <span className="text-sm font-bold text-slate-700 flex items-center gap-2">دائم ومؤمن <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full shadow-lg shadow-emerald-500/50"></div></span>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col relative overflow-hidden">
        {currentView === AppView.DASHBOARD && renderDashboard()}
        {currentView === AppView.SPECIALIZATION_DETAILS && selectedItem && (
          <SpecializationView title={selectedItem.label} color={selectedItem.color} initialSubject={targetSubject} initialSearch={targetSubject ? globalSearchQuery : undefined} columnWidths={columnWidths} onColumnWidthChange={handleColumnWidthChange} onBack={() => { setCurrentView(AppView.DASHBOARD); setTargetSubject(undefined); }} />
        )}
        {currentView === AppView.FINANCIAL_CLAIMS && (
          <FinancialClaimsView columnWidths={columnWidths} initialSchool={targetSchool} initialSearch={targetSchool ? globalSearchQuery : undefined} onColumnWidthChange={handleColumnWidthChange} onBack={() => { setCurrentView(AppView.DASHBOARD); setTargetSchool(undefined); }} />
        )}
        {currentView === AppView.FINANCIAL_STATUS && (
          <FinancialStatusView incompleteMonths={incompleteMonths} onBack={() => setCurrentView(AppView.DASHBOARD)} />
        )}
      </div>
      <AIAssistant />
    </div>
  );
};

export default App;

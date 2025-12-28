
import React, { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue } from 'react';

const REASON_OPTIONS = ["", "شاغر", "لجان", "تخفيف", "بدون راتب"];

const isMonthColumn = (colName: string) => colName.startsWith("شهر") || colName.toLowerCase().includes("month");

// استخدام المعرف (ID) بدلاً من الفهرس (Index) لضمان دقة العمليات
const DataRow = React.memo(({ 
  row, 
  columnWidths, 
  columns,
  isExpanded, 
  isSelected,
  onToggle, 
  onSelect,
  onCellChange, 
  onPaste,
  onInsertRow,
  onDeleteRow
}: any) => {
  return (
    <React.Fragment>
      <tr 
        className={`group transition-colors duration-75 ${isExpanded ? 'bg-indigo-50/80' : isSelected ? 'bg-blue-50/50' : 'hover:bg-blue-50/30'}`}
        style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 40px' } as any}
      >
        {/* عمود التحكم الثابت */}
        <td className="sticky right-0 z-20 bg-inherit border-b border-l border-blue-100 flex items-center justify-center gap-2 h-11 px-3 min-w-[140px] shadow-[2px_0_5px_rgba(59,130,246,0.05)]">
           <input 
              type="checkbox"
              checked={isSelected}
              onChange={() => onSelect(row.id)}
              className="w-4 h-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
           />
           
           <div className="flex items-center gap-1.5">
             <button 
                onClick={() => onToggle(row.id)}
                title="توسيع للملاحظات"
                className={`p-1.5 rounded-lg transition-all duration-200 ${isExpanded ? 'bg-blue-600 text-white rotate-90' : 'bg-blue-50 text-blue-400 hover:text-blue-600 hover:bg-blue-100'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>

              <button 
                onClick={() => onInsertRow(row.id)}
                title="إدراج صف أسفل"
                className="p-1.5 rounded-lg bg-emerald-50 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all opacity-0 group-hover:opacity-100"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
              </button>

              <button 
                onClick={() => onDeleteRow(row.id)}
                title="حذف الصف"
                className="p-1.5 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
           </div>

           <span className="text-[10px] font-black text-blue-300 min-w-[20px] text-center">{row.id}</span>
        </td>

        {columns.slice(1).map((col: string) => {
          const isReadOnly = col === "أيام العمل" || col === "أيام العمل الكلي";
          const isMonthCol = isMonthColumn(col);
          const width = columnWidths[col] || 110;

          return (
            <td 
              key={col} 
              style={{ width: `${width}px`, minWidth: `${width}px` }}
              className={`p-0 border-b border-l border-blue-100 text-center relative cell-shimmer transition-colors group-hover:border-blue-200`}
            >
              {col === "سبب التكليف" ? (
                <select
                  value={row[col] || ''}
                  onChange={(e) => onCellChange(row.id, col, e.target.value)}
                  className="w-full h-11 px-1 text-[11px] bg-transparent outline-none text-center font-bold cursor-pointer appearance-none relative z-10"
                >
                  {REASON_OPTIONS.map(opt => <option key={opt} value={opt}>{opt || "—"}</option>)}
                </select>
              ) : isMonthCol ? (
                <div className="flex items-center justify-center h-11 relative z-10">
                  <input
                    type="checkbox"
                    checked={row[col] === 'true' || row[col] === '1'}
                    onChange={(e) => onCellChange(row.id, col, e.target.checked.toString())}
                    className="w-4.5 h-4.5 rounded border-blue-300 text-blue-600 focus:ring-blue-500 transition-all cursor-pointer"
                  />
                </div>
              ) : (
                <input
                  type={(col === "تاريخ المباشرة" || col === "تاريخ الانفكاك") ? "date" : "text"}
                  value={row[col] || ''}
                  readOnly={isReadOnly}
                  onChange={(e) => onCellChange(row.id, col, e.target.value)}
                  onPaste={(e) => onPaste(e, row.id, columns.indexOf(col))}
                  className={`w-full h-11 px-1 text-[11px] bg-transparent outline-none text-center relative z-10 ${isReadOnly ? "font-black text-blue-600 bg-blue-50/30" : "text-slate-600 focus:bg-white"}`}
                />
              )}
            </td>
          );
        })}
      </tr>
      {isExpanded && (
        <tr className="bg-blue-50/20">
          <td colSpan={columns.length} className="p-0 border-b border-blue-100">
             <div className="p-6">
                <div className="flex flex-col md:flex-row gap-6">
                   <div className="flex-1">
                      <label className="block text-[10px] font-black text-blue-500 uppercase mb-2">ملاحظات إضافية (سجل #{row.id})</label>
                      <textarea 
                         value={row.notes || ''}
                         onChange={(e) => onCellChange(row.id, 'notes', e.target.value)}
                         className="w-full h-24 p-4 text-sm bg-white border border-blue-100 rounded-2xl outline-none focus:border-blue-400 transition-all resize-none shadow-sm"
                         placeholder="أضف ملاحظاتك..."
                      />
                   </div>
                   <div className="w-full md:w-64 bg-white rounded-2xl p-4 shadow-sm border border-blue-50 flex flex-col justify-center items-center">
                      <div className="text-[10px] font-bold text-blue-400 uppercase mb-1">إحصائيات العمل</div>
                      <div className="text-4xl font-black text-blue-600 tabular-nums">{row["أيام العمل الكلي"] || '0'}</div>
                      <div className="text-[9px] text-blue-400 mt-2 text-center px-4 font-medium uppercase tracking-tighter">إجمالي الأيام المسجلة</div>
                   </div>
                </div>
             </div>
          </td>
        </tr>
      )}
    </React.Fragment>
  );
});

interface DataTableProps {
  specialization: string;
  columns: string[];
  initialRows: any[];
  onRowsChange: (rows: any[]) => void;
  searchQuery?: string;
  filters?: {
    district: string;
    area: string;
    school: string;
    reason: string;
  };
  columnWidths: Record<string, number>;
  onColumnWidthChange: (newWidths: Record<string, number>) => void;
  onSelectionChange?: (selectedIds: string[]) => void;
  onHeaderClick?: (colName: string) => void;
}

const DataTable: React.FC<DataTableProps> = ({ 
  specialization, 
  columns,
  initialRows, 
  onRowsChange, 
  searchQuery = '',
  filters = { district: '', area: '', school: '', reason: '' },
  columnWidths,
  onColumnWidthChange,
  onSelectionChange,
  onHeaderClick
}) => {
  // استخدام مرجع لتقليل عمليات إعادة التصيير غير الضرورية
  const [rows, setRows] = useState(initialRows);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const deferredSearch = useDeferredValue(searchQuery);
  
  const resizingCol = useRef<string | null>(null);
  const startX = useRef<number>(0);
  const startWidth = useRef<number>(0);
  const syncTimeoutRef = useRef<any>(null);

  // مزامنة الحالة المحلية عند تغير البيانات الأولية (مثل تغيير التخصص)
  useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);

  const syncWithParent = useCallback((newRows: any[]) => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      onRowsChange(newRows);
    }, 300);
  }, [onRowsChange]);

  const onMouseDown = useCallback((e: React.MouseEvent, col: string) => {
    e.stopPropagation(); 
    resizingCol.current = col;
    startX.current = e.pageX;
    startWidth.current = columnWidths[col] || 110;
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.body.style.cursor = 'col-resize';
  }, [columnWidths]);

  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!resizingCol.current) return;
    const diff = startX.current - e.pageX;
    const newWidth = Math.max(50, startWidth.current + diff);
    onColumnWidthChange({ ...columnWidths, [resizingCol.current!]: newWidth });
  }, [columnWidths, onColumnWidthChange]);

  const onMouseUp = useCallback(() => {
    resizingCol.current = null;
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    document.body.style.cursor = 'default';
  }, [onMouseMove]);

  const toggleRow = useCallback((id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectRow = useCallback((id: string) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      
      if (onSelectionChange) onSelectionChange(Array.from(next));
      return next;
    });
  }, [onSelectionChange]);

  const handleSelectAll = useCallback(() => {
    if (selectedRows.size > 0) {
      setSelectedRows(new Set());
      if (onSelectionChange) onSelectionChange([]);
    } else {
      const allIds = rows.filter(r => r["الاسم"] && r["الاسم"].trim() !== "").map(r => r.id);
      const next = new Set(allIds);
      setSelectedRows(next);
      if (onSelectionChange) onSelectionChange(Array.from(next));
    }
  }, [rows, selectedRows.size, onSelectionChange]);

  const handleCellChange = useCallback((rowId: string, colName: string, value: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const rowIndex = newRows.findIndex(r => r.id === rowId);
      if (rowIndex === -1) return prevRows;

      const updatedRow = { ...newRows[rowIndex], [colName]: value };
      
      if (colName === "تاريخ المباشرة" || colName === "تاريخ الانفكاك") {
        const start = updatedRow["تاريخ المباشرة"];
        const end = updatedRow["تاريخ الانفكاك"];
        if (start && end) {
          const sDate = new Date(start);
          const eDate = new Date(end);
          if (!isNaN(sDate.getTime()) && !isNaN(eDate.getTime())) {
            updatedRow["أيام العمل"] = String(Math.max(0, Math.ceil((eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24))));
          }
        }
      }
      
      const y2 = parseInt(updatedRow["قبل عامين"]) || 0;
      const y1 = parseInt(updatedRow["قبل عام"]) || 0;
      const current = parseInt(updatedRow["أيام العمل"]) || 0;
      if (updatedRow.hasOwnProperty("أيام العمل الكلي")) {
        updatedRow["أيام العمل الكلي"] = String(y2 + y1 + current);
      }
      
      newRows[rowIndex] = updatedRow;
      syncWithParent(newRows);
      return newRows;
    });
  }, [syncWithParent]);

  const handleInsertRow = useCallback((afterId: string | null) => {
    setRows(prevRows => {
      const newRow = {
        id: '', 
        ...Object.fromEntries(columns.slice(1).map(col => [col, '']))
      };
      const updatedRows = [...prevRows];
      const insertIndex = afterId ? updatedRows.findIndex(r => r.id === afterId) + 1 : updatedRows.length;
      updatedRows.splice(insertIndex, 0, newRow);
      const finalRows = updatedRows.map((r, i) => ({ ...r, id: String(i + 1) }));
      syncWithParent(finalRows);
      return finalRows;
    });
  }, [columns, syncWithParent]);

  const handleDeleteRow = useCallback((id: string) => {
    if (!window.confirm("تنبيه: هل أنت متأكد من حذف هذا السجل نهائياً؟")) return;
    setRows(prevRows => {
      const updatedRows = prevRows.filter(r => r.id !== id);
      const finalRows = updatedRows.map((r, i) => ({ ...r, id: String(i + 1) }));
      syncWithParent(finalRows);
      return finalRows;
    });
  }, [syncWithParent]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedRows.size === 0) return;
    const confirmMessage = selectedRows.size === 1 
      ? "تأكيد: حذف السجل المختار؟" 
      : `تأكيد: حذف ${selectedRows.size} سجلات مختارة؟ لن تتمكن من استعادتها.`;
    
    if (!window.confirm(confirmMessage)) return;

    setRows(prevRows => {
      const updatedRows = prevRows.filter(row => !selectedRows.has(row.id));
      const finalRows = updatedRows.map((r, i) => ({ ...r, id: String(i + 1) }));
      syncWithParent(finalRows);
      setSelectedRows(new Set());
      if (onSelectionChange) onSelectionChange([]);
      return finalRows;
    });
  }, [selectedRows, syncWithParent, onSelectionChange]);

  const handlePaste = useCallback((e: React.ClipboardEvent, startRowId: string, startColIndex: number) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text');
    const pasteRows = pasteData.split(/\r?\n/).filter(line => line.trim().length > 0);
    
    setRows(prevRows => {
      const newRows = [...prevRows];
      const startRowIndex = newRows.findIndex(r => r.id === startRowId);
      if (startRowIndex === -1) return prevRows;

      pasteRows.forEach((rowData, i) => {
        const rowIndex = startRowIndex + i;
        if (rowIndex < newRows.length) {
          const cells = rowData.split('\t');
          const updatedRow = { ...newRows[rowIndex] };
          cells.forEach((cellContent, j) => {
            const colIndex = startColIndex + j;
            if (colIndex >= 0 && colIndex < columns.length) {
              const content = cellContent.trim();
              const colName = columns[colIndex];
              if (isMonthColumn(colName)) {
                updatedRow[colName] = (content.toLowerCase() === 'true' || content === '1' || content === 'checked') ? 'true' : 'false';
              } else {
                updatedRow[colName] = content;
              }
            }
          });
          newRows[rowIndex] = updatedRow;
        }
      });
      syncWithParent(newRows);
      return newRows;
    });
  }, [syncWithParent, columns]);

  const visibleRows = useMemo(() => {
    const query = deferredSearch.toLowerCase().trim();
    
    return rows.filter(row => {
      if (query) {
        const name = (row["الاسم"] || "").toLowerCase();
        const nationalId = (row["الرقم الوطني"] || "").toLowerCase();
        if (!name.includes(query) && !nationalId.includes(query)) return false;
      }
      if (filters.district && (row["اللواء"] || "").trim() !== filters.district.trim()) return false;
      if (filters.area && (row["المنطقة"] || "").trim() !== filters.area.trim()) return false;
      if (filters.school && (row["المدرسة"] || "").trim() !== filters.school.trim()) return false;
      if (filters.reason && (row["سبب التكليف"] || "").trim() !== filters.reason.trim()) return false;
      return true;
    });
  }, [rows, deferredSearch, filters]);

  return (
    <div className="flex flex-col h-full bg-white relative print-container overflow-hidden">
      <div className="overflow-auto flex-1 custom-scrollbar will-change-scroll">
        <table className="border-separate border-spacing-0" style={{ width: 'max-content', tableLayout: 'fixed' }}>
          <thead className="sticky top-0 z-30">
            <tr className="bg-blue-50/50">
              <th className="sticky right-0 z-40 bg-blue-50/90 backdrop-blur-sm border-b border-l border-blue-200 py-3 px-3 min-w-[140px] shadow-[2px_0_5px_rgba(59,130,246,0.1)] flex items-center justify-center">
                 <input 
                    type="checkbox"
                    checked={selectedRows.size > 0 && selectedRows.size === rows.filter(r => r["الاسم"]).length}
                    onChange={handleSelectAll}
                    className="w-4.5 h-4.5 rounded border-blue-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                 />
              </th>

              {columns.slice(1).map((col: string) => {
                const width = columnWidths[col] || 110;
                return (
                  <th 
                    key={col} 
                    style={{ width: `${width}px`, minWidth: `${width}px` }}
                    className={`relative py-4 px-2 text-[10px] font-black text-blue-700 border-b border-l border-blue-200 uppercase tracking-tighter bg-blue-50/90 backdrop-blur-sm transition-colors hover:bg-blue-100 cursor-pointer select-none`}
                    onClick={() => onHeaderClick && onHeaderClick(col)}
                  >
                    <span>{col}</span>
                    <div 
                      onMouseDown={(e) => onMouseDown(e, col)}
                      className="absolute left-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-blue-400/50 transition-colors z-50"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map(row => (
              <DataRow 
                key={row.id}
                row={row}
                columnWidths={columnWidths}
                columns={columns}
                isExpanded={expandedRows.has(row.id)}
                isSelected={selectedRows.has(row.id)}
                onToggle={toggleRow}
                onSelect={handleSelectRow}
                onCellChange={handleCellChange}
                onPaste={handlePaste}
                onInsertRow={handleInsertRow}
                onDeleteRow={handleDeleteRow}
              />
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="py-2.5 px-6 border-t border-blue-100 flex justify-between items-center bg-blue-50/40 backdrop-blur-sm print:hidden">
        <div className="flex gap-4 items-center">
          <div className="text-[10px] font-black text-blue-500 uppercase tracking-widest bg-white/50 px-3 py-1 rounded-full border border-blue-100 shadow-sm">إجمالي السجلات: {rows.length}</div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => handleInsertRow(null)}
              className="text-[10px] font-black bg-emerald-500 text-white px-4 py-1.5 rounded-xl hover:bg-emerald-600 transition-all flex items-center gap-2 shadow-lg shadow-emerald-200 active:scale-95"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
              <span>إضافة صف جديد</span>
            </button>

            {selectedRows.size > 0 && (
              <button 
                onClick={handleDeleteSelected}
                className="text-[10px] font-black bg-rose-500 text-white px-4 py-1.5 rounded-xl hover:bg-rose-600 transition-all flex items-center gap-2 shadow-lg shadow-rose-200 active:scale-95 animate-in fade-in slide-in-from-bottom-2 duration-300"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                <span>حذف المحدد ({selectedRows.size})</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-4">
          <span className="flex items-center gap-2 text-[10px] font-black text-blue-800">
            <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse shadow-md shadow-blue-200"></span> 
            بوابة الإدارة الذكية - منطقة القصر
          </span>
        </div>
      </div>
    </div>
  );
};

export default DataTable;

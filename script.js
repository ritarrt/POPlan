const { useState, useMemo } = React;

// --- 1. MOCK DATA ---


const PLAN_GROUPS = [
    {
        month: "JANUARY 2026",
        plans: [
            { id: 101, name: "Plan #2601-A (Regular)", status: "Active", date: "15 Jan" },
            { id: 102, name: "Plan #2601-B (Urgent)", status: "Completed", date: "20 Jan" }
        ]
    },
    {
        month: "FEBRUARY 2026",
        plans: [
            { id: 103, name: "Plan #2602-A", status: "Draft", date: "01 Feb" }
        ]
    }
];

const SUPPLIERS = [
    { id: 'S1', name: 'บจก. เอเชียกล๊าส (Asia Glass)', nationalTarget: 10000000, currentNational: 6500000 },
    { id: 'S2', name: 'Custom Box Ltd.', nationalTarget: 5000000, currentNational: 1200000 },
    { id: 'S3', name: 'General Supply Co.', nationalTarget: 2000000, currentNational: 500000 }
];

const REGIONS = [
    { 
        id: 'central', name: 'ภาคกลาง', desc: 'Central Distribution', icon: 'location_city',
        target: 5000000, current: 3200000, 
        branches: [
            { id: '11RP', name: '11RP - Rangsit Plant', code: '11RP', target: 2000000, current: 1500000 },
            { id: '13BK', name: '13BK - Bangkok Hub', code: '13BK', target: 3000000, current: 1700000 }
        ]
    },
    { 
        id: 'north', name: 'ภาคเหนือ', desc: 'Northern Region', icon: 'landscape',
        target: 3000000, current: 1800000,
        branches: [
            { id: '12CM', name: '12CM - Chiang Mai', code: '12CM', target: 1500000, current: 900000 },
            { id: '18CR', name: '18CR - Chiang Rai', code: '18CR', target: 1500000, current: 900000 }
        ]
    },
    { 
        id: 'east', name: 'ภาคตะวันออก', desc: 'Eastern Seaboard', icon: 'factory',
        target: 4000000, current: 3800000,
        branches: [
            { id: '21CB', name: '21CB - Chonburi', code: '21CB', target: 4000000, current: 3800000 }
        ]
    }
];

// Data Structure: SupplierID -> BranchID -> Conditions Array
const MOCK_CONDITIONS = {
    'S1': { // Asia Glass
        '11RP': [ 
            { 
                id: 'c1-rp', title: "เงื่อนไข: ส่งฟรี (กทม/ปริมณฑล)", 
                description: "ยอดรวมต้องเกิน 15,000 บาท (รถ 4 ล้อ)", target: 15000, unit: "THB", 
                items: [
                    { id: 101, sku: 'GL-200-CLR', name: 'กระจกใส 2mm (Clear Float)', unit: 'แผ่น', packSize: 10, demand: 200, weight: 1.0, price: 200, order: 200, deliver: 200 },
                    { id: 102, sku: 'GL-300-TMP', name: 'กระจกนิรภัย 3mm (Tempered)', unit: 'แผ่น', packSize: 5, demand: 50, weight: 2.5, price: 450, order: 50, deliver: 50 },
                    { id: 103, sku: 'GL-ACC-01', name: 'ยางรองกระจก (Rubber Seal)', unit: 'เส้น', packSize: 20, demand: 100, weight: 0.1, price: 25, order: 100, deliver: 100 }
                ]
            }
        ],
        '12CM': [ 
            { 
                id: 'c1-cm', title: "เงื่อนไข: ส่งเหมาเที่ยว (เชียงใหม่)", 
                description: "ขั้นต่ำ 50,000 บาท ส่งฟรีถึงหน้างาน", target: 50000, unit: "THB", 
                items: [ 
                    { id: 301, sku: 'GL-TMP-05', name: 'กระจกนิรภัย 5mm', unit: 'แผ่น', packSize: 5, demand: 100, weight: 5.0, price: 800, order: 100, deliver: 100 },
                    { id: 302, sku: 'GL-LAM-06', name: 'กระจกลามิเนต 6mm', unit: 'แผ่น', packSize: 2, demand: 40, weight: 8.0, price: 1200, order: 40, deliver: 40 }
                ]
            }
        ]
    },
    'S2': { // Custom Box
        '11RP': [
            { 
                id: 'c2-cen', 
                title: "เงื่อนไข: สั่งผลิต (Production Batch)", 
                description: "สินค้าสั่งผลิต (MOQ Lock)",
                target: 20000, unit: "ชิ้น", type: "production", 
                items: [
                    { 
                      id: 201, sku: 'BOX-FRUIT-EXP', name: 'กล่องผลไม้ส่งออก (Premium)', unit: 'กล่อง', 
                      productionMOQ: 10000, packSize: 50, type: 'production',
                      demand: 12000, weight: 0.3, price: 32, 
                      order: 10000, deliver: 2000 
                    }
                ]
            }
        ]
    }
};

// --- 2. COMPONENTS ---

// Helper: Target Progress Bar (Dynamic Context)
const TargetProgressBar = ({ label, subLabel, current, target, colorClass, icon }) => {
    const percent = Math.min(100, (current / target) * 100);
    return (
        <div className={`w-full rounded-xl p-4 border border-slate-200 shadow-sm flex items-center gap-4 transition-all bg-white`}>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${colorClass.replace('bg-', 'bg-').replace('500', '100')} ${colorClass.replace('bg-', 'text-').replace('500', '600')}`}>
                <span className="material-icons-round text-2xl">{icon}</span>
            </div>
            <div className="flex-1">
                <div className="flex justify-between items-end mb-1.5">
                    <div>
                        <div className="text-sm font-bold text-slate-800">{label}</div>
                        {subLabel && <div className="text-[10px] text-slate-400">{subLabel}</div>}
                    </div>
                    <div className="text-right">
                         <span className="text-xs font-bold text-slate-700">{current.toLocaleString()} / {target.toLocaleString()}</span>
                         <span className="text-[10px] text-slate-400 ml-1">THB</span>
                    </div>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-700 ${colorClass}`} style={{ width: `${percent}%` }}></div>
                </div>
            </div>
        </div>
    );
};

// ===============================
// GLOBAL MOQ CONDITION (ADD)
// ===============================
const GLOBAL_MOQ_CONDITION = {
    id: 'global-moq-glass',
    title: 'MOQ สั่งผลิตกระจก 500 แผ่น',
    description: 'เงื่อนไขสั่งผลิตกระจกขั้นต่ำระดับประเทศ',
    target: 500,
    unit: 'แผ่น',
    type: 'production',
    items: [
        {
            id: 9001,
            sku: 'GL-PROD-CLR',
            name: 'กระจกใส (ผลิตพิเศษ)',
            unit: 'แผ่น',
            packSize: 50,
            productionMOQ: 500,
            demand: 500,
            order: 500,
            deliver: 0,
            weight: 1.2,
            price: 180
        }
    ]
};

// ===============================
// AUTO MIN DEMAND CONDITION
// ===============================
const AUTO_MIN_DEMAND_CONDITION = {
    id: 'auto-min-demand',
    title: 'สั่งสินค้าตามความต้องการขั้นต่ำ',
    description: 'ระบบรวบรวมความต้องการขั้นต่ำของแต่ละสาขาเพื่อสร้าง PO',
    type: 'min-demand',
    unit: 'แผ่น',
    target: 0, // Dynamic Target
    items: [
        {
            id: 9101,
            sku: 'GL-CLR-3MM',
            name: 'กระจกใส 3mm',
            unit: 'แผ่น',
            packSize: 50,
            demand: 200,
            deliver: 200,
            price: 180,
            weight: 1.2,
            branchCode: '11CM'
        },
        {
            id: 9102,
            sku: 'GL-CLR-5MM',
            name: 'กระจกใส 5mm',
            unit: 'แผ่น',
            packSize: 50,
            demand: 150,
            deliver: 150,
            price: 240,
            weight: 2.0,
            branchCode: '12CR'
        }
    ]
};



// Component: StepperControl
const StepperControl = ({ value, pack, onStep, disabled, min = 0, max = Infinity, colorClass = "text-slate-700" }) => {
    return (
        <div className={`flex items-center justify-between border rounded-lg p-1 h-9 w-full bg-white transition-all ${disabled ? 'bg-slate-50 border-slate-200' : 'border-slate-300 hover:border-slate-400 shadow-sm'}`}>
            <button 
                onClick={() => onStep(-1)} 
                disabled={disabled || value <= min}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 disabled:opacity-20 disabled:hover:bg-transparent stepper-btn transition-colors"
            >
                <span className="material-icons-round text-base">remove</span>
            </button>
            <div className={`font-bold text-center flex-1 px-1 text-sm select-none ${disabled ? 'text-slate-400' : colorClass}`}>
                {value.toLocaleString()}
            </div>
            <button 
                onClick={() => onStep(1)} 
                disabled={disabled || value >= max}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 disabled:opacity-20 disabled:hover:bg-transparent stepper-btn transition-colors"
            >
                <span className="material-icons-round text-base">add</span>
            </button>
        </div>
    );
};

// --- 3. WORKBENCH (With Branch Target & MOQ Logic) ---
const Workbench = ({ conditionData, supplierName, branchInfo, onBack }) => {
    const [items, setItems] = useState(JSON.parse(JSON.stringify(conditionData.items || []))); 
    const [selectedIds, setSelectedIds] = useState(new Set((conditionData.items||[]).map(i => i.id)));
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const isGlobalMOQ =
    conditionData.type === 'production' &&
    branchInfo.target === Infinity;
    const isAutoMinDemand = conditionData.type === 'min-demand';




    const summary = useMemo(() => {
        return items.reduce((acc, item) => {
            if (selectedIds.has(item.id)) {
                if (conditionData.type === 'min-demand') {
  acc.conditionVal += item.deliver; // ใช้ deliver แทน
} else {
  acc.conditionVal += (
    conditionData.unit === 'THB'
      ? (item.order * item.price)
      : item.order
  );
}

                acc.totalQty += Number(item.deliver);
                acc.totalAmount += Number(item.deliver) * item.price;
                acc.totalWeight += Number(item.deliver) * item.weight;
                acc.selectedCount += 1;
            }
            return acc;
        }, { conditionVal: 0, totalQty: 0, totalAmount: 0, totalWeight: 0, selectedCount: 0 });
    }, [items, selectedIds]);

    const target = conditionData.target;
    const isTargetMet = summary.conditionVal >= target;
    const progress = Math.min(100, (summary.conditionVal / target) * 100);

    // Dynamic Branch Target Calculation: Current + Basket
    const branchTotal = branchInfo.current + summary.totalAmount;

    const handleStepChange = (id, field, stepDirection) => {
        setItems(items.map(item => {
            if (item.id !== id) return item;
            
            const packSize = item.packSize || 1;
            const delta = stepDirection * packSize;

            let newDemand = item.demand;
            let newOrder = item.order;
            let newDeliver = item.deliver;

            if (field === 'demand') {
                // LOCK: Demand ห้ามต่ำกว่า MOQ Commit
                const minLimit = (item.productionMOQ > 0) ? item.order : 0;
                newDemand = Math.max(minLimit, item.demand + delta);
                
                if (!item.productionMOQ) {
                    newOrder = newDemand;
                    newDeliver = newDemand; 
                }
            } else if (field === 'deliver') {
                newDeliver = Math.max(0, item.deliver + delta);
                const maxLimit = (!item.productionMOQ) ? newDemand : newOrder;
                if (newDeliver > maxLimit) newDeliver = maxLimit;
            }

            return { ...item, demand: newDemand, order: newOrder, deliver: newDeliver };
        }));
    };
    
    const toggleAll = (e) => setSelectedIds(e.target.checked ? new Set(items.map(i => i.id)) : new Set());
    const toggleSelection = (id) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
        setSelectedIds(newSet);
    };

    return (
        <div className="flex flex-col h-screen bg-slate-50 font-sans">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm z-30 sticky top-0">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition"><span className="material-icons-round">arrow_back</span></button>
                        <div>
                            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                <span className="material-icons-round text-sm">storefront</span> {supplierName}
                                <span className="material-icons-round text-sm ml-2">place</span> {branchInfo.name}
                            </div>
                            <h1 className="text-xl font-bold text-slate-800">{conditionData.title}</h1>
                        </div>
                    </div>
                    {/* Header Summary */}
                    <div className="flex bg-slate-50 border border-slate-200 rounded-lg p-1 divide-x divide-slate-200 shadow-sm hidden md:flex">
                        <div className="px-3 py-1 text-center min-w-[80px]">
                            <div className="text-[9px] text-slate-400 font-bold uppercase">SKUs</div>
                            <div className="font-bold text-slate-700 text-sm">{summary.selectedCount}</div>
                        </div>
                        <div className="px-3 py-1 text-center min-w-[100px]">
                            <div className="text-[9px] text-slate-400 font-bold uppercase">Total Wgt</div>
                            <div className="font-bold text-orange-600 text-sm">{summary.totalWeight.toLocaleString(undefined, {minimumFractionDigits: 1})} <span className="text-[10px] text-orange-400">kg</span></div>
                        </div>
                        <div className="px-3 py-1 text-center min-w-[120px]">
                            <div className="text-[9px] text-slate-400 font-bold uppercase">Net Amount</div>
                            <div className="font-bold text-brand-600 text-sm">{summary.totalAmount.toLocaleString()} <span className="text-[10px] text-brand-400">THB</span></div>
                        </div>
                    </div>
                </div>

                {/* TARGET BAR: Branch Level (Current + Basket) */}
                {!isGlobalMOQ && (
    <TargetProgressBar 
        label="เป้ายอดสั่งซื้อสาขา (รวมยอดในตระกร้า)" 
        subLabel={branchInfo.name}
        current={branchTotal} 
        target={branchInfo.target} 
        colorClass="bg-purple-500" 
        icon="store"
    />
)}

            </div>

            {/* Table Container */}
            <div className="flex-1 overflow-auto p-6 pb-32">
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden ring-1 ring-slate-900/5">
                    <table className="w-full text-left border-collapse table-sticky">
                        <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider font-bold border-b border-slate-200">
                            <tr>
                                <th className="p-4 text-center w-12 bg-slate-50"><input type="checkbox" className="custom-checkbox" checked={selectedIds.size === items.length && items.length > 0} onChange={toggleAll} /></th>
                                <th className="p-4 min-w-[120px] bg-slate-50">SKU Number</th>
                                <th className="p-4 min-w-[200px] bg-slate-50">Product Name</th>
                                {(isGlobalMOQ || isAutoMinDemand) && (
  <th className="p-4 text-center bg-slate-50">
    สาขาปลายทาง
  </th>
)}


                                <th className="p-4 text-center bg-slate-50">Unit</th>
                                <th className="p-4 text-center bg-slate-50">Pack</th>
                                <th className="p-4 text-center w-[160px] bg-slate-100 border-x border-slate-200 text-slate-700">Demand</th>
                                {(!isGlobalMOQ && !isAutoMinDemand) && (
  <th className="p-3 text-center w-[140px] bg-indigo-50/80 border-r border-indigo-100 text-indigo-800">
    Commit Qty
  </th>
)}


                                <th className="p-3 text-center w-[160px] bg-brand-50/80 border-r border-brand-100 text-brand-800">Deliver Qty</th>
                                <th className="p-4 text-right bg-slate-50">Price/Unit</th>
                                <th className="p-4 text-right bg-slate-50 text-slate-700">Total Price</th>
                                <th className="p-4 text-right bg-slate-50">Wgt/Unit</th>
                                <th className="p-4 text-right bg-slate-50 text-slate-700">Total Wgt</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {items.map((item) => {
                                const isSelected = selectedIds.has(item.id);
                                const hasMOQ = item.productionMOQ > 0;
                                const moqPass = !hasMOQ || item.order >= item.productionMOQ;
                                const hasBacklog = item.demand > item.deliver;

                                return (
                                    <tr key={item.id} className={`group transition-colors hover:bg-slate-50/80 ${isSelected ? 'bg-white' : 'bg-slate-50/50 opacity-60 grayscale-[50%]'}`}>
                                        <td className="p-4 text-center"><input type="checkbox" className="custom-checkbox" checked={isSelected} onChange={() => toggleSelection(item.id)} /></td>
                                        <td className="p-4 font-mono text-xs font-semibold text-slate-600 group-hover:text-brand-600 transition-colors">{item.sku}</td>
                                        <td className="p-4">
                                            <div className="text-slate-800 font-medium">{item.name}</div>
                                            <div className="flex flex-wrap gap-2 mt-1.5">{hasMOQ && <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-100">MOQ {item.productionMOQ.toLocaleString()}</span>}</div>
                                        </td>
                                        {(isGlobalMOQ || isAutoMinDemand) && (
  <td className="p-4 text-center">
    {isAutoMinDemand ? (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full
        text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
        {item.branchCode}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
        text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
        <span className="material-icons-round text-[14px]">schedule</span>
        TS
      </span>
    )}
  </td>
)}


                                        <td className="p-4 text-center text-slate-500 text-xs">{item.unit}</td>
                                        <td className="p-4 text-center"><span className="bg-slate-100 text-slate-500 px-2 py-1 rounded text-xs font-mono">x{item.packSize}</span></td>
                                        
                                        {/* DEMAND CONTROL: UI Lock for MOQ */}
                                        <td className="p-4 bg-slate-50 border-x border-slate-200">
                                            <StepperControl 
                                                value={item.demand} 
                                                pack={item.packSize} 
                                                min={hasMOQ ? item.order : 0}
                                                onStep={(dir) => handleStepChange(item.id, 'demand', dir)} 
                                                disabled={!isSelected} 
                                                colorClass="text-slate-800 font-bold"
                                            />
                                        </td>
                                        
                                        {(!isGlobalMOQ && !isAutoMinDemand) && (
  <td className="p-3 bg-indigo-50/30 border-r border-indigo-100 align-middle text-center">
    {hasMOQ ? (
      <div className="h-9 w-full rounded-lg border flex items-center justify-center gap-1.5 text-xs font-bold bg-white text-slate-600 border-slate-200">
        {item.order.toLocaleString()}
        <span className="material-icons-round text-[14px]">lock</span>
      </div>
    ) : (
      <div className="text-slate-300 text-xl font-light select-none">-</div>
    )}
  </td>
)}


                                        <td className="p-3 bg-brand-50/20 border-r border-brand-100 align-top"><div className="relative"><StepperControl value={item.deliver} pack={item.packSize} onStep={(dir) => handleStepChange(item.id, 'deliver', dir)} disabled={!isSelected} colorClass="text-brand-700"/>{hasBacklog && <div className="absolute -bottom-5 left-0 right-0 text-center"><span className="text-[9px] font-semibold text-slate-500 bg-white border border-slate-200 px-1.5 rounded-full shadow-sm">Backlog: {(item.demand - item.deliver).toLocaleString()}</span></div>}</div></td>
                                        
                                        <td className="p-4 text-right text-slate-500 font-mono text-xs">{item.price.toLocaleString()}</td>
                                        <td className="p-4 text-right font-bold text-slate-800 font-mono">{ (item.deliver * item.price).toLocaleString() }</td>
                                        <td className="p-4 text-right text-slate-400 text-xs">{item.weight}</td>
                                        <td className="p-4 text-right text-slate-600 font-medium">{(item.deliver * item.weight).toFixed(1)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Footer */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] z-50">
                <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex-1 w-full md:w-auto space-y-3">
                        <div className="flex justify-between items-end mb-2">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Condition Fulfillment</span>
                                <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] text-slate-500 font-mono border border-slate-200">{conditionData.target.toLocaleString()} {conditionData.unit}</span>
                            </div>
                            {isTargetMet ? <span className="text-sm font-bold text-emerald-600 flex items-center gap-1"><span className="material-icons-round text-lg">verified</span> Condition Met</span> : <span className="text-sm font-bold text-amber-500 flex items-center gap-1"><span className="material-icons-round text-lg">warning</span> Missing {(conditionData.target - summary.conditionVal).toLocaleString()}</span>}
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200 relative">
                            <div className={`h-full transition-all duration-700 ease-out ${isTargetMet ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-amber-300 to-amber-400'}`} style={{ width: `${progress}%` }}></div>
                        </div>
                        {isAutoMinDemand && (
  <div className="flex items-center gap-3">
    <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
      เลือกรถ
    </span>

    {[
      { id: 'pickup', label: 'รถกระบะ' },
      { id: '4w', label: 'รถ 4 ล้อ' },
      { id: '6w', label: 'รถ 6 ล้อ' },
      { id: '10w', label: 'รถ 10 ล้อ' },
    ].map(v => (
      <button
        key={v.id}
        onClick={() => setSelectedVehicle(v.id)}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition
          ${
            selectedVehicle === v.id
              ? 'bg-brand-600 text-white border-brand-600 shadow'
              : 'bg-white text-slate-500 border-slate-300 hover:border-brand-400'
          }`}
      >
        {v.label}
      </button>
    ))}
  </div>
)}


                    </div>
                    <div className="flex items-center gap-8 shrink-0">
                        <div className="text-right hidden sm:block">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Payment Total</div>
                            <div className="text-2xl font-bold text-slate-800 font-mono leading-none">{summary.totalAmount.toLocaleString()} <span className="text-sm font-sans font-normal text-slate-400">THB</span></div>
                        </div>
                        <button disabled={
  !isTargetMet ||
  summary.selectedCount === 0 ||
  (isAutoMinDemand && !selectedVehicle)
}
 className={`h-12 px-8 rounded-xl font-bold text-white shadow-lg shadow-brand-500/20 transition-all transform flex items-center gap-3 ${isTargetMet ? 'bg-brand-600 hover:bg-brand-500 hover:-translate-y-0.5' : 'bg-slate-300 text-slate-100 cursor-not-allowed shadow-none'}`}>
                            <span>{isGlobalMOQ ? 'จัดสรรยอดไปสาขา' : 'Create PO'}</span>

                            <span className="material-icons-round bg-white/20 rounded-full p-0.5 text-sm">arrow_forward</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- 4. MAIN APP (Navigation Logic) ---
const App = () => {
    const [selSup, setSelSup] = useState(SUPPLIERS[0].id);
    const [selRegion, setSelRegion] = useState(null);
    const [selBranch, setSelBranch] = useState(null);
    const [selCond, setSelCond] = useState(null);
    const [openGlobalMOQ, setOpenGlobalMOQ] = useState(false);
    const [openAutoMinDemand, setOpenAutoMinDemand] = useState(false);



    // Reset flow when changing Supplier
    const handleSelectSupplier = (id) => {
        setSelSup(id);
        setSelRegion(null);
        setSelBranch(null);
        setSelCond(null);
    };

    // --- LOGIC: Context-Aware Target Display ---
    const getTargetDisplay = () => {
        // Level 3: เลือกสาขาแล้ว -> แสดงเป้าสาขา
        if (selBranch) {
            const region = REGIONS.find(r => r.id === selRegion);
            const branch = region.branches.find(b => b.id === selBranch);
            return {
                label: "เป้าประจำสาขา (Branch Target)",
                subLabel: branch.name,
                current: branch.current,
                target: branch.target,
                color: "bg-purple-500",
                icon: "store"
            };
        }
        // Level 2: เลือกภาคแล้ว -> แสดงเป้าภาค
        if (selRegion) {
            const region = REGIONS.find(r => r.id === selRegion);
            return {
                label: "เป้าประจำภาค (Regional Target)",
                subLabel: region.name,
                current: region.current,
                target: region.target,
                color: "bg-orange-500",
                icon: "public"
            };
        }
        // Level 1: Default (ยังไม่เลือกอะไร) -> แสดงเป้าประเทศ
        const supplier = SUPPLIERS.find(s => s.id === selSup);
        return {
            label: "เป้ายอดสั่งซื้อทั่วประเทศ (National Target)",
            subLabel: supplier.name,
            current: supplier.currentNational,
            target: supplier.nationalTarget,
            color: "bg-blue-500",
            icon: "flag"
        };
    };

    const targetData = getTargetDisplay();

    // Component: Condition Card
    const ConditionCard = ({ data, onClick }) => {
         const summary = (data.items || []).reduce((acc, i) => ({ 
             val: acc.val + (data.unit === 'THB' ? i.order * i.price : i.order) 
         }), { val: 0 });
         const isReady = summary.val >= data.target;
         const pct = Math.min(100, (summary.val / data.target) * 100);

         return (
            <div onClick={() => onClick(data)} className="group bg-white rounded-xl p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-brand-300 transition-all cursor-pointer relative overflow-hidden">
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${isReady ? 'bg-emerald-500' : 'bg-amber-400'}`}></div>
                <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-brand-50 group-hover:text-brand-500 transition-colors">
                        <span className="material-icons-round text-2xl">{data.type === 'production' ? 'precision_manufacturing' : 'local_shipping'}</span>
                    </div>
                    {isReady 
                        ? <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded-full border border-emerald-100 uppercase tracking-wide">Pass</span> 
                        : <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-1 rounded-full border border-amber-100 uppercase tracking-wide">Pending</span>}
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-1 group-hover:text-brand-600 transition-colors">{data.title}</h3>
                <p className="text-sm text-slate-500 mb-6 line-clamp-2">{data.description}</p>
                <div className="space-y-2">
                     <div className="flex justify-between text-xs font-medium text-slate-500">
                        <span>Progress</span>
                        <span className="text-slate-700">{summary.val.toLocaleString()} / {data.target.toLocaleString()} {data.unit}</span>
                     </div>
                     <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${isReady ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{width: `${pct}%`}}></div>
                     </div>
                </div>
            </div>
         )
    };

    // --- VIEW: GLOBAL MOQ WORKBENCH ---
if (openGlobalMOQ) {
    return (
        <Workbench
            conditionData={GLOBAL_MOQ_CONDITION}
            supplierName={SUPPLIERS.find(s => s.id === selSup).name}
            branchInfo={{
                name: 'Global Production (National)',
                current: 0,
                target: Infinity
            }}
            onBack={() => setOpenGlobalMOQ(false)}
        />
    );
}

// --- VIEW: AUTO MIN DEMAND WORKBENCH ---
if (openAutoMinDemand) {
    return (
        <Workbench
            conditionData={AUTO_MIN_DEMAND_CONDITION}
            supplierName={SUPPLIERS.find(s => s.id === selSup).name}
            branchInfo={{
                name: 'Auto by Branch Demand',
                current: 0,
                target: Infinity
            }}
            onBack={() => setOpenAutoMinDemand(false)}
        />
    );
}



    // --- VIEW: Workbench ---
    if (selCond) {
        const branchObj = REGIONS.find(r=>r.id===selRegion)?.branches.find(b=>b.id===selBranch) || {name: 'Unknown'};
        return <Workbench 
            conditionData={selCond} 
            supplierName={SUPPLIERS.find(s=>s.id===selSup).name} 
            branchInfo={branchObj}
            onBack={()=>setSelCond(null)} 
        />;
    }

    // --- VIEW: Main Navigation ---
    return (
        <div className="flex h-screen bg-slate-50/50 overflow-hidden font-sans">
             {/* Sidebar (Unchanged) */}
             <div className="hidden lg:flex w-72 bg-white border-r border-slate-200 flex-col z-20 shadow-xl">
                <div className="p-6 border-b border-slate-100">
                     <h1 className="text-xl font-bold text-slate-800 flex items-center gap-3">
                        <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white"><span className="material-icons-round text-lg">inventory_2</span></div>
                        Order Plan
                     </h1>
                     <div className="mt-2 text-sm text-slate-500">แผนกกระจก</div>
                </div>
                <div className="p-6 space-y-6 overflow-y-auto">
                    {PLAN_GROUPS.map((g,i) => (
                        <div key={i}>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">{g.month}</div>
                            <div className="space-y-2">
                                {g.plans.map(p => (
                                    <div key={p.id} className={`p-3 rounded-xl border cursor-pointer flex justify-between items-center group ${p.id===101 ? 'bg-brand-50 border-brand-200 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-300'}`}>
                                        <div>
                                            <div className={`text-sm font-bold ${p.id===101 ? 'text-brand-700' : 'text-slate-700'}`}>{p.name}</div>
                                            <div className="text-[10px] text-slate-400 mt-0.5">{p.date}</div>
                                        </div>
                                        {p.status==='Active' && <span className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.4)]"></span>}
                                        {p.status==='Draft' && <span className="px-1.5 py-0.5 bg-slate-100 text-[9px] text-slate-400 rounded">Draft</span>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
             </div>

             {/* Main Content */}
             <div className="flex-1 flex flex-col">
                <div className="bg-white px-8 pt-8 pb-4 border-b border-slate-200 sticky top-0 z-10">
                    <h2 className="text-2xl font-bold text-slate-800 mb-6">Supplier Conditions</h2>
                    <div className="flex gap-8 overflow-x-auto no-scrollbar mb-6">
                        {SUPPLIERS.map(s => (
                            <button key={s.id} onClick={()=>handleSelectSupplier(s.id)} className={`pb-4 px-1 text-sm font-bold border-b-[3px] transition-all flex items-center gap-2 whitespace-nowrap ${selSup===s.id ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
                                <span className="material-icons-round text-lg">{selSup===s.id ? 'store' : 'storefront'}</span>{s.name}
                            </button>
                        ))}
                    </div>
                    
                    {/* DYNAMIC TARGET BAR: เปลี่ยนตาม Context */}
                    <div className="mb-2">
                        <TargetProgressBar 
                            label={targetData.label} 
                            subLabel={targetData.subLabel}
                            current={targetData.current} 
                            target={targetData.target} 
                            colorClass={targetData.color}
                            icon={targetData.icon}
                        />
                    </div>
                </div>
                
                <div className="flex-1 p-8 overflow-y-auto">
                    <div className="max-w-6xl mx-auto">
                        
                        {/* STEP 1: REGION SELECTION */}
                        {!selRegion ? (
                             <div className="animate-fade-in-up">
                                <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2"><span className="material-icons-round text-slate-400">public</span> Select Region</h3>
                                {/* GLOBAL MOQ CARD */}
<div
    onClick={() => setOpenGlobalMOQ(true)}
    className="mb-8 group bg-white rounded-xl p-6 border-2 border-dashed border-purple-300 shadow-sm hover:shadow-md hover:border-purple-500 transition-all cursor-pointer flex items-center gap-6"
>

    <div className="w-16 h-16 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
        <span className="material-icons-round text-3xl">precision_manufacturing</span>
    </div>
    <div className="flex-1">
        <h3 className="text-lg font-bold text-slate-800 group-hover:text-purple-700">
            MOQ สั่งผลิตกระจก 500 แผ่น
        </h3>
        <p className="text-sm text-slate-500 mt-1">
            เงื่อนไขสั่งผลิตระดับประเทศ (ไม่ต้องเลือกภาค / สาขา)
        </p>
    </div>
    <span className="material-icons-round text-slate-300 group-hover:text-purple-400">
        arrow_forward_ios
    </span>
</div>


                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {/* AUTO MIN DEMAND CARD (อยู่หน้าภาคกลาง) */}
  <div
    onClick={() => setOpenAutoMinDemand(true)}
    className="group bg-white rounded-xl p-6 border border-slate-200 shadow-sm
               hover:shadow-md hover:border-brand-300 transition-all
               cursor-pointer flex items-center gap-5"
  >
    <div className="w-14 h-14 rounded-full flex items-center justify-center
                    bg-slate-50 text-slate-400
                    group-hover:bg-brand-50 group-hover:text-brand-600">
      <span className="material-icons-round text-3xl">assignment</span>
    </div>

    <div className="flex-1">
      <h3 className="text-lg font-bold text-slate-800 group-hover:text-brand-700">
        สั่งสินค้าตามความต้องการขั้นต่ำ
      </h3>
      <p className="text-xs text-slate-400 mt-1">
        ระบบรวมความต้องการขั้นต่ำของแต่ละสาขาโดยอัตโนมัติ
      </p>
    </div>

    <span className="material-icons-round text-slate-300 group-hover:text-brand-400">
      arrow_forward_ios
    </span>
  </div>
                                    {REGIONS.map(r => {
                                        // Check condition availability
                                        const supplierConds = MOCK_CONDITIONS[selSup] || {};
                                        const hasConditions = r.branches.some(b => supplierConds[b.id] && supplierConds[b.id].length > 0);
                                        
                                        return (
                                            <div key={r.id} onClick={() => hasConditions && setSelRegion(r.id)} 
                                                className={`group bg-white rounded-xl p-6 border border-slate-200 shadow-sm transition-all flex items-center gap-5 ${hasConditions ? 'cursor-pointer hover:shadow-md hover:border-brand-300' : 'opacity-50 grayscale cursor-not-allowed'}`}>
                                                <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${hasConditions ? 'bg-slate-50 text-slate-400 group-hover:bg-brand-50 group-hover:text-brand-600' : 'bg-slate-100 text-slate-300'}`}>
                                                    <span className="material-icons-round text-3xl">{r.icon}</span>
                                                </div>
                                                <div className="flex-1">
                                                    <h3 className="text-lg font-bold text-slate-800 group-hover:text-brand-700">{r.name}</h3>
                                                    <p className="text-xs text-slate-400 mt-1">{r.desc}</p>
                                                </div>
                                                {hasConditions && <span className="material-icons-round text-slate-300 group-hover:text-brand-400">arrow_forward_ios</span>}
                                            </div>
                                        );
                                    })}
                                </div>
                             </div>
                        ) : !selBranch ? (
                            
                        /* STEP 2: BRANCH SELECTION */
                            <div className="animate-fade-in-up">
                                <div className="flex items-center gap-2 mb-6">
                                    <button onClick={()=>setSelRegion(null)} className="text-sm font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1">
                                        <span className="material-icons-round text-base">arrow_back</span> Regions
                                    </button>
                                    <span className="text-slate-300">/</span>
                                    <span className="text-sm font-bold text-brand-600">{REGIONS.find(r=>r.id===selRegion).name}</span>
                                </div>
                                <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2"><span className="material-icons-round text-slate-400">domain</span> Select Branch</h3>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                    {REGIONS.find(r=>r.id===selRegion).branches.map(b => {
                                        const conds = (MOCK_CONDITIONS[selSup] && MOCK_CONDITIONS[selSup][b.id]) || [];
                                        const count = conds.length;
                                        return (
                                            <div key={b.id} onClick={() => count > 0 && setSelBranch(b.id)} 
                                                className={`group bg-white rounded-xl p-6 border border-slate-200 shadow-sm transition-all flex flex-col items-center justify-center text-center gap-3 h-40 ${count > 0 ? 'cursor-pointer hover:shadow-md hover:border-brand-300' : 'opacity-50 grayscale cursor-not-allowed'}`}>
                                                 <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-brand-50 group-hover:text-brand-600">
                                                    <span className="material-icons-round text-2xl">store</span>
                                                 </div>
                                                 <div>
                                                    <div className="font-bold text-slate-700 group-hover:text-brand-700">{b.name}</div>
                                                    <div className="text-xs text-slate-400 mt-1">{b.code}</div>
                                                 </div>
                                                 {count > 0 ? <span className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded border border-green-100">{count} Conditions</span> : <span className="text-[10px] text-slate-400">No Conditions</span>}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            
                        /* STEP 3: CONDITION SELECTION */
                            <div className="animate-fade-in-up">
                                <div className="flex items-center gap-2 mb-6 text-sm">
                                    <button onClick={()=>{setSelBranch(null); setSelRegion(null);}} className="font-bold text-slate-500 hover:text-slate-800">Regions</button>
                                    <span className="text-slate-300">/</span>
                                    <button onClick={()=>setSelBranch(null)} className="font-bold text-slate-500 hover:text-slate-800">{REGIONS.find(r=>r.id===selRegion).name}</button>
                                    <span className="text-slate-300">/</span>
                                    <span className="font-bold text-brand-600">{REGIONS.find(r=>r.id===selRegion).branches.find(b=>b.id===selBranch).name}</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {((MOCK_CONDITIONS[selSup] && MOCK_CONDITIONS[selSup][selBranch]) || []).map(c => (
                                        <ConditionCard key={c.id} data={c} onClick={handleOpen => setSelCond(c)} />
                                    ))}
                                </div>
                            </div>
                        )}
                        
                    </div>
                </div>
             </div>
        </div>
    )
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
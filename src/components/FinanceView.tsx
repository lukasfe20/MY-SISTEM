/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Package, 
  ShoppingCart, 
  Plus, 
  Trash2, 
  Calendar,
  DollarSign,
  ArrowUpCircle,
  ArrowDownCircle,
  Target,
  Check,
  X,
  PieChart as PieChartIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';

interface FinanceViewProps {
  revenues: any[];
  setRevenues: (r: any[]) => void;
  purchases: any[];
  setPurchases: (p: any[]) => void;
  expenses: any[];
  setExpenses: (e: any[]) => void;
  rawMaterials: any[];
  setRawMaterials: (rm: any[]) => void;
  productRecipes: any[];
  setProductRecipes: (pr: any[]) => void;
  products: any[];
  addActivity: any;
  setView: (v: any) => void;
}

export function FinanceView({ 
  revenues, 
  setRevenues, 
  purchases, 
  setPurchases, 
  expenses, 
  setExpenses,
  rawMaterials,
  setRawMaterials,
  productRecipes,
  setProductRecipes,
  products,
  addActivity,
  setView
}: FinanceViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'revenues' | 'purchases' | 'expenses' | 'costs' | 'materials'>('overview');
  
  // Date filter states
  const [filterType, setFilterType] = useState<'day' | 'month' | 'year'>('month');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().substring(0, 10)); // YYYY-MM-DD

  // Add state for forms
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [newPurchase, setNewPurchase] = useState({ itemName: '', quantity: 0, totalValue: 0, rawMaterialId: '' });
  
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [newExpense, setNewExpense] = useState({ description: '', amount: 0, category: 'Outros' });

  // Materials form
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [newMaterial, setNewMaterial] = useState({ name: '', unitCost: 0, unit: 'g' as any });

  // Recipe selection
  const [editingRecipeProductId, setEditingRecipeProductId] = useState<string | null>(null);

  // Filtering logic
  const filteredRevenues = useMemo(() => {
    return revenues.filter(r => {
      if (filterType === 'day') return r.date.startsWith(selectedDate);
      if (filterType === 'month') return r.date.startsWith(selectedDate.substring(0, 7));
      return r.date.startsWith(selectedDate.substring(0, 4));
    });
  }, [revenues, selectedDate, filterType]);

  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      if (filterType === 'day') return p.date.startsWith(selectedDate);
      if (filterType === 'month') return p.date.startsWith(selectedDate.substring(0, 7));
      return p.date.startsWith(selectedDate.substring(0, 4));
    });
  }, [purchases, selectedDate, filterType]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      if (filterType === 'day') return e.date.startsWith(selectedDate);
      if (filterType === 'month') return e.date.startsWith(selectedDate.substring(0, 7));
      return e.date.startsWith(selectedDate.substring(0, 4));
    });
  }, [expenses, selectedDate, filterType]);

  // Calculations
  const totalRevenues = useMemo(() => filteredRevenues.reduce((acc, r) => acc + (r.status === 'confirmado' ? r.amount : 0), 0), [filteredRevenues]);
  const pendingRevenues = useMemo(() => filteredRevenues.reduce((acc, r) => acc + (r.status === 'pendente' ? r.amount : 0), 0), [filteredRevenues]);
  const totalPurchases = useMemo(() => filteredPurchases.reduce((acc, p) => acc + p.totalValue, 0), [filteredPurchases]);
  const totalExpenses = useMemo(() => filteredExpenses.reduce((acc, e) => acc + e.amount, 0), [filteredExpenses]);
  const netProfit = totalRevenues - totalPurchases - totalExpenses;

  const handleAddPurchase = () => {
    if (!newPurchase.itemName || newPurchase.quantity <= 0 || newPurchase.totalValue <= 0) return;
    
    const purchase = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      ...newPurchase
    };
    setPurchases([purchase, ...purchases]);

    // If purchase is linked to a raw material, update its unit cost
    if (newPurchase.rawMaterialId) {
      const unitCost = newPurchase.totalValue / newPurchase.quantity;
      setRawMaterials(rawMaterials.map(m => 
        m.id === newPurchase.rawMaterialId ? { ...m, unitCost } : m
      ));
      addActivity('system', 'Custo Atualizado', `Custo do insumo ${newPurchase.itemName} atualizado via compra.`);
    }

    addActivity('system', 'Nova Compra', `Compra de ${newPurchase.itemName} registrada.`);
    setNewPurchase({ itemName: '', quantity: 0, totalValue: 0, rawMaterialId: '' });
    setShowPurchaseForm(false);
  };

  const handleAddExpense = () => {
    if (!newExpense.description || newExpense.amount <= 0) return;
    const expense = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      ...newExpense
    };
    setExpenses([expense, ...expenses]);
    addActivity('system', 'Nova Despesa', `Despesa ${newExpense.description} registrada.`);
    setNewExpense({ description: '', amount: 0, category: 'Outros' });
    setShowExpenseForm(false);
  };

  const handleAddMaterial = () => {
    if (!newMaterial.name || newMaterial.unitCost <= 0) return;
    const material = {
      id: crypto.randomUUID(),
      ...newMaterial
    };
    setRawMaterials([...rawMaterials, material]);
    setNewMaterial({ name: '', unitCost: 0, unit: 'g' });
    setShowMaterialForm(false);
  };

  const updateRecipe = (productId: string, rawMaterialId: string, quantity: number) => {
    const existingRecipe = productRecipes.find(r => r.productId === productId);
    let newRecipes = [];
    
    if (existingRecipe) {
      const existingIngredient = existingRecipe.ingredients.find((i: any) => i.rawMaterialId === rawMaterialId);
      let newIngredients = [];
      
      if (quantity === 0) {
        newIngredients = existingRecipe.ingredients.filter((i: any) => i.rawMaterialId !== rawMaterialId);
      } else if (existingIngredient) {
        newIngredients = existingRecipe.ingredients.map((i: any) => i.rawMaterialId === rawMaterialId ? { ...i, quantity } : i);
      } else {
        newIngredients = [...existingRecipe.ingredients, { rawMaterialId, quantity }];
      }
      
      newRecipes = productRecipes.map(r => r.productId === productId ? { ...r, ingredients: newIngredients } : r);
    } else {
      if (quantity > 0) {
        newRecipes = [...productRecipes, { productId, ingredients: [{ rawMaterialId, quantity }] }];
      } else {
        newRecipes = productRecipes;
      }
    }
    setProductRecipes(newRecipes);
  };

  const COLORS = ['#5d5dff', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  const chartData = useMemo(() => [
    { name: 'Receitas', value: totalRevenues },
    { name: 'Compras', value: totalPurchases },
    { name: 'Despesas', value: totalExpenses }
  ], [totalRevenues, totalPurchases, totalExpenses]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-center gap-8">
        <div className="flex flex-wrap justify-center gap-2 bg-zinc-800/30 p-1.5 rounded-[2rem] w-full max-w-4xl">
          {[
            { id: 'overview', label: 'Visão Geral', icon: TrendingUp },
            { id: 'revenues', label: 'Receitas', icon: ArrowUpCircle },
            { id: 'purchases', label: 'Compras', icon: ShoppingCart },
            { id: 'expenses', label: 'Despesas', icon: ArrowDownCircle },
            { id: 'materials', label: 'Insumos', icon: Package },
            { id: 'costs', label: 'Custos/Lucro', icon: Target }
          ].map(t => (
            <button 
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === t.id ? 'bg-blue-600 text-white shadow-xl shadow-blue-900/20 scale-105' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'}`}
            >
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className="flex bg-zinc-900/50 p-1 rounded-xl border border-zinc-800/50">
            {[
              { id: 'day', label: 'Dia' },
              { id: 'month', label: 'Mês' },
              { id: 'year', label: 'Ano' }
            ].map(type => (
              <button
                key={type.id}
                onClick={() => setFilterType(type.id as any)}
                className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${filterType === type.id ? 'bg-zinc-800 text-blue-400' : 'text-zinc-600 hover:text-zinc-100'}`}
              >
                {type.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 bg-zinc-900 px-6 py-3 rounded-2xl border border-zinc-800 shadow-2xl ring-1 ring-white/5 group transition-all hover:border-zinc-700">
            <Calendar size={16} className="text-blue-500 group-hover:scale-110 transition-transform" />
            {filterType === 'day' && (
              <input 
                type="date" 
                value={selectedDate} 
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-xs font-black uppercase tracking-widest outline-none bg-transparent text-zinc-100"
              />
            )}
            {filterType === 'month' && (
              <input 
                type="month" 
                value={selectedDate.substring(0, 7)} 
                onChange={(e) => setSelectedDate(e.target.value + '-01')}
                className="text-xs font-black uppercase tracking-widest outline-none bg-transparent text-zinc-100"
              />
            )}
            {filterType === 'year' && (
              <input 
                type="number" 
                min="2000" 
                max="2100"
                value={selectedDate.substring(0, 4)} 
                onChange={(e) => setSelectedDate(e.target.value + '-01-01')}
                className="text-xs font-black uppercase tracking-widest outline-none bg-transparent text-zinc-100 w-20"
              />
            )}
          </div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-zinc-900 p-6 rounded-3xl border border-zinc-800 shadow-sm">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Receita Confirmada</p>
              <p className="text-2xl font-black text-green-500 tracking-tighter">R$ {totalRevenues.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              <p className="text-[9px] font-bold text-zinc-600 mt-2">Pendente: R$ {pendingRevenues.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="bg-zinc-900 p-6 rounded-3xl border border-zinc-800 shadow-sm">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Compras</p>
              <p className="text-2xl font-black text-orange-500 tracking-tighter">R$ {totalPurchases.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="bg-zinc-900 p-6 rounded-3xl border border-zinc-800 shadow-sm">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Despesas</p>
              <p className="text-2xl font-black text-red-500 tracking-tighter">R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="bg-zinc-900 p-6 rounded-3xl border border-zinc-800 shadow-sm">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Lucro Líquido</p>
              <p className={`text-2xl font-black tracking-tighter ${netProfit >= 0 ? 'text-blue-500' : 'text-red-500'}`}>
                R$ {netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-zinc-900 p-8 rounded-[2rem] border border-zinc-800 shadow-sm min-h-[350px]">
              <h4 className="text-[10px] font-black uppercase text-zinc-500 mb-6 tracking-widest">Distribuição Financeira</h4>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', borderRadius: '1rem', border: '1px solid #27272a', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.5)', color: '#f4f4f5' }}
                      itemStyle={{ color: '#f4f4f5' }}
                    />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-zinc-900 p-8 rounded-[2rem] border border-zinc-800 shadow-sm h-full">
              <h4 className="text-[10px] font-black uppercase text-zinc-500 mb-6 tracking-widest">
                Atividade Recente ({filterType === 'day' ? selectedDate : filterType === 'month' ? selectedDate.substring(0, 7) : selectedDate.substring(0, 4)})
              </h4>
              <div className="space-y-4">
                {[...filteredPurchases, ...filteredExpenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-black/20 rounded-2xl border border-zinc-800/50">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl ${(item as any).itemName ? 'bg-orange-500/10 text-orange-400' : 'bg-red-500/10 text-red-400'}`}>
                        {(item as any).itemName ? <ShoppingCart size={16} /> : <ArrowDownCircle size={16} />}
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase text-zinc-100">{(item as any).itemName || (item as any).description}</p>
                        <p className="text-[10px] font-bold text-zinc-500">{new Date(item.date).toLocaleDateString('pt-BR')}</p>
                      </div>
                    </div>
                    <p className={`text-xs font-black ${(item as any).itemName ? 'text-orange-400' : 'text-red-400'}`}>
                      R$ {((item as any).totalValue || (item as any).amount).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'revenues' && (
        <div className="bg-zinc-900 rounded-3xl border border-zinc-800 shadow-sm overflow-hidden text-zinc-100">
          <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/20">
            <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              Histórico de Receitas ({filterType === 'day' ? selectedDate : filterType === 'month' ? selectedDate.substring(0, 7) : selectedDate.substring(0, 4)})
            </h4>
            <div className="flex gap-2">
               <span className="bg-green-500/10 text-green-400 text-[9px] font-black px-2 py-1 rounded-lg uppercase">CONFIRMADO: R$ {totalRevenues.toFixed(2)}</span>
               <span className="bg-orange-500/10 text-orange-400 text-[9px] font-black px-2 py-1 rounded-lg uppercase">PENDENTE: R$ {pendingRevenues.toFixed(2)}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-black/20 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4">ID Pedido</th>
                  <th className="px-6 py-4">Valor</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filteredRevenues.length > 0 ? filteredRevenues.map(r => (
                  <tr key={r.id}>
                    <td className="px-6 py-4 text-xs font-bold text-zinc-400">{new Date(r.date).toLocaleString('pt-BR')}</td>
                    <td className="px-6 py-4 text-xs font-black text-blue-400 uppercase">#{r.saleId.substring(0, 8)}</td>
                    <td className="px-6 py-4 text-xs font-black text-zinc-100">R$ {r.amount.toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${
                        r.status === 'confirmado' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                        r.status === 'cancelado' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                        'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="px-6 py-20 text-center text-zinc-700 italic text-xs">Nenhuma receita para este mês</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'purchases' && (
        <div className="space-y-6">
          <button 
            onClick={() => setShowPurchaseForm(true)}
            className="bg-orange-500 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-orange-600 transition-all flex items-center gap-2"
          >
            <Plus size={18} /> Registrar Compra
          </button>

          <AnimatePresence>
            {showPurchaseForm && (
              <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="bg-zinc-900 p-6 rounded-3xl border border-orange-500/30 shadow-md grid grid-cols-1 md:grid-cols-4 gap-4 border-l-4 border-l-orange-500">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Vincular Insumo (Opcional)</label>
                  <select 
                    className="w-full p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-orange-400 font-bold text-xs uppercase text-zinc-100"
                    value={newPurchase.rawMaterialId}
                    onChange={e => {
                      const material = rawMaterials.find(m => m.id === e.target.value);
                      setNewPurchase({
                        ...newPurchase, 
                        rawMaterialId: e.target.value,
                        itemName: material ? material.name : newPurchase.itemName
                      });
                    }}
                  >
                    <option value="" className="bg-zinc-900">Nenhum (Item Avulso)</option>
                    {rawMaterials.map(m => (
                      <option key={m.id} value={m.id} className="bg-zinc-900">{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Item / Matéria-Prima</label>
                  <input className="w-full p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-orange-400 font-bold text-zinc-100" value={newPurchase.itemName ?? ''} onChange={e => setNewPurchase({...newPurchase, itemName: e.target.value})} placeholder="Ex: Filamento PLA" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Quantidade</label>
                  <input type="number" className="w-full p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-orange-400 font-bold text-zinc-100" value={newPurchase.quantity ?? 0} onChange={e => setNewPurchase({...newPurchase, quantity: parseFloat(e.target.value)})} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Valor Total</label>
                  <div className="flex gap-2">
                    <input type="number" className="flex-1 p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-orange-400 font-bold text-zinc-100" value={newPurchase.totalValue ?? 0} onChange={e => setNewPurchase({...newPurchase, totalValue: parseFloat(e.target.value)})} />
                    <button onClick={handleAddPurchase} className="bg-orange-500 text-white p-4 rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/20"><Check size={20} /></button>
                    <button onClick={() => setShowPurchaseForm(false)} className="bg-zinc-800 text-zinc-400 p-4 rounded-xl hover:bg-zinc-700 transition-colors"><X size={20} /></button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/20">
              <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                Histórico de Compras ({filterType === 'day' ? selectedDate : filterType === 'month' ? selectedDate.substring(0, 7) : selectedDate.substring(0, 4)})
              </h4>
              <span className="bg-orange-500/10 text-orange-400 text-[9px] font-black px-2 py-1 rounded-lg uppercase">TOTAL: R$ {totalPurchases.toFixed(2)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-black/20 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                    <th className="px-6 py-4">Data</th>
                    <th className="px-6 py-4">Item</th>
                    <th className="px-6 py-4 text-center">Insumo</th>
                    <th className="px-6 py-4">Quantidade</th>
                    <th className="px-6 py-4">Valor Total</th>
                    <th className="px-6 py-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {filteredPurchases.length > 0 ? filteredPurchases.map(p => (
                    <tr key={p.id}>
                      <td className="px-6 py-4 text-xs font-bold text-zinc-400">{new Date(p.date).toLocaleDateString('pt-BR')}</td>
                      <td className="px-6 py-4 text-xs font-black uppercase text-zinc-100">{p.itemName}</td>
                      <td className="px-6 py-4 text-center">
                        {p.rawMaterialId ? (
                           <span className="text-[8px] font-black uppercase bg-blue-500/10 text-blue-400 px-2 py-1 rounded border border-blue-500/20">VINCULADO</span>
                        ) : (
                           <span className="text-[8px] font-black uppercase bg-zinc-800 text-zinc-500 px-2 py-1 rounded border border-zinc-700">AVULSO</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-zinc-500">{p.quantity}</td>
                      <td className="px-6 py-4 text-xs font-black text-orange-400">R$ {p.totalValue.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => setPurchases(purchases.filter(x => x.id !== p.id))} className="text-zinc-600 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={6} className="px-6 py-20 text-center text-zinc-700 italic text-xs">Nenhuma compra para este mês</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'expenses' && (
        <div className="space-y-6">
          <button 
            onClick={() => setShowExpenseForm(true)}
            className="bg-red-500 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-600 transition-all flex items-center gap-2"
          >
            <Plus size={18} /> Registrar Despesa
          </button>

          <AnimatePresence>
            {showExpenseForm && (
              <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="bg-zinc-900 p-6 rounded-3xl border border-red-500/30 shadow-md grid grid-cols-1 md:grid-cols-3 gap-4 border-l-4 border-l-red-500">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Descrição</label>
                  <input className="w-full p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-red-400 font-bold text-zinc-100" value={newExpense.description ?? ''} onChange={e => setNewExpense({...newExpense, description: e.target.value})} placeholder="Ex: Aluguel, Luz, etc." />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Categoria</label>
                  <select className="w-full p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-red-400 font-bold text-xs uppercase text-zinc-100" value={newExpense.category ?? 'Outros'} onChange={e => setNewExpense({...newExpense, category: e.target.value})}>
                    <option className="bg-zinc-900">Fixa</option>
                    <option className="bg-zinc-900">Variável</option>
                    <option className="bg-zinc-900">Impostos</option>
                    <option className="bg-zinc-900">Outros</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Valor</label>
                  <div className="flex gap-2">
                    <input type="number" className="flex-1 p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-red-400 font-bold text-zinc-100" value={newExpense.amount ?? 0} onChange={e => setNewExpense({...newExpense, amount: parseFloat(e.target.value)})} />
                    <button onClick={handleAddExpense} className="bg-red-500 text-white p-4 rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"><Check size={20} /></button>
                    <button onClick={() => setShowExpenseForm(false)} className="bg-zinc-800 text-zinc-400 p-4 rounded-xl hover:bg-zinc-700 transition-colors"><X size={20} /></button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 shadow-sm overflow-hidden text-zinc-100">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/20">
              <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                Histórico de Despesas ({filterType === 'day' ? selectedDate : filterType === 'month' ? selectedDate.substring(0, 7) : selectedDate.substring(0, 4)})
              </h4>
              <span className="bg-red-500/10 text-red-400 text-[9px] font-black px-2 py-1 rounded-lg uppercase">TOTAL: R$ {totalExpenses.toFixed(2)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-black/20 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                    <th className="px-6 py-4">Data</th>
                    <th className="px-6 py-4">Descrição</th>
                    <th className="px-6 py-4">Categoria</th>
                    <th className="px-6 py-4">Valor</th>
                    <th className="px-6 py-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {filteredExpenses.length > 0 ? filteredExpenses.map(e => (
                    <tr key={e.id}>
                      <td className="px-6 py-4 text-xs font-bold text-zinc-400">{new Date(e.date).toLocaleDateString('pt-BR')}</td>
                      <td className="px-6 py-4 text-xs font-black uppercase text-zinc-100">{e.description}</td>
                      <td className="px-6 py-4"><span className="text-[8px] font-black uppercase bg-zinc-800 text-zinc-400 px-2 py-1 rounded border border-zinc-700">{e.category}</span></td>
                      <td className="px-6 py-4 text-xs font-black text-red-400">R$ {e.amount.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => setExpenses(expenses.filter(x => x.id !== e.id))} className="text-zinc-600 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="px-6 py-20 text-center text-zinc-700 italic text-xs">Nenhuma despesa para este mês</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'materials' && (
        <div className="space-y-6">
          <button 
            onClick={() => setShowMaterialForm(true)}
            className="bg-indigo-500 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all flex items-center gap-2"
          >
            <Plus size={18} /> Cadastrar Insumo (Matéria-prima)
          </button>

          <AnimatePresence>
            {showMaterialForm && (
              <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="bg-zinc-900 p-6 rounded-3xl border border-indigo-500/30 shadow-md grid grid-cols-1 md:grid-cols-3 gap-4 border-l-4 border-l-indigo-500">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Nome do Insumo</label>
                  <input className="w-full p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-indigo-400 font-bold text-zinc-100" value={newMaterial.name ?? ''} onChange={e => setNewMaterial({...newMaterial, name: e.target.value})} placeholder="Ex: PLA Branco, Resina, etc." />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Unidade</label>
                  <select className="w-full p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-indigo-400 font-bold text-xs uppercase text-zinc-100" value={newMaterial.unit ?? 'g'} onChange={e => setNewMaterial({...newMaterial, unit: e.target.value as any})}>
                    <option value="g" className="bg-zinc-900">Grama (g)</option>
                    <option value="kg" className="bg-zinc-900">Quilo (kg)</option>
                    <option value="ml" className="bg-zinc-900">Mililitro (ml)</option>
                    <option value="l" className="bg-zinc-900">Litro (l)</option>
                    <option value="un" className="bg-zinc-900">Unidade (un)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-2">Custo p/ Unidade</label>
                  <div className="flex gap-2">
                    <input type="number" className="flex-1 p-4 bg-black/20 rounded-xl border border-zinc-800 outline-none focus:ring-2 focus:ring-indigo-400 font-bold text-zinc-100" value={newMaterial.unitCost ?? 0} onChange={e => setNewMaterial({...newMaterial, unitCost: parseFloat(e.target.value)})} />
                    <button onClick={handleAddMaterial} className="bg-indigo-500 text-white p-4 rounded-xl hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-500/20"><Check size={20} /></button>
                    <button onClick={() => setShowMaterialForm(false)} className="bg-zinc-800 text-zinc-400 p-4 rounded-xl hover:bg-zinc-700 transition-colors"><X size={20} /></button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-black/20 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                    <th className="px-6 py-4">Insumo</th>
                    <th className="px-6 py-4">Unidade</th>
                    <th className="px-6 py-4">Custo Unitário</th>
                    <th className="px-6 py-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {rawMaterials.length > 0 ? rawMaterials.map(m => (
                    <tr key={m.id}>
                      <td className="px-6 py-4 text-xs font-black uppercase text-zinc-100">{m.name}</td>
                      <td className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{m.unit}</td>
                      <td className="px-6 py-4 text-xs font-black text-indigo-400">R$ {m.unitCost.toFixed(4)}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => setRawMaterials(rawMaterials.filter(x => x.id !== m.id))} className="text-zinc-600 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={4} className="px-6 py-20 text-center text-zinc-700 italic text-xs">Nenhum insumo cadastrado</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'costs' && (
        <div className="space-y-6">
           <div className="bg-zinc-900 p-8 rounded-[3rem] border border-zinc-800 shadow-sm">
             <div className="flex justify-between items-center mb-6">
               <h4 className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Lucratividade e Receitas (Ficha Técnica)</h4>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {products.map(p => {
                 const recipe = productRecipes.find(r => r.productId === p.id);
                 const isEditing = editingRecipeProductId === p.id;
                 
                 let calculatedCost = 0;
                 if (recipe) {
                   calculatedCost = recipe.ingredients.reduce((acc: number, ing: any) => {
                     const material = rawMaterials.find(m => m.id === ing.rawMaterialId);
                     return acc + (material ? material.unitCost * ing.quantity : 0);
                   }, 0);
                 } else {
                   calculatedCost = p.costPrice || 0;
                 }
                 const profit = p.price - calculatedCost;
                 const margin = p.price > 0 ? (profit / p.price) * 100 : 0;

                 return (
                   <div key={p.id} className={`p-6 rounded-3xl border transition-all ${isEditing ? 'bg-zinc-950 border-blue-900/50 ring-2 ring-blue-500/10' : 'bg-black/20 border-zinc-800'}`}>
                     <div className="flex justify-between items-start mb-4">
                        <div className="min-w-0">
                          <p className="font-black text-zinc-100 uppercase text-xs truncate">{p.name}</p>
                          <p className="text-[9px] font-bold text-zinc-500 mt-1">Preço Venda: R$ {p.price.toFixed(2)}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${margin > 30 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                            {margin.toFixed(1)}%
                          </span>
                          <button 
                            onClick={() => setEditingRecipeProductId(isEditing ? null : p.id)}
                            className="text-[9px] font-black p-1 text-blue-400 uppercase tracking-widest hover:underline"
                          >
                            {isEditing ? 'Fechar' : 'Editar Receita'}
                          </button>
                        </div>
                     </div>

                     {isEditing ? (
                       <div className="space-y-4 pt-4 border-t border-zinc-800">
                         <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Configuração da Ficha Técnica</p>
                         <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                           {rawMaterials.map(m => {
                             const ing = recipe?.ingredients.find((i: any) => i.rawMaterialId === m.id);
                             const qty = ing?.quantity || 0;
                             
                             return (
                               <div key={m.id} className="flex items-center justify-between gap-2 p-2 bg-black/20 rounded-xl border border-zinc-800">
                                 <span className="text-[10px] font-bold text-zinc-400 uppercase truncate flex-1">{m.name}</span>
                                 <div className="flex items-center gap-1">
                                   <input 
                                     type="number" 
                                     value={qty ?? 0} 
                                     onChange={(e) => updateRecipe(p.id, m.id, parseFloat(e.target.value) || 0)}
                                     className="w-16 p-1 text-[10px] font-black text-right border-b border-zinc-800 outline-none focus:border-blue-500 bg-transparent text-zinc-100"
                                   />
                                   <span className="text-[8px] font-bold text-zinc-500 uppercase w-4">{m.unit}</span>
                                 </div>
                               </div>
                             );
                           })}
                         </div>
                       </div>
                     ) : (
                       <div className="grid grid-cols-2 gap-4 border-t border-zinc-800 pt-4">
                          <div>
                             <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-1">Custo Base</p>
                             <p className="text-xs font-black text-zinc-100">R$ {calculatedCost.toFixed(2)}</p>
                          </div>
                          <div>
                             <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-1">Margem Unit.</p>
                             <p className="text-xs font-black text-blue-400">R$ {profit.toFixed(2)}</p>
                          </div>
                       </div>
                     )}
                   </div>
                 );
               })}
             </div>
           </div>
        </div>
      )}
    </div>
  );
}

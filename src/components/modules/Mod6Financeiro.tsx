import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { FinancialEntry } from '../../types/pharmacy';
import { 
  DollarSign, ArrowUpRight, ArrowDownRight, FileText, 
  CheckCircle2, Plus, Upload, Calculator, Percent
} from 'lucide-react';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';

export const Mod6Financeiro: React.FC = () => {
  const { 
    hasAccess, 
    financialEntries, 
    saveFinancialEntry, 
    settleFinancialEntry, 
    sales, 
    activeBranch,
    showToast 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'dre' | 'pagar' | 'receber' | 'fluxo' | 'comissoes' | 'precificacao'>('dre');

  // New payable/receivable state
  const [showNewEntryModal, setShowNewEntryModal] = useState(false);
  const [entryType, setEntryType] = useState<'pagar' | 'receber'>('pagar');
  const [entryDesc, setEntryDesc] = useState('');
  const [entryEntity, setEntryEntity] = useState('');
  const [entryAmount, setEntryAmount] = useState(100);
  const [entryDueDate, setEntryDueDate] = useState('2026-10-25');
  const [entryCategory, setEntryCategory] = useState('Mercadorias / Estoque');

  // Pricing calculator state
  const [calcCost, setCalcCost] = useState(20);
  const [calcIcms, setCalcIcms] = useState(18);
  const [calcTargetMargin, setCalcTargetMargin] = useState(40);
  const [calcPmcCeiling, setCalcPmcCeiling] = useState(45);

  if (!hasAccess('mod6_financeiro', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 6 - Financeiro & DRE" />;
  }

  const canEdit = hasAccess('mod6_financeiro', 'edit');

  // DRE Math
  const totalGrossRevenue = sales.filter(s => s.status === 'concluida').reduce((acc, curr) => acc + curr.total, 0) + 128500;
  const taxesAndDiscounts = totalGrossRevenue * 0.082; // Impostos simples + deduções
  const netRevenue = totalGrossRevenue - taxesAndDiscounts;
  const cmv = totalGrossRevenue * 0.58; // Custo das mercadorias vendidas ~58%
  const grossProfit = netRevenue - cmv;
  const opExpenses = 28400; // Aluguel, folha, luz, sistemas
  const ebitda = grossProfit - opExpenses;
  const netProfit = ebitda * 0.85;

  const totalPayables = financialEntries.filter(e => e.type === 'pagar' && e.status === 'aberto').reduce((acc, curr) => acc + curr.amount, 0);
  const totalReceivables = financialEntries.filter(e => e.type === 'receber' && e.status === 'aberto').reduce((acc, curr) => acc + curr.amount, 0);

  // Pricing calculator math
  const calculatedSalePrice = calcCost / (1 - (calcIcms + calcTargetMargin) / 100);
  const isAbovePmc = calculatedSalePrice > calcPmcCeiling;

  const handleCreateEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry: FinancialEntry = {
      id: `fin_${Date.now()}`,
      type: entryType,
      description: entryDesc,
      category: entryCategory,
      entityName: entryEntity,
      amount: Number(entryAmount),
      dueDate: entryDueDate,
      status: 'aberto',
      branchId: activeBranch.id
    };
    saveFinancialEntry(newEntry);
    setShowNewEntryModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-600 text-white rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 6 · Financeiro, Fluxo de Caixa & DRE
              </h1>
              <p className="text-xs text-slate-500">
                Demonstrativo de Resultado do Exercício, contas a pagar/receber, conciliação bancária e mark-up
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNewEntryModal(true)}
              className="px-3.5 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Lançamento
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('dre')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'dre' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            DRE Gerencial Automatizado
          </button>
          <button
            onClick={() => setActiveTab('pagar')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'pagar' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
            Contas a Pagar (R$ {totalPayables.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
          </button>
          <button
            onClick={() => setActiveTab('receber')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'receber' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
            Contas a Receber (PBM / Cartões)
          </button>
          <button
            onClick={() => setActiveTab('fluxo')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'fluxo' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Fluxo de Caixa & OFX
          </button>
          <button
            onClick={() => setActiveTab('comissoes')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'comissoes' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Percent className="w-3.5 h-3.5" />
            Comissões de Balcão
          </button>
          <button
            onClick={() => setActiveTab('precificacao')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'precificacao' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            Precificação & Teto PMC
          </button>
        </div>
      </div>

      {/* Tab 1: DRE Gerencial */}
      {activeTab === 'dre' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Demonstração do Resultado do Exercício (Mês Vigente)</h2>

            <div className="space-y-2 text-xs font-mono max-w-2xl">
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 font-bold text-slate-900">
                <span>(+) RECEITA BRUTA DE VENDAS</span>
                <span>R$ {totalGrossRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between px-3 py-1.5 text-slate-600">
                <span>(-) Deduções da Receita & Impostos Fiscais (Simples/ICMS)</span>
                <span>-R$ {taxesAndDiscounts.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between p-2.5 rounded-lg bg-teal-50 font-bold text-teal-900">
                <span>(=) RECEITA OPERACIONAL LÍQUIDA</span>
                <span>R$ {netRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between px-3 py-1.5 text-slate-600">
                <span>(-) Custo das Mercadorias Vendidas (CMV Farma ~58%)</span>
                <span>-R$ {cmv.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between p-2.5 rounded-lg bg-slate-100 font-bold text-slate-900">
                <span>(=) LUCRO BRUTO OPERACIONAL (Margem: {((grossProfit / netRevenue) * 100).toFixed(1)}%)</span>
                <span>R$ {grossProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between px-3 py-1.5 text-slate-600">
                <span>(-) Despesas Operacionais / Pessoal / Ocupação</span>
                <span>-R$ {opExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between p-3 rounded-lg bg-emerald-600 text-white font-bold text-sm">
                <span>(=) EBITDA / RESULTADO LÍQUIDO DO PERÍODO</span>
                <span>R$ {ebitda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Contas a Pagar */}
      {activeTab === 'pagar' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Títulos a Pagar (Fornecedores & Despesas)</h2>
            <span className="text-xs font-mono font-bold text-rose-700">Total Aberto: R$ {totalPayables.toFixed(2)}</span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Descrição do Título</th>
                  <th className="py-2.5 px-3">Fornecedor / Credor</th>
                  <th className="py-2.5 px-3">Categoria</th>
                  <th className="py-2.5 px-3">Vencimento</th>
                  <th className="py-2.5 px-3 text-right">Valor</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {financialEntries.filter(e => e.type === 'pagar').map(e => (
                  <tr key={e.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{e.description}</td>
                    <td className="py-2.5 px-3">{e.entityName}</td>
                    <td className="py-2.5 px-3 text-slate-500">{e.category}</td>
                    <td className="py-2.5 px-3 font-mono">{e.dueDate}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">R$ {e.amount.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        e.status === 'pago' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {e.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {e.status === 'aberto' && canEdit && (
                        <button
                          onClick={() => settleFinancialEntry(e.id)}
                          className="text-[11px] font-semibold text-teal-700 hover:underline"
                        >
                          Liquidar Baixa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Contas a Receber */}
      {activeTab === 'receber' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Títulos a Receber (PBMs, Convênios & Cartões)</h2>
            <span className="text-xs font-mono font-bold text-emerald-700">Total Previsto: R$ {totalReceivables.toFixed(2)}</span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Origem do Recebível</th>
                  <th className="py-2.5 px-3">Devedor / Operadora</th>
                  <th className="py-2.5 px-3">Previsão Repasse</th>
                  <th className="py-2.5 px-3 text-right">Valor Líquido</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {financialEntries.filter(e => e.type === 'receber').map(e => (
                  <tr key={e.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{e.description}</td>
                    <td className="py-2.5 px-3">{e.entityName}</td>
                    <td className="py-2.5 px-3 font-mono">{e.dueDate}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800">R$ {e.amount.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        e.status === 'pago' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                      }`}>
                        {e.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {e.status === 'aberto' && canEdit && (
                        <button
                          onClick={() => settleFinancialEntry(e.id)}
                          className="text-[11px] font-semibold text-teal-700 hover:underline"
                        >
                          Confirmar Crédito
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Precificação & Mark-up */}
      {activeTab === 'precificacao' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4 max-w-xl">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-teal-600" />
            Simulador de Formação de Preço de Venda com Trava de PMC
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-700 mb-1">Custo de Aquisição com Desconto Comercial (R$)</label>
              <input
                type="number"
                value={calcCost}
                onChange={(e) => setCalcCost(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 mb-1">Alíquota ICMS (%)</label>
                <input
                  type="number"
                  value={calcIcms}
                  onChange={(e) => setCalcIcms(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-700 mb-1">Margem Alvo Bruta (%)</label>
                <input
                  type="number"
                  value={calcTargetMargin}
                  onChange={(e) => setCalcTargetMargin(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 mb-1">Teto Regulatório PMC (CMED Anvisa R$)</label>
              <input
                type="number"
                value={calcPmcCeiling}
                onChange={(e) => setCalcPmcCeiling(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>

            <div className={`p-4 rounded-xl border text-xs space-y-1 ${
              isAbovePmc ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}>
              <div className="font-bold flex justify-between text-sm">
                <span>Preço Sugerido Calculado:</span>
                <span className="font-mono">R$ {calculatedSalePrice.toFixed(2)}</span>
              </div>
              {isAbovePmc ? (
                <p className="text-[11px] font-semibold text-rose-700">
                  ⚠️ ALERTA CMED: O preço calculado ultrapassa o Preço Máximo ao Consumidor (R$ {calcPmcCeiling.toFixed(2)}). Risco de autuação pelo Procon/Anvisa!
                </p>
              ) : (
                <p className="text-[11px] text-emerald-800">
                  ✓ Preço em total conformidade com o teto da tabela CMED.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Novo Lançamento */}
      {showNewEntryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Novo Lançamento Financeiro</h3>
            <form onSubmit={handleCreateEntry} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEntryType('pagar')}
                  className={`py-1.5 rounded-lg border font-semibold ${entryType === 'pagar' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'}`}
                >
                  Contas a Pagar
                </button>
                <button
                  type="button"
                  onClick={() => setEntryType('receber')}
                  className={`py-1.5 rounded-lg border font-semibold ${entryType === 'receber' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'}`}
                >
                  Contas a Receber
                </button>
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-medium">Descrição do Documento</label>
                <input
                  type="text"
                  required
                  value={entryDesc}
                  onChange={(e) => setEntryDesc(e.target.value)}
                  placeholder="Ex: NF 10492 - Medicamentos"
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-medium">Entidade (Fornecedor / Devedor)</label>
                <input
                  type="text"
                  required
                  value={entryEntity}
                  onChange={(e) => setEntryEntity(e.target.value)}
                  placeholder="Ex: Distribuidora SantaCruz"
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-medium">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={entryAmount}
                    onChange={(e) => setEntryAmount(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-medium">Vencimento</label>
                  <input
                    type="date"
                    required
                    value={entryDueDate}
                    onChange={(e) => setEntryDueDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewEntryModal(false)} className="px-3 py-1.5 border rounded-lg">Cancelar</button>
                <button type="submit" className="px-4 py-1.5 bg-teal-600 text-white font-semibold rounded-lg">Gravar Título</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

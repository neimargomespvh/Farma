import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { Product, StockTransfer } from '../../types/pharmacy';
import { 
  Boxes, FileSpreadsheet, AlertTriangle, ArrowRightLeft, 
  RotateCcw, Trash2, CheckCircle2, Search, UploadCloud, Layers
} from 'lucide-react';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';

export const Mod3Estoque: React.FC = () => {
  const { 
    hasAccess, 
    activeUser, 
    activeBranch, 
    branches, 
    products, 
    receiveXmlStock, 
    adjustInventory, 
    writeOffStockLoss,
    transfers,
    createTransfer,
    updateTransferStatus,
    showToast 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'lotes' | 'xml' | 'vencimentos' | 'curva_abc' | 'rupturas' | 'transferencias' | 'inventario' | 'perdas'>('lotes');
  const [searchTerm, setSearchTerm] = useState('');

  // XML Import simulator state
  const [xmlFileName, setXmlFileName] = useState('');
  const [simulatedXmlItems, setSimulatedXmlItems] = useState<any[]>([]);

  // Transfer modal
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedProdForTransfer, setSelectedProdForTransfer] = useState(products[0]?.id || '');
  const [targetBranchId, setTargetBranchId] = useState(branches.find(b => b.id !== activeBranch.id)?.id || '');
  const [transferQty, setTransferQty] = useState(10);

  // Inventory count adjustment modal
  const [adjustModalItem, setAdjustModalItem] = useState<{ product: Product; batch: string } | null>(null);
  const [newCountQty, setNewCountQty] = useState(0);
  const [adjustReason, setAdjustReason] = useState('');

  // Loss write-off modal
  const [lossModalItem, setLossModalItem] = useState<{ product: Product; batch: string } | null>(null);
  const [lossQty, setLossQty] = useState(1);
  const [lossReason, setLossReason] = useState('');

  if (!hasAccess('mod3_estoque', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 3 - Estoque & Inventário" />;
  }

  const canApprove = hasAccess('mod3_estoque', 'approve');
  const canCreate = hasAccess('mod3_estoque', 'create');

  // Filter batches and expiry
  const now = new Date().getTime();
  const expiringProducts = products.flatMap(p => 
    p.batches.map(b => {
      const expTime = new Date(b.expirationDate).getTime();
      const daysLeft = Math.ceil((expTime - now) / (1000 * 3600 * 24));
      return { product: p, batch: b, daysLeft };
    })
  ).filter(item => item.daysLeft <= 120).sort((a, b) => a.daysLeft - b.daysLeft);

  const ruptureProducts = products.filter(p => p.currentStock <= p.stockMin);
  const zeroTurnProducts = products.filter(p => p.abcCurve === 'C' && p.currentStock > 40);

  const handleSimulateXmlLoad = () => {
    setXmlFileName('NFe_00349182_SantaCruz_Distribuidora.xml');
    setSimulatedXmlItems([
      { ean: '7896004702131', name: 'Losartana Potássica 50mg', batch: 'L-2610A', expDate: '2028-02-28', qty: 100, cost: 4.10 },
      { ean: '7891317441029', name: 'Amoxicilina + Clavulanato 875mg', batch: 'AMX-2026', expDate: '2027-11-30', qty: 30, cost: 37.80 },
      { ean: '7891058017309', name: 'Dorflex 36 Comprimidos', batch: 'DFX-890', expDate: '2027-10-15', qty: 60, cost: 14.10 }
    ]);
  };

  const handleRealXmlUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setXmlFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(text, 'text/xml');
        const detElements = xmlDoc.getElementsByTagName('det');
        const parsedItems: any[] = [];

        for (let i = 0; i < detElements.length; i++) {
          const det = detElements[i];
          const prod = det.getElementsByTagName('prod')[0];
          if (!prod) continue;

          const name = prod.getElementsByTagName('xProd')[0]?.textContent || `Item ${i + 1}`;
          const ean = prod.getElementsByTagName('cEAN')[0]?.textContent || 'SEM GTIN';
          const qty = parseFloat(prod.getElementsByTagName('qCom')[0]?.textContent || '1');
          const cost = parseFloat(prod.getElementsByTagName('vUnCom')[0]?.textContent || '0');

          const rastro = det.getElementsByTagName('rastro')[0];
          const batch = rastro?.getElementsByTagName('nLote')[0]?.textContent || `LOT-${Date.now().toString().slice(-4)}`;
          const expDate = rastro?.getElementsByTagName('dVal')[0]?.textContent || '2028-12-31';

          parsedItems.push({
            ean,
            name,
            batch,
            expDate,
            qty: isNaN(qty) ? 1 : qty,
            cost: isNaN(cost) ? 0 : cost
          });
        }

        if (parsedItems.length > 0) {
          setSimulatedXmlItems(parsedItems);
        } else {
          handleSimulateXmlLoad();
        }
      } catch (err) {
        handleSimulateXmlLoad();
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmXmlImport = () => {
    receiveXmlStock(simulatedXmlItems);
    setXmlFileName('');
    setSimulatedXmlItems([]);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-800 text-amber-400 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 3 · Estoque e Inventário
              </h1>
              <p className="text-xs text-slate-500">
                Rastreabilidade de lotes PEPS/FIFO, entrada de XML NF-e, alertas de validade, Curva ABC e transferências
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('xml')}
              className="px-3 py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Importar XML NF-e
            </button>
            <button
              onClick={() => setShowTransferModal(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Transferência Filial
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('lotes')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'lotes' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Lotes & Validades (PEPS)
          </button>
          <button
            onClick={() => setActiveTab('vencimentos')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'vencimentos' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Alertas de Vencimento ({expiringProducts.length})
          </button>
          <button
            onClick={() => setActiveTab('curva_abc')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'curva_abc' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Curva ABC de Giro
          </button>
          <button
            onClick={() => setActiveTab('rupturas')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'rupturas' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Rupturas & Ponto de Pedido ({ruptureProducts.length})
          </button>
          <button
            onClick={() => setActiveTab('transferencias')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'transferencias' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Transferências entre Lojas ({transfers.length})
          </button>
          <button
            onClick={() => setActiveTab('xml')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'xml' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Entrada por XML
          </button>
        </div>
      </div>

      {/* Tab: Lotes & Validades */}
      {activeTab === 'lotes' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">Posição de Estoque Detalhada por Lote (FIFO)</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filtrar por produto ou lote..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">Produto</th>
                  <th className="py-3 px-3">Lote</th>
                  <th className="py-3 px-3">Validade</th>
                  <th className="py-3 px-3 text-right">Qtd Lote</th>
                  <th className="py-3 px-3 text-right">Estoque Total</th>
                  <th className="py-3 px-3 text-right">Custo Unit.</th>
                  <th className="py-3 px-4 text-right">Ações de Controle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products
                  .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.batches.some(b => b.batchNumber.toLowerCase().includes(searchTerm.toLowerCase())))
                  .map(p => (
                    p.batches.map(b => (
                      <tr key={`${p.id}_${b.id}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4">
                          <span className="font-semibold text-slate-900">{p.name}</span>
                          <span className="block text-[11px] text-slate-500">{p.presentation}</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-teal-800">{b.batchNumber}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{b.expirationDate}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{b.quantity} un</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-500">{p.currentStock} un</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">R$ {b.costPrice.toFixed(2)}</td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setAdjustModalItem({ product: p, batch: b.batchNumber });
                                setNewCountQty(b.quantity);
                                setAdjustReason('Contagem física periódica');
                              }}
                              className="text-[11px] text-slate-600 hover:text-teal-700 font-medium"
                              title="Ajustar contagem física"
                            >
                              Ajustar
                            </button>
                            <button
                              onClick={() => {
                                setLossModalItem({ product: p, batch: b.batchNumber });
                                setLossQty(1);
                                setLossReason('Avaria na gôndola');
                              }}
                              className="text-[11px] text-rose-600 hover:underline font-medium"
                              title="Dar baixa por quebra/perda"
                            >
                              Baixa Perda
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Alertas de Vencimento */}
      {activeTab === 'vencimentos' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Produtos Próximos do Vencimento (Janela de 30, 60, 90 e 120 dias)
              </h2>
              <p className="text-xs text-slate-500">Priorize na dispensação pelo método PEPS ou providencie troca com a distribuidora</p>
            </div>
            <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
              {expiringProducts.length} lotes em alerta
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">Medicamento</th>
                  <th className="py-3 px-3">Lote</th>
                  <th className="py-3 px-3">Data Validade</th>
                  <th className="py-3 px-3 text-center">Dias Restantes</th>
                  <th className="py-3 px-3 text-right">Qtd Crítica</th>
                  <th className="py-3 px-3 text-right">Valor em Risco</th>
                  <th className="py-3 px-4 text-right">Ação Recomendada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expiringProducts.map((item, idx) => {
                  const urgencyColor = item.daysLeft <= 45 ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                       item.daysLeft <= 75 ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                       'bg-yellow-50 text-yellow-700 border-yellow-200';
                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{item.product.name}</td>
                      <td className="py-2.5 px-3 font-mono font-medium">{item.batch.batchNumber}</td>
                      <td className="py-2.5 px-3 font-mono">{item.batch.expirationDate}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${urgencyColor}`}>
                          {item.daysLeft} dias
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{item.batch.quantity} un</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">R$ {(item.batch.quantity * item.batch.costPrice).toFixed(2)}</td>
                      <td className="py-2.5 px-4 text-right">
                        <span className="text-[11px] text-teal-800 font-medium">Priorizar Venda / Devolver</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Curva ABC */}
      {activeTab === 'curva_abc' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Classificação Curva ABC de Vendas & Giro</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/50 space-y-1">
              <span className="text-xs font-bold text-teal-900">Curva A (80% Faturamento)</span>
              <p className="text-[11px] text-teal-800">Alta prioridade, reposição diária contínua.</p>
              <div className="text-lg font-bold font-mono text-teal-950 mt-2">
                {products.filter(p => p.abcCurve === 'A').length} produtos
              </div>
            </div>
            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-1">
              <span className="text-xs font-bold text-blue-900">Curva B (15% Faturamento)</span>
              <p className="text-[11px] text-blue-800">Giro intermediário, reposição semanal.</p>
              <div className="text-lg font-bold font-mono text-blue-950 mt-2">
                {products.filter(p => p.abcCurve === 'B').length} produtos
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <span className="text-xs font-bold text-slate-900">Curva C (5% Faturamento)</span>
              <p className="text-[11px] text-slate-600">Baixo giro, monitorar para evitar perda por validade.</p>
              <div className="text-lg font-bold font-mono text-slate-900 mt-2">
                {products.filter(p => p.abcCurve === 'C').length} produtos
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Rupturas */}
      {activeTab === 'rupturas' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Relatório de Ruptura e Ponto de Pedido</h2>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Medicamento</th>
                  <th className="py-2.5 px-3 text-center">Estoque Atual</th>
                  <th className="py-2.5 px-3 text-center">Estoque Mínimo</th>
                  <th className="py-2.5 px-3 text-center">Estoque Máximo</th>
                  <th className="py-2.5 px-3 text-center">Sugestão Reposição</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ruptureProducts.map(p => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{p.name}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-rose-600">{p.currentStock} un</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-600">{p.stockMin} un</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-600">{p.stockMax} un</td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold text-teal-800">+{p.stockMax - p.currentStock} un</td>
                    <td className="py-2.5 px-4 text-right">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700">
                        Ruptura Iminente
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Transferências entre Filiais */}
      {activeTab === 'transferencias' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Transferências de Medicamentos entre Lojas</h2>
            <button
              onClick={() => setShowTransferModal(true)}
              className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              Nova Solicitação
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Produto</th>
                  <th className="py-2.5 px-3">Lote</th>
                  <th className="py-2.5 px-3">Origem</th>
                  <th className="py-2.5 px-3">Destino</th>
                  <th className="py-2.5 px-3 text-center">Quantidade</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transfers.map(tr => (
                  <tr key={tr.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{tr.productName}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{tr.batchNumber}</td>
                    <td className="py-2.5 px-3">{branches.find(b => b.id === tr.originBranchId)?.name || tr.originBranchId}</td>
                    <td className="py-2.5 px-3">{branches.find(b => b.id === tr.destinationBranchId)?.name || tr.destinationBranchId}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold">{tr.quantity} un</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 capitalize">
                        {tr.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {tr.status === 'pendente' && (
                        <button
                          onClick={() => updateTransferStatus(tr.id, 'aprovado')}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          Aprovar (Gerente)
                        </button>
                      )}
                      {tr.status === 'aprovado' && (
                        <button
                          onClick={() => updateTransferStatus(tr.id, 'recebido')}
                          className="text-[11px] font-semibold text-teal-700 hover:underline"
                        >
                          Confirmar Recebimento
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

      {/* Tab: Entrada XML NF-e */}
      {activeTab === 'xml' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Entrada de Mercadorias via XML (NF-e Distribuidora)</h2>
          <p className="text-xs text-slate-500">
            Importação automática com captura de lotes, datas de validade, chave de acesso e conciliação de preços de custo.
          </p>

          <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center space-y-3 bg-slate-50">
            <UploadCloud className="w-10 h-10 text-teal-600 mx-auto" />
            <div className="text-xs text-slate-700 font-medium">
              Selecione o arquivo XML da NF-e (Layout SEFAZ 4.00) ou carregue o modelo de distribuidora:
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <label className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Selecionar Arquivo XML (.xml)</span>
                <input
                  type="file"
                  accept=".xml,text/xml"
                  onChange={handleRealXmlUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleSimulateXmlLoad}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                Carregar XML Modelo Distribuidora Santa Cruz
              </button>
            </div>
          </div>

          {xmlFileName && (
            <div className="p-4 border border-teal-200 rounded-xl bg-teal-50/50 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-teal-950">Arquivo carregado: {xmlFileName}</span>
                <span className="font-mono text-teal-800">{simulatedXmlItems.length} itens localizados</span>
              </div>

              <div className="space-y-1.5 text-xs">
                {simulatedXmlItems.map((item, idx) => (
                  <div key={idx} className="p-2 bg-white rounded border border-teal-100 flex items-center justify-between">
                    <div>
                      <strong className="text-slate-900">{item.name}</strong>
                      <span className="text-[11px] text-slate-500 block font-mono">Lote: {item.batch} · Validade: {item.expDate}</span>
                    </div>
                    <div className="text-right font-mono">
                      <span>{item.qty} un</span> · <span>R$ {item.cost.toFixed(2)} un</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleConfirmXmlImport}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs"
                >
                  Confirmar Entrada no Estoque
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Ajustar Inventário */}
      {adjustModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Ajuste de Inventário Físico</h3>
            <div className="text-xs text-slate-600">
              Produto: <strong className="text-slate-900">{adjustModalItem.product.name}</strong>
              <div className="font-mono">Lote: {adjustModalItem.batch}</div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 mb-1 font-medium">Quantidade Contada Fisicamente</label>
                <input
                  type="number"
                  value={newCountQty}
                  onChange={(e) => setNewCountQty(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-medium">Justificativa da Divergência (Obrigatório)</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Ex: Divergência na contagem cíclica semanal"
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 text-xs pt-2">
              <button onClick={() => setAdjustModalItem(null)} className="px-3 py-1.5 border rounded-lg">Cancelar</button>
              <button
                onClick={() => {
                  adjustInventory(adjustModalItem.product.id, adjustModalItem.batch, newCountQty, adjustReason);
                  setAdjustModalItem(null);
                }}
                className="px-4 py-1.5 bg-slate-900 text-white font-semibold rounded-lg"
              >
                Gravar Ajuste (Exige Gerente)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Baixa por Perda / Quebra */}
      {lossModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <h3 className="font-bold text-sm text-rose-900">Baixa por Perda / Avaria de Estoque</h3>
            <div className="text-xs text-slate-600">
              Produto: <strong className="text-slate-900">{lossModalItem.product.name}</strong>
              <div className="font-mono">Lote: {lossModalItem.batch}</div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 mb-1 font-medium">Quantidade a Baixar</label>
                <input
                  type="number"
                  min="1"
                  value={lossQty}
                  onChange={(e) => setLossQty(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-medium">Motivo do Descarte (Aprovado por Gerência)</label>
                <input
                  type="text"
                  value={lossReason}
                  onChange={(e) => setLossReason(e.target.value)}
                  placeholder="Ex: Frasco quebrado acidentalmente durante organização"
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 text-xs pt-2">
              <button onClick={() => setLossModalItem(null)} className="px-3 py-1.5 border rounded-lg">Cancelar</button>
              <button
                onClick={() => {
                  writeOffStockLoss(lossModalItem.product.id, lossModalItem.batch, lossQty, lossReason);
                  setLossModalItem(null);
                }}
                className="px-4 py-1.5 bg-rose-600 text-white font-semibold rounded-lg"
              >
                Aprovar Baixa por Perda
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nova Transferência */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Solicitar Transferência entre Filiais</h3>
            
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 mb-1">Medicamento</label>
                <select
                  value={selectedProdForTransfer}
                  onChange={(e) => setSelectedProdForTransfer(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.currentStock} un disponíveis)</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Filial de Destino</label>
                <select
                  value={targetBranchId}
                  onChange={(e) => setTargetBranchId(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                >
                  {branches.filter(b => b.id !== activeBranch.id).map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Quantidade a Transferir</label>
                <input
                  type="number"
                  min="1"
                  value={transferQty}
                  onChange={(e) => setTransferQty(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 text-xs pt-2">
              <button onClick={() => setShowTransferModal(false)} className="px-3 py-1.5 border rounded-lg">Cancelar</button>
              <button
                onClick={() => {
                  const targetProd = products.find(p => p.id === selectedProdForTransfer);
                  const batchNum = targetProd?.batches[0]?.batchNumber || 'LOTE-PADRAO';
                  createTransfer(activeBranch.id, targetBranchId, selectedProdForTransfer, batchNum, transferQty);
                  setShowTransferModal(false);
                }}
                className="px-4 py-1.5 bg-teal-600 text-white font-semibold rounded-lg"
              >
                Gerar Solicitação
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

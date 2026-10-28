import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { Product, PurchaseOrder, Supplier } from '../../types/pharmacy';
import { 
  Truck, ShoppingBag, CheckCircle2, TrendingDown, 
  Layers, ArrowUpRight, Clock, Plus, Send, AlertCircle
} from 'lucide-react';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';

export const Mod4Compras: React.FC = () => {
  const { 
    hasAccess, 
    products, 
    suppliers, 
    purchaseOrders, 
    createPurchaseOrder, 
    updatePurchaseOrderStatus,
    activeBranch,
    branches,
    showToast 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'sugestao' | 'cotacao' | 'pedidos' | 'agrupamento' | 'historico'>('cotacao');

  // Multi-distributor quote simulation state
  const [selectedItemsForQuote, setSelectedItemsForQuote] = useState<{ [productId: string]: number }>({
    prod_1: 100, // Losartana
    prod_2: 30,  // Amoxicilina
    prod_6: 50,  // Dorflex
    prod_7: 40   // Glifage Metformina
  });

  if (!hasAccess('mod4_compras', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 4 - Compras & Cotação Inteligente" />;
  }

  const canApprove = hasAccess('mod4_compras', 'approve');

  // Calculate quote comparisons across distributors
  const quoteComparison = Object.entries(selectedItemsForQuote).map(([pId, qty]) => {
    const prod = products.find(p => p.id === pId);
    const baseCost = prod?.costPrice || 10;

    // Simulated offers from 3 distributors
    const offers = [
      {
        supplierId: 'sup_1',
        name: 'SantaCruz Farma',
        unitPrice: +(baseCost * 0.96).toFixed(2),
        leadDays: 1,
        bonusTerms: 'Bonificação 3%',
        total: +((baseCost * 0.96) * qty).toFixed(2)
      },
      {
        supplierId: 'sup_2',
        name: 'Profarma Distribuidora',
        unitPrice: +(baseCost * 0.98).toFixed(2),
        leadDays: 1,
        bonusTerms: 'Prazo 28 ddl',
        total: +((baseCost * 0.98) * qty).toFixed(2)
      },
      {
        supplierId: 'sup_3',
        name: 'Panpharma Medicamentos',
        unitPrice: +(baseCost * 0.94).toFixed(2),
        leadDays: 2,
        bonusTerms: 'Frete Grátis acima R$ 500',
        total: +((baseCost * 0.94) * qty).toFixed(2)
      }
    ];

    const bestOffer = [...offers].sort((a, b) => a.unitPrice - b.unitPrice)[0];

    return {
      product: prod,
      requestedQty: qty,
      offers,
      bestOffer
    };
  });

  const totalBestAmount = quoteComparison.reduce((acc, curr) => acc + curr.bestOffer.total, 0);

  const handleGenerateOrderFromBest = (supplierId: string, supplierName: string) => {
    const items = quoteComparison.map(q => ({
      productId: q.product?.id || '',
      productName: q.product?.name || '',
      quantity: q.requestedQty,
      unitPrice: q.bestOffer.unitPrice,
      total: q.bestOffer.total
    }));

    createPurchaseOrder({
      supplierId,
      supplierName,
      branchId: activeBranch.id,
      items,
      totalAmount: totalBestAmount,
      status: canApprove ? 'aprovado' : 'aguardando_aprovacao'
    });
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 4 · Compras e Cotação Inteligente
              </h1>
              <p className="text-xs text-slate-500">
                Comparativo multi-distribuidoras (MCC), sugestão algorítmica de reposição e agrupamento de pedidos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Alçada de Aprovação:</span>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${
              canApprove ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              {canApprove ? 'Aprovação Direta Liberada' : 'Aguardará Visto Gerencial'}
            </span>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('cotacao')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'cotacao' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            Cotação Multi-Distribuidora (MCC)
          </button>
          <button
            onClick={() => setActiveTab('sugestao')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'sugestao' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Sugestão Algorítmica de Compra
          </button>
          <button
            onClick={() => setActiveTab('pedidos')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'pedidos' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Pedidos de Compra ({purchaseOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('agrupamento')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'agrupamento' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Agrupamento Multiloja
          </button>
        </div>
      </div>

      {/* Tab 1: Cotação Inteligente */}
      {activeTab === 'cotacao' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Melhor Condição de Compra (MCC) - Análise Simultânea de Preço & Prazo
                </h2>
                <p className="text-xs text-slate-500">
                  Compara SantaCruz, Profarma e Panpharma item a item para garantir o menor custo de reposição.
                </p>
              </div>

              <div className="text-right">
                <span className="text-[11px] text-slate-500 block">Total Otimizado (MCC)</span>
                <span className="text-base font-bold font-mono text-emerald-700">R$ {totalBestAmount.toFixed(2)}</span>
              </div>
            </div>

            {/* Matrix comparison table */}
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4 w-1/4">Medicamento / Quantidade</th>
                    <th className="py-3 px-3">SantaCruz Farma</th>
                    <th className="py-3 px-3">Profarma</th>
                    <th className="py-3 px-3">Panpharma</th>
                    <th className="py-3 px-4 text-right">Melhor Cotação (MCC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quoteComparison.map((q, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900">{q.product?.name}</span>
                        <span className="block text-[11px] text-slate-500 font-mono">Qtd Reposição: {q.requestedQty} un</span>
                      </td>

                      {q.offers.map((off, oIdx) => {
                        const isBest = off.supplierId === q.bestOffer.supplierId;
                        return (
                          <td key={oIdx} className={`py-3 px-3 ${isBest ? 'bg-emerald-50/40 font-semibold' : ''}`}>
                            <div className="font-mono text-slate-800">R$ {off.unitPrice.toFixed(2)} / un</div>
                            <div className="text-[10px] text-slate-500 font-mono">Total: R$ {off.total.toFixed(2)}</div>
                            <div className="text-[9px] text-teal-800">{off.bonusTerms}</div>
                          </td>
                        );
                      })}

                      <td className="py-3 px-4 text-right">
                        <span className="px-2 py-1 rounded-md bg-emerald-100 text-emerald-900 font-bold font-mono text-[11px] inline-block">
                          {q.bestOffer.name.split(' ')[0]}: R$ {q.bestOffer.unitPrice.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Action generate order */}
            <div className="pt-3 flex items-center justify-between border-t border-slate-200">
              <span className="text-xs text-slate-500">
                Economia estimada de <strong className="text-emerald-700">6.2%</strong> em relação ao custo médio anterior.
              </span>
              <button
                onClick={() => handleGenerateOrderFromBest('sup_3', 'Panpharma Medicamentos')}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Gerar Pedido de Compra MCC (R$ {totalBestAmount.toFixed(2)})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Sugestão Algorítmica */}
      {activeTab === 'sugestao' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Sugestão de Reposição Baseada em Estoque Mínimo e Histórico</h2>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Medicamento</th>
                  <th className="py-2.5 px-3 text-center">Giro Diário</th>
                  <th className="py-2.5 px-3 text-center">Estoque Atual</th>
                  <th className="py-2.5 px-3 text-center">Estoque Mínimo</th>
                  <th className="py-2.5 px-3 text-center">Lead Time Fornecedor</th>
                  <th className="py-2.5 px-4 text-right">Sugestão de Compra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.slice(0, 6).map(p => {
                  const dailyTurn = +(p.stockMin / 15).toFixed(1);
                  const suggested = Math.max(0, p.stockMax - p.currentStock);
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{p.name}</td>
                      <td className="py-2.5 px-3 text-center font-mono">{dailyTurn} un/dia</td>
                      <td className="py-2.5 px-3 text-center font-mono">{p.currentStock} un</td>
                      <td className="py-2.5 px-3 text-center font-mono">{p.stockMin} un</td>
                      <td className="py-2.5 px-3 text-center font-mono">1 dia</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-teal-800">
                        {suggested > 0 ? `+${suggested} un` : 'Estoque Adequado'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Pedidos de Compra */}
      {activeTab === 'pedidos' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Histórico de Pedidos de Compras</h2>
            <span className="text-xs text-slate-500">{purchaseOrders.length} pedidos registrados</span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Pedido / Número</th>
                  <th className="py-2.5 px-3">Data</th>
                  <th className="py-2.5 px-3">Distribuidora</th>
                  <th className="py-2.5 px-3">Itens</th>
                  <th className="py-2.5 px-3 text-right">Valor Total</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchaseOrders.map(po => (
                  <tr key={po.id}>
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{po.orderNumber}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{po.date}</td>
                    <td className="py-2.5 px-3 font-medium">{po.supplierName}</td>
                    <td className="py-2.5 px-3">{po.items.length} itens</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold">R$ {po.totalAmount.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        po.status === 'aprovado' ? 'bg-emerald-50 text-emerald-700' :
                        po.status === 'aguardando_aprovacao' ? 'bg-amber-50 text-amber-700' :
                        'bg-blue-50 text-blue-700'
                      }`}>
                        {po.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {po.status === 'aguardando_aprovacao' && canApprove && (
                        <button
                          onClick={() => updatePurchaseOrderStatus(po.id, 'aprovado')}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          Aprovar Pedido
                        </button>
                      )}
                      {po.status === 'aprovado' && (
                        <button
                          onClick={() => updatePurchaseOrderStatus(po.id, 'enviado')}
                          className="text-[11px] font-semibold text-blue-700 hover:underline"
                        >
                          Transmitir EDI / E-mail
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

      {/* Tab 4: Agrupamento Multiloja */}
      {activeTab === 'agrupamento' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Agrupamento de Demandas da Rede</h2>
          <p className="text-xs text-slate-500">
            Consolidação dos pedidos das Filiais 1, 2 e 3 em uma única compra de grande volume para obter escala de descontos na indústria.
          </p>

          <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-3 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span>Pedido Consolidado de Rede - Lote Antibióticos Eurofarma</span>
              <span className="font-mono text-emerald-700">R$ 38.450,00</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="p-2 bg-white rounded border border-slate-200">
                <strong>Filial 1 - Paulista:</strong> 45% (R$ 17.300,00)
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <strong>Filial 2 - Zona Sul:</strong> 35% (R$ 13.450,00)
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <strong>Filial 3 - Shopping:</strong> 20% (R$ 7.700,00)
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

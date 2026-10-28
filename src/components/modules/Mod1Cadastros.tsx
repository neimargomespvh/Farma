import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { Product, Client } from '../../types/pharmacy';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';
import { ProductsTab } from './cadastros/ProductsTab';
import { ProductFormModal } from './cadastros/ProductFormModal';
import { ClientsTab } from './cadastros/ClientsTab';
import { ClientFormModal } from './cadastros/ClientFormModal';
import { PrescribersTab } from './cadastros/PrescribersTab';
import { SuppliersTab } from './cadastros/SuppliersTab';
import { 
  FolderKanban, Tag, Users, Truck, UserCheck, CheckCircle2 
} from 'lucide-react';

export const Mod1Cadastros: React.FC = () => {
  const { 
    hasAccess, 
    products, 
    saveProduct, 
    deleteProduct, 
    clients, 
    saveClient, 
    prescribers, 
    suppliers, 
    showToast 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'produtos' | 'clientes' | 'prescritores' | 'fornecedores'>('produtos');
  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('todos');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [clientSearch, setClientSearch] = useState('');
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  if (!hasAccess('mod1_cadastros', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 1 - Cadastros & Configurações" />;
  }

  const canCreate = hasAccess('mod1_cadastros', 'create');
  const canEdit = hasAccess('mod1_cadastros', 'edit');
  const canDelete = hasAccess('mod1_cadastros', 'delete');

  const filteredProducts = products.filter(p => {
    const term = productSearch.toLowerCase().trim();
    const matchesSearch = !term ||
      p.name.toLowerCase().includes(term) ||
      p.ean.includes(term) ||
      p.activePrinciple.toLowerCase().includes(term);
    const matchesCategory = productCategory === 'todos' || p.category === productCategory;
    return matchesSearch && matchesCategory;
  });

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setIsProductModalOpen(true);
  };

  const handleOpenAddClient = () => {
    setEditingClient(null);
    setIsClientModalOpen(true);
  };

  const handleOpenEditClient = (cli: Client) => {
    setEditingClient(cli);
    setIsClientModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-900 text-teal-400 rounded-xl flex items-center justify-center shrink-0">
              <FolderKanban className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 1 · Cadastros Regulatórios & Mestres
              </h1>
              <p className="text-xs text-slate-500">
                Catálogo mestre de medicamentos (ANVISA/CMED), pacientes/clientes, médicos prescritores e fornecedores
              </p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 border-b border-slate-200 mt-6 overflow-x-auto pb-px">
          <button
            type="button"
            onClick={() => setActiveTab('produtos')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'produtos'
                ? 'border-teal-600 text-teal-800 bg-teal-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Medicamentos & Produtos ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('clientes')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'clientes'
                ? 'border-blue-600 text-blue-800 bg-blue-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Clientes & Fidelidade ({clients.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('prescritores')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'prescritores'
                ? 'border-teal-600 text-teal-800 bg-teal-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Médicos & Prescritores ({prescribers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fornecedores')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'fornecedores'
                ? 'border-teal-600 text-teal-800 bg-teal-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Distribuidoras ({suppliers.length})</span>
          </button>
        </div>
      </div>

      {/* Tabs Rendering */}
      {activeTab === 'produtos' && (
        <ProductsTab
          products={filteredProducts}
          searchTerm={productSearch}
          setSearchTerm={setProductSearch}
          filterCategory={productCategory}
          setFilterCategory={setProductCategory}
          onOpenAdd={handleOpenAddProduct}
          onOpenEdit={handleOpenEditProduct}
          onDelete={deleteProduct}
          canCreate={canCreate}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      )}

      {activeTab === 'clientes' && (
        <ClientsTab
          clients={clients}
          searchTerm={clientSearch}
          setSearchTerm={setClientSearch}
          onOpenAdd={handleOpenAddClient}
          onOpenEdit={handleOpenEditClient}
          canCreate={canCreate}
          canEdit={canEdit}
        />
      )}

      {activeTab === 'prescritores' && (
        <PrescribersTab prescribers={prescribers} />
      )}

      {activeTab === 'fornecedores' && (
        <SuppliersTab suppliers={suppliers} />
      )}

      {/* Product Form Modal */}
      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        onSave={saveProduct}
        editingProduct={editingProduct}
        showToast={showToast}
      />

      {/* Client Form Modal */}
      <ClientFormModal
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        onSave={saveClient}
        editingClient={editingClient}
        showToast={showToast}
      />
    </div>
  );
};

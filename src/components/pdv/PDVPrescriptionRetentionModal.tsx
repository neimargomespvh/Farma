import React, { useState } from 'react';
import { Product, ControlledPrescriptionData, Client } from '../../types/pharmacy';
import { ShieldAlert, X, AlertTriangle, CheckCircle2, User, Stethoscope } from 'lucide-react';
import { controlledPrescriptionSchema, validateCPF } from '../../schemas/pharmacySchemas';

interface PDVPrescriptionRetentionModalProps {
  product: Product;
  selectedBatch: string;
  selectedClient: Client | null;
  onConfirm: (controlledData: ControlledPrescriptionData) => void;
  onClose: () => void;
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const PDVPrescriptionRetentionModal: React.FC<PDVPrescriptionRetentionModalProps> = ({
  product,
  selectedBatch,
  selectedClient,
  onConfirm,
  onClose,
  showToast
}) => {
  const [recipeType, setRecipeType] = useState<'receita_azul_b' | 'receita_amarela_a' | 'receita_branca' | 'antimicrobiano'>(
    product.category === 'controlado_a1' ? 'receita_amarela_a' :
    product.category === 'controlado_b1' ? 'receita_azul_b' :
    product.category === 'antimicrobiano' ? 'antimicrobiano' : 'receita_branca'
  );

  const [recipeNumber, setRecipeNumber] = useState(`REC-${Math.floor(100000 + Math.random() * 900000)}`);
  const [recipeDate, setRecipeDate] = useState(new Date().toISOString().substring(0, 10));
  const [doctorName, setDoctorName] = useState('Dr. Carlos Alexandre Silveira');
  const [doctorCrm, setDoctorCrm] = useState('142890');
  const [doctorUf, setDoctorUf] = useState('SP');
  const [doctorCouncil, setDoctorCouncil] = useState('CRM');

  const [patientName, setPatientName] = useState(selectedClient?.name || 'Paciente Consumidor');
  const [patientDocument, setPatientDocument] = useState(selectedClient?.cpf || '123.456.789-00');

  const [buyerName, setBuyerName] = useState(selectedClient?.name || '');
  const [buyerCpf, setBuyerCpf] = useState(selectedClient?.cpf || '');
  const [buyerRg, setBuyerRg] = useState('34.890.112-X');
  const [buyerPhone, setBuyerPhone] = useState('(11) 98765-4321');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!buyerName.trim()) {
      showToast('Nome completo do comprador é obrigatório por lei!', 'error');
      return;
    }

    if (buyerCpf && !validateCPF(buyerCpf)) {
      showToast('CPF do comprador inválido!', 'warning');
      // Permite prosseguir se for documento RG preenchido
    }

    const payload: ControlledPrescriptionData = {
      prescriptionNumber: recipeNumber,
      prescriptionDate: recipeDate,
      prescriptionType: recipeType,
      prescriberName: doctorName,
      prescriberCrm: doctorCrm,
      prescriberUf: doctorUf,
      buyerName,
      buyerCpf,
      buyerRg,
      buyerPhone
    };

    onConfirm(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Header */}
        <div className="p-4 bg-amber-500 text-slate-950 flex items-center justify-between font-bold border-b border-amber-600">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-slate-950" />
            <div>
              <h3 className="text-sm">Retenção de Receita Obrigatória (SNGPC)</h3>
              <p className="text-[11px] font-normal text-slate-900">Portaria 344/98 e RDC nº 20/2011 Anvisa</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-amber-600/30 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Callout */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-1 text-amber-900">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">{product.name}</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-mono text-[10px] font-bold uppercase">
                {product.category.replace('_', ' ')}
              </span>
            </div>
            <p className="text-[11px] text-amber-800">
              Lote Vinculado: <strong className="font-mono">{selectedBatch}</strong> · Registro MS: <strong className="font-mono">{product.msRegistration}</strong>
            </p>
          </div>

          <div className="space-y-3 text-xs">
            {/* Row 1: Tipo & Número de Notificação */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Tipo de Notificação / Receita</label>
                <select
                  value={recipeType}
                  onChange={(e: any) => setRecipeType(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white text-slate-900 text-xs focus:ring-1 focus:ring-amber-500"
                >
                  <option value="receita_azul_b">Notificação de Receita B (Azul - Psicotrópicos)</option>
                  <option value="receita_amarela_a">Notificação de Receita A (Amarela - Entorpecentes)</option>
                  <option value="receita_branca">Receita Controle Especial (Branca 2 vias - C1)</option>
                  <option value="antimicrobiano">Receita Antimicrobiano (Branca 2 vias)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Nº da Notificação de Receita</label>
                <input
                  type="text"
                  required
                  value={recipeNumber}
                  onChange={(e) => setRecipeNumber(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono text-xs focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            {/* Row 2: Prescritor */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
                Dados do Prescritor
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-slate-600 text-[10px] mb-0.5">Nome do Médico / Dentista</label>
                  <input
                    type="text"
                    required
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-1.5 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-[10px] mb-0.5">CRM / UF</label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      required
                      value={doctorCrm}
                      onChange={(e) => setDoctorCrm(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-1.5 font-mono text-xs bg-white"
                    />
                    <input
                      type="text"
                      maxLength={2}
                      value={doctorUf}
                      onChange={(e) => setDoctorUf(e.target.value.toUpperCase())}
                      className="w-12 border border-slate-300 rounded-lg p-1.5 font-mono text-xs text-center uppercase bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Row 3: Comprador / Portador */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                <User className="w-3.5 h-3.5 text-blue-600" />
                Identificação do Comprador (Portador da Receita)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 text-[10px] mb-0.5">Nome Completo</label>
                  <input
                    type="text"
                    required
                    placeholder="Nome do portador"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-1.5 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-[10px] mb-0.5">CPF do Portador</label>
                  <input
                    type="text"
                    placeholder="000.000.000-00"
                    value={buyerCpf}
                    onChange={(e) => setBuyerCpf(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-1.5 font-mono text-xs bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 text-[10px] mb-0.5">Documento RG / Órgão</label>
                  <input
                    type="text"
                    value={buyerRg}
                    onChange={(e) => setBuyerRg(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-1.5 font-mono text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-[10px] mb-0.5">Telefone de Contato</label>
                  <input
                    type="text"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-1.5 text-xs bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2 text-xs">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-100 font-medium text-slate-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Reter Receita & Adicionar ao Cupom
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Settings, ShieldCheck, Save, Globe, User, Mail, Award, Check } from 'lucide-react';
import { SngpcSettings } from '../../../types/pharmacy';

interface SngpcSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SngpcSettings;
  onSave: (settings: SngpcSettings) => void;
  branchName: string;
}

export const SngpcSettingsModal: React.FC<SngpcSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  branchName
}) => {
  const [formData, setFormData] = useState<SngpcSettings>({ ...settings });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Configurações & Credenciais do SNGPC ANVISA
              </h3>
              <p className="text-xs text-slate-500">
                Parâmetros de comunicação do webservice · {branchName}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Ambiente */}
          <div>
            <label className="font-bold text-slate-700 block mb-1.5">
              Ambiente de Transmissão ANVISA
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, anvisaEnvironment: 'producao' }))}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  formData.anvisaEnvironment === 'producao'
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-bold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Produção Oficial</span>
                  {formData.anvisaEnvironment === 'producao' && <Check className="w-4 h-4 text-emerald-600" />}
                </div>
                <span className="text-[10px] font-normal text-slate-500 block mt-0.5">
                  sngpc.anvisa.gov.br (Transmissão Real)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, anvisaEnvironment: 'homologacao' }))}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  formData.anvisaEnvironment === 'homologacao'
                    ? 'border-teal-600 bg-teal-50/70 text-teal-950 font-bold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Homologação</span>
                  {formData.anvisaEnvironment === 'homologacao' && <Check className="w-4 h-4 text-teal-600" />}
                </div>
                <span className="text-[10px] font-normal text-slate-500 block mt-0.5">
                  Treinamento & Validação de Schemas
                </span>
              </button>
            </div>
          </div>

          {/* Dados do Transmissor */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <span className="font-bold text-slate-800 text-xs block">
              Credenciais do Gestor de Segurança / Transmissor
            </span>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                CPF do Transmissor (Cadastrado no Portal da Anvisa) *
              </label>
              <input
                type="text"
                required
                value={formData.transmitterCpf}
                onChange={(e) => setFormData(prev => ({ ...prev, transmitterCpf: e.target.value }))}
                placeholder="000.000.000-00"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-medium"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                E-mail Institucional do Transmissor / RT *
              </label>
              <input
                type="email"
                required
                value={formData.transmitterEmail}
                onChange={(e) => setFormData(prev => ({ ...prev, transmitterEmail: e.target.value }))}
                placeholder="farmaceutico@farmacia.com.br"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              />
            </div>
          </div>

          {/* Dados do Farmacêutico RT */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <span className="font-bold text-slate-800 text-xs block">
              Farmacêutico Responsável Técnico Habilitado
            </span>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Nome Completo do RT *
              </label>
              <input
                type="text"
                required
                value={formData.technicalResponsible}
                onChange={(e) => setFormData(prev => ({ ...prev, technicalResponsible: e.target.value }))}
                placeholder="Dr. Nome do Farmacêutico"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">
                  Número do CRF *
                </label>
                <input
                  type="text"
                  required
                  value={formData.crf}
                  onChange={(e) => setFormData(prev => ({ ...prev, crf: e.target.value }))}
                  placeholder="Ex: 48.912"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  UF CRF *
                </label>
                <input
                  type="text"
                  maxLength={2}
                  required
                  value={formData.crfUf}
                  onChange={(e) => setFormData(prev => ({ ...prev, crfUf: e.target.value.toUpperCase() }))}
                  placeholder="SP"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold uppercase text-center"
                />
              </div>
            </div>
          </div>

          {/* Opção de Auto-Validação */}
          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formData.autoValidateBeforeSend}
                onChange={(e) => setFormData(prev => ({ ...prev, autoValidateBeforeSend: e.target.checked }))}
                className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
              />
              <span className="font-semibold text-slate-700">
                Bloquear transmissão automaticamente se houver inconsistência sanitária impeditiva
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Configurações</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

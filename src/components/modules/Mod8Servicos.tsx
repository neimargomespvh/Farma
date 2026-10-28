import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { ClinicalServiceRecord } from '../../types/pharmacy';
import { 
  Stethoscope, Activity, Droplet, Syringe, Plus, 
  FileText, CheckCircle2, User, Printer, Calendar
} from 'lucide-react';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';

export const Mod8Servicos: React.FC = () => {
  const { 
    hasAccess, 
    activeUser, 
    clinicalServices, 
    addClinicalService, 
    clients, 
    activeBranch,
    showToast 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'historico' | 'novo_atendimento'>('historico');
  const [selectedDeclaration, setSelectedDeclaration] = useState<ClinicalServiceRecord | null>(null);

  // Form state
  const [patientName, setPatientName] = useState('Maria Helena dos Santos');
  const [patientCpf, setPatientCpf] = useState('123.456.789-00');
  const [patientPhone, setPatientPhone] = useState('(11) 98765-4321');
  const [serviceType, setServiceType] = useState<'pressao_arterial' | 'glicemia_capilar' | 'injetavel' | 'teste_rapido'>('pressao_arterial');
  
  // Specific fields
  const [systolic, setSystolic] = useState(120);
  const [diastolic, setDiastolic] = useState(80);
  const [heartRate, setHeartRate] = useState(72);
  const [glucose, setGlucose] = useState(98);
  const [glucoseState, setGlucoseState] = useState<'jejum' | 'pos_prandial'>('jejum');
  const [injectableMed, setInjectableMed] = useState('Voltaren 75mg/3ml (Diclofenaco)');
  const [batchNum, setBatchNum] = useState('VOLT-9021');
  const [notes, setNotes] = useState('Paciente assintomático, orientado sobre hidratação e metas terapêuticas.');

  if (!hasAccess('mod8_servicos', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 8 - Serviços Farmacêuticos (RDC 44 Anvisa)" />;
  }

  const isPharmacist = activeUser.role === 'farmaceutico' || activeUser.role === 'admin';

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPharmacist) {
      showToast('Acesso restrito: Apenas Farmacêutico devidamente inscrito no CRF pode assinar procedimentos clínicos!', 'error');
      return;
    }

    const supplies = serviceType === 'pressao_arterial' 
      ? [{ name: 'Álcool 70% Sachê', quantity: 1 }]
      : serviceType === 'glicemia_capilar'
      ? [{ name: 'Tira Reagente Guide', quantity: 1 }, { name: 'Lanceta Descartável', quantity: 1 }]
      : [{ name: 'Seringa Descartável c/ Agulha', quantity: 1 }, { name: 'Álcool 70%', quantity: 1 }];

    const newRecord = addClinicalService({
      serviceType,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      patientName,
      patientCpf,
      patientPhone,
      values: {
        systolic: serviceType === 'pressao_arterial' ? systolic : undefined,
        diastolic: serviceType === 'pressao_arterial' ? diastolic : undefined,
        heartRate: serviceType === 'pressao_arterial' ? heartRate : undefined,
        bloodGlucose: serviceType === 'glicemia_capilar' ? glucose : undefined,
        glucoseState: serviceType === 'glicemia_capilar' ? glucoseState : undefined,
        injectableMedication: serviceType === 'injetavel' ? injectableMed : undefined,
        batchNumber: serviceType === 'injetavel' ? batchNum : undefined,
        notes
      },
      suppliesConsumed: supplies
    });

    setSelectedDeclaration(newRecord);
    setActiveTab('historico');
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-teal-700 text-white rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 8 · Serviços Farmacêuticos & Consultório Clínico
              </h1>
              <p className="text-xs text-slate-500">
                Atendimento clínico conforme Resolução Anvisa RDC nº 44/2009 e emissão da Declaração de Serviço Farmacêutico (DSF)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Farmacêutico Responsável:</span>
            <span className="text-xs font-bold px-2.5 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-md">
              {activeUser.crf ? `${activeUser.name} (${activeUser.crf})` : `${activeBranch.pharmacistResponsible} (${activeBranch.crf})`}
            </span>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('historico')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'historico' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Histórico de Atendimentos ({clinicalServices.length})
          </button>
          <button
            onClick={() => setActiveTab('novo_atendimento')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'novo_atendimento' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Procedimento Clínico RDC 44
          </button>
        </div>
      </div>

      {/* Tab: Histórico */}
      {activeTab === 'historico' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Registros Sanitários de Serviços Farmacêuticos</h2>
              <span className="text-xs text-slate-500">Insumos deduzidos automaticamente do estoque</span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-2.5 px-4">DSF / Número</th>
                    <th className="py-2.5 px-3">Data / Hora</th>
                    <th className="py-2.5 px-3">Paciente / CPF</th>
                    <th className="py-2.5 px-3">Procedimento</th>
                    <th className="py-2.5 px-3">Resultado Clínico</th>
                    <th className="py-2.5 px-3">Farmacêutico RT</th>
                    <th className="py-2.5 px-4 text-right">Declaração</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clinicalServices.map(srv => {
                    const resultText = srv.serviceType === 'pressao_arterial' 
                      ? `${srv.values.systolic}/${srv.values.diastolic} mmHg (FC: ${srv.values.heartRate} bpm)`
                      : srv.serviceType === 'glicemia_capilar'
                      ? `${srv.values.bloodGlucose} mg/dL (${srv.values.glucoseState})`
                      : srv.values.injectableMedication || 'Procedimento executado';

                    return (
                      <tr key={srv.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-mono font-bold text-teal-800">{srv.declarationNumber}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500 text-[11px]">{srv.date}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-slate-900">{srv.patientName}</span>
                          <span className="block text-[10px] text-slate-500 font-mono">{srv.patientCpf}</span>
                        </td>
                        <td className="py-2.5 px-3 capitalize font-medium">{srv.serviceType.replace('_', ' ')}</td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{resultText}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-600">{srv.pharmacistName} ({srv.pharmacistCrf})</td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => setSelectedDeclaration(srv)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[11px] font-semibold transition-colors flex items-center gap-1 ml-auto"
                          >
                            <Printer className="w-3 h-3" />
                            Visualizar DSF
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Novo Atendimento */}
      {activeTab === 'novo_atendimento' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4 max-w-2xl">
          <h2 className="text-sm font-bold text-slate-900">Registro de Procedimento no Consultório Farmacêutico</h2>
          <p className="text-xs text-slate-500">
            A Resolução RDC 44/2009 exige a entrega de via física ou digital da DSF assinada ao paciente.
          </p>

          <form onSubmit={handleSaveService} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Paciente</label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1">CPF do Paciente</label>
                <input
                  type="text"
                  required
                  value={patientCpf}
                  onChange={(e) => setPatientCpf(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-medium mb-1">Procedimento Clínico Realizado</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setServiceType('pressao_arterial')}
                  className={`py-2 px-2 rounded-lg border font-semibold flex items-center justify-center gap-1 ${
                    serviceType === 'pressao_arterial' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  Aferição de Pressão
                </button>
                <button
                  type="button"
                  onClick={() => setServiceType('glicemia_capilar')}
                  className={`py-2 px-2 rounded-lg border font-semibold flex items-center justify-center gap-1 ${
                    serviceType === 'glicemia_capilar' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  <Droplet className="w-3.5 h-3.5" />
                  Glicemia Capilar
                </button>
                <button
                  type="button"
                  onClick={() => setServiceType('injetavel')}
                  className={`py-2 px-2 rounded-lg border font-semibold flex items-center justify-center gap-1 ${
                    serviceType === 'injetavel' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  <Syringe className="w-3.5 h-3.5" />
                  Aplicação Injetável
                </button>
              </div>
            </div>

            {/* Fields for blood pressure */}
            {serviceType === 'pressao_arterial' && (
              <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Sistólica (mmHg)</label>
                  <input
                    type="number"
                    value={systolic}
                    onChange={(e) => setSystolic(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Diastólica (mmHg)</label>
                  <input
                    type="number"
                    value={diastolic}
                    onChange={(e) => setDiastolic(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Frequência (bpm)</label>
                  <input
                    type="number"
                    value={heartRate}
                    onChange={(e) => setHeartRate(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-1.5 font-mono"
                  />
                </div>
              </div>
            )}

            {/* Fields for glucose */}
            {serviceType === 'glicemia_capilar' && (
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Glicemia (mg/dL)</label>
                  <input
                    type="number"
                    value={glucose}
                    onChange={(e) => setGlucose(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Condição do Teste</label>
                  <select
                    value={glucoseState}
                    onChange={(e: any) => setGlucoseState(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-1.5 bg-white"
                  >
                    <option value="jejum">Jejum (8h+)</option>
                    <option value="pos_prandial">Pós-Prandial (após refeição)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Fields for injectable */}
            {serviceType === 'injetavel' && (
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Medicamento Injetado</label>
                  <input
                    type="text"
                    value={injectableMed}
                    onChange={(e) => setInjectableMed(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Lote do Frasco / Ampola</label>
                  <input
                    type="text"
                    value={batchNum}
                    onChange={(e) => setBatchNum(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-1.5 font-mono"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-slate-700 font-medium mb-1">Orientações Farmacêuticas & Condutas</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('historico')}
                className="px-3.5 py-2 border border-slate-200 rounded-lg hover:bg-slate-100 font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg shadow-xs"
              >
                Emitir Declaração DSF & Salvar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Visualizar Declaração DSF Oficial */}
      {selectedDeclaration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="text-center border-b pb-4 space-y-1">
              <h3 className="font-bold text-sm tracking-tight text-slate-900 uppercase">
                Declaração de Serviço Farmacêutico (DSF)
              </h3>
              <p className="text-[11px] text-slate-500">Conforme RDC Anvisa nº 44/2009 e Lei 13.021/2014</p>
              <span className="font-mono text-xs font-bold text-teal-800">{selectedDeclaration.declarationNumber}</span>
            </div>

            <div className="text-xs space-y-2 text-slate-700">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div><strong>Farmácia:</strong> {activeBranch.name} · CNPJ: {activeBranch.cnpj}</div>
                <div><strong>Endereço:</strong> {activeBranch.address}</div>
                <div><strong>Farmacêutico Responsável:</strong> {selectedDeclaration.pharmacistName} ({selectedDeclaration.pharmacistCrf})</div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div><strong>Paciente:</strong> {selectedDeclaration.patientName}</div>
                <div><strong>CPF:</strong> {selectedDeclaration.patientCpf} · Contato: {selectedDeclaration.patientPhone}</div>
                <div><strong>Data do Atendimento:</strong> {selectedDeclaration.date}</div>
              </div>

              <div className="p-3 bg-teal-50 rounded-lg border border-teal-200 space-y-1 text-teal-950">
                <div className="font-bold">Procedimento: {selectedDeclaration.serviceType.replace('_', ' ').toUpperCase()}</div>
                {selectedDeclaration.values.systolic && (
                  <div>Resultado: <strong>{selectedDeclaration.values.systolic}/{selectedDeclaration.values.diastolic} mmHg</strong> (FC: {selectedDeclaration.values.heartRate} bpm)</div>
                )}
                {selectedDeclaration.values.bloodGlucose && (
                  <div>Resultado: <strong>{selectedDeclaration.values.bloodGlucose} mg/dL</strong> ({selectedDeclaration.values.glucoseState})</div>
                )}
                {selectedDeclaration.values.injectableMedication && (
                  <div>Medicamento Administrado: <strong>{selectedDeclaration.values.injectableMedication}</strong> (Lote: {selectedDeclaration.values.batchNumber})</div>
                )}
                <div className="text-[11px] pt-1 italic text-slate-600">Orientações: {selectedDeclaration.values.notes}</div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-xs">
              <span className="text-[10px] text-slate-500">Este procedimento não substitui consulta médica.</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedDeclaration(null)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg"
                >
                  Fechar
                </button>
                <button
                  onClick={() => {
                    showToast('Declaração impressa na impressora térmica 80mm com sucesso!', 'success');
                    setSelectedDeclaration(null);
                  }}
                  className="px-4 py-1.5 bg-slate-900 text-white font-bold rounded-lg flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir DSF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

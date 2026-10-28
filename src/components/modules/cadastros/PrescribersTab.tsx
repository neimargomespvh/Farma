import React, { useState } from 'react';
import { Prescriber } from '../../../types/pharmacy';
import { Search, UserCheck } from 'lucide-react';

interface PrescribersTabProps {
  prescribers: Prescriber[];
}

export const PrescribersTab: React.FC<PrescribersTabProps> = ({ prescribers }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = prescribers.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.crm.includes(searchTerm) ||
    p.specialty.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar prescritor por nome, CRM/CRO ou especialidade..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
            <tr>
              <th className="py-3 px-4">Profissional Prescritor</th>
              <th className="py-3 px-3">Conselho & Registro</th>
              <th className="py-3 px-3">UF</th>
              <th className="py-3 px-3">Especialidade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(p => (
              <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                <td className="py-3 px-3 font-mono font-semibold text-teal-800">
                  CRM {p.crm}
                </td>
                <td className="py-3 px-3 font-mono text-slate-600">{p.crmState}</td>
                <td className="py-3 px-3 text-slate-600">{p.specialty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

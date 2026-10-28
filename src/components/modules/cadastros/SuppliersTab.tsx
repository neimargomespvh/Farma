import React, { useState } from 'react';
import { Supplier } from '../../../types/pharmacy';
import { Search, Truck, Phone, Mail } from 'lucide-react';

interface SuppliersTabProps {
  suppliers: Supplier[];
}

export const SuppliersTab: React.FC<SuppliersTabProps> = ({ suppliers }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.cnpj.includes(searchTerm) ||
    s.contactName.toLowerCase().includes(searchTerm.toLowerCase())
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
            placeholder="Buscar distribuidora / laboratório por razão social ou CNPJ..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
            <tr>
              <th className="py-3 px-4">Distribuidor / Laboratório</th>
              <th className="py-3 px-3">CNPJ</th>
              <th className="py-3 px-3">Contato & Telefone</th>
              <th className="py-3 px-3">E-mail Comercial</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(s => (
              <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 px-4">
                  <div className="font-bold text-slate-900">{s.name}</div>
                  <div className="text-[11px] text-slate-400">Representante: {s.contactName}</div>
                </td>
                <td className="py-3 px-3 font-mono text-slate-600">{s.cnpj}</td>
                <td className="py-3 px-3 text-slate-700">{s.phone}</td>
                <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">{s.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

import React from 'react';
import { PRESETS_EMPRESA } from '../data/initialData';
import { PerfilEmpresa } from '../types/licitacao';

interface PerfilEmpresaSectionProps {
  perfil: PerfilEmpresa;
  onChange: (novoPerfil: PerfilEmpresa) => void;
}

export const PerfilEmpresaSection: React.FC<PerfilEmpresaSectionProps> = ({ perfil, onChange }) => {
  return (
    <section
      id="perfil"
      aria-labelledby="perfil-heading"
      className="border border-slate-800/90 bg-[#0E1523] rounded-lg p-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 id="perfil-heading" className="text-lg font-semibold text-slate-100 tracking-tight">
            1. Perfil da Empresa (CNAE e Escopo)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Defina os CNAEs e atividades que orientam a aderência na triagem por IA (Camada 2).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Presets de perfil empresarial">
          {PRESETS_EMPRESA.map((preset) => {
            const ativo = perfil.nomePreset === preset.label;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ ...preset.perfil })}
                className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  ativo
                    ? 'bg-blue-600/15 border-blue-500/60 text-blue-300'
                    : 'bg-[#131C2E] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-5">
        <div className="lg:col-span-5">
          <label htmlFor="cnaes-input" className="block text-xs font-medium text-slate-300 mb-2">
            CNAEs de Interesse
          </label>
          <input
            id="cnaes-input"
            type="text"
                maxLength={500}
            value={perfil.cnaes}
            onChange={(e) =>
              onChange({
                ...perfil,
                nomePreset: 'Personalizado',
                cnaes: e.target.value,
              })
            }
            placeholder="Ex: 6201-5/01, 6202-3/00, 6311-9/00"
            className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#090D16] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          <p className="text-xs text-slate-500 mt-2">
            Separe múltiplos códigos CNAE por vírgula.
          </p>
        </div>

        <div className="lg:col-span-7">
          <label htmlFor="atividades-input" className="block text-xs font-medium text-slate-300 mb-2">
            Descrição das Atividades e Objeto Alvo
          </label>
          <textarea
            id="atividades-input"
            rows={3}
                maxLength={2000}
            value={perfil.atividades}
            onChange={(e) =>
              onChange({
                ...perfil,
                nomePreset: 'Personalizado',
                atividades: e.target.value,
              })
            }
            placeholder="Descreva os serviços, produtos ou obras que sua empresa executa em contratos públicos..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#090D16] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-y leading-relaxed"
          />
        </div>
      </div>
    </section>
  );
};

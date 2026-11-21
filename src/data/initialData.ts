import { PerfilEmpresa } from '../types/licitacao';

export interface PresetPerfil {
  id: string;
  label: string;
  perfil: PerfilEmpresa;
}

export const PRESETS_EMPRESA: PresetPerfil[] = [
  {
    id: 'ti-govtech',
    label: 'TI & Software GovTech',
    perfil: {
      nomePreset: 'TI & Software GovTech',
      cnaes: '6201-5/01, 6202-3/00, 6203-1/00, 6311-9/00, 6209-1/00',
      atividades:
        'Desenvolvimento, customização e licenciamento de sistemas de gestão pública (ERP, protocolo digital, portal da transparência, SaaS GovTech), computação em nuvem, segurança da informação, cibersegurança, APIs de integração e suporte técnico especializado N1/N2/N3.',
    },
  },
  {
    id: 'engenharia-viaria',
    label: 'Engenharia & Obras Viárias',
    perfil: {
      nomePreset: 'Engenharia & Obras Viárias',
      cnaes: '4211-1/01, 4211-1/02, 4213-8/00, 7112-0/00',
      atividades:
        'Obras de infraestrutura viária, pavimentação asfáltica em CBUQ, recapeamento, tapa-buracos, drenagem pluvial urbana e rodoviária, terraplenagem, sinalização viária horizontal e vertical e projetos executivos de engenharia civil.',
    },
  },
  {
    id: 'saude-hospitalar',
    label: 'Saúde & Equipamentos Hospitalares',
    perfil: {
      nomePreset: 'Saúde & Equipamentos Hospitalares',
      cnaes: '4664-8/00, 3250-7/01, 4645-1/01, 3312-1/03',
      atividades:
        'Fornecimento e instalação de equipamentos médico-hospitalares (monitores multiparamétricos, ventiladores pulmonares, autoclaves, ultrassonógrafos, raio-X digital), mobiliário clínico, insumos hospitalares e manutenção preventiva e corretiva de engenharia clínica.',
    },
  },
];

export const UFS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

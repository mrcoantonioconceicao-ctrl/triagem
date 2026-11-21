import { EditalEntrada, PerfilEmpresa } from '../types/licitacao';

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

export const EDITAIS_INICIAIS: EditalEntrada[] = [
  {
    id: 'edital-01',
    numero_pncp: '46374500000194-1-000142/2026',
    orgao: 'Secretaria de Gestão e Governo Digital do Estado de São Paulo',
    uf: 'SP',
    esfera: 'ESTADUAL',
    valor_estimado: 2480000,
    modalidade: 'Pregão Eletrônico',
    data_publicacao: '2026-11-14',
    origem: 'PNCP_BASE',
    texto_completo: `PREGÃO ELETRÔNICO Nº 089/2026 — PROCESSO SEI 018.00042190/2026-11
ÓRGÃO LICITANTE: SECRETARIA DE GESTÃO E GOVERNO DIGITAL DO ESTADO DE SÃO PAULO (UF: SP) — ESFERA ESTADUAL.
UASG / PNCP: 46374500000194-1-000142/2026.

1. DO OBJETO
1.1. Contratação de empresa especializada para prestação de serviços contínuos de desenvolvimento, evolução tecnológica, sustentação e hospedagem em nuvem de plataforma corporativa de Processo Administrativo Eletrônico e Protocolo Digital (GovTech), incluindo módulos de assinatura eletrônica avançada, barramento de APIs RESTful, painel de indicadores gerenciais e suporte técnico especializado N2/N3 em regime 24x7, pelo período de 24 (vinte e quatro) meses.

2. DO VALOR ESTIMADO E DOTAÇÃO
2.1. O valor total global estimado para a contratação é de R$ 2.480.000,00 (dois milhões, quatrocentos e oitenta mil reais), conforme Planilha de Custos e Formação de Preços anexa ao Termo de Referência.
2.2. Critério de Julgamento: Menor Preço Global por Lote Único. Modo de Disputa: Aberto e Fechado.

3. DOS REQUISITOS DE HABILITAÇÃO TÉCNICA
3.1. A licitante deverá comprovar compatibilidade de objeto mediante apresentação de atestado(s) de capacidade técnica emitidos por pessoa jurídica de direito público ou privado, demonstrando experiência em sistemas web de gestão pública em nuvem, arquitetura de microsserviços e atendimento mínimo de 5.000 usuários ativos simultâneos.`,
  },
  {
    id: 'edital-02',
    numero_pncp: '18715383000140-1-000318/2026',
    orgao: 'Prefeitura Municipal de Belo Horizonte — SUDECAP',
    uf: 'MG',
    esfera: 'MUNICIPAL',
    valor_estimado: 6850000,
    modalidade: 'Concorrência Eletrônica',
    data_publicacao: '2026-11-12',
    origem: 'PNCP_BASE',
    texto_completo: `CONCORRÊNCIA ELETRÔNICA Nº 024/2026 — SUDECAP / PBH
ÓRGÃO: MUNICÍPIO DE BELO HORIZONTE — SUPERINTENDÊNCIA DE DESENVOLVIMENTO DA CAPITAL (MG) — ESFERA MUNICIPAL.
PNCP: 18715383000140-1-000318/2026.

1. OBJETO DA LICITAÇÃO
1.1. Execução de obras de engenharia viária compreendendo fresagem, recomposição de base, pavimentação asfáltica em Concreto Betuminoso Usinado a Quente (CBUQ), implantação de dispositivos de drenagem pluvial profunda, execução de sarjetas, meios-fios e sinalização viária horizontal e vertical nos corredores arteriais da Regional Pampulha e Venda Nova, em Belo Horizonte/MG.

2. VALOR GLOBAL ESTIMADO E REGIME
2.1. Valor máximo aceitável estimado pela Administração: R$ 6.850.000,00 (seis milhões, oitocentos e cinquenta mil reais), referenciado na tabela SINAPI/SETOP vigente.
2.2. Regime de Execução: Empreitada por Preço Unitário. Prazo de execução: 12 meses.

3. QUALIFICAÇÃO TÉCNICO-OPERACIONAL
3.1. Registro regular da empresa e dos responsáveis técnicos no CREA/CAU, com comprovação de execução prévia de no mínimo 35.000 m² de pavimentação em CBUQ e obras de microdrenagem urbana.`,
  },
  {
    id: 'edital-03',
    numero_pncp: '00394544000851-1-000094/2026',
    orgao: 'Ministério da Saúde — Hospital Federal da Lagoa',
    uf: 'RJ',
    esfera: 'FEDERAL',
    valor_estimado: 3190000,
    modalidade: 'Pregão Eletrônico',
    data_publicacao: '2026-11-16',
    origem: 'PNCP_BASE',
    texto_completo: `PREGÃO ELETRÔNICO SRP Nº 112/2026 — UASG 250057
ÓRGÃO: MINISTÉRIO DA SAÚDE / HOSPITAL FEDERAL DA LAGOA — RIO DE JANEIRO (RJ) — ESFERA FEDERAL.
IDENTIFICADOR PNCP: 00394544000851-1-000094/2026.

1. DO OBJETO
1.1. Registro de Preços para aquisição de equipamentos médico-hospitalares de alta complexidade destinados à modernização das Unidades de Terapia Intensiva (UTI Adulto e Neonatal) e Centro Cirúrgico, contemplando: 28 (vinte e oito) monitores multiparamétricos pré-configurados de 12 polegadas, 12 (doze) ventiladores pulmonares microprocessados, 04 (quatro) aparelhos de ultrassonografia portátil com transdutores convexo e linear e garantia técnica on-site com manutenção preventiva por 36 meses.

2. VALOR TOTAL ESTIMADO
2.1. Valor estimado consolidado do certame: R$ 3.190.000,00 (três milhões, cento e noventa mil reais).
2.2. Participação ampla e cotas reservadas conforme Lei Complementar nº 123/2006 e Lei nº 14.133/2021.

3. EXIGÊNCIAS SANITÁRIAS E REGULATÓRIAS
3.1. Todos os equipamentos ofertados deverão possuir registro válido junto à ANVISA e certificação INMETRO aplicável, além de Autorização de Funcionamento de Empresa (AFE) emitida pela ANVISA em nome da licitante.`,
  },
  {
    id: 'edital-04',
    numero_pncp: '00394460000141-1-000511/2026',
    orgao: 'Tribunal Regional Federal da 4ª Região — TRF4',
    uf: 'RS',
    esfera: 'FEDERAL',
    valor_estimado: 945000,
    modalidade: 'Pregão Eletrônico',
    data_publicacao: '2026-11-17',
    origem: 'PNCP_BASE',
    texto_completo: `PREGÃO ELETRÔNICO Nº 047/2026 — TRF4 (PORTO ALEGRE / RS)
ÓRGÃO: TRIBUNAL REGIONAL FEDERAL DA 4ª REGIÃO — PODER JUDICIÁRIO DA UNIÃO (ESFERA FEDERAL).
PNCP: 00394460000141-1-000511/2026.

1. OBJETO
1.1. Contratação de serviços especializados de segurança cibernética e observabilidade corporativa (SOC/NOC gerenciado), abrangendo fornecimento de licenças SaaS de plataforma SIEM/SOAR, monitoramento contínuo de vulnerabilidades em aplicações web e APIs governamentais, testes de intrusão (Pentest) trimestrais e resposta a incidentes cibernéticos para o ambiente de nuvem privada e híbrida do TRF4 e Seções Judiciárias vinculadas (RS, SC e PR).

2. ESTIMATIVA ORÇAMENTÁRIA
2.1. Valor total estimado: R$ 945.000,00 (novecentos e quarenta e cinco mil reais) para vigência inicial de 12 meses.

3. QUALIFICAÇÃO TÉCNICA
3.1. Comprovação de equipe técnica certificada em segurança da informação e experiência comprovada em monitoramento de ambientes críticos corporativos ou governamentais.`,
  },
  {
    id: 'edital-05',
    numero_pncp: '13937073000156-1-000207/2026',
    orgao: 'Secretaria da Educação do Estado da Bahia — SEC/BA',
    uf: 'BA',
    esfera: 'ESTADUAL',
    valor_estimado: 1840000,
    modalidade: 'Pregão Eletrônico',
    data_publicacao: '2026-11-10',
    origem: 'PNCP_BASE',
    texto_completo: `PREGÃO ELETRÔNICO Nº 073/2026 — SEC / ESTADO DA BAHIA
ÓRGÃO: SECRETARIA DA EDUCAÇÃO DO ESTADO DA BAHIA (UF: BA) — ESFERA ESTADUAL.
PNCP: 13937073000156-1-000207/2026.

1. DO OBJETO
1.1. Aquisição de conjuntos de mobiliário escolar padrão FNDE (CJA-04 e CJA-06), armários em aço galvanizado com 2 portas e quadros brancos magnéticos para atendimento a 42 unidades escolares da rede estadual distribuídas nos Territórios de Identidade do Recôncavo e Região Metropolitana de Salvador.

2. VALOR ESTIMADO
2.1. O valor global estimado para os 3 lotes do certame totaliza R$ 1.840.000,00 (um milhão, oitocentos e quarenta mil reais).

3. CONDIÇÕES DE ENTREGA
3.1. Entrega parcelada no Centro de Distribuição da SEC em Simões Filho/BA em até 45 dias corridos após emissão da Ordem de Fornecimento, acompanhada de laudos ergonômicos ABNT NBR 14006.`,
  },
  {
    id: 'edital-06',
    numero_pncp: '76416940000128-1-000405/2026',
    orgao: 'Departamento de Estradas de Rodagem do Paraná — DER/PR',
    uf: 'PR',
    esfera: 'ESTADUAL',
    valor_estimado: 4250000,
    modalidade: 'Concorrência Eletrônica',
    data_publicacao: '2026-11-15',
    origem: 'PNCP_BASE',
    texto_completo: `EDITAL DE CONCORRÊNCIA ELETRÔNICA Nº 019/2026 — DER/PR
ÓRGÃO: DEPARTAMENTO DE ESTRADAS DE RODAGEM DO ESTADO DO PARANÁ (UF: PR) — ESFERA ESTADUAL.
PNCP: 76416940000128-1-000405/2026.

1. OBJETO
1.1. Contratação de empresa de engenharia para execução de serviços de conservação rodoviária, restauração de pavimento flexível, implantação de sinalização horizontal termoplástica retrorrefletiva, defensas metálicas semimaleáveis e limpeza de bueiros e canaletas de drenagem na rodovia estadual PR-151 (trecho Ponta Grossa – Palmeira, extensão de 38,4 km).

2. VALOR DE REFERÊNCIA
2.1. Orçamento base estimado pelo DER/PR: R$ 4.250.000,00 (quatro milhões, duzentos e cinquenta mil reais), com BDI referencial de 24,15%.

3. DOCUMENTAÇÃO TÉCNICA
3.1. Apresentação de Certidão de Acervo Técnico (CAT) emitida pelo CREA comprovando execução de sinalização viária e recuperação estrutural de rodovias pavimentadas.`,
  },
];

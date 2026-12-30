import { jsPDF } from 'jspdf';
import { BusinessConfig } from '../types';
import { getDayNameShort } from './utils';

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#0F766E').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [15, 118, 110];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function fitText(text: string, maxChars: number): string {
  const value = (text || '').trim();
  if (!value) return 'Não definido';
  return value.length > maxChars ? `${value.slice(0, maxChars - 1)}…` : value;
}

export function generateAdminManualPDF(config: BusinessConfig, totalServices: number): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const [pr, pg, pb] = hexToRgb(config.primaryColor);
  const [ar, ag, ab] = hexToRgb(config.accentColor);

  const appName = config.appName || config.name || 'Seu Aplicativo';
  const companyName = config.name || appName;
  const days =
    config.workingDays.length > 0
      ? [...config.workingDays].sort((a, b) => a - b).map(getDayNameShort).join(', ')
      : 'Sob consulta';
  const today = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (num: string, title: string) => {
    ensureSpace(16);
    y += 4;
    doc.setFillColor(pr, pg, pb);
    doc.rect(margin, y, 3, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(`${num}. ${title}`, margin + 6, y + 5.5);
    y += 12;
  };

  const addSubHeading = (text: string) => {
    ensureSpace(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(pr, pg, pb);
    doc.text(text, margin, y);
    y += 5.5;
  };

  const addParagraph = (text: string, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    ensureSpace(lines.length * 4.5 + 2);
    doc.text(lines, margin + indent, y);
    y += lines.length * 4.5 + 2.5;
  };

  const addBullet = (lead: string, body: string) => {
    const full = `${lead}: ${body}`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.3);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(full, contentWidth - 5);
    ensureSpace(lines.length * 4.3 + 1.5);
    doc.setFillColor(ar, ag, ab);
    doc.circle(margin + 1.5, y - 1.2, 0.9, 'F');
    doc.text(lines, margin + 5, y);
    y += lines.length * 4.3 + 1.6;
  };

  // === CAPA ===
  doc.setFillColor(pr, pg, pb);
  doc.rect(0, 0, pageWidth, 58, 'F');

  doc.setFillColor(ar, ag, ab);
  doc.rect(0, 58, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('Manual do Administrador', margin, 22);

  doc.setFontSize(12.5);
  doc.setFont('helvetica', 'normal');
  const subtitleText =
    appName === companyName ? appName : `${appName} — ${companyName}`;
  const subtitleLines = doc.splitTextToSize(subtitleText, contentWidth);
  doc.text(subtitleLines.slice(0, 2), margin, 32);

  doc.setFontSize(9.2);
  doc.setTextColor(235, 245, 244);
  doc.text(
    `Guia de uso, personalização e resolução de problemas  ·  Gerado em ${today}`,
    margin,
    47,
  );

  y = 69;

  // === RESUMO PERSONALIZADO DA CONFIGURAÇÃO ===
  doc.setFillColor(248, 250, 251);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 35, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Resumo da configuração atual do seu aplicativo', margin + 5, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Empresa / Loja: ${fitText(companyName, 36)}`, margin + 5, y + 14);
  doc.text(`Responsável: ${fitText(config.professionalName, 38)}`, margin + 5, y + 19.5);
  doc.text(`Ramo: ${fitText(config.specialty || 'Geral', 42)}`, margin + 5, y + 25);
  doc.text(`Catálogo: ${totalServices} serviço(s)/produto(s)`, margin + 5, y + 30.5);

  const col2 = margin + contentWidth / 2;
  doc.text(`Telefone: ${fitText(config.phone, 30)}`, col2, y + 14);
  doc.text(`Horário: ${config.openTime} às ${config.closeTime}`, col2, y + 19.5);
  doc.text(`Dias: ${fitText(days, 36)}`, col2, y + 25);
  doc.text(
    `Lembrete: ${config.reminderHoursBefore}h antes  ·  Intervalo: ${config.slotIntervalMinutes} min`,
    col2,
    y + 30.5,
  );

  y += 44;

  // =========================================================================
  // PARTE 1: FORMA DE USO DO APLICATIVO
  // =========================================================================
  addSectionTitle('1', 'Forma de uso do aplicativo');

  addSubHeading('1.1 Acesso rápido e perfis de usuário');
  addParagraph(
    `O ${appName} funciona como um Web App instalável (PWA). Clientes e administradores entram informando apenas Primeiro Nome, Último Nome e uma senha numérica livre de 4 dígitos.`,
  );
  addBullet(
    'Perfil Cliente',
    'Navega pelo catálogo, agenda horários, baixa o lembrete (.ics) para o calendário do celular, acompanha reservas e pode cancelar dentro do prazo configurado.',
  );
  addBullet(
    'Perfil Administrador',
    'Acesso completo ao Painel Administrativo: visão geral, agenda mensal, faturamento escrito e em gráficos, catálogo de serviços/produtos, lembretes, personalização visual e regras de negócio. Acesso inicial de demonstração: Admin Demo / senha 1234.',
  );
  addBullet(
    'Sincronização em nuvem (Google)',
    'Ao conectar uma conta Google autorizada em "Conectar conta Google" (na janela de acesso ou em Configurações), os dados públicos e agendamentos são sincronizados com o Firebase Firestore para uso entre vários dispositivos.',
  );

  addSubHeading('1.2 Instalação na tela inicial (sem loja de apps)');
  addBullet(
    'Android (Chrome)',
    'Toque em "Instalar na tela inicial" na página inicial ou abra o menu de três pontos do navegador e escolha "Instalar aplicativo".',
  );
  addBullet(
    'iPhone / iPad (Safari)',
    'Toque no ícone Compartilhar na barra inferior do Safari e selecione "Adicionar à Tela de Início".',
  );
  addBullet(
    'Computador (Chrome / Edge)',
    'Clique no ícone de instalação na barra de endereços para abrir o sistema em janela própria.',
  );

  addSubHeading('1.3 Personalizando sua marca (aba Personalizar)');
  addParagraph(
    'Acesse Painel -> Personalizar para adaptar toda a identidade visual ao seu nicho de negócio sem precisar programar:',
  );
  addBullet(
    'Logotipo e nome do app',
    'Defina o nome curto do aplicativo, o nome da empresa/loja, envie seu logotipo (PNG/JPG ou URL HTTPS) e escolha exibir somente logo, somente nome ou ambos no cabeçalho.',
  );
  addBullet(
    'Paleta de cores',
    'Escolha uma das 6 paletas prontas por nicho (Verde Boutique, Azul Clínico, Grafite & Âmbar, Ameixa & Rosé, Esmeralda & Areia ou Índigo Executivo) ou ajuste manualmente cor principal, hover/escura, destaque, fundo geral e cartões.',
  );
  addBullet(
    'Capa, banners e boas-vindas',
    'Altere a imagem de capa principal, texto sobre a capa, título e mensagem de boas-vindas, texto do botão principal e ative ou edite o banner promocional da página inicial.',
  );
  addBullet(
    'Tela de carregamento (Splash)',
    'Ative ou desative a tela de abertura, configure uma imagem ou logotipo próprio, texto de carregamento e duração. Use "Pré-visualizar tela de carregamento" antes de salvar.',
  );

  addSubHeading('1.4 Cadastro de serviços, produtos e preços (aba Catálogo)');
  addBullet(
    'Adicionar item',
    'Clique em "Novo item" no topo do painel (ou "Adicionar item" na aba Catálogo), escolha entre Serviço (com duração e hora marcada) ou Produto (retirada/venda), informe categoria, preço em R$, descrição e imagem.',
  );
  addBullet(
    'Editar, ocultar ou remover',
    'Altere preços e descrições a qualquer momento sem perder o histórico financeiro anterior. Use "Ocultar" para pausar um item temporariamente sem excluí-lo.',
  );

  addSubHeading('1.5 Agenda mensal, feriados e lembretes');
  addBullet(
    'Calendário mensal',
    'Os números abaixo de cada dia indicam quantos atendimentos estão marcados. Clique na data para concluir, marcar como pago/pendente, cancelar ou excluir.',
  );
  addBullet(
    'Bloqueio de datas',
    'Na parte inferior da aba Agenda, bloqueie feriados, viagens ou folgas com um motivo; essas datas ficam indisponíveis automaticamente para agendamento.',
  );
  addBullet(
    'Lembretes automáticos',
    `Atualmente configurados para ${config.reminderHoursBefore}h antes do horário. Na aba Lembretes você acompanha pendências e dispara avisos individualmente ou em lote.`,
  );

  addSubHeading('1.6 Faturamento escrito, gráficos e exportação');
  addParagraph(
    'Na aba Faturamento você encontra o resumo textual automático (recebido, a receber, ticket médio, serviços vs produtos), gráficos dos últimos 6 meses e por item, além do extrato filtrável por mês/status e exportação em CSV compatível com Excel.',
  );

  addSubHeading('1.7 Regras de negócio e contatos (aba Configurações)');
  addParagraph(
    'Defina profissional responsável, frase de apresentação, ramo, Instagram, endereço, cidade, telefones, e-mail, horários de abertura/fechamento, pausa de almoço, dias de atendimento, intervalo entre horários, antecedência mínima/máxima, prazo e política de cancelamento.',
  );

  // =========================================================================
  // PARTE 2: COMO RESOLVER PROBLEMAS QUE POSSAM SURGIR
  // =========================================================================
  addSectionTitle('2', 'Como resolver problemas que possam surgir');

  addSubHeading('2.1 Nenhum horário aparece livre para o cliente');
  addBullet(
    'Dia desmarcado ou bloqueado',
    'Verifique se o dia da semana está ativo em "Dias de atendimento" (Configurações) e se a data não consta na lista de feriados/folgas bloqueados (Agenda).',
  );
  addBullet(
    'Duração e pausa de almoço',
    'Confirme se a duração do serviço cabe entre a abertura e o início da pausa (ou entre o fim da pausa e o fechamento).',
  );
  addBullet(
    'Antecedência mínima e limite de dias',
    `A regra atual exige ${config.minAdvanceHours}h de antecedência mínima e abre a agenda até ${config.maxAdvanceDays} dias à frente. Ajuste esses valores em Configurações se precisar liberar horários imediatos.`,
  );

  addSubHeading('2.2 Alterei cores, logo ou preços mas não apareceu em outro aparelho');
  addBullet(
    'Modo local vs nuvem',
    'Sem conectar a conta Google de administrador, as alterações ficam salvas apenas no navegador atual. Acesse Configurações -> "Conectar Google p/ nuvem" e depois clique em "Sincronizar com Firestore".',
  );
  addBullet(
    'Cache offline (PWA)',
    'Peça ao cliente para recarregar a página ou puxar a tela para baixo após mudanças grandes de visual.',
  );

  addSubHeading('2.3 Esqueci a senha de 4 dígitos ou perdi o acesso ao painel');
  addBullet(
    'Conta de demonstração',
    'Acesso inicial: Primeiro nome "Admin", Último nome "Demo", senha "1234".',
  );
  addBullet(
    'Criar nova conta admin',
    'Na janela de acesso, abra "Criar conta", escolha o perfil Administrador e defina um novo nome e senha de 4 dígitos.',
  );
  addBullet(
    'Recuperação via Google',
    'Se seu e-mail Google estiver configurado como administrador autorizado, use "Conectar conta Google" para retomar o controle na nuvem.',
  );

  addSubHeading('2.4 Imagem de logotipo, capa ou banner não carrega');
  addBullet(
    'Formato e link direto',
    'Use PNG com fundo transparente para logotipos e JPG/WebP horizontais para capas. Links externos devem começar com https:// e apontar diretamente para o arquivo da imagem.',
  );
  addBullet(
    'Sincronização entre aparelhos',
    'Arquivos enviados direto do computador/celular ficam salvos localmente no navegador. Para exibir exatamente a mesma foto em todos os dispositivos via nuvem, utilize uma URL HTTPS pública (ex.: Firebase Storage, Cloudinary ou pasta /public).',
  );

  addSubHeading('2.5 Erro de conexão offline ou sincronização com o Firestore');
  addBullet(
    'Regras de segurança e internet',
    'Confirme se o aparelho está com internet ativa e se o arquivo firestore.rules foi publicado no banco Firestore correto do aplicativo.',
  );
  addBullet(
    'Redes restritivas / proxy',
    'O app já utiliza conexão em modo long-polling para reduzir quedas em redes corporativas e celulares. Se persistir, teste em outra rede ou navegador atualizado.',
  );

  addSubHeading('2.6 Lembretes ou alertas não aparecem no celular');
  addBullet(
    'Permissão do navegador',
    'Na aba Lembretes, toque em "Ativar alertas no aparelho" e autorize as notificações quando o sistema perguntar.',
  );
  addBullet(
    'Alternativa universal (.ics)',
    'Mesmo sem notificações do navegador, o botão "Salvar no calendário" gera um arquivo .ics que cria o alarme nativo no iPhone, Android ou Google Agenda.',
  );

  addSubHeading('2.7 Botão de download do PDF ou CSV não inicia');
  addBullet(
    'Navegador embutido',
    'Links abertos dentro de aplicativos sociais (Instagram, WhatsApp, etc.) podem bloquear downloads. Toque no menu de três pontos e escolha "Abrir no navegador" (Chrome ou Safari).',
  );

  addSubHeading('2.8 Publicação, revenda e restauração de fábrica');
  addBullet(
    'Hospedagem via GitHub',
    'Envie o código para seu repositório GitHub e conecte em Vercel, Netlify ou Firebase Hosting usando comando de build "npm run build" e diretório de saída "dist".',
  );
  addBullet(
    'Troca de administrador na venda',
    'Para cada cópia exclusiva vendida, atualize o e-mail de administrador padrão em src/lib/utils.ts (ADMIN_EMAIL) e em firestore.rules, e publique novamente as regras.',
  );
  addBullet(
    'Restaurar exemplos',
    'Se algo ficar desconfigurado durante os testes, clique em "Restaurar exemplos" na aba Configurações (ou "Restaurar visual padrão" em Personalizar).',
  );

  // === QUADRO DE CONTATO DO ESTABELECIMENTO ===
  ensureSpace(26);
  y += 4;
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(pr, pg, pb);
  doc.roundedRect(margin, y, contentWidth, 21, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(pr, pg, pb);
  doc.text('Canais de contato cadastrados neste app', margin + 5, y + 6.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(30, 41, 59);
  const contactLine = `Tel: ${config.phone || '—'}  ·  E-mail: ${config.email || '—'}  ·  Instagram: ${config.instagram || '—'}`;
  const contactLines = doc.splitTextToSize(contactLine, contentWidth - 10);
  doc.text(contactLines[0], margin + 5, y + 12.6);
  const addrLine = `Endereço: ${config.address || '—'} — ${config.city || '—'}`;
  const addrLines = doc.splitTextToSize(addrLine, contentWidth - 10);
  doc.text(addrLines[0], margin + 5, y + 17.6);

  // === RODAPÉ EM TODAS AS PÁGINAS ===
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Manual do Administrador — ${fitText(appName, 45)}`, margin, pageHeight - 7);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    });
  }

  const safeSlug =
    appName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'aplicativo';

  doc.save(`manual-administrador-${safeSlug}.pdf`);
}

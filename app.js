/* ==========================================================
   SUPER 2027 — app de metas com ritual diário
   ----------------------------------------------------------
   Índice:
   1. Configuração (troque o ano aqui!)
   2. Utilidades (datas, textos, números)
   3. Armazenamento: localStorage (textos e números)
   4. Armazenamento: IndexedDB (imagens do mural)
   5. Cálculos (sequência, progresso, revisões)
   6. Peças visuais reutilizáveis (barra, anel, números)
   7. Telas: Hoje, Metas, Roda da vida, Mapa, Revisões, Mural
   8. Formulário de meta (janela/modal)
   9. Efeitos: confete, aviso rápido, imagem ampliada
   10. Dados de exemplo
   10b. Backup (exportar e importar)
   11. Ações (o que cada botão faz) e eventos
   12. Iniciar o app
   ========================================================== */


/* ---------- 1. Configuração ---------- */

// 👇 Troque o ano aqui para usar o app em outro ano
const ANO = 2027;

const NOME_APP = `Super ${ANO}`;
const CHAVE_ARMAZENAMENTO = `super${ANO}-dados`;
const NOME_BANCO_IMAGENS = `super${ANO}-mural`;
const LOJA_IMAGENS = 'imagens';

// As 8 áreas da vida, cada uma com emoji e cor
const AREAS = [
  { id: 'carreira',        nome: 'Carreira',        emoji: '💼', cor: '#8b5cf6' },
  { id: 'saude',           nome: 'Saúde',           emoji: '💪', cor: '#22c55e' },
  { id: 'financas',        nome: 'Finanças',        emoji: '💰', cor: '#f59e0b' },
  { id: 'relacionamentos', nome: 'Relacionamentos', emoji: '❤️', cor: '#ec4899' },
  { id: 'lazer',           nome: 'Lazer',           emoji: '🎉', cor: '#06b6d4' },
  { id: 'crescimento',     nome: 'Crescimento',     emoji: '🌱', cor: '#84cc16' },
  { id: 'espiritualidade', nome: 'Espiritualidade', emoji: '✨', cor: '#a78bfa' },
  { id: 'casa',            nome: 'Casa',            emoji: '🏡', cor: '#fb923c' },
];

const HUMORES = [
  { valor: 1, emoji: '😞', nome: 'Difícil' },
  { valor: 2, emoji: '😕', nome: 'Meh' },
  { valor: 3, emoji: '😐', nome: 'Ok' },
  { valor: 4, emoji: '🙂', nome: 'Bem' },
  { valor: 5, emoji: '🤩', nome: 'Incrível' },
];

const TIPOS_REVISAO = {
  semanal:    { nome: 'Semanal',    emoji: '🗓️' },
  mensal:     { nome: 'Mensal',     emoji: '🌙' },
  trimestral: { nome: 'Trimestral', emoji: '🧭' },
};

const TRIMESTRES = {
  T1: 'Jan – Mar',
  T2: 'Abr – Jun',
  T3: 'Jul – Set',
  T4: 'Out – Dez',
};

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const LETRAS_DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

// Ícones de traço fino usados nos botões
const ICONES = {
  estrela: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  editar:  '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  lixeira: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  fechar:  '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};


/* ---------- 2. Utilidades ---------- */

const $ = (seletor) => document.querySelector(seletor);

// Protege contra HTML digitado pelo usuário (sempre use ao mostrar textos dele)
function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Datas: usamos a "chave" AAAA-MM-DD (no horário local) para identificar cada dia
function chaveData(data = new Date()) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function dataDaChave(chave) {
  const [ano, mes, dia] = chave.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

function inicioDoDia(data) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate());
}

function somarDias(data, quantidade) {
  const resultado = new Date(data);
  resultado.setDate(resultado.getDate() + quantidade);
  return resultado;
}

function diasEntre(dataInicial, dataFinal) {
  const umDia = 24 * 60 * 60 * 1000;
  return Math.round((inicioDoDia(dataFinal) - inicioDoDia(dataInicial)) / umDia);
}

function formatarData(chave) {
  return dataDaChave(chave).toLocaleDateString('pt-BR');
}

function formatarDataLonga(chave) {
  return dataDaChave(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function textoHaQuantosDias(chave) {
  const dias = diasEntre(dataDaChave(chave), new Date());
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  return `há ${dias} dias`;
}

function formatarNumero(valor) {
  return Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

// Mostra o valor com a unidade da meta (ex.: "R$ 8.500" ou "12 livros")
function formatarValorMeta(valor, unidade) {
  if (unidade === 'R$') {
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  }
  return unidade ? `${formatarNumero(valor)} ${esc(unidade)}` : formatarNumero(valor);
}

function media(lista) {
  if (!lista.length) return 0;
  return lista.reduce((soma, valor) => soma + valor, 0) / lista.length;
}

function obterArea(idArea) {
  return AREAS.find((area) => area.id === idArea) || AREAS[0];
}


/* ---------- 3. Armazenamento: localStorage ---------- */

function estadoInicial() {
  return {
    metas: [],     // lista de metas
    dias: {},      // check-ins diários, por data: { '2027-01-01': {...} }
    rodas: [],     // histórico de avaliações da roda da vida
    revisoes: [],  // revisões semanais, mensais e trimestrais
    frases: [],    // frases do mural (as imagens ficam no IndexedDB)
  };
}

function carregarEstado() {
  try {
    const textoSalvo = localStorage.getItem(CHAVE_ARMAZENAMENTO);
    if (!textoSalvo) return estadoInicial();
    return { ...estadoInicial(), ...JSON.parse(textoSalvo) };
  } catch (erro) {
    console.error('Não foi possível ler os dados salvos:', erro);
    return estadoInicial();
  }
}

function salvarEstado() {
  localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estado));
}

// "estado" guarda todos os dados do app enquanto ele está aberto
let estado = carregarEstado();

function diaVazio() {
  return {
    intencao: '',
    prioridades: [
      { texto: '', feito: false },
      { texto: '', feito: false },
      { texto: '', feito: false },
    ],
    humor: null,
    gratidao: '',
    vitoria: '',
  };
}

// Lê um dia sem criar nada
function lerDia(chave) {
  return estado.dias[chave] || diaVazio();
}

// Altera um dia e salva
function editarDia(chave, funcaoDeAlteracao) {
  const dia = estado.dias[chave] || diaVazio();
  funcaoDeAlteracao(dia);
  estado.dias[chave] = dia;
  salvarEstado();
}

function appEstaVazio() {
  return !estado.metas.length && !Object.keys(estado.dias).length && !estado.rodas.length && !estado.revisoes.length;
}


/* ---------- 4. Armazenamento: IndexedDB (imagens) ---------- */

function abrirBancoImagens() {
  return new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(NOME_BANCO_IMAGENS, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA_IMAGENS, { keyPath: 'id' });
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
  });
}

// Função genérica: abre uma transação, executa a operação e devolve o resultado
async function usarLojaImagens(modo, operacao) {
  const banco = await abrirBancoImagens();
  return new Promise((resolver, rejeitar) => {
    const transacao = banco.transaction(LOJA_IMAGENS, modo);
    const pedido = operacao(transacao.objectStore(LOJA_IMAGENS));
    transacao.oncomplete = () => resolver(pedido ? pedido.result : undefined);
    transacao.onerror = () => rejeitar(transacao.error);
  });
}

const salvarImagem = (imagem) => usarLojaImagens('readwrite', (loja) => loja.put(imagem));
const listarImagens = () => usarLojaImagens('readonly', (loja) => loja.getAll());
const apagarImagem = (id) => usarLojaImagens('readwrite', (loja) => loja.delete(id));
const limparImagens = () => usarLojaImagens('readwrite', (loja) => loja.clear());

// Diminui fotos muito grandes antes de salvar (economiza espaço)
function reduzirImagem(arquivo, ladoMaximo = 1600) {
  return new Promise((resolver) => {
    const imagem = new Image();
    const endereco = URL.createObjectURL(arquivo);
    imagem.onload = () => {
      URL.revokeObjectURL(endereco);
      const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
      if (escala === 1) return resolver(arquivo);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(imagem.width * escala);
      canvas.height = Math.round(imagem.height * escala);
      canvas.getContext('2d').drawImage(imagem, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => resolver(blob || arquivo), 'image/jpeg', 0.9);
    };
    imagem.onerror = () => resolver(arquivo);
    imagem.src = endereco;
  });
}


/* ---------- 5. Cálculos ---------- */

// Quanto do dia foi preenchido (0 a 4): intenção, prioridades, humor e fechamento
function nivelDoDia(dia) {
  if (!dia) return 0;
  let nivel = 0;
  if (dia.intencao && dia.intencao.trim()) nivel++;
  if (dia.prioridades && dia.prioridades.some((p) => p.texto.trim())) nivel++;
  if (dia.humor) nivel++;
  if ((dia.gratidao && dia.gratidao.trim()) || (dia.vitoria && dia.vitoria.trim())) nivel++;
  return nivel;
}

function fezCheckin(chave) {
  return nivelDoDia(estado.dias[chave]) > 0;
}

// Sequência atual de dias seguidos e o recorde
function calcularSequencia() {
  const hojeFeito = fezCheckin(chaveData());

  // Se hoje ainda não teve check-in, a sequência continua valendo a partir de ontem
  let atual = 0;
  let data = hojeFeito ? new Date() : somarDias(new Date(), -1);
  while (fezCheckin(chaveData(data))) {
    atual++;
    data = somarDias(data, -1);
  }

  const chavesComCheckin = Object.keys(estado.dias).filter(fezCheckin).sort();
  let recorde = 0;
  let corrida = 0;
  let dataAnterior = null;
  for (const chave of chavesComCheckin) {
    const dataAtual = dataDaChave(chave);
    corrida = dataAnterior && diasEntre(dataAnterior, dataAtual) === 1 ? corrida + 1 : 1;
    recorde = Math.max(recorde, corrida);
    dataAnterior = dataAtual;
  }

  return { atual, recorde: Math.max(recorde, atual), hojeFeito };
}

// Em que ponto do ano estamos
function progressoDoAno() {
  const hoje = inicioDoDia(new Date());
  const inicio = new Date(ANO, 0, 1);
  const fim = new Date(ANO, 11, 31);
  const total = diasEntre(inicio, fim) + 1; // 365 ou 366

  if (hoje < inicio) {
    return { fase: 'antes', faltam: diasEntre(hoje, inicio), total, percentual: 0 };
  }
  if (hoje > fim) {
    return { fase: 'depois', diaAtual: total, total, percentual: 100 };
  }
  const diaAtual = diasEntre(inicio, hoje) + 1;
  return { fase: 'durante', diaAtual, total, percentual: (diaAtual / total) * 100 };
}

function progressoDaMeta(meta) {
  if (meta.tipo === 'marcos') {
    if (!meta.marcos.length) return 0;
    return (meta.marcos.filter((marco) => marco.feito).length / meta.marcos.length) * 100;
  }
  if (!meta.valorAlvo) return 0;
  return Math.max(0, Math.min(100, (meta.valorAtual / meta.valorAlvo) * 100));
}

function metaConcluida(meta) {
  return progressoDaMeta(meta) >= 100;
}

function trimestreAtual() {
  const hoje = new Date();
  if (hoje.getFullYear() !== ANO) return 'T1';
  return 'T' + (Math.floor(hoje.getMonth() / 3) + 1);
}

// Retorna um aviso se a revisão semanal estiver atrasada (mais de 7 dias)
function verificarRevisaoSemanal() {
  const semanais = estado.revisoes.filter((revisao) => revisao.tipo === 'semanal');
  if (!semanais.length) {
    if (!estado.metas.length) return null;
    return 'Você ainda não fez nenhuma revisão semanal. Que tal começar hoje? Leva só 5 minutos.';
  }
  const ultima = semanais.map((revisao) => revisao.data).sort().at(-1);
  const dias = diasEntre(dataDaChave(ultima), new Date());
  if (dias > 7) return `Sua última revisão semanal foi há ${dias} dias. Reserve 5 minutos para olhar a sua semana.`;
  return null;
}


/* ---------- 6. Peças visuais reutilizáveis ---------- */

// Quando entramos numa tela, barras e números começam do zero e "enchem" com animação.
// Quando a mesma tela é redesenhada (ex.: clicar em +1), eles aparecem direto no valor.
let animarEntrada = true;

function barra(percentual, classeExtra = '') {
  const valor = Math.round(percentual * 10) / 10;
  return `<div class="barra ${classeExtra}"><span data-progresso="${valor}" style="width:${animarEntrada ? 0 : valor}%"></span></div>`;
}

function numeroAnimado(valor, sufixo = '') {
  const inicial = animarEntrada ? 0 : formatarNumero(valor);
  return `<span data-contar="${valor}" data-sufixo="${sufixo}">${inicial}${sufixo}</span>`;
}

// Dispara as animações de preenchimento depois que o HTML aparece na tela
function iniciarAnimacoes(raiz) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    raiz.querySelectorAll('[data-progresso]').forEach((el) => { el.style.width = el.dataset.progresso + '%'; });
    raiz.querySelectorAll('[data-altura]').forEach((el) => { el.style.height = el.dataset.altura + '%'; });
    raiz.querySelectorAll('[data-deslocamento]').forEach((el) => { el.style.strokeDashoffset = el.dataset.deslocamento; });
    raiz.querySelectorAll('[data-contar]').forEach(contarAte);
  }));
}

function contarAte(elemento) {
  const valorFinal = Number(elemento.dataset.contar);
  const sufixo = elemento.dataset.sufixo || '';
  const duracao = 1100;
  const inicio = performance.now();
  function passo(agora) {
    const t = Math.min(1, (agora - inicio) / duracao);
    const suavizado = 1 - Math.pow(1 - t, 3);
    elemento.textContent = formatarNumero(Math.round(valorFinal * suavizado)) + sufixo;
    if (t < 1) requestAnimationFrame(passo);
  }
  requestAnimationFrame(passo);
}

function mensagemVazia(emoji, titulo, texto, botoes = '') {
  return `
    <div class="vazio">
      <span class="emoji-vazio">${emoji}</span>
      <h3>${titulo}</h3>
      <p>${texto}</p>
      ${botoes ? `<div class="acoes-vazio">${botoes}</div>` : ''}
    </div>`;
}

function cabecalhoTela(sobretitulo, titulo, subtitulo, acoes = '') {
  return `
    <header class="cabecalho-tela">
      <div>
        <p class="sobretitulo">${sobretitulo}</p>
        <h1>${titulo}</h1>
        ${subtitulo ? `<p class="subtitulo">${subtitulo}</p>` : ''}
      </div>
      ${acoes ? `<div class="acoes-cabecalho">${acoes}</div>` : ''}
    </header>`;
}


/* ---------- 7. Telas ---------- */

/* ===== 7.1 HOJE ===== */

function saudacao() {
  const hora = new Date().getHours();
  if (hora < 5) return { texto: 'Boa noite', emoji: '🌙' };
  if (hora < 12) return { texto: 'Bom dia', emoji: '☀️' };
  if (hora < 18) return { texto: 'Boa tarde', emoji: '🌤️' };
  return { texto: 'Boa noite', emoji: '🌙' };
}

function fraseDoCabecalho(ano) {
  if (ano.fase === 'antes') return `Faltam ${ano.faltam} ${ano.faltam === 1 ? 'dia' : 'dias'} para ${ANO}. Hora de preparar o seu super ano.`;
  if (ano.fase === 'depois') return `${ANO} terminou. Que ano! Hora de olhar para trás e celebrar.`;
  return `Dia ${ano.diaAtual} de ${ano.total}. Um dia de cada vez, todos os dias.`;
}

function renderizarHoje(conteudo) {
  const chaveHoje = chaveData();
  const dia = lerDia(chaveHoje);
  const ano = progressoDoAno();
  const avisoRevisao = verificarRevisaoSemanal();
  const avisoBackup = verificarBackup();
  const { texto: textoSaudacao, emoji } = saudacao();
  const dataPorExtenso = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const prioridadesFeitas = dia.prioridades.filter((p) => p.feito && p.texto.trim()).length;

  const botaoExemplo = appEstaVazio()
    ? '<button class="botao botao-principal" data-acao="carregar-exemplo">✨ Ver com dados de exemplo</button>'
    : '';

  conteudo.innerHTML = `
    ${cabecalhoTela(esc(capitalizar(dataPorExtenso)), `${textoSaudacao} ${emoji}`, fraseDoCabecalho(ano), botaoExemplo)}

    ${avisoRevisao ? `
      <div class="aviso-revisao vidro">
        <span class="emoji-aviso">⏰</span>
        <p>${avisoRevisao}</p>
        <a href="#revisoes" class="botao botao-secundario botao-pequeno">Fazer revisão</a>
      </div>` : ''}

    ${avisoBackup ? `
      <div class="aviso-revisao aviso-backup vidro">
        <span class="emoji-aviso">💾</span>
        <p>${avisoBackup}</p>
        <button class="botao botao-secundario botao-pequeno" data-acao="exportar-backup">Fazer backup</button>
      </div>` : ''}

    <section class="grade">
      <article class="cartao col-4 linhas-2 cartao-anel">${htmlAnelDoAno(ano)}</article>

      <article class="cartao col-8">
        <div class="rotulo-cartao">Intenção do dia</div>
        <h2>Como eu quero viver hoje?</h2>
        <p class="texto-suave" style="margin-bottom:14px">Uma frase curta que guia as suas escolhas de hoje.</p>
        <input class="campo campo-intencao" data-campo="intencao" maxlength="140"
          value="${esc(dia.intencao)}" placeholder="Ex.: Estar presente e terminar o que comecei">
      </article>

      <article class="cartao col-5">
        <div class="cabecalho-cartao" style="margin-bottom:4px">
          <div>
            <div class="rotulo-cartao">Foco do dia</div>
            <h2>3 prioridades</h2>
          </div>
          <span class="etiqueta" id="contador-prioridades">${prioridadesFeitas}/3 feitas</span>
        </div>
        ${dia.prioridades.map((prioridade, indice) => `
          <div class="prioridade ${prioridade.feito ? 'marcado' : ''}">
            <span class="numero-prioridade">${indice + 1}</span>
            <input class="campo-limpo" data-campo="prioridade" data-indice="${indice}" maxlength="90"
              value="${esc(prioridade.texto)}" placeholder="${['O mais importante de hoje', 'Depois disso…', 'Se der tempo…'][indice]}">
            <button class="marcador" data-acao="alternar-prioridade" data-indice="${indice}" aria-label="Marcar prioridade ${indice + 1} como feita"></button>
          </div>`).join('')}
      </article>

      <article class="cartao col-3 cartao-sequencia" id="cartao-sequencia">${htmlSequencia()}</article>

      <article class="cartao col-6">
        <div class="rotulo-cartao">Humor</div>
        <h2>Como você está hoje?</h2>
        <div class="seletor-humor">
          ${HUMORES.map((humor) => `
            <button class="botao-humor ${dia.humor === humor.valor ? 'selecionado' : ''}"
              data-acao="escolher-humor" data-valor="${humor.valor}" title="${humor.nome}" aria-label="${humor.nome}">${humor.emoji}</button>`).join('')}
        </div>
        ${htmlGraficoHumor()}
      </article>

      <article class="cartao col-6 fechando">
        <div class="rotulo-cartao">Fechando o dia</div>
        <h2>Antes de dormir 🌙</h2>
        <label class="rotulo-campo" for="campo-gratidao">Sou grato por…</label>
        <textarea id="campo-gratidao" class="campo" data-campo="gratidao" rows="2" placeholder="Algo pequeno também vale">${esc(dia.gratidao)}</textarea>
        <label class="rotulo-campo" for="campo-vitoria">Minha vitória de hoje</label>
        <textarea id="campo-vitoria" class="campo" data-campo="vitoria" rows="2" placeholder="O que deu certo hoje?">${esc(dia.vitoria)}</textarea>
      </article>

      <article class="cartao col-12">
        <div class="cabecalho-cartao">
          <div>
            <div class="rotulo-cartao">Metas em destaque</div>
            <h2>O que move o seu ano ⭐</h2>
          </div>
          <a href="#metas" class="botao botao-secundario botao-pequeno">Ver todas as metas</a>
        </div>
        ${htmlMetasEmDestaque()}
      </article>
    </section>

    <div class="so-celular acoes-vazio" style="justify-content:center;gap:10px;margin-top:22px;flex-wrap:wrap">
      <button class="botao botao-secundario botao-pequeno" data-acao="exportar-backup">💾 Exportar backup</button>
      <button class="botao botao-secundario botao-pequeno" data-acao="importar-backup">📂 Importar backup</button>
      <button class="botao botao-secundario botao-pequeno" data-acao="carregar-exemplo">✨ Dados de exemplo</button>
      <button class="botao botao-secundario botao-pequeno" data-acao="apagar-tudo">Apagar tudo</button>
    </div>`;
}

function htmlAnelDoAno(ano) {
  const raio = 88;
  const circunferencia = 2 * Math.PI * raio;

  let percentualDoAnel = ano.percentual;
  let centro;
  let rodape;

  if (ano.fase === 'antes') {
    // Antes do ano começar, o anel mostra quanto do ano atual já passou (contagem regressiva)
    const hoje = new Date();
    const inicioAnoAtual = new Date(hoje.getFullYear(), 0, 1);
    const totalAnoAtual = diasEntre(inicioAnoAtual, new Date(hoje.getFullYear(), 11, 31)) + 1;
    percentualDoAnel = ((diasEntre(inicioAnoAtual, hoje) + 1) / totalAnoAtual) * 100;
    centro = `
      <span class="anel-rotulo">faltam</span>
      <strong class="numero-gigante texto-gradiente">${numeroAnimado(ano.faltam)}</strong>
      <span class="anel-rotulo">${ano.faltam === 1 ? 'dia' : 'dias'} para ${ANO}</span>`;
    rodape = 'Use estes dias para planejar: crie suas metas e faça sua primeira roda da vida.';
  } else if (ano.fase === 'durante') {
    centro = `
      <span class="anel-rotulo">dia</span>
      <strong class="numero-gigante texto-gradiente">${numeroAnimado(ano.diaAtual)}</strong>
      <span class="anel-rotulo">de ${ano.total} · ${ano.percentual.toFixed(1).replace('.', ',')}%</span>`;
    const restam = ano.total - ano.diaAtual;
    rodape = `Restam ${restam} ${restam === 1 ? 'dia' : 'dias'}. Faça o de hoje valer.`;
  } else {
    centro = `
      <strong class="numero-gigante texto-gradiente">100%</strong>
      <span class="anel-rotulo">${ANO} completo!</span>`;
    rodape = 'Faça uma revisão do ano e comece a planejar o próximo.';
  }

  const deslocamentoFinal = circunferencia * (1 - percentualDoAnel / 100);

  return `
    <div class="rotulo-cartao">${ano.fase === 'antes' ? 'Contagem regressiva' : 'Progresso do ano'}</div>
    <div class="anel-envoltorio">
      <svg class="anel-svg" viewBox="0 0 220 220" role="img" aria-label="Progresso do ano">
        <defs>
          <linearGradient id="grad-anel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#8b5cf6"/>
            <stop offset="0.55" stop-color="#ec4899"/>
            <stop offset="1" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>
        <circle class="anel-fundo" cx="110" cy="110" r="${raio}"/>
        <circle class="anel-progresso" cx="110" cy="110" r="${raio}" stroke="url(#grad-anel)"
          stroke-dasharray="${circunferencia}"
          stroke-dashoffset="${animarEntrada ? circunferencia : deslocamentoFinal}"
          data-deslocamento="${deslocamentoFinal}"
          transform="rotate(-90 110 110)"/>
      </svg>
      <div class="anel-centro">${centro}</div>
    </div>
    <p class="anel-rodape">${rodape}</p>`;
}

function htmlSequencia() {
  const sequencia = calcularSequencia();
  return `
    <div class="rotulo-cartao">Sequência</div>
    <div class="sequencia-numero">
      <span class="fogo">🔥</span>
      <span class="numero-grande texto-gradiente">${numeroAnimado(sequencia.atual)}</span>
    </div>
    <p class="texto-suave">${sequencia.atual === 1 ? 'dia seguido' : 'dias seguidos'} de check-in</p>
    <div class="status-checkin ${sequencia.hojeFeito ? 'feito' : ''}">
      ${sequencia.hojeFeito ? '✓ Check-in de hoje feito!' : 'Preencha algo hoje para manter a chama acesa.'}
    </div>
    <div class="recorde"><span>🏆 Recorde</span><strong>${sequencia.recorde} ${sequencia.recorde === 1 ? 'dia' : 'dias'}</strong></div>`;
}

function atualizarSequenciaNaTela() {
  const cartao = $('#cartao-sequencia');
  if (cartao) cartao.innerHTML = htmlSequencia();
}

function htmlGraficoHumor() {
  const ultimosDias = [];
  for (let i = 6; i >= 0; i--) {
    const data = somarDias(new Date(), -i);
    const humor = estado.dias[chaveData(data)]?.humor || null;
    ultimosDias.push({ data, humor, ehHoje: i === 0 });
  }
  const comHumor = ultimosDias.filter((d) => d.humor);
  const mediaHumor = media(comHumor.map((d) => d.humor));

  const colunas = ultimosDias.map(({ data, humor, ehHoje }) => {
    const altura = humor ? humor * 20 : 8;
    const titulo = `${data.toLocaleDateString('pt-BR')}: ${humor ? HUMORES[humor - 1].nome : 'sem registro'}`;
    return `
      <div class="coluna-humor ${ehHoje ? 'hoje' : ''}" title="${titulo}">
        <div class="trilho"><span class="${humor ? '' : 'sem-humor'}" data-altura="${altura}" style="height:${animarEntrada ? 0 : altura}%"></span></div>
        <span class="emoji-dia">${humor ? HUMORES[humor - 1].emoji : ''}</span>
        <span class="dia-semana">${ehHoje ? 'Hoje' : LETRAS_DIAS_SEMANA[data.getDay()]}</span>
      </div>`;
  }).join('');

  return `
    <div class="cabecalho-cartao" style="margin-bottom:10px">
      <span class="texto-fraco">Últimos 7 dias</span>
      <span class="texto-fraco">${comHumor.length ? `Média: ${HUMORES[Math.round(mediaHumor) - 1].emoji} ${mediaHumor.toFixed(1).replace('.', ',')}` : 'Sem registros ainda'}</span>
    </div>
    <div class="grafico-humor">${colunas}</div>`;
}

function htmlMetasEmDestaque() {
  const destaques = estado.metas.filter((meta) => meta.estrela);
  if (!destaques.length) {
    return mensagemVazia('⭐', 'Nenhuma meta em destaque',
      'Marque a estrela nas metas mais importantes para elas aparecerem aqui todos os dias.',
      `<a href="#metas" class="botao botao-principal botao-pequeno">Ir para Metas</a>`);
  }
  return `<div class="lista-destaques">${destaques.map(htmlMiniMeta).join('')}</div>`;
}

function htmlMiniMeta(meta) {
  const area = obterArea(meta.area);
  const progresso = progressoDaMeta(meta);
  let botaoRapido;

  if (progresso >= 100) {
    botaoRapido = '<span class="selo-concluida">🎉 Concluída!</span>';
  } else if (meta.tipo === 'numero') {
    botaoRapido = `<button class="botao botao-secundario botao-pequeno botao-rapido" data-acao="aumentar-numero" data-id="${meta.id}">
      +${formatarValorMeta(meta.passo || 1, meta.unidade)}</button>
      <span class="texto-fraco">${formatarValorMeta(meta.valorAtual, meta.unidade)} de ${formatarValorMeta(meta.valorAlvo, meta.unidade)}</span>`;
  } else {
    const proximo = meta.marcos.find((marco) => !marco.feito);
    botaoRapido = proximo
      ? `<button class="botao botao-secundario botao-pequeno botao-rapido" data-acao="proximo-marco" data-id="${meta.id}" title="${esc(proximo.texto)}">
          ✓ ${esc(proximo.texto)}</button>`
      : '';
  }

  return `
    <div class="mini-meta" style="--cor-area:${area.cor}">
      <div class="mini-meta-topo">
        <span class="emoji-area">${area.emoji}</span>
        <strong>${esc(meta.titulo)}</strong>
      </div>
      <div class="linha-progresso">${barra(progresso, 'barra-fina')}<strong class="texto-gradiente">${Math.round(progresso)}%</strong></div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">${botaoRapido}</div>
    </div>`;
}


/* ===== 7.2 METAS ===== */

let filtroArea = 'todas';

function renderizarMetas(conteudo) {
  const metas = estado.metas;
  const metasFiltradas = filtroArea === 'todas' ? metas : metas.filter((meta) => meta.area === filtroArea);
  const progressoGeral = media(metas.map(progressoDaMeta));
  const concluidas = metas.filter(metaConcluida).length;
  const botaoNova = '<button class="botao botao-principal" data-acao="nova-meta">+ Nova meta</button>';

  if (!metas.length) {
    conteudo.innerHTML = `
      ${cabecalhoTela(`Seu ano em ${AREAS.length} áreas`, 'Metas', 'Defina o que você quer conquistar e por que isso importa.', botaoNova)}
      <div class="cartao">${mensagemVazia('🎯', 'Você ainda não tem metas',
        `Comece com 1 ou 2 metas que fariam de ${ANO} um ano incrível. Menos é mais!`,
        `${botaoNova}<button class="botao botao-secundario" data-acao="carregar-exemplo">✨ Ver exemplo</button>`)}</div>`;
    return;
  }

  // Resumo por área (só as áreas que têm metas)
  const resumoAreas = AREAS
    .map((area) => ({ area, metasDaArea: metas.filter((meta) => meta.area === area.id) }))
    .filter((item) => item.metasDaArea.length)
    .map(({ area, metasDaArea }) => {
      const valor = media(metasDaArea.map(progressoDaMeta));
      return `
        <div class="linha-area">
          <span class="nome">${area.emoji} ${area.nome}</span>
          ${barra(valor, 'barra-fina')}
          <span class="valor">${Math.round(valor)}%</span>
        </div>`;
    }).join('');

  const chipsFiltro = [
    `<button class="chip ${filtroArea === 'todas' ? 'ativo' : ''}" data-acao="filtrar-area" data-area="todas">Todas <span class="contagem">${metas.length}</span></button>`,
    ...AREAS.map((area) => {
      const quantidade = metas.filter((meta) => meta.area === area.id).length;
      return `<button class="chip ${filtroArea === area.id ? 'ativo' : ''}" data-acao="filtrar-area" data-area="${area.id}">
        ${area.emoji} ${area.nome} <span class="contagem">${quantidade}</span></button>`;
    }),
  ].join('');

  conteudo.innerHTML = `
    ${cabecalhoTela(`Seu ano em ${AREAS.length} áreas`, 'Metas', 'Marque a ⭐ nas metas que você quer ver todos os dias na tela Hoje.', botaoNova)}

    <section class="grade">
      <article class="cartao col-4">
        <div class="rotulo-cartao">Progresso geral</div>
        <span class="numero-gigante texto-gradiente">${numeroAnimado(Math.round(progressoGeral), '%')}</span>
        <div class="linha-progresso">${barra(progressoGeral)}</div>
      </article>
      <article class="cartao col-3">
        <div class="rotulo-cartao">Concluídas</div>
        <span class="numero-gigante">${numeroAnimado(concluidas)}<span class="texto-fraco" style="font-size:22px">&nbsp;de ${metas.length}</span></span>
        <p class="texto-suave" style="margin-top:12px">${metas.filter((m) => m.estrela).length} em destaque ⭐</p>
      </article>
      <article class="cartao col-5">
        <div class="rotulo-cartao">Por área</div>
        <div class="lista-areas-resumo">${resumoAreas}</div>
      </article>
    </section>

    <div class="filtros">${chipsFiltro}</div>

    <section class="grade">
      ${metasFiltradas.length
        ? metasFiltradas.map(htmlCartaoMeta).join('')
        : `<div class="cartao col-12">${mensagemVazia(obterArea(filtroArea).emoji, 'Nenhuma meta nesta área',
            'Que tal criar uma? Uma meta pequena já faz diferença.',
            `<button class="botao botao-principal botao-pequeno" data-acao="criar-meta-area" data-area="${filtroArea}">+ Criar meta em ${obterArea(filtroArea).nome}</button>`)}</div>`}
    </section>`;
}

function htmlCartaoMeta(meta) {
  const area = obterArea(meta.area);
  const progresso = progressoDaMeta(meta);
  const concluida = progresso >= 100;

  return `
    <article class="cartao cartao-meta col-6 ${concluida ? 'concluida' : ''}" style="--cor-area:${area.cor}">
      <div class="meta-topo">
        <span class="etiqueta etiqueta-area">${area.emoji} ${area.nome}</span>
        <span class="etiqueta" title="${TRIMESTRES[meta.trimestre]}">${meta.trimestre}</span>
        ${concluida ? '<span class="selo-concluida">🎉 Concluída</span>' : ''}
        <div class="meta-acoes">
          <button class="botao-icone ${meta.estrela ? 'estrela-ativa' : ''}" data-acao="alternar-estrela" data-id="${meta.id}"
            title="${meta.estrela ? 'Tirar do destaque' : 'Mostrar na tela Hoje'}">${ICONES.estrela}</button>
          <button class="botao-icone" data-acao="editar-meta" data-id="${meta.id}" title="Editar">${ICONES.editar}</button>
          <button class="botao-icone" data-acao="apagar-meta" data-id="${meta.id}" title="Apagar">${ICONES.lixeira}</button>
        </div>
      </div>
      <h3>${esc(meta.titulo)}</h3>
      ${meta.porque ? `<p class="porque">“${esc(meta.porque)}”</p>` : ''}
      <div class="linha-progresso">${barra(progresso)}<strong class="texto-gradiente">${Math.round(progresso)}%</strong></div>
      ${meta.tipo === 'marcos' ? htmlMarcos(meta) : htmlControleNumero(meta)}
    </article>`;
}

function htmlMarcos(meta) {
  return `
    <div class="lista-marcos">
      ${meta.marcos.map((marco) => `
        <button class="marco ${marco.feito ? 'marcado' : ''}" data-acao="alternar-marco" data-id="${meta.id}" data-marco="${marco.id}">
          <span class="marcador"></span>
          <span class="texto-marco">${esc(marco.texto)}</span>
        </button>`).join('')}
    </div>`;
}

function htmlControleNumero(meta) {
  return `
    <div class="controle-numero">
      <div class="valores-numero">
        <strong>${formatarValorMeta(meta.valorAtual, meta.unidade)}</strong>
        <span> de ${formatarValorMeta(meta.valorAlvo, meta.unidade)}</span>
      </div>
      <div class="botoes-numero">
        <button class="botao-redondo" data-acao="diminuir-numero" data-id="${meta.id}" aria-label="Diminuir">−</button>
        <input type="number" class="campo campo-numero" data-campo="valor-meta" data-id="${meta.id}"
          value="${meta.valorAtual}" step="any" aria-label="Valor atual">
        <button class="botao-redondo principal" data-acao="aumentar-numero" data-id="${meta.id}" aria-label="Aumentar">+</button>
      </div>
    </div>`;
}

// Altera uma meta e solta confete se ela acabou de chegar a 100%
function alterarMeta(idMeta, funcaoDeAlteracao) {
  const meta = estado.metas.find((m) => m.id === idMeta);
  if (!meta) return;
  const progressoAntes = progressoDaMeta(meta);
  funcaoDeAlteracao(meta);
  verificarConclusao(meta, progressoAntes);
  salvarEstado();
  renderizarTela();
}

function verificarConclusao(meta, progressoAntes) {
  const progressoDepois = progressoDaMeta(meta);
  if (progressoDepois >= 100 && progressoAntes < 100) {
    meta.concluidaEm = chaveData();
    soltarConfete();
    mostrarAviso(`🎉 Meta concluída: ${meta.titulo}`);
  } else if (progressoDepois < 100) {
    meta.concluidaEm = null;
  }
}


/* ===== 7.3 RODA DA VIDA ===== */

// Notas que estão sendo ajustadas nos controles deslizantes (ainda não salvas)
let rascunhoRoda = null;

function notasIniciaisRoda() {
  const ultima = estado.rodas.at(-1);
  return ultima ? { ...ultima.notas } : Object.fromEntries(AREAS.map((area) => [area.id, 5]));
}

// Com qual avaliação comparar (linha tracejada)
function avaliacaoParaComparar() {
  const ultima = estado.rodas.at(-1);
  if (!ultima) return null;
  const foiEditado = AREAS.some((area) => rascunhoRoda[area.id] !== ultima.notas[area.id]);
  return foiEditado ? ultima : (estado.rodas.at(-2) || null);
}

function renderizarRoda(conteudo) {
  if (!rascunhoRoda) rascunhoRoda = notasIniciaisRoda();
  const historico = [...estado.rodas].reverse();

  conteudo.innerHTML = `
    ${cabecalhoTela('Equilíbrio', 'Roda da vida', 'Dê uma nota de 0 a 10 para cada área. Repita todo mês para ver a sua evolução.')}

    <section class="grade">
      <article class="cartao col-7" id="cartao-radar">${htmlRadar()}</article>

      <article class="cartao col-5">
        <div class="rotulo-cartao">Sua avaliação</div>
        <h2>Como está cada área hoje?</h2>
        <div class="lista-deslizantes">
          ${AREAS.map((area) => `
            <div class="linha-deslizante">
              <div class="topo"><span>${area.emoji} ${area.nome}</span><strong id="nota-${area.id}">${rascunhoRoda[area.id]}</strong></div>
              <input type="range" class="deslizante" min="0" max="10" step="1" data-campo="nota-roda" data-area="${area.id}"
                value="${rascunhoRoda[area.id]}" style="--preenchimento:${rascunhoRoda[area.id] * 10}%" aria-label="Nota para ${area.nome}">
            </div>`).join('')}
        </div>
        <button class="botao botao-principal botao-largo" data-acao="salvar-roda">Salvar avaliação</button>
      </article>

      <article class="cartao col-4" id="cartao-media-roda">${htmlMediaRoda()}</article>
      <article class="cartao col-8" id="cartao-menores-notas">${htmlMenoresNotas()}</article>

      <article class="cartao col-12">
        <div class="rotulo-cartao">Histórico</div>
        <h2>Suas avaliações</h2>
        ${historico.length ? `
          <div class="historico-roda">
            ${historico.map((avaliacao) => `
              <div class="item-historico">
                <span class="data">${formatarData(avaliacao.data)}</span>
                <div class="mini-barras">
                  ${AREAS.map((area) => `<span style="height:${Math.max(6, avaliacao.notas[area.id] * 10)}%;background:${area.cor}" title="${area.nome}: ${avaliacao.notas[area.id]}"></span>`).join('')}
                </div>
                <strong class="texto-gradiente" style="font-size:20px">${media(Object.values(avaliacao.notas)).toFixed(1).replace('.', ',')}</strong>
                <button class="botao-icone" data-acao="apagar-roda" data-id="${avaliacao.id}" title="Apagar avaliação">${ICONES.lixeira}</button>
              </div>`).join('')}
          </div>`
          : mensagemVazia('🧭', 'Nenhuma avaliação salva', 'Ajuste as notas acima e clique em “Salvar avaliação” para guardar a primeira.')}
      </article>
    </section>`;
}

function htmlRadar() {
  const centro = 200;
  const raio = 140;
  const quantidade = AREAS.length;
  const comparacao = avaliacaoParaComparar();

  // Converte (índice da área, nota) em coordenadas x,y no círculo
  const ponto = (indice, nota) => {
    const angulo = -Math.PI / 2 + (indice * 2 * Math.PI) / quantidade;
    const distancia = (raio * nota) / 10;
    return [centro + distancia * Math.cos(angulo), centro + distancia * Math.sin(angulo)];
  };
  const pontosDoPoligono = (notas) => AREAS.map((area, i) => ponto(i, notas[area.id] ?? 0).map((v) => v.toFixed(1)).join(',')).join(' ');

  const aneis = [2, 4, 6, 8, 10].map((nivel) =>
    `<polygon class="radar-anel" points="${AREAS.map((_, i) => ponto(i, nivel).join(',')).join(' ')}"/>`).join('');
  const eixos = AREAS.map((_, i) => {
    const [x, y] = ponto(i, 10);
    return `<line class="radar-eixo" x1="${centro}" y1="${centro}" x2="${x}" y2="${y}"/>`;
  }).join('');
  const rotulos = AREAS.map((area, i) => {
    const [x, y] = ponto(i, 12.3);
    return `
      <text class="radar-emoji" x="${x}" y="${y - 9}" text-anchor="middle" dominant-baseline="middle">${area.emoji}</text>
      <text class="radar-rotulo" x="${x}" y="${y + 11}" text-anchor="middle" dominant-baseline="middle">${area.nome} · ${rascunhoRoda[area.id]}</text>`;
  }).join('');
  const pontos = AREAS.map((area, i) => {
    const [x, y] = ponto(i, rascunhoRoda[area.id]);
    return `<circle class="radar-ponto" cx="${x}" cy="${y}" r="4.5"/>`;
  }).join('');

  return `
    <div class="cabecalho-cartao">
      <div>
        <div class="rotulo-cartao">Gráfico radar</div>
        <h2>Seu equilíbrio agora</h2>
      </div>
      <div class="legenda">
        <span><i></i> Agora</span>
        ${comparacao ? `<span><i class="tracejado"></i> Avaliação de ${formatarData(comparacao.data)}</span>` : ''}
      </div>
    </div>
    <div class="radar-envoltorio">
      <svg class="radar-svg" viewBox="-70 -10 540 420" role="img" aria-label="Gráfico radar da roda da vida">
        <defs>
          <linearGradient id="grad-radar-linha" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#8b5cf6"/><stop offset="0.55" stop-color="#ec4899"/><stop offset="1" stop-color="#f59e0b"/>
          </linearGradient>
          <linearGradient id="grad-radar-preenchimento" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#8b5cf6" stop-opacity="0.45"/><stop offset="0.55" stop-color="#ec4899" stop-opacity="0.35"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0.35"/>
          </linearGradient>
        </defs>
        ${aneis}
        ${eixos}
        ${comparacao ? `<polygon class="radar-anterior" points="${pontosDoPoligono(comparacao.notas)}"/>` : ''}
        <polygon class="radar-atual" points="${pontosDoPoligono(rascunhoRoda)}"/>
        ${pontos}
        ${rotulos}
      </svg>
    </div>`;
}

function htmlMediaRoda() {
  const mediaAtual = media(AREAS.map((area) => rascunhoRoda[area.id]));
  const comparacao = avaliacaoParaComparar();
  let diferenca = '';
  if (comparacao) {
    const delta = mediaAtual - media(Object.values(comparacao.notas));
    const sinal = delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '';
    diferenca = `<p class="texto-suave" style="margin-top:10px">${sinal}${delta.toFixed(1).replace('.', ',')} em relação a ${formatarData(comparacao.data)}</p>`;
  }
  return `
    <div class="rotulo-cartao">Média geral</div>
    <span class="numero-gigante texto-gradiente">${mediaAtual.toFixed(1).replace('.', ',')}</span>
    <p class="texto-fraco" style="margin-top:6px">de 10</p>
    ${diferenca}`;
}

function htmlMenoresNotas() {
  const menores = [...AREAS].sort((a, b) => rascunhoRoda[a.id] - rascunhoRoda[b.id]).slice(0, 3);
  return `
    <div class="rotulo-cartao">Onde focar</div>
    <h2>As 3 áreas com menor nota</h2>
    ${menores.map((area) => {
      const metasDaArea = estado.metas.filter((meta) => meta.area === area.id);
      return `
        <div class="area-menor">
          <span class="emoji-area">${area.emoji}</span>
          <div class="info">
            <strong>${area.nome}</strong>
            <p class="texto-fraco">${metasDaArea.length
              ? `${metasDaArea.length} ${metasDaArea.length === 1 ? 'meta' : 'metas'} nesta área`
              : 'Nenhuma meta nesta área ainda'}</p>
          </div>
          <span class="nota texto-gradiente">${rascunhoRoda[area.id]}</span>
          ${metasDaArea.length ? '' : `<button class="botao botao-principal botao-pequeno" data-acao="criar-meta-area" data-area="${area.id}">+ Criar meta</button>`}
        </div>`;
    }).join('')}`;
}

// Atualiza só o gráfico e os cartões ao mexer nos controles (sem redesenhar a tela toda)
function atualizarRodaAoVivo(controle) {
  const idArea = controle.dataset.area;
  rascunhoRoda[idArea] = Number(controle.value);
  controle.style.setProperty('--preenchimento', `${controle.value * 10}%`);
  $(`#nota-${idArea}`).textContent = controle.value;
  $('#cartao-radar').innerHTML = htmlRadar();
  $('#cartao-media-roda').innerHTML = htmlMediaRoda();
  $('#cartao-menores-notas').innerHTML = htmlMenoresNotas();
}


/* ===== 7.4 MAPA DO ANO ===== */

function renderizarMapa(conteudo) {
  const ano = progressoDoAno();
  const chavesComCheckin = Object.keys(estado.dias).filter(fezCheckin);
  const checkinsNoAno = chavesComCheckin.filter((chave) => chave.startsWith(String(ANO))).length;
  const concluidas = estado.metas.filter(metaConcluida).length;
  const sequencia = calcularSequencia();

  const cartaoCheckins = ano.fase === 'antes'
    ? `<span class="numero-gigante texto-gradiente">${numeroAnimado(chavesComCheckin.length)}</span>
       <p class="texto-suave" style="margin-top:10px">check-ins de aquecimento antes de ${ANO} 🔥</p>`
    : `<span class="numero-gigante texto-gradiente">${numeroAnimado(checkinsNoAno)}</span>
       <p class="texto-suave" style="margin-top:10px">de ${ano.fase === 'durante' ? ano.diaAtual : ano.total} dias de ${ANO}</p>`;

  const cartaoAno = ano.fase === 'antes'
    ? `<span class="numero-gigante texto-gradiente">${numeroAnimado(ano.faltam)}</span>
       <p class="texto-suave" style="margin-top:10px">dias para ${ANO} começar</p>`
    : `<span class="numero-gigante texto-gradiente">${numeroAnimado(Math.round(ano.percentual), '%')}</span>
       <div class="linha-progresso">${barra(ano.percentual)}</div>`;

  conteudo.innerHTML = `
    ${cabecalhoTela('Visão geral', 'Mapa do ano', 'Constância é o segredo: cada quadradinho é um dia em que você olhou para o seu ano.')}

    <section class="grade">
      <article class="cartao col-4"><div class="rotulo-cartao">Dias de check-in</div>${cartaoCheckins}</article>
      <article class="cartao col-4">
        <div class="rotulo-cartao">Metas concluídas</div>
        <span class="numero-gigante texto-gradiente">${numeroAnimado(concluidas)}</span>
        <p class="texto-suave" style="margin-top:10px">de ${estado.metas.length} ${estado.metas.length === 1 ? 'meta' : 'metas'} do ano</p>
      </article>
      <article class="cartao col-4"><div class="rotulo-cartao">${ano.fase === 'antes' ? 'Contagem regressiva' : 'Progresso do ano'}</div>${cartaoAno}</article>

      <article class="cartao col-12">
        <div class="cabecalho-cartao">
          <div>
            <div class="rotulo-cartao">Mapa de constância</div>
            <h2>Últimas 53 semanas</h2>
          </div>
          <span class="etiqueta">🔥 Sequência: ${sequencia.atual} · 🏆 Recorde: ${sequencia.recorde}</span>
        </div>
        ${chavesComCheckin.length ? '' : '<p class="texto-suave" style="margin-bottom:12px">Seu mapa ainda está vazio. Faça o check-in na tela Hoje e veja o primeiro quadrado acender. ✨</p>'}
        <div class="mapa-rolagem" id="mapa-rolagem">${htmlMapaConstancia()}</div>
        <div class="legenda-mapa">
          Menos
          <span class="celula"></span><span class="celula nivel-1"></span><span class="celula nivel-2"></span><span class="celula nivel-3"></span><span class="celula nivel-4"></span>
          Mais
        </div>
      </article>

      ${['T1', 'T2', 'T3', 'T4'].map(htmlCartaoTrimestre).join('')}
    </section>`;

  // No celular, mostra o fim do mapa (as semanas mais recentes)
  const rolagem = $('#mapa-rolagem');
  rolagem.scrollLeft = rolagem.scrollWidth;
}

function htmlMapaConstancia() {
  const hoje = inicioDoDia(new Date());
  const primeiroDomingo = somarDias(hoje, -(52 * 7) - hoje.getDay());
  let semanas = '';
  let meses = '';
  let ultimoMes = -1;
  let ultimaColunaComRotulo = -3;

  for (let semana = 0; semana < 53; semana++) {
    const primeiroDiaDaSemana = somarDias(primeiroDomingo, semana * 7);
    // Escreve o nome do mês quando ele muda (com espaço mínimo de 3 semanas entre nomes)
    if (primeiroDiaDaSemana.getMonth() !== ultimoMes) {
      ultimoMes = primeiroDiaDaSemana.getMonth();
      if (semana - ultimaColunaComRotulo >= 3 && semana < 51) {
        meses += `<span style="grid-column:${semana + 1}">${MESES_CURTOS[ultimoMes]}</span>`;
        ultimaColunaComRotulo = semana;
      }
    }
    let celulas = '';
    for (let diaDaSemana = 0; diaDaSemana < 7; diaDaSemana++) {
      const data = somarDias(primeiroDomingo, semana * 7 + diaDaSemana);
      if (data > hoje) {
        celulas += '<span class="celula futuro"></span>';
        continue;
      }
      const chave = chaveData(data);
      const nivel = nivelDoDia(estado.dias[chave]);
      const ehHoje = diasEntre(data, hoje) === 0;
      celulas += `<span class="celula nivel-${nivel} ${ehHoje ? 'hoje' : ''}" title="${formatarData(chave)} · ${nivel ? `${nivel} de 4 itens preenchidos` : 'sem check-in'}"></span>`;
    }
    semanas += `<div class="semana">${celulas}</div>`;
  }

  return `
    <div class="mapa-constancia">
      <div class="mapa-meses">${meses}</div>
      <div class="mapa-dias-semana"><span></span><span>S</span><span></span><span>Q</span><span></span><span>S</span><span></span></div>
      <div class="mapa-semanas">${semanas}</div>
    </div>`;
}

function htmlCartaoTrimestre(trimestre) {
  const metasDoTrimestre = estado.metas.filter((meta) => meta.trimestre === trimestre);
  const progresso = media(metasDoTrimestre.map(progressoDaMeta));
  const ehAtual = progressoDoAno().fase === 'durante' && trimestreAtual() === trimestre;

  return `
    <article class="cartao col-3 cartao-trimestre ${ehAtual ? 'atual' : ''}">
      <div class="cabecalho-cartao" style="margin-bottom:6px">
        <div>
          <div class="rotulo-cartao">${TRIMESTRES[trimestre]}</div>
          <h2>${trimestre} ${ehAtual ? '<span class="etiqueta">agora</span>' : ''}</h2>
        </div>
        <span class="numero-grande texto-gradiente" style="font-size:30px">${Math.round(progresso)}%</span>
      </div>
      ${barra(progresso)}
      ${metasDoTrimestre.length ? `
        <div class="lista-trimestre">
          ${metasDoTrimestre.map((meta) => `
            <div class="item-trimestre">
              <div class="titulo"><span>${obterArea(meta.area).emoji} ${esc(meta.titulo)}</span><span class="texto-fraco">${Math.round(progressoDaMeta(meta))}%</span></div>
              ${barra(progressoDaMeta(meta), 'barra-fina')}
            </div>`).join('')}
        </div>`
        : '<p class="texto-fraco" style="margin-top:14px">Nenhuma meta para este trimestre.</p>'}
    </article>`;
}


/* ===== 7.5 REVISÕES ===== */

let tipoRevisaoEscolhido = 'semanal';

function renderizarRevisoes(conteudo) {
  const revisoesOrdenadas = [...estado.revisoes].sort((a, b) => b.data.localeCompare(a.data) || b.criadaEm.localeCompare(a.criadaEm));

  const status = Object.entries(TIPOS_REVISAO).map(([tipo, info]) => {
    const ultima = estado.revisoes.filter((r) => r.tipo === tipo).map((r) => r.data).sort().at(-1);
    return `<span class="etiqueta">${info.emoji} ${info.nome}: ${ultima ? textoHaQuantosDias(ultima) : 'nunca'}</span>`;
  }).join('');

  conteudo.innerHTML = `
    ${cabecalhoTela('Olhar para trás para ir mais longe', 'Revisões', 'Toda semana, todo mês e todo trimestre: 5 minutos de reflexão que mantêm o ano nos trilhos.')}

    <section class="grade">
      <article class="cartao col-5 formulario-revisao">
        <div class="rotulo-cartao">Nova revisão</div>
        <h2>Como foi o período?</h2>
        <div class="segmentado" style="margin-top:14px">
          ${Object.entries(TIPOS_REVISAO).map(([tipo, info]) => `
            <button class="${tipo === tipoRevisaoEscolhido ? 'ativo' : ''}" data-acao="tipo-revisao" data-tipo="${tipo}">${info.nome}</button>`).join('')}
        </div>
        <label class="rotulo-campo" for="revisao-certo">✅ O que deu certo?</label>
        <textarea id="revisao-certo" class="campo" rows="3" placeholder="Conquistas, hábitos que funcionaram…"></textarea>
        <label class="rotulo-campo" for="revisao-travou">🚧 O que travou?</label>
        <textarea id="revisao-travou" class="campo" rows="3" placeholder="Obstáculos, distrações, o que não andou…"></textarea>
        <label class="rotulo-campo" for="revisao-foco">🎯 Qual é o meu foco para o próximo período?</label>
        <textarea id="revisao-foco" class="campo" rows="3" placeholder="Uma ou duas coisas, no máximo"></textarea>
        <label class="rotulo-campo" for="revisao-nota">Nota para o período</label>
        <div class="nota-revisao">
          <input type="range" id="revisao-nota" class="deslizante" min="1" max="10" step="1" value="7" data-campo="nota-revisao" style="--preenchimento:66.6%">
          <output id="saida-nota" class="texto-gradiente">7</output>
        </div>
        <button class="botao botao-principal botao-largo" style="margin-top:20px" data-acao="salvar-revisao">Salvar revisão</button>
      </article>

      <section class="col-7">
        <div class="status-revisoes">${status}</div>
        <div class="lista-revisoes">
          ${revisoesOrdenadas.length
            ? revisoesOrdenadas.map(htmlCartaoRevisao).join('')
            : `<div class="cartao">${mensagemVazia('📓', 'Nenhuma revisão ainda', 'Sua primeira revisão semanal é o melhor presente para o seu “eu” do futuro. Comece pelo formulário ao lado.')}</div>`}
        </div>
      </section>
    </section>`;
}

function htmlCartaoRevisao(revisao) {
  const info = TIPOS_REVISAO[revisao.tipo];
  const resposta = (titulo, texto) => texto ? `<div class="resposta"><h4>${titulo}</h4><p>${esc(texto)}</p></div>` : '';
  return `
    <article class="cartao cartao-revisao">
      <div class="topo">
        <span class="etiqueta">${info.emoji} ${info.nome}</span>
        <span class="data">${formatarDataLonga(revisao.data)}</span>
        <span class="nota texto-gradiente">${revisao.nota}<small>/10</small></span>
        <button class="botao-icone" data-acao="apagar-revisao" data-id="${revisao.id}" title="Apagar revisão">${ICONES.lixeira}</button>
      </div>
      ${resposta('O que deu certo', revisao.deuCerto)}
      ${resposta('O que travou', revisao.travou)}
      ${resposta('Foco do próximo período', revisao.foco)}
    </article>`;
}


/* ===== 7.6 MURAL DE VISÃO ===== */

let enderecosImagens = {}; // id da imagem → endereço temporário para exibir

async function renderizarMural(conteudo) {
  conteudo.innerHTML = `
    ${cabecalhoTela('Inspiração', 'Mural de visão', `Imagens e frases que mostram como você quer que ${ANO} seja. Olhe para elas todos os dias.`)}

    <section class="grade">
      <article class="cartao col-6">
        <div class="rotulo-cartao">Adicionar imagem</div>
        <h2>Uma imagem do seu sonho 🖼️</h2>
        <div class="formulario-mural">
          <label class="escolher-arquivo">
            <span class="icone-upload">📷</span>
            <span id="nome-arquivo">Clique para escolher uma imagem</span>
            <input type="file" id="arquivo-imagem" accept="image/*">
          </label>
          <input id="legenda-imagem" class="campo" maxlength="120" placeholder="Legenda (ex.: Minha viagem para o Japão)">
          <button class="botao botao-principal" data-acao="adicionar-imagem">Adicionar ao mural</button>
        </div>
      </article>
      <article class="cartao col-6">
        <div class="rotulo-cartao">Adicionar frase</div>
        <h2>Uma frase que te move 💬</h2>
        <div class="formulario-mural" style="margin-top:12px">
          <textarea id="texto-frase" class="campo" rows="2" maxlength="240" placeholder="Ex.: Pequenos passos todos os dias."></textarea>
          <input id="autor-frase" class="campo" maxlength="60" placeholder="Autor (opcional)">
          <button class="botao botao-principal" data-acao="adicionar-frase">Adicionar frase</button>
        </div>
      </article>
    </section>

    <div id="quadro-mural" class="quadro-mural"><p class="texto-fraco">Carregando o mural…</p></div>`;

  let imagens = [];
  try {
    imagens = await listarImagens();
  } catch (erro) {
    console.error('Erro ao abrir as imagens:', erro);
  }
  if (telaAtual() !== 'mural') return; // a pessoa trocou de tela enquanto carregava
  desenharQuadroMural(imagens);
}

function desenharQuadroMural(imagens) {
  const quadro = $('#quadro-mural');
  if (!quadro) return;

  // Libera os endereços antigos da memória antes de criar novos
  Object.values(enderecosImagens).forEach((endereco) => URL.revokeObjectURL(endereco));
  enderecosImagens = {};

  const itens = [
    ...imagens.map((imagem) => ({ ...imagem, tipo: 'imagem' })),
    ...estado.frases.map((frase) => ({ ...frase, tipo: 'frase' })),
  ].sort((a, b) => (b.criadaEm || '').localeCompare(a.criadaEm || ''));

  if (!itens.length) {
    quadro.classList.remove('quadro-mural');
    quadro.innerHTML = `<div class="cartao">${mensagemVazia('🌠', 'Seu mural está vazio',
      'Adicione imagens de lugares, conquistas e momentos que você quer viver, e frases que te lembram de quem você quer ser.')}</div>`;
    return;
  }
  quadro.classList.add('quadro-mural');

  quadro.innerHTML = itens.map((item) => {
    if (item.tipo === 'imagem') {
      enderecosImagens[item.id] = URL.createObjectURL(item.arquivo);
      return `
        <figure class="cartao item-mural item-imagem">
          <button class="botao-icone botao-apagar-mural" data-acao="apagar-imagem" data-id="${item.id}" title="Remover imagem">${ICONES.fechar}</button>
          <img src="${enderecosImagens[item.id]}" alt="${esc(item.legenda || 'Imagem do mural')}" data-acao="ampliar-imagem" data-id="${item.id}" loading="lazy">
          ${item.legenda ? `<figcaption class="legenda-imagem">${esc(item.legenda)}</figcaption>` : ''}
        </figure>`;
    }
    return `
      <div class="cartao item-mural item-frase">
        <button class="botao-icone botao-apagar-mural" data-acao="apagar-frase" data-id="${item.id}" title="Remover frase">${ICONES.fechar}</button>
        <span class="aspas texto-gradiente">“</span>
        <blockquote>${esc(item.texto)}</blockquote>
        ${item.autor ? `<cite>— ${esc(item.autor)}</cite>` : ''}
      </div>`;
  }).join('');
}


/* ---------- 8. Formulário de meta (modal) ---------- */

function abrirModal(html, aoAbrir) {
  const modal = $('#modal');
  modal.innerHTML = `<div class="janela vidro" role="dialog" aria-modal="true">${html}</div>`;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  if (aoAbrir) aoAbrir(modal);
}

function fecharModal() {
  const modal = $('#modal');
  modal.hidden = true;
  modal.innerHTML = '';
  document.body.style.overflow = '';
}

function htmlLinhaMarcoFormulario(marco) {
  return `
    <div class="linha-marco-form" data-id="${marco.id}" data-feito="${marco.feito ? 1 : 0}">
      <span class="ponto-marco ${marco.feito ? 'feito' : ''}" title="${marco.feito ? 'Já feito' : 'A fazer'}"></span>
      <input class="campo" value="${esc(marco.texto)}" maxlength="100" placeholder="Descreva o passo">
      <button type="button" class="botao-icone" data-remover-marco title="Remover passo">${ICONES.fechar}</button>
    </div>`;
}

function abrirFormularioMeta(idMeta = null, areaInicial = null) {
  const existente = estado.metas.find((meta) => meta.id === idMeta);
  const meta = existente
    ? JSON.parse(JSON.stringify(existente))
    : {
        id: gerarId(), titulo: '', area: areaInicial || 'carreira', trimestre: trimestreAtual(), porque: '',
        tipo: 'marcos', marcos: [], valorAtual: 0, valorAlvo: 10, unidade: '', passo: 1,
        estrela: false, criadaEm: chaveData(), concluidaEm: null,
      };
  const marcosIniciais = meta.marcos.length ? meta.marcos : [{ id: gerarId(), texto: '', feito: false }];

  abrirModal(`
    <form id="formulario-meta" class="formulario" novalidate>
      <div class="janela-topo">
        <h2>${existente ? 'Editar meta' : 'Nova meta ✨'}</h2>
        <button type="button" class="botao-icone" data-acao="fechar-modal" title="Fechar">${ICONES.fechar}</button>
      </div>

      <label class="rotulo-campo" for="meta-titulo">Título</label>
      <input id="meta-titulo" name="titulo" class="campo" maxlength="90" value="${esc(meta.titulo)}" placeholder="Ex.: Ler 24 livros" required>

      <div class="linha-campos">
        <div>
          <label class="rotulo-campo" for="meta-area">Área da vida</label>
          <select id="meta-area" name="area" class="campo">
            ${AREAS.map((area) => `<option value="${area.id}" ${area.id === meta.area ? 'selected' : ''}>${area.emoji} ${area.nome}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="rotulo-campo" for="meta-trimestre">Trimestre alvo</label>
          <select id="meta-trimestre" name="trimestre" class="campo">
            ${Object.entries(TRIMESTRES).map(([t, meses]) => `<option value="${t}" ${t === meta.trimestre ? 'selected' : ''}>${t} · ${meses}</option>`).join('')}
          </select>
        </div>
      </div>

      <label class="rotulo-campo" for="meta-porque">Por que isso importa para mim?</label>
      <textarea id="meta-porque" name="porque" class="campo" rows="2" maxlength="240" placeholder="O motivo que vai te fazer continuar nos dias difíceis">${esc(meta.porque)}</textarea>

      <label class="rotulo-campo">Como vou medir?</label>
      <div class="segmentado">
        <label><input type="radio" name="tipo" value="marcos" ${meta.tipo === 'marcos' ? 'checked' : ''}> ✓ Por marcos</label>
        <label><input type="radio" name="tipo" value="numero" ${meta.tipo === 'numero' ? 'checked' : ''}> # Por número</label>
      </div>

      <div id="secao-marcos" ${meta.tipo === 'marcos' ? '' : 'hidden'}>
        <label class="rotulo-campo">Passos até a meta</label>
        <div id="lista-marcos-form">${marcosIniciais.map(htmlLinhaMarcoFormulario).join('')}</div>
        <button type="button" class="botao botao-secundario botao-pequeno" id="adicionar-marco">+ Adicionar passo</button>
      </div>

      <div id="secao-numero" ${meta.tipo === 'numero' ? '' : 'hidden'}>
        <div class="linha-campos">
          <div>
            <label class="rotulo-campo" for="meta-alvo">Valor alvo</label>
            <input id="meta-alvo" name="valorAlvo" type="number" step="any" min="0" class="campo" value="${meta.valorAlvo}">
          </div>
          <div>
            <label class="rotulo-campo" for="meta-atual">Valor atual</label>
            <input id="meta-atual" name="valorAtual" type="number" step="any" class="campo" value="${meta.valorAtual}">
          </div>
          <div>
            <label class="rotulo-campo" for="meta-unidade">Unidade</label>
            <input id="meta-unidade" name="unidade" class="campo" maxlength="20" value="${esc(meta.unidade)}" placeholder="livros, km, R$…">
          </div>
          <div>
            <label class="rotulo-campo" for="meta-passo">Quanto somar no botão +</label>
            <input id="meta-passo" name="passo" type="number" step="any" min="0" class="campo" value="${meta.passo || 1}">
          </div>
        </div>
      </div>

      <label class="caixa-estrela">
        <input type="checkbox" name="estrela" ${meta.estrela ? 'checked' : ''}>
        ⭐ Mostrar esta meta na tela Hoje
      </label>

      <div class="acoes-formulario">
        <button type="button" class="botao botao-secundario" data-acao="fechar-modal">Cancelar</button>
        <button type="submit" class="botao botao-principal">${existente ? 'Salvar alterações' : 'Criar meta'}</button>
      </div>
    </form>`, (modal) => {
    const formulario = modal.querySelector('#formulario-meta');
    const listaMarcos = modal.querySelector('#lista-marcos-form');
    formulario.titulo.focus();

    // Alternar entre "marcos" e "número"
    formulario.querySelectorAll('input[name="tipo"]').forEach((opcao) => {
      opcao.addEventListener('change', () => {
        modal.querySelector('#secao-marcos').hidden = opcao.value !== 'marcos';
        modal.querySelector('#secao-numero').hidden = opcao.value !== 'numero';
      });
    });

    // Adicionar e remover passos
    modal.querySelector('#adicionar-marco').addEventListener('click', () => {
      listaMarcos.insertAdjacentHTML('beforeend', htmlLinhaMarcoFormulario({ id: gerarId(), texto: '', feito: false }));
      listaMarcos.lastElementChild.querySelector('input').focus();
    });
    listaMarcos.addEventListener('click', (evento) => {
      const botaoRemover = evento.target.closest('[data-remover-marco]');
      if (botaoRemover) botaoRemover.closest('.linha-marco-form').remove();
    });

    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const dados = new FormData(formulario);

      const titulo = dados.get('titulo').trim();
      if (!titulo) {
        mostrarAviso('Dê um título para a sua meta ✍️');
        formulario.titulo.focus();
        return;
      }
      meta.titulo = titulo;
      meta.area = dados.get('area');
      meta.trimestre = dados.get('trimestre');
      meta.porque = dados.get('porque').trim();
      meta.tipo = dados.get('tipo');
      meta.estrela = formulario.estrela.checked;

      if (meta.tipo === 'marcos') {
        meta.marcos = [...listaMarcos.querySelectorAll('.linha-marco-form')]
          .map((linha) => ({ id: linha.dataset.id, texto: linha.querySelector('input').value.trim(), feito: linha.dataset.feito === '1' }))
          .filter((marco) => marco.texto);
        if (!meta.marcos.length) {
          mostrarAviso('Adicione pelo menos um passo 👣');
          return;
        }
      } else {
        const alvo = parseFloat(dados.get('valorAlvo'));
        if (!(alvo > 0)) {
          mostrarAviso('O valor alvo precisa ser maior que zero');
          return;
        }
        meta.valorAlvo = alvo;
        meta.valorAtual = parseFloat(dados.get('valorAtual')) || 0;
        meta.unidade = dados.get('unidade').trim();
        meta.passo = parseFloat(dados.get('passo')) || 1;
      }

      const progressoAntes = existente ? progressoDaMeta(existente) : 0;
      if (existente) {
        estado.metas[estado.metas.indexOf(existente)] = meta;
      } else {
        estado.metas.push(meta);
      }
      verificarConclusao(meta, progressoAntes);
      salvarEstado();
      fecharModal();
      renderizarTela();
      mostrarAviso(existente ? 'Meta atualizada ✓' : 'Meta criada! Bora 🚀');
    });
  });
}


/* ---------- 9. Efeitos ---------- */

let temporizadorAviso;
function mostrarAviso(texto) {
  const aviso = $('#aviso-rapido');
  aviso.textContent = texto;
  aviso.classList.add('visivel');
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove('visivel'), 2800);
}

function soltarConfete() {
  const canvas = $('#confete');
  const contexto = canvas.getContext('2d');
  const densidade = window.devicePixelRatio || 1;
  canvas.width = innerWidth * densidade;
  canvas.height = innerHeight * densidade;
  contexto.scale(densidade, densidade);

  const cores = ['#8b5cf6', '#ec4899', '#f59e0b', '#22d3ee', '#ffffff', '#f472b6'];
  const pecas = Array.from({ length: 180 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 160,
    y: innerHeight * 0.4,
    velocidadeX: (Math.random() - 0.5) * 18,
    velocidadeY: -Math.random() * 16 - 5,
    tamanho: 6 + Math.random() * 6,
    cor: cores[Math.floor(Math.random() * cores.length)],
    rotacao: Math.random() * 360,
    giro: (Math.random() - 0.5) * 14,
  }));

  function desenharQuadro() {
    contexto.clearRect(0, 0, innerWidth, innerHeight);
    let pecasVisiveis = 0;
    for (const peca of pecas) {
      peca.velocidadeY += 0.38;   // gravidade
      peca.velocidadeX *= 0.985;  // resistência do ar
      peca.x += peca.velocidadeX;
      peca.y += peca.velocidadeY;
      peca.rotacao += peca.giro;
      if (peca.y > innerHeight + 30) continue;
      pecasVisiveis++;
      contexto.save();
      contexto.translate(peca.x, peca.y);
      contexto.rotate((peca.rotacao * Math.PI) / 180);
      contexto.fillStyle = peca.cor;
      contexto.fillRect(-peca.tamanho / 2, -peca.tamanho / 4, peca.tamanho, peca.tamanho / 2);
      contexto.restore();
    }
    if (pecasVisiveis) requestAnimationFrame(desenharQuadro);
    else contexto.clearRect(0, 0, innerWidth, innerHeight);
  }
  desenharQuadro();
}

function ampliarImagem(idImagem, legenda) {
  const ampliacao = $('#ampliacao');
  ampliacao.innerHTML = `
    <figure>
      <img src="${enderecosImagens[idImagem]}" alt="${esc(legenda || 'Imagem ampliada')}">
      ${legenda ? `<figcaption>${esc(legenda)}</figcaption>` : ''}
    </figure>`;
  ampliacao.hidden = false;
}

function fecharAmpliacao() {
  $('#ampliacao').hidden = true;
}


/* ---------- 10. Dados de exemplo ---------- */

// Gerador de números "aleatórios" sempre iguais, para o exemplo ficar sempre igual
function criarSorteador(semente) {
  return () => {
    semente = (semente * 16807) % 2147483647;
    return (semente - 1) / 2147483646;
  };
}

// Cria uma imagem colorida no navegador para servir de exemplo no mural
function gerarImagemExemplo(cores, emoji, largura, altura) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const contexto = canvas.getContext('2d');
  const gradiente = contexto.createLinearGradient(0, 0, largura, altura);
  cores.forEach((cor, i) => gradiente.addColorStop(i / (cores.length - 1), cor));
  contexto.fillStyle = gradiente;
  contexto.fillRect(0, 0, largura, altura);

  contexto.globalAlpha = 0.18;
  contexto.fillStyle = '#ffffff';
  [[0.2, 0.25, 0.3], [0.85, 0.7, 0.4], [0.6, 0.15, 0.15]].forEach(([x, y, r]) => {
    contexto.beginPath();
    contexto.arc(largura * x, altura * y, Math.min(largura, altura) * r, 0, Math.PI * 2);
    contexto.fill();
  });

  contexto.globalAlpha = 1;
  contexto.font = `${Math.round(Math.min(largura, altura) * 0.36)}px serif`;
  contexto.textAlign = 'center';
  contexto.textBaseline = 'middle';
  contexto.fillText(emoji, largura / 2, altura / 2);
  return new Promise((resolver) => canvas.toBlob(resolver, 'image/jpeg', 0.88));
}

async function carregarDadosExemplo() {
  if (!appEstaVazio() && !confirm('Isso vai substituir os seus dados atuais pelos dados de exemplo. Continuar?')) return;

  const sortear = criarSorteador(2027);
  const hoje = new Date();
  const diasAtras = (n) => chaveData(somarDias(hoje, -n));
  const marcos = (lista, feitos) => lista.map((texto, i) => ({ id: gerarId(), texto, feito: i < feitos }));

  const metas = [
    { titulo: 'Conseguir a promoção para coordenação', area: 'carreira', trimestre: 'T3', estrela: true,
      porque: 'Quero liderar projetos maiores e ter mais autonomia.', tipo: 'marcos',
      marcos: marcos(['Conversar com minha gestora sobre o plano', 'Concluir curso de liderança', 'Liderar um projeto do início ao fim', 'Apresentar resultados para a diretoria', 'Pedir a promoção'], 2) },
    { titulo: 'Correr uma meia maratona (21 km)', area: 'saude', trimestre: 'T4', estrela: true,
      porque: 'Para provar para mim que consigo e ter energia de sobra.', tipo: 'marcos',
      marcos: marcos(['Correr 5 km sem parar', 'Correr 10 km', 'Me inscrever na prova', 'Correr 15 km', 'Completar os 21 km'], 1) },
    { titulo: 'Juntar R$ 30.000 de reserva', area: 'financas', trimestre: 'T4', estrela: true,
      porque: 'Tranquilidade para tomar decisões sem medo.', tipo: 'numero', valorAtual: 8500, valorAlvo: 30000, unidade: 'R$', passo: 500 },
    { titulo: 'Ler 24 livros', area: 'crescimento', trimestre: 'T4', estrela: true,
      porque: 'Ler me traz calma, criatividade e curiosidade.', tipo: 'numero', valorAtual: 3, valorAlvo: 24, unidade: 'livros', passo: 1 },
    { titulo: 'Jantar a dois toda semana', area: 'relacionamentos', trimestre: 'T4', estrela: false,
      porque: 'Tempo de qualidade com quem eu amo.', tipo: 'numero', valorAtual: 6, valorAlvo: 52, unidade: 'jantares', passo: 1 },
    { titulo: 'Viajar para um lugar novo', area: 'lazer', trimestre: 'T2', estrela: false,
      porque: 'Novas paisagens me renovam.', tipo: 'marcos',
      marcos: marcos(['Escolher o destino', 'Separar o dinheiro', 'Comprar as passagens', 'Viajar!'], 4), concluidaEm: diasAtras(3) },
    { titulo: 'Meditar 100 dias', area: 'espiritualidade', trimestre: 'T2', estrela: false,
      porque: 'Quero mais presença e menos ansiedade.', tipo: 'numero', valorAtual: 22, valorAlvo: 100, unidade: 'dias', passo: 1 },
  ].map((meta) => ({
    id: gerarId(), marcos: [], valorAtual: 0, valorAlvo: 0, unidade: '', passo: 1,
    criadaEm: diasAtras(40), concluidaEm: null, ...meta,
  }));

  // Check-ins dos últimos ~80 dias, com alguns dias pulados
  const intencoes = ['Fazer o simples bem feito', 'Estar presente', 'Um passo de cada vez', 'Cuidar de mim primeiro', 'Foco no que importa', 'Leveza e disciplina', 'Terminar o que comecei'];
  const prioridadesPossiveis = ['Treino de corrida', 'Ler 20 páginas', 'Revisar orçamento', 'Reunião do projeto', 'Meditar 10 min', 'Ligar para a minha mãe', 'Organizar a semana', 'Estudar liderança', 'Arrumar a mesa'];
  const gratidoes = ['Um café gostoso pela manhã', 'Conversa boa com uma amiga', 'Ter saúde para treinar', 'Um dia de sol', 'Minha família'];
  const vitorias = ['Corri 6 km!', 'Terminei o relatório', 'Não peguei o celular de manhã', 'Guardei R$ 200', 'Li um capítulo inteiro'];
  const escolher = (lista) => lista[Math.floor(sortear() * lista.length)];

  const dias = {};
  for (let i = 1; i <= 80; i++) {
    if (i > 9 && sortear() < 0.2) continue; // os últimos 9 dias seguidos formam a sequência
    const intensidade = sortear();
    dias[diasAtras(i)] = {
      intencao: intensidade > 0.25 ? escolher(intencoes) : '',
      prioridades: [0, 1, 2].map(() => ({ texto: intensidade > 0.15 ? escolher(prioridadesPossiveis) : '', feito: sortear() < 0.7 })),
      humor: Math.min(5, 2 + Math.floor(sortear() * 4)),
      gratidao: intensidade > 0.45 ? escolher(gratidoes) : '',
      vitoria: intensidade > 0.6 ? escolher(vitorias) : '',
    };
  }
  dias[chaveData(hoje)] = {
    intencao: 'Fazer o simples bem feito',
    prioridades: [
      { texto: 'Treino de 5 km', feito: true },
      { texto: 'Revisar o planejamento do ano', feito: false },
      { texto: 'Ler 20 páginas', feito: false },
    ],
    humor: 4, gratidao: '', vitoria: '',
  };

  const notasAntigas = { carreira: 6, saude: 4, financas: 5, relacionamentos: 7, lazer: 3, crescimento: 6, espiritualidade: 4, casa: 5 };
  const notasRecentes = { carreira: 7, saude: 6, financas: 6, relacionamentos: 8, lazer: 4, crescimento: 7, espiritualidade: 5, casa: 3 };

  const agora = new Date().toISOString();
  estado = {
    metas,
    dias,
    rodas: [
      { id: gerarId(), data: diasAtras(70), notas: notasAntigas },
      { id: gerarId(), data: diasAtras(8), notas: notasRecentes },
    ],
    revisoes: [
      { id: gerarId(), tipo: 'semanal', data: diasAtras(4), nota: 8, criadaEm: agora,
        deuCerto: 'Treinei 4 vezes e mantive o check-in todos os dias.', travou: 'Dormi tarde duas noites e perdi o foco na quinta.', foco: 'Dormir antes das 23h e fechar o curso de liderança.' },
      { id: gerarId(), tipo: 'semanal', data: diasAtras(11), nota: 6, criadaEm: agora,
        deuCerto: 'Guardei dinheiro e li bastante.', travou: 'Semana cheia no trabalho, pulei treinos.', foco: 'Voltar à rotina de treinos.' },
      { id: gerarId(), tipo: 'mensal', data: diasAtras(19), nota: 7, criadaEm: agora,
        deuCerto: 'Viagem planejada e comprada! Reserva cresceu R$ 2.000.', travou: 'A casa ficou de lado.', foco: 'Criar uma meta para a casa e manter a corrida.' },
      { id: gerarId(), tipo: 'trimestral', data: diasAtras(75), nota: 7, criadaEm: agora,
        deuCerto: 'Comecei a correr e a ler de novo.', travou: 'Muita coisa ao mesmo tempo.', foco: 'Menos metas, mais constância.' },
    ],
    frases: [
      { id: gerarId(), texto: 'Pequenos passos todos os dias viram um ano extraordinário.', autor: '', criadaEm: '2026-01-03T10:00:00Z' },
      { id: gerarId(), texto: 'Feito é melhor que perfeito.', autor: '', criadaEm: '2026-01-01T10:00:00Z' },
      { id: gerarId(), texto: 'Eu sou a pessoa que aparece todos os dias.', autor: '', criadaEm: '2026-01-05T10:00:00Z' },
    ],
  };
  rascunhoRoda = null;
  filtroArea = 'todas';
  salvarEstado();

  try {
    await limparImagens();
    const imagensExemplo = [
      { cores: ['#7c3aed', '#ec4899', '#f59e0b'], emoji: '🏃‍♀️', largura: 800, altura: 1000, legenda: 'Cruzar a linha de chegada dos 21 km', criadaEm: '2026-01-04T10:00:00Z' },
      { cores: ['#0ea5e9', '#6366f1', '#a855f7'], emoji: '✈️', largura: 1000, altura: 700, legenda: 'Conhecer um lugar novo', criadaEm: '2026-01-02T10:00:00Z' },
      { cores: ['#f59e0b', '#ef4444', '#db2777'], emoji: '📚', largura: 800, altura: 800, legenda: '24 livros na estante', criadaEm: '2026-01-06T10:00:00Z' },
      { cores: ['#10b981', '#06b6d4', '#3b82f6'], emoji: '🏡', largura: 900, altura: 1100, legenda: 'Uma casa leve e organizada', criadaEm: '2026-01-01T09:00:00Z' },
    ];
    for (const exemplo of imagensExemplo) {
      const arquivo = await gerarImagemExemplo(exemplo.cores, exemplo.emoji, exemplo.largura, exemplo.altura);
      await salvarImagem({ id: gerarId(), arquivo, legenda: exemplo.legenda, criadaEm: exemplo.criadaEm });
    }
  } catch (erro) {
    console.error('Não foi possível criar as imagens de exemplo:', erro);
  }

  telaAnterior = null; // força a animação de entrada
  renderizarTela();
  mostrarAviso('✨ Dados de exemplo carregados! Explore as telas.');
}

async function apagarTudo() {
  if (!confirm('Tem certeza? Isso apaga TODAS as metas, check-ins, revisões e o mural. Não dá para desfazer.')) return;
  localStorage.removeItem(CHAVE_ARMAZENAMENTO);
  estado = estadoInicial();
  rascunhoRoda = null;
  filtroArea = 'todas';
  try { await limparImagens(); } catch (erro) { console.error(erro); }
  telaAnterior = null;
  renderizarTela();
  mostrarAviso('Tudo limpo. Um novo começo! 🌱');
}


/* ---------- 10b. Backup (exportar e importar) ---------- */

// O backup é um arquivo .json com todos os dados. As imagens do mural
// são convertidas em texto ("data URL") para caberem no mesmo arquivo.
const IDENTIFICADOR_BACKUP = 'super-metas-backup';
const VERSAO_BACKUP = 1;
const CHAVE_ULTIMO_BACKUP = `${CHAVE_ARMAZENAMENTO}-ultimo-backup`;
const DIAS_PARA_LEMBRAR_BACKUP = 30;

// Imagem (Blob) → texto
function blobParaTexto(blob) {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(leitor.result);
    leitor.onerror = () => rejeitar(leitor.error);
    leitor.readAsDataURL(blob);
  });
}

// Texto → imagem (Blob)
function textoParaBlob(dataUrl) {
  const [cabecalho, conteudoBase64] = dataUrl.split(',');
  const tipo = cabecalho.match(/data:(.*?);base64/)?.[1] || 'image/jpeg';
  const bytesEmTexto = atob(conteudoBase64);
  const bytes = new Uint8Array(bytesEmTexto.length);
  for (let i = 0; i < bytesEmTexto.length; i++) bytes[i] = bytesEmTexto.charCodeAt(i);
  return new Blob([bytes], { type: tipo });
}

function lerUltimoBackup() {
  return localStorage.getItem(CHAVE_ULTIMO_BACKUP); // chave de data AAAA-MM-DD ou null
}

// Texto pequeno no menu lateral: "Último backup: há 3 dias"
function atualizarInfoBackup() {
  const ultimo = lerUltimoBackup();
  $('#info-backup').textContent = `Último backup: ${ultimo ? textoHaQuantosDias(ultimo) : 'nunca'}`;
}

// Retorna um lembrete se o backup estiver atrasado
function verificarBackup() {
  if (appEstaVazio()) return null;
  const ultimo = lerUltimoBackup();
  if (!ultimo) return 'Seus dados ficam só neste navegador. Faça um backup para não perder nada se trocar de computador ou limpar o histórico.';
  const dias = diasEntre(dataDaChave(ultimo), new Date());
  if (dias > DIAS_PARA_LEMBRAR_BACKUP) return `Seu último backup foi há ${dias} dias. Que tal fazer um novo?`;
  return null;
}

async function exportarBackup() {
  try {
    let imagens = [];
    try {
      imagens = await listarImagens();
    } catch (erro) {
      console.error('Não foi possível ler as imagens para o backup:', erro);
    }

    const imagensEmTexto = [];
    for (const imagem of imagens) {
      imagensEmTexto.push({
        id: imagem.id,
        legenda: imagem.legenda || '',
        criadaEm: imagem.criadaEm || '',
        conteudo: await blobParaTexto(imagem.arquivo),
      });
    }

    const backup = {
      app: IDENTIFICADOR_BACKUP,
      versao: VERSAO_BACKUP,
      ano: ANO,
      exportadoEm: new Date().toISOString(),
      dados: estado,
      imagens: imagensEmTexto,
    };

    // Cria o arquivo e "clica" num link invisível para baixar
    const arquivo = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const endereco = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = endereco;
    link.download = `super${ANO}-backup-${chaveData()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(endereco), 1000);

    localStorage.setItem(CHAVE_ULTIMO_BACKUP, chaveData());
    atualizarInfoBackup();
    if (telaAtual() === 'hoje') renderizarTela(); // some com o lembrete
    mostrarAviso(`💾 Backup baixado: ${link.download}`);
  } catch (erro) {
    console.error(erro);
    mostrarAviso('Não foi possível criar o backup 😕');
  }
}

// Abre a janela do sistema para escolher o arquivo
function escolherArquivoBackup() {
  const campo = $('#arquivo-backup');
  campo.value = ''; // permite escolher o mesmo arquivo de novo
  campo.click();
}

// Confere se o arquivo parece mesmo um backup deste app
function validarBackup(backup) {
  if (!backup || backup.app !== IDENTIFICADOR_BACKUP) return 'Este arquivo não é um backup do Super.';
  if (backup.versao > VERSAO_BACKUP) return 'Este backup foi feito por uma versão mais nova do app.';
  const dados = backup.dados;
  if (!dados || typeof dados !== 'object') return 'O backup está incompleto.';
  const listas = ['metas', 'rodas', 'revisoes', 'frases'];
  if (listas.some((nome) => dados[nome] !== undefined && !Array.isArray(dados[nome]))) return 'O backup está corrompido.';
  if (dados.dias !== undefined && (typeof dados.dias !== 'object' || Array.isArray(dados.dias))) return 'O backup está corrompido.';
  return null;
}

async function importarBackup(arquivo) {
  let backup;
  try {
    backup = JSON.parse(await arquivo.text());
  } catch {
    mostrarAviso('Não consegui ler este arquivo. Ele é um .json de backup?');
    return;
  }

  const problema = validarBackup(backup);
  if (problema) {
    mostrarAviso(`⚠️ ${problema}`);
    return;
  }

  const dados = backup.dados;
  const imagens = Array.isArray(backup.imagens) ? backup.imagens : [];
  const diasComCheckin = Object.keys(dados.dias || {}).filter((chave) => nivelDoDia(dados.dias[chave]) > 0).length;
  const dataDoBackup = backup.exportadoEm ? new Date(backup.exportadoEm).toLocaleDateString('pt-BR') : 'data desconhecida';
  const avisoAno = backup.ano && backup.ano !== ANO ? `\n\nAtenção: este backup é do app de ${backup.ano}, e este app é de ${ANO}.` : '';

  const confirmou = confirm(
    `Backup de ${dataDoBackup}:\n` +
    `• ${(dados.metas || []).length} metas\n` +
    `• ${diasComCheckin} dias de check-in\n` +
    `• ${(dados.revisoes || []).length} revisões\n` +
    `• ${(dados.rodas || []).length} avaliações da roda da vida\n` +
    `• ${imagens.length} imagens e ${(dados.frases || []).length} frases no mural\n\n` +
    `Isso vai SUBSTITUIR todos os dados atuais. Continuar?${avisoAno}`
  );
  if (!confirmou) return;

  estado = { ...estadoInicial(), ...dados };
  rascunhoRoda = null;
  filtroArea = 'todas';
  salvarEstado();

  let imagensComErro = 0;
  try {
    await limparImagens();
    for (const imagem of imagens) {
      try {
        await salvarImagem({
          id: imagem.id || gerarId(),
          arquivo: textoParaBlob(imagem.conteudo),
          legenda: imagem.legenda || '',
          criadaEm: imagem.criadaEm || new Date().toISOString(),
        });
      } catch (erro) {
        console.error('Imagem do backup ignorada:', erro);
        imagensComErro++;
      }
    }
  } catch (erro) {
    console.error(erro);
    imagensComErro = imagens.length;
  }

  telaAnterior = null;
  renderizarTela();
  mostrarAviso(imagensComErro
    ? `Backup restaurado, mas ${imagensComErro} ${imagensComErro === 1 ? 'imagem não pôde' : 'imagens não puderam'} ser carregadas.`
    : '📂 Backup restaurado com sucesso!');
}


/* ---------- 11. Ações e eventos ---------- */

// Cada botão tem um atributo data-acao="nome". Aqui está o que cada nome faz.
const ACOES = {
  'carregar-exemplo': () => carregarDadosExemplo(),
  'apagar-tudo': () => apagarTudo(),
  'exportar-backup': () => exportarBackup(),
  'importar-backup': () => escolherArquivoBackup(),

  // Hoje
  'alternar-prioridade': (botao) => {
    const indice = Number(botao.dataset.indice);
    let marcado = false;
    editarDia(chaveData(), (dia) => {
      dia.prioridades[indice].feito = !dia.prioridades[indice].feito;
      marcado = dia.prioridades[indice].feito;
    });
    botao.closest('.prioridade').classList.toggle('marcado', marcado);
    const dia = lerDia(chaveData());
    $('#contador-prioridades').textContent = `${dia.prioridades.filter((p) => p.feito && p.texto.trim()).length}/3 feitas`;
    if (marcado && dia.prioridades.every((p) => p.feito && p.texto.trim())) mostrarAviso('🔥 As 3 prioridades do dia feitas!');
  },
  'escolher-humor': (botao) => {
    const valor = Number(botao.dataset.valor);
    editarDia(chaveData(), (dia) => { dia.humor = dia.humor === valor ? null : valor; });
    renderizarTela();
  },

  // Metas
  'nova-meta': () => abrirFormularioMeta(null, filtroArea !== 'todas' ? filtroArea : null),
  'criar-meta-area': (botao) => abrirFormularioMeta(null, botao.dataset.area),
  'editar-meta': (botao) => abrirFormularioMeta(botao.dataset.id),
  'apagar-meta': (botao) => {
    const meta = estado.metas.find((m) => m.id === botao.dataset.id);
    if (!meta || !confirm(`Apagar a meta "${meta.titulo}"?`)) return;
    estado.metas = estado.metas.filter((m) => m.id !== meta.id);
    salvarEstado();
    renderizarTela();
    mostrarAviso('Meta apagada');
  },
  'alternar-estrela': (botao) => alterarMeta(botao.dataset.id, (meta) => { meta.estrela = !meta.estrela; }),
  'alternar-marco': (botao) => alterarMeta(botao.dataset.id, (meta) => {
    const marco = meta.marcos.find((m) => m.id === botao.dataset.marco);
    marco.feito = !marco.feito;
  }),
  'proximo-marco': (botao) => alterarMeta(botao.dataset.id, (meta) => {
    const proximo = meta.marcos.find((m) => !m.feito);
    if (proximo) {
      proximo.feito = true;
      if (meta.marcos.some((m) => !m.feito)) mostrarAviso(`✓ ${proximo.texto}`);
    }
  }),
  'aumentar-numero': (botao) => alterarMeta(botao.dataset.id, (meta) => { meta.valorAtual = arredondar(meta.valorAtual + (meta.passo || 1)); }),
  'diminuir-numero': (botao) => alterarMeta(botao.dataset.id, (meta) => { meta.valorAtual = Math.max(0, arredondar(meta.valorAtual - (meta.passo || 1))); }),
  'filtrar-area': (botao) => { filtroArea = botao.dataset.area; renderizarTela(); },

  // Roda da vida
  'salvar-roda': () => {
    const hojeChave = chaveData();
    const avaliacao = { id: gerarId(), data: hojeChave, notas: { ...rascunhoRoda } };
    const ultima = estado.rodas.at(-1);
    if (ultima && ultima.data === hojeChave) estado.rodas[estado.rodas.length - 1] = avaliacao; // uma por dia
    else estado.rodas.push(avaliacao);
    salvarEstado();
    renderizarTela();
    mostrarAviso('🧭 Avaliação salva no histórico');
  },
  'apagar-roda': (botao) => {
    if (!confirm('Apagar esta avaliação do histórico?')) return;
    estado.rodas = estado.rodas.filter((r) => r.id !== botao.dataset.id);
    salvarEstado();
    rascunhoRoda = notasIniciaisRoda();
    renderizarTela();
  },

  // Revisões
  'tipo-revisao': (botao) => {
    tipoRevisaoEscolhido = botao.dataset.tipo;
    botao.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('ativo', b === botao));
  },
  'salvar-revisao': () => {
    const deuCerto = $('#revisao-certo').value.trim();
    const travou = $('#revisao-travou').value.trim();
    const foco = $('#revisao-foco').value.trim();
    if (!deuCerto && !travou && !foco) {
      mostrarAviso('Responda pelo menos uma pergunta ✍️');
      return;
    }
    estado.revisoes.push({
      id: gerarId(), tipo: tipoRevisaoEscolhido, data: chaveData(), criadaEm: new Date().toISOString(),
      deuCerto, travou, foco, nota: Number($('#revisao-nota').value),
    });
    salvarEstado();
    renderizarTela();
    mostrarAviso(`${TIPOS_REVISAO[tipoRevisaoEscolhido].emoji} Revisão ${TIPOS_REVISAO[tipoRevisaoEscolhido].nome.toLowerCase()} salva!`);
  },
  'apagar-revisao': (botao) => {
    if (!confirm('Apagar esta revisão?')) return;
    estado.revisoes = estado.revisoes.filter((r) => r.id !== botao.dataset.id);
    salvarEstado();
    renderizarTela();
  },

  // Mural
  'adicionar-imagem': async () => {
    const arquivo = $('#arquivo-imagem').files[0];
    if (!arquivo) {
      mostrarAviso('Escolha uma imagem primeiro 📷');
      return;
    }
    try {
      const imagemReduzida = await reduzirImagem(arquivo);
      await salvarImagem({ id: gerarId(), arquivo: imagemReduzida, legenda: $('#legenda-imagem').value.trim(), criadaEm: new Date().toISOString() });
      renderizarTela();
      mostrarAviso('🖼️ Imagem adicionada ao mural');
    } catch (erro) {
      console.error(erro);
      mostrarAviso('Não foi possível salvar a imagem 😕');
    }
  },
  'adicionar-frase': () => {
    const texto = $('#texto-frase').value.trim();
    if (!texto) {
      mostrarAviso('Escreva uma frase primeiro 💬');
      return;
    }
    estado.frases.push({ id: gerarId(), texto, autor: $('#autor-frase').value.trim(), criadaEm: new Date().toISOString() });
    salvarEstado();
    renderizarTela();
    mostrarAviso('💬 Frase adicionada ao mural');
  },
  'apagar-imagem': async (botao) => {
    if (!confirm('Remover esta imagem do mural?')) return;
    await apagarImagem(botao.dataset.id);
    renderizarTela();
  },
  'apagar-frase': (botao) => {
    if (!confirm('Remover esta frase do mural?')) return;
    estado.frases = estado.frases.filter((f) => f.id !== botao.dataset.id);
    salvarEstado();
    renderizarTela();
  },
  'ampliar-imagem': (imagem) => ampliarImagem(imagem.dataset.id, imagem.alt === 'Imagem do mural' ? '' : imagem.alt),
  'fechar-ampliacao': () => fecharAmpliacao(),

  'fechar-modal': () => fecharModal(),
};

function arredondar(valor) {
  return Math.round(valor * 100) / 100;
}

// Um único "ouvinte" de cliques para o app inteiro
document.addEventListener('click', (evento) => {
  const elemento = evento.target.closest('[data-acao]');
  if (!elemento) return;
  const acao = ACOES[elemento.dataset.acao];
  if (acao) {
    evento.preventDefault();
    acao(elemento, evento);
  }
});

// Fecha o modal ao clicar fora da janela
$('#modal').addEventListener('click', (evento) => {
  if (evento.target.id === 'modal') fecharModal();
});

// Campos que salvam enquanto você digita
document.addEventListener('input', (evento) => {
  const campo = evento.target;
  const chaveHoje = chaveData();
  switch (campo.dataset.campo) {
    case 'intencao':
      editarDia(chaveHoje, (dia) => { dia.intencao = campo.value; });
      atualizarSequenciaNaTela();
      break;
    case 'prioridade':
      editarDia(chaveHoje, (dia) => { dia.prioridades[Number(campo.dataset.indice)].texto = campo.value; });
      atualizarSequenciaNaTela();
      break;
    case 'gratidao':
      editarDia(chaveHoje, (dia) => { dia.gratidao = campo.value; });
      atualizarSequenciaNaTela();
      break;
    case 'vitoria':
      editarDia(chaveHoje, (dia) => { dia.vitoria = campo.value; });
      atualizarSequenciaNaTela();
      break;
    case 'nota-roda':
      atualizarRodaAoVivo(campo);
      break;
    case 'nota-revisao':
      $('#saida-nota').textContent = campo.value;
      campo.style.setProperty('--preenchimento', `${((campo.value - 1) / 9) * 100}%`);
      break;
  }
});

// Campos que salvam quando você termina de editar
document.addEventListener('change', (evento) => {
  const campo = evento.target;
  if (campo.dataset.campo === 'valor-meta') {
    const valor = parseFloat(campo.value);
    alterarMeta(campo.dataset.id, (meta) => { meta.valorAtual = Number.isFinite(valor) ? Math.max(0, valor) : 0; });
  }
  if (campo.id === 'arquivo-imagem' && campo.files[0]) {
    $('#nome-arquivo').textContent = `📎 ${campo.files[0].name}`;
  }
  if (campo.id === 'arquivo-backup' && campo.files[0]) {
    importarBackup(campo.files[0]);
  }
});

// Enter no campo de número confirma o valor
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape') {
    if (!$('#ampliacao').hidden) fecharAmpliacao();
    else if (!$('#modal').hidden) fecharModal();
  }
  if (evento.key === 'Enter' && evento.target.dataset.campo === 'valor-meta') evento.target.blur();
});

// Luz que acompanha o mouse nos cartões
document.addEventListener('pointermove', (evento) => {
  const cartao = evento.target.closest('.cartao');
  if (!cartao) return;
  const limites = cartao.getBoundingClientRect();
  cartao.style.setProperty('--mx', `${evento.clientX - limites.left}px`);
  cartao.style.setProperty('--my', `${evento.clientY - limites.top}px`);
});


/* ---------- Navegação entre telas ---------- */

const TELAS = {
  hoje: renderizarHoje,
  metas: renderizarMetas,
  roda: renderizarRoda,
  mapa: renderizarMapa,
  revisoes: renderizarRevisoes,
  mural: renderizarMural,
};

let telaAnterior = null;

function telaAtual() {
  const nome = location.hash.replace('#', '');
  return TELAS[nome] ? nome : 'hoje';
}

function renderizarTela() {
  const nome = telaAtual();
  const conteudo = $('#conteudo');
  animarEntrada = nome !== telaAnterior;
  telaAnterior = nome;

  document.querySelectorAll('.navegacao a').forEach((link) => link.classList.toggle('ativo', link.dataset.tela === nome));

  if (animarEntrada) {
    conteudo.classList.remove('entrando');
    void conteudo.offsetWidth; // reinicia a animação de entrada
    conteudo.classList.add('entrando');
    window.scrollTo(0, 0);
  }

  TELAS[nome](conteudo);
  if (animarEntrada) iniciarAnimacoes(conteudo);
  atualizarInfoBackup();
  animarEntrada = false;
}

window.addEventListener('hashchange', renderizarTela);


/* ---------- 12. Iniciar o app ---------- */

document.title = NOME_APP;
$('#nome-app').textContent = NOME_APP;
$('.logo-marca').textContent = String(ANO).slice(-2);
renderizarTela();

// Se o app ficar aberto de um dia para o outro, atualiza ao voltar para ele
let diaAberto = chaveData();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && chaveData() !== diaAberto) {
    diaAberto = chaveData();
    telaAnterior = null;
    renderizarTela();
  }
});

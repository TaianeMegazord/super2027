/* ============================================================
   MINHAS FINANÇAS

   Como o app funciona, em 3 passos:
     1. Os dados ficam no objeto "dados" (e são salvos no navegador).
     2. As funções "desenhar..." transformam os dados em HTML na tela.
     3. Quando você clica em algo, os dados mudam, são salvos
        e a tela é desenhada de novo.

   Partes deste arquivo:
     1. Configurações          8. Tela: Contas fixas
     2. Dados e localStorage   9. Tela: Caixinhas
     3. Funções de ajuda      10. Tela: Meta
     4. Cálculos              11. Janelas e formulários
     5. Desenhar o app        12. Dados de exemplo
     6. Tela: Visão geral     13. Backup
     7. Tela: Movimentações   14. Cliques e início do app

   Importante: todo dinheiro é guardado em CENTAVOS (R$ 10,50 = 1050).
   Assim as contas são exatas, porque o JavaScript erra em somas com
   números quebrados (0.1 + 0.2 dá 0.30000000000000004).
   ============================================================ */


/* ============================================================
   1. CONFIGURAÇÕES (fáceis de mudar)
   ============================================================ */

const CHAVE_DOS_DADOS = 'app-financas-dados';

// Para criar uma categoria, copie uma linha e troque os textos.
// Não mude um "id" que já esteja em uso: é ele que fica salvo.
const CATEGORIAS = {
  entrada: [
    { id: 'salario', nome: 'Salário', icone: '💼' },
    { id: 'freelance', nome: 'Freelance', icone: '💻' },
    { id: 'rendimentos', nome: 'Rendimentos', icone: '🌱' },
    { id: 'presente', nome: 'Presente', icone: '🎀' },
    { id: 'outras-entradas', nome: 'Outras entradas', icone: '✨' }
  ],
  saida: [
    { id: 'moradia', nome: 'Moradia', icone: '🏠' },
    { id: 'alimentacao', nome: 'Alimentação', icone: '🥑' },
    { id: 'transporte', nome: 'Transporte', icone: '🚌' },
    { id: 'saude', nome: 'Saúde', icone: '🩺' },
    { id: 'lazer', nome: 'Lazer', icone: '🍿' },
    { id: 'educacao', nome: 'Educação', icone: '📚' },
    { id: 'compras', nome: 'Compras', icone: '🛍️' },
    { id: 'assinaturas', nome: 'Assinaturas', icone: '📱' },
    { id: 'outras-saidas', nome: 'Outras saídas', icone: '🧾' }
  ]
};

// Quantos dias antes do vencimento o app começa a avisar
const DIAS_DE_AVISO = 5;

const ICONES_DE_CAIXINHA = ['🍼', '🔑', '✈️', '🛟', '🎓', '🚗', '💍', '🐶', '🛋️', '💜'];

// Aparecem como atalhos quando ainda não existe nenhuma caixinha
const SUGESTOES_DE_CAIXINHA = [
  { nome: 'Reserva baby', icone: '🍼' },
  { nome: 'Entrada do apê', icone: '🔑' },
  { nome: 'Viagem dos sonhos', icone: '✈️' },
  { nome: 'Reserva de emergência', icone: '🛟' }
];

const NOMES_DOS_MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
];


/* ============================================================
   2. DADOS E LOCALSTORAGE
   ============================================================ */

function criarDadosVazios() {
  return {
    // { id, tipo: 'entrada' ou 'saida', valor, categoria, descricao, data: '2027-01-31' }
    // Se for o pagamento de uma conta fixa, tem também: contaFixaId e mesDaConta: '2027-01'
    movimentacoes: [],
    // { id, nome, valor, categoria, dia: 1 a 31, mesInicial: '2027-01', mesesPulados: ['2027-03'] }
    contasFixas: [],
    // { id, nome, icone, valorAlvo, guardado, prazo: '2027-12-31' ou '' }
    caixinhas: [],
    // valorAlvo 0 quer dizer "meta ainda não definida"
    meta: { valorAlvo: 0, prazo: '2027-12', saldoInicial: 0 }
  };
}

function carregarDados() {
  const vazios = criarDadosVazios();
  let texto = null;

  try {
    texto = localStorage.getItem(CHAVE_DOS_DADOS);
    if (!texto) return vazios;

    const salvos = JSON.parse(texto);
    return {
      movimentacoes: salvos.movimentacoes || [],
      contasFixas: salvos.contasFixas || [],
      caixinhas: salvos.caixinhas || [],
      meta: { ...vazios.meta, ...salvos.meta }
    };
  } catch (erro) {
    console.error('Não consegui ler os dados salvos:', erro);
    // Guarda uma cópia do texto com problema, para nada ser perdido
    try {
      if (texto) localStorage.setItem(CHAVE_DOS_DADOS + '-copia', texto);
    } catch (outroErro) { /* o navegador bloqueou o localStorage */ }
    return vazios;
  }
}

// Salva, mostra um aviso e redesenha a tela. Chame sempre que mudar algo dentro de "dados".
function salvarEDesenhar(mensagem) {
  try {
    localStorage.setItem(CHAVE_DOS_DADOS, JSON.stringify(dados));
    if (mensagem) mostrarAviso(mensagem);
  } catch (erro) {
    console.error('Não consegui salvar:', erro);
    mostrarAviso('Não consegui salvar. O navegador está bloqueando o armazenamento.');
  }
  desenharApp();
}

let dados = carregarDados();
let telaAtual = 'visao-geral';
let mesSelecionado = mesDeHoje(); // sempre no formato '2027-01'


/* ============================================================
   3. FUNÇÕES DE AJUDA
   ============================================================ */

function buscarElemento(seletor) {
  return document.querySelector(seletor);
}

function criarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Troca caracteres especiais, para um texto digitado nunca virar HTML
function textoSeguro(texto) {
  return String(texto)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- Dinheiro e porcentagem ---------- */

// 123456 vira "R$ 1.234,56"
function formatarDinheiro(centavos) {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// 123456 vira "1.234,56" (para mostrar dentro dos campos)
function formatarParaCampo(centavos) {
  return (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
}

// Entende "1234,5", "1.234,50", "1.500", "10.50" e "R$ 20".
// Devolve centavos, ou null quando o texto não é um valor válido.
function lerDinheiro(texto) {
  let limpo = texto.replace(/R\$|\s/g, '');

  if (limpo.includes(',')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    limpo = limpo.replace(/\./g, ''); // os pontos separam milhares
  }

  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  const centavos = Math.round(Number(limpo) * 100);
  return centavos <= 99999999999 ? centavos : null; // até R$ 999 milhões
}

// Arredonda para baixo, para só mostrar 100% quando a meta foi mesmo alcançada
function calcularPorcentagem(parte, total) {
  return total > 0 ? Math.floor((parte / total) * 100) : 0;
}

/* ---------- Datas ---------- */

function doisDigitos(numero) {
  return String(numero).padStart(2, '0');
}

function dataDeHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${doisDigitos(hoje.getMonth() + 1)}-${doisDigitos(hoje.getDate())}`;
}

function mesDeHoje() {
  return dataDeHoje().slice(0, 7);
}

// somarMeses('2026-12', 1) devolve '2027-01'
function somarMeses(mes, quantidade) {
  const [ano, numeroDoMes] = mes.split('-').map(Number);
  const total = ano * 12 + (numeroDoMes - 1) + quantidade;
  return `${Math.floor(total / 12)}-${doisDigitos((total % 12) + 1)}`;
}

// contarMeses('2026-12', '2027-12') devolve 12
function contarMeses(mesInicial, mesFinal) {
  const [anoInicial, numeroInicial] = mesInicial.split('-').map(Number);
  const [anoFinal, numeroFinal] = mesFinal.split('-').map(Number);
  return (anoFinal - anoInicial) * 12 + (numeroFinal - numeroInicial);
}

// '2027-12' vira "dezembro de 2027"
function nomeDoMes(mes) {
  const [ano, numeroDoMes] = mes.split('-');
  return `${NOMES_DOS_MESES[numeroDoMes - 1]} de ${ano}`;
}

// '2027-12' vira "dez"
function nomeCurtoDoMes(mes) {
  return NOMES_DOS_MESES[mes.split('-')[1] - 1].slice(0, 3);
}

// '2027-12-25' vira "25 de dezembro"
function nomeDoDia(data) {
  const [, mes, dia] = data.split('-');
  return `${Number(dia)} de ${NOMES_DOS_MESES[mes - 1]}`;
}

// Quantos dias faltam de uma data até outra (negativo se já passou)
function contarDias(dataInicial, dataFinal) {
  const umDia = 24 * 60 * 60 * 1000;
  return Math.round((Date.parse(dataFinal) - Date.parse(dataInicial)) / umDia);
}

// montarData('2027-02', 31) devolve '2027-02-28', porque fevereiro não tem dia 31
function montarData(mes, dia) {
  const [ano, numeroDoMes] = mes.split('-').map(Number);
  const ultimoDiaDoMes = new Date(ano, numeroDoMes, 0).getDate();
  return `${mes}-${doisDigitos(Math.min(dia, ultimoDiaDoMes))}`;
}

// Escolhe entre singular e plural: contar(2, 'mês', 'meses') devolve "2 meses"
function contar(quantidade, singular, plural) {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`;
}


/* ============================================================
   4. CÁLCULOS
   Estas funções só fazem contas: não mexem na tela.
   ============================================================ */

function temDados() {
  return dados.movimentacoes.length > 0 || dados.contasFixas.length > 0 || dados.caixinhas.length > 0 || dados.meta.valorAlvo > 0;
}

function buscarCategoria(tipo, id) {
  return CATEGORIAS[tipo].find(categoria => categoria.id === id)
    || CATEGORIAS[tipo][CATEGORIAS[tipo].length - 1];
}

function movimentacoesDoMes(mes) {
  return dados.movimentacoes.filter(movimentacao => movimentacao.data.startsWith(mes));
}

function somarValores(movimentacoes, tipo) {
  return movimentacoes
    .filter(movimentacao => movimentacao.tipo === tipo)
    .reduce((soma, movimentacao) => soma + movimentacao.valor, 0);
}

function calcularResumo(mes) {
  const lista = movimentacoesDoMes(mes);
  const entrou = somarValores(lista, 'entrada');
  const saiu = somarValores(lista, 'saida');
  const sobrou = entrou - saiu;
  return {
    entrou,
    saiu,
    sobrou,
    // Sem entradas não dá para calcular a porcentagem
    indicePoupanca: entrou > 0 ? Math.round((sobrou / entrou) * 100) : null
  };
}

function calcularGastosPorCategoria(mes) {
  const saidas = movimentacoesDoMes(mes).filter(movimentacao => movimentacao.tipo === 'saida');
  return CATEGORIAS.saida
    .map(categoria => ({
      ...categoria,
      total: saidas
        .filter(saida => saida.categoria === categoria.id)
        .reduce((soma, saida) => soma + saida.valor, 0)
    }))
    .filter(categoria => categoria.total > 0)
    .sort((a, b) => b.total - a.total);
}

function buscarPagamento(conta, mes) {
  return dados.movimentacoes.find(item => item.contaFixaId === conta.id && item.mesDaConta === mes);
}

// Lista as contas que ainda não foram pagas, da mais antiga para a mais nova:
// as atrasadas, as deste mês e as do próximo que já estão perto de vencer.
function calcularContasPendentes() {
  const mesSeguinte = somarMeses(mesDeHoje(), 1);
  const pendentes = [];

  dados.contasFixas.forEach(conta => {
    for (let mes = conta.mesInicial; mes <= mesSeguinte; mes = somarMeses(mes, 1)) {
      if (conta.mesesPulados.includes(mes) || buscarPagamento(conta, mes)) continue;
      const vencimento = montarData(mes, conta.dia);
      const diasRestantes = contarDias(dataDeHoje(), vencimento);
      const precisaDeAtencao = diasRestantes <= DIAS_DE_AVISO;
      if (mes === mesSeguinte && !precisaDeAtencao) continue;
      pendentes.push({ conta, mes, vencimento, diasRestantes, precisaDeAtencao });
    }
  });

  return pendentes.sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}

// Dinheiro total = o que já tinha + entradas - saídas (só até hoje).
// As caixinhas NÃO são somadas: elas são fatias desse mesmo dinheiro.
function calcularDinheiroTotal() {
  const ateHoje = dados.movimentacoes.filter(movimentacao => movimentacao.data <= dataDeHoje());
  return dados.meta.saldoInicial + somarValores(ateHoje, 'entrada') - somarValores(ateHoje, 'saida');
}

function calcularTotalNasCaixinhas() {
  return dados.caixinhas.reduce((soma, caixinha) => soma + caixinha.guardado, 0);
}

// Quanto guardar por mês para juntar "falta" até o mês do prazo.
// O mês atual não conta, a não ser que o prazo seja nele.
function calcularValorPorMes(falta, mesDoPrazo) {
  const meses = Math.max(1, contarMeses(mesDeHoje(), mesDoPrazo));
  return Math.ceil(falta / meses);
}

// Ritmo = média do que sobrou nos últimos 3 meses completos com registros.
// Se ainda não houver um mês completo, usa o mês atual.
function calcularRitmo() {
  const mesAtual = mesDeHoje();
  const mesesComRegistro = [...new Set(dados.movimentacoes.map(item => item.data.slice(0, 7)))].sort();
  let mesesUsados = mesesComRegistro.filter(mes => mes < mesAtual).slice(-3);
  const usouMesAtual = mesesUsados.length === 0 && mesesComRegistro.includes(mesAtual);
  if (usouMesAtual) mesesUsados = [mesAtual];

  if (mesesUsados.length === 0) return null;
  const soma = mesesUsados.reduce((total, mes) => total + calcularResumo(mes).sobrou, 0);
  return {
    porMes: Math.round(soma / mesesUsados.length),
    quantidadeDeMeses: mesesUsados.length,
    usouMesAtual
  };
}


/* ============================================================
   5. DESENHAR O APP
   ============================================================ */

function desenharApp() {
  const telas = {
    'visao-geral': desenharVisaoGeral,
    'movimentacoes': desenharMovimentacoes,
    'contas': desenharContas,
    'caixinhas': desenharCaixinhas,
    'meta': desenharMeta
  };

  // Mostra só a tela atual e marca o botão dela no menu
  Object.keys(telas).forEach(tela => {
    buscarElemento('#tela-' + tela).hidden = tela !== telaAtual;
    const botao = buscarElemento(`.menu [data-tela="${tela}"]`);
    if (tela === telaAtual) botao.setAttribute('aria-current', 'page');
    else botao.removeAttribute('aria-current');
  });

  const quantidadeDeAvisos = calcularContasPendentes().filter(item => item.precisaDeAtencao).length;
  buscarElemento('#contador-contas').hidden = quantidadeDeAvisos === 0;
  buscarElemento('#contador-contas').innerHTML =
    `${quantidadeDeAvisos}<span class="so-leitor-de-tela"> com aviso de vencimento</span>`;

  buscarElemento('#menu-meta').textContent = 'Meta ' + dados.meta.prazo.slice(0, 4);
  buscarElemento('#tela-' + telaAtual).innerHTML = telas[telaAtual]();
}

/* ---------- Pedaços de HTML usados em mais de uma tela ---------- */

function htmlNavegacaoDoMes() {
  return `
    <div class="navegacao-mes">
      <button type="button" class="botao-icone" data-acao="mudar-mes" data-passo="-1" aria-label="Mês anterior">‹</button>
      <strong aria-live="polite">${nomeDoMes(mesSelecionado)}</strong>
      <button type="button" class="botao-icone" data-acao="mudar-mes" data-passo="1" aria-label="Próximo mês">›</button>
    </div>`;
}

function htmlVazio(desenho, texto, botoes = '') {
  return `
    <div class="vazio">
      <div class="desenho" aria-hidden="true">${desenho}</div>
      <h3>Nada por aqui ainda</h3>
      <p>${texto}</p>
      ${botoes ? `<div class="grupo-botoes">${botoes}</div>` : ''}
    </div>`;
}

function htmlBarraDeProgresso(porcentagem, rotulo) {
  const largura = Math.min(100, Math.max(0, porcentagem));
  return `
    <div class="barra-progresso ${largura === 100 ? 'completa' : ''}" role="progressbar"
         aria-label="${textoSeguro(rotulo)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${largura}">
      <span style="width: ${largura}%"></span>
    </div>`;
}


/* ============================================================
   6. TELA: VISÃO GERAL
   ============================================================ */

function desenharVisaoGeral() {
  if (!temDados()) {
    return `
      <h1>Boas-vindas!</h1>
      <div class="cartao">
        ${htmlVazio('🌷', 'Registre sua primeira entrada ou saída, ou carregue os dados de exemplo para ver o app funcionando.', `
          <button type="button" class="botao" data-acao="nova-movimentacao">Adicionar movimentação</button>
          <button type="button" class="botao-suave" data-acao="carregar-exemplo">Carregar dados de exemplo</button>`)}
      </div>`;
  }

  const resumo = calcularResumo(mesSelecionado);
  const indice = resumo.indicePoupanca;

  return `
    <div class="topo-tela">
      <h1>Visão geral</h1>
      ${htmlNavegacaoDoMes()}
    </div>

    ${htmlAvisoDeContas()}

    <div class="resumo">
      <div class="cartao entrou">
        <p class="rotulo">Entrou</p>
        <p class="numero">${formatarDinheiro(resumo.entrou)}</p>
      </div>
      <div class="cartao saiu">
        <p class="rotulo">Saiu</p>
        <p class="numero">${formatarDinheiro(resumo.saiu)}</p>
      </div>
      <div class="cartao sobrou">
        <p class="rotulo">Sobrou</p>
        <p class="numero">${formatarDinheiro(resumo.sobrou)}</p>
      </div>
      <div class="cartao indice">
        <p class="rotulo">Índice de poupança</p>
        <p class="numero">${indice === null ? '–' : indice + '%'}</p>
        <p class="nota">${mensagemDoIndice(indice)}</p>
      </div>
    </div>

    <div class="graficos">
      <div class="cartao">
        <h2>Gastos por categoria</h2>
        ${htmlGraficoDeCategorias()}
      </div>
      <div class="cartao">
        <h2>Últimos 6 meses</h2>
        ${htmlGraficoDosMeses()}
      </div>
    </div>`;
}

// Aparece só quando há contas atrasadas ou perto de vencer
function htmlAvisoDeContas() {
  const avisos = calcularContasPendentes().filter(item => item.precisaDeAtencao);
  if (avisos.length === 0) return '';

  const temAtrasada = avisos.some(item => item.diasRestantes < 0);
  const linhas = avisos.slice(0, 3).map(item => `
    <li>${textoSeguro(item.conta.nome)}, ${formatarDinheiro(item.conta.valor)}: ${textoDoVencimento(item).toLowerCase()}</li>`);
  if (avisos.length > 3) linhas.push(`<li>e mais ${avisos.length - 3}</li>`);

  return `
    <div class="recado recado-contas ${temAtrasada ? 'atencao' : ''}">
      <div>
        <strong>📅 ${contar(avisos.length, 'conta pede', 'contas pedem')} sua atenção</strong>
        <ul>${linhas.join('')}</ul>
      </div>
      <button type="button" class="botao" data-acao="trocar-tela" data-tela="contas">Ver contas</button>
    </div>`;
}

function mensagemDoIndice(indice) {
  if (indice === null) return 'Registre uma entrada para calcular.';
  if (indice < 0) return 'Saiu mais do que entrou neste mês.';
  if (indice < 10) return 'Cada pouquinho guardado conta.';
  if (indice < 20) return 'Bom caminho! Que tal mirar em 20%?';
  return 'Ótimo! Você guardou uma boa parte.';
}

function htmlGraficoDeCategorias() {
  const categorias = calcularGastosPorCategoria(mesSelecionado);
  if (categorias.length === 0) {
    return htmlVazio('🍃', `Sem gastos registrados em ${nomeDoMes(mesSelecionado)}.`);
  }

  const maiorGasto = categorias[0].total;
  const totalGasto = categorias.reduce((soma, categoria) => soma + categoria.total, 0);

  // A maior categoria ocupa a largura toda; as outras são proporcionais a ela
  const linhas = categorias.map(categoria => `
    <li>
      <div class="linha-categoria">
        <span>${categoria.icone} ${categoria.nome} <small>${Math.round(categoria.total / totalGasto * 100)}%</small></span>
        <strong>${formatarDinheiro(categoria.total)}</strong>
      </div>
      <div class="trilho"><span style="width: ${categoria.total / maiorGasto * 100}%"></span></div>
    </li>`);

  return `<ul class="barras-categoria">${linhas.join('')}</ul>`;
}

// Escolhe um número "redondo" (1, 2, 5, 10, 20, 50...) para o topo do gráfico
function calcularTopoDoGrafico(maiorValor) {
  const potencia = 10 ** Math.floor(Math.log10(maiorValor));
  const multiplicador = [1, 2, 4, 6, 8, 10].find(numero => numero * potencia >= maiorValor);
  return multiplicador * potencia;
}

function htmlGraficoDosMeses() {
  const meses = [-5, -4, -3, -2, -1, 0].map(passo => {
    const mes = somarMeses(mesSelecionado, passo);
    return { mes, ...calcularResumo(mes) };
  });

  const maiorValor = Math.max(...meses.map(item => Math.max(item.entrou, item.saiu)));
  if (maiorValor === 0) {
    return htmlVazio('🍃', 'Quando houver movimentações, a comparação aparece aqui.');
  }

  const topo = calcularTopoDoGrafico(maiorValor);
  const linhasDeGrade = [0, 0.5, 1].map(fracao => `
    <div class="linha-grade" style="bottom: ${fracao * 100}%">
      <span>${(topo * fracao / 100).toLocaleString('pt-BR', { notation: 'compact' })}</span>
    </div>`);

  const colunas = meses.map(item => `
    <div class="mes-grafico ${item.mes === mesSelecionado ? 'selecionado' : ''}" tabindex="0" role="img"
         aria-label="${nomeDoMes(item.mes)}: entrou ${formatarDinheiro(item.entrou)}, saiu ${formatarDinheiro(item.saiu)}, sobrou ${formatarDinheiro(item.sobrou)}">
      <div class="coluna entrada" style="height: ${item.entrou / topo * 100}%"></div>
      <div class="coluna saida" style="height: ${item.saiu / topo * 100}%"></div>
      <span class="nome-mes">${nomeCurtoDoMes(item.mes)}</span>
      <div class="dica">
        <strong>${nomeDoMes(item.mes)}</strong><br>
        Entrou ${formatarDinheiro(item.entrou)}<br>
        Saiu ${formatarDinheiro(item.saiu)}<br>
        Sobrou ${formatarDinheiro(item.sobrou)}
      </div>
    </div>`);

  const linhasDaTabela = meses.map(item => `
    <tr>
      <td>${nomeCurtoDoMes(item.mes)}/${item.mes.slice(2, 4)}</td>
      <td>${formatarDinheiro(item.entrou)}</td>
      <td>${formatarDinheiro(item.saiu)}</td>
      <td>${formatarDinheiro(item.sobrou)}</td>
    </tr>`);

  return `
    <div class="legenda"><span>Entrou</span><span class="cor-saida">Saiu</span></div>
    <div class="grafico-meses">
      <div class="area-colunas">
        ${linhasDeGrade.join('')}
        <div class="colunas">${colunas.join('')}</div>
      </div>
    </div>
    <details>
      <summary>Ver os valores em tabela</summary>
      <table>
        <thead><tr><th>Mês</th><th>Entrou</th><th>Saiu</th><th>Sobrou</th></tr></thead>
        <tbody>${linhasDaTabela.join('')}</tbody>
      </table>
    </details>`;
}


/* ============================================================
   7. TELA: MOVIMENTAÇÕES
   ============================================================ */

function desenharMovimentacoes() {
  // Da data mais nova para a mais antiga
  const lista = movimentacoesDoMes(mesSelecionado).sort((a, b) => b.data.localeCompare(a.data));
  const resumo = calcularResumo(mesSelecionado);
  let conteudo;

  if (lista.length === 0) {
    conteudo = htmlVazio('🌼', `Que tal registrar a primeira entrada ou saída de ${nomeDoMes(mesSelecionado)}?`);
  } else {
    let diaAnterior = '';
    const linhas = lista.map(movimentacao => {
      // Escreve o título do dia só quando o dia muda
      const tituloDoDia = movimentacao.data !== diaAnterior
        ? `<li class="dia">${nomeDoDia(movimentacao.data)}</li>` : '';
      diaAnterior = movimentacao.data;
      return tituloDoDia + htmlMovimentacao(movimentacao);
    });

    conteudo = `
      <p class="totais-mes">
        <span>Entrou <strong>${formatarDinheiro(resumo.entrou)}</strong></span>
        <span>Saiu <strong>${formatarDinheiro(resumo.saiu)}</strong></span>
        <span>Sobrou <strong>${formatarDinheiro(resumo.sobrou)}</strong></span>
      </p>
      <ul class="lista-movimentacoes">${linhas.join('')}</ul>`;
  }

  return `
    <div class="topo-tela">
      <h1>Movimentações</h1>
      ${htmlNavegacaoDoMes()}
      <button type="button" class="botao" data-acao="nova-movimentacao">+ Nova movimentação</button>
    </div>
    <div class="cartao">${conteudo}</div>`;
}

function htmlMovimentacao(movimentacao) {
  const categoria = buscarCategoria(movimentacao.tipo, movimentacao.categoria);
  const titulo = textoSeguro(movimentacao.descricao || categoria.nome);
  const sinal = movimentacao.tipo === 'entrada' ? '+' : '−';

  return `
    <li class="movimentacao ${movimentacao.tipo}">
      <span class="bolinha" aria-hidden="true">${categoria.icone}</span>
      <div class="detalhes">
        <strong>${titulo}</strong>
        ${movimentacao.descricao ? `<span class="nota">${categoria.nome}</span>` : ''}
      </div>
      <span class="valor">${sinal} ${formatarDinheiro(movimentacao.valor)}</span>
      <div class="acoes">
        <button type="button" class="botao-icone" data-acao="editar-movimentacao" data-id="${movimentacao.id}" aria-label="Editar ${titulo}" title="Editar">✏️</button>
        <button type="button" class="botao-icone" data-acao="excluir-movimentacao" data-id="${movimentacao.id}" aria-label="Excluir ${titulo}" title="Excluir">🗑️</button>
      </div>
    </li>`;
}


/* ============================================================
   8. TELA: CONTAS FIXAS
   ============================================================ */

function desenharContas() {
  const topo = `
    <div class="topo-tela">
      <h1>Contas fixas</h1>
      <button type="button" class="botao" data-acao="nova-conta">+ Nova conta fixa</button>
    </div>`;

  if (dados.contasFixas.length === 0) {
    return topo + `
      <div class="cartao">
        ${htmlVazio('📅', 'Cadastre as contas que se repetem todo mês, como aluguel e internet. O app avisa quando o vencimento estiver chegando.')}
      </div>`;
  }

  const pendentes = calcularContasPendentes();
  const faltaPagar = pendentes.reduce((soma, item) => soma + item.conta.valor, 0);
  const totalPorMes = dados.contasFixas.reduce((soma, conta) => soma + conta.valor, 0);
  const resolvidas = dados.contasFixas.filter(conta =>
    conta.mesesPulados.includes(mesDeHoje()) || buscarPagamento(conta, mesDeHoje()));
  const porDia = [...dados.contasFixas].sort((a, b) => a.dia - b.dia);

  return `${topo}
    <div class="cartao">
      <h2>Para pagar</h2>
      ${pendentes.length === 0
        ? '<p class="texto-suave">🎉 Tudo em dia! Nenhuma conta para pagar agora.</p>'
        : `<p class="texto-suave">Falta pagar ${formatarDinheiro(faltaPagar)}</p>
           <ul class="lista-contas">${pendentes.map(htmlContaPendente).join('')}</ul>`}
    </div>

    ${resolvidas.length === 0 ? '' : `
    <div class="cartao">
      <h2>Resolvidas em ${nomeDoMes(mesDeHoje())}</h2>
      <ul class="lista-contas">${resolvidas.map(htmlContaResolvida).join('')}</ul>
    </div>`}

    <div class="cartao">
      <h2>Todas as contas fixas</h2>
      <p class="texto-suave">Somam ${formatarDinheiro(totalPorMes)} por mês</p>
      <ul class="lista-contas">${porDia.map(htmlContaCadastrada).join('')}</ul>
    </div>`;
}

function textoDoVencimento({ diasRestantes }) {
  if (diasRestantes < 0) return `Venceu há ${contar(-diasRestantes, 'dia', 'dias')}`;
  if (diasRestantes === 0) return 'Vence hoje';
  if (diasRestantes === 1) return 'Vence amanhã';
  return `Vence em ${diasRestantes} dias`;
}

// A parte da esquerda, igual nas três listas
function htmlInicioDaConta(conta, etiqueta, classeDaEtiqueta = '') {
  return `
    <span class="desenho" aria-hidden="true">${buscarCategoria('saida', conta.categoria).icone}</span>
    <div class="detalhes">
      <strong>${textoSeguro(conta.nome)}</strong>
      <span class="etiqueta ${classeDaEtiqueta}">${etiqueta}</span>
    </div>`;
}

function htmlContaPendente(pendente) {
  const { conta, mes, vencimento, diasRestantes, precisaDeAtencao } = pendente;
  const nome = textoSeguro(conta.nome);
  let classe = '';
  if (precisaDeAtencao) classe = diasRestantes < 0 ? 'atrasada' : 'perto';

  return `
    <li class="conta">
      ${htmlInicioDaConta(conta, `${textoDoVencimento(pendente)} · ${nomeDoDia(vencimento)}`, classe)}
      <span class="valor">${formatarDinheiro(conta.valor)}</span>
      <div class="grupo-botoes">
        <button type="button" class="botao" data-acao="pagar-conta" data-id="${conta.id}" data-mes="${mes}" aria-label="Paguei ${nome}">Paguei</button>
        <button type="button" class="botao-suave" data-acao="pular-conta" data-id="${conta.id}" data-mes="${mes}" aria-label="Pular ${nome} neste mês">Pular</button>
      </div>
    </li>`;
}

function htmlContaResolvida(conta) {
  const pagamento = buscarPagamento(conta, mesDeHoje());
  return `
    <li class="conta">
      ${pagamento
        ? htmlInicioDaConta(conta, `✓ Paga em ${nomeDoDia(pagamento.data)}`, 'paga')
        : htmlInicioDaConta(conta, 'Pulada neste mês')}
      ${pagamento ? `<span class="valor">${formatarDinheiro(pagamento.valor)}</span>` : ''}
      <button type="button" class="botao-texto" data-acao="desfazer-conta" data-id="${conta.id}" aria-label="Desfazer ${textoSeguro(conta.nome)}">Desfazer</button>
    </li>`;
}

function htmlContaCadastrada(conta) {
  const nome = textoSeguro(conta.nome);
  const inicio = conta.mesInicial > mesDeHoje() ? `, a partir de ${nomeDoMes(conta.mesInicial)}` : '';
  return `
    <li class="conta">
      ${htmlInicioDaConta(conta, `Todo dia ${conta.dia}${inicio}`)}
      <span class="valor">${formatarDinheiro(conta.valor)}</span>
      <div class="acoes">
        <button type="button" class="botao-icone" data-acao="editar-conta" data-id="${conta.id}" aria-label="Editar ${nome}" title="Editar">✏️</button>
        <button type="button" class="botao-icone" data-acao="excluir-conta" data-id="${conta.id}" aria-label="Excluir ${nome}" title="Excluir">🗑️</button>
      </div>
    </li>`;
}


/* ============================================================
   9. TELA: CAIXINHAS
   ============================================================ */

function desenharCaixinhas() {
  const topo = `
    <div class="topo-tela">
      <h1>Caixinhas</h1>
      <button type="button" class="botao" data-acao="nova-caixinha">+ Nova caixinha</button>
    </div>`;

  if (dados.caixinhas.length === 0) {
    const atalhos = SUGESTOES_DE_CAIXINHA.map((sugestao, posicao) => `
      <button type="button" class="botao-suave" data-acao="nova-caixinha" data-sugestao="${posicao}">${sugestao.icone} ${sugestao.nome}</button>`);
    return topo + `
      <div class="cartao">
        ${htmlVazio('🎁', 'Cada caixinha guarda dinheiro para um sonho. Comece por uma destas ou crie a sua:', atalhos.join(''))}
      </div>`;
  }

  const totalNasCaixinhas = calcularTotalNasCaixinhas();
  const livre = calcularDinheiroTotal() - totalNasCaixinhas;
  const recado = livre >= 0
    ? `<p class="recado">Você tem <strong>${formatarDinheiro(totalNasCaixinhas)}</strong> nas caixinhas e <strong>${formatarDinheiro(livre)}</strong> livres fora delas.</p>`
    : `<p class="recado atencao">Suas caixinhas somam <strong>${formatarDinheiro(totalNasCaixinhas)}</strong>, que é ${formatarDinheiro(-livre)} a mais do que o dinheiro total registrado no app.
         Se você já tinha esse dinheiro, informe o valor em “Quanto eu já tinha”.
         <button type="button" class="botao-texto" data-acao="editar-meta">Atualizar agora</button></p>`;

  return topo + recado
    + `<div class="grade-caixinhas">${dados.caixinhas.map(htmlCaixinha).join('')}</div>`;
}

function htmlCaixinha(caixinha) {
  const porcentagem = calcularPorcentagem(caixinha.guardado, caixinha.valorAlvo);
  const nome = textoSeguro(caixinha.nome);

  return `
    <article class="cartao caixinha">
      <div class="caixinha-topo">
        <span class="desenho" aria-hidden="true">${textoSeguro(caixinha.icone)}</span>
        <div>
          <h2>${nome}</h2>
          <p class="nota">${caixinha.prazo ? 'Até ' + nomeDoDia(caixinha.prazo) + ' de ' + caixinha.prazo.slice(0, 4) : 'Sem prazo'}</p>
        </div>
        <button type="button" class="botao-icone" data-acao="editar-caixinha" data-id="${caixinha.id}" aria-label="Editar ${nome}" title="Editar">✏️</button>
        <button type="button" class="botao-icone" data-acao="excluir-caixinha" data-id="${caixinha.id}" aria-label="Excluir ${nome}" title="Excluir">🗑️</button>
      </div>
      <div>
        <p><span class="numero">${formatarDinheiro(caixinha.guardado)}</span> <span class="texto-suave">de ${formatarDinheiro(caixinha.valorAlvo)}</span></p>
        ${htmlBarraDeProgresso(porcentagem, 'Progresso de ' + caixinha.nome)}
        <p class="linha-progresso nota"><span>${porcentagem}%</span></p>
      </div>
      <p>${mensagemDaCaixinha(caixinha)}</p>
      <div class="grupo-botoes">
        <button type="button" class="botao" data-acao="guardar" data-id="${caixinha.id}">Guardar</button>
        <button type="button" class="botao-suave" data-acao="resgatar" data-id="${caixinha.id}">Resgatar</button>
      </div>
    </article>`;
}

function mensagemDaCaixinha(caixinha) {
  const falta = caixinha.valorAlvo - caixinha.guardado;
  if (falta <= 0) return '🎉 Sonho alcançado!';

  const textoFalta = `Faltam <strong>${formatarDinheiro(falta)}</strong>.`;
  if (!caixinha.prazo) return `${textoFalta} Defina um prazo para ver quanto guardar por mês.`;
  if (caixinha.prazo < dataDeHoje()) return `${textoFalta} O prazo passou, que tal escolher uma nova data?`;

  const mesDoPrazo = caixinha.prazo.slice(0, 7);
  if (mesDoPrazo === mesDeHoje()) return `${textoFalta} O prazo termina neste mês.`;
  return `${textoFalta} Guarde <strong>${formatarDinheiro(calcularValorPorMes(falta, mesDoPrazo))}</strong> por mês para chegar lá.`;
}


/* ============================================================
   10. TELA: META
   ============================================================ */

function desenharMeta() {
  const { valorAlvo, prazo, saldoInicial } = dados.meta;
  const titulo = `Meta ${prazo.slice(0, 4)}`;

  if (valorAlvo === 0) {
    return `
      <h1>${titulo}</h1>
      <div class="cartao">
        ${htmlVazio('🎯', `Quanto dinheiro você quer ter, no total, até ${nomeDoMes(prazo)}?`,
          '<button type="button" class="botao" data-acao="editar-meta">Definir minha meta</button>')}
      </div>`;
  }

  const dinheiroTotal = calcularDinheiroTotal();
  const falta = Math.max(0, valorAlvo - dinheiroTotal);
  const mesesRestantes = contarMeses(mesDeHoje(), prazo);
  const porcentagem = Math.max(0, calcularPorcentagem(dinheiroTotal, valorAlvo));
  const nasCaixinhas = calcularTotalNasCaixinhas();

  let textoPorMes = formatarDinheiro(calcularValorPorMes(falta, prazo));
  let textoMeses = mesesRestantes === 0 ? 'este é o último mês' : `durante ${contar(mesesRestantes, 'mês', 'meses')}`;
  if (falta === 0) textoMeses = 'você já chegou lá';
  else if (mesesRestantes < 0) {
    textoPorMes = '–';
    textoMeses = 'o prazo já passou';
  }

  return `
    <div class="topo-tela">
      <h1>${titulo}</h1>
      <button type="button" class="botao-suave" data-acao="editar-meta">Editar meta</button>
    </div>

    <div class="cartao meta-principal">
      <p class="rotulo">Dinheiro total hoje</p>
      <p class="numero-destaque">${formatarDinheiro(dinheiroTotal)}</p>
      ${htmlBarraDeProgresso(porcentagem, 'Progresso da meta')}
      <p class="linha-progresso"><strong>${porcentagem}%</strong><span>de ${formatarDinheiro(valorAlvo)} até ${nomeDoMes(prazo)}</span></p>
    </div>

    ${htmlRitmo(dinheiroTotal, falta, mesesRestantes)}

    <div class="fatos">
      <div class="cartao">
        <p class="rotulo">Falta</p>
        <p class="numero">${formatarDinheiro(falta)}</p>
      </div>
      <div class="cartao">
        <p class="rotulo">Guardar por mês</p>
        <p class="numero">${textoPorMes}</p>
        <p class="nota">${textoMeses}</p>
      </div>
      <div class="cartao">
        <p class="rotulo">Meu ritmo atual</p>
        ${htmlNumeroDoRitmo()}
      </div>
    </div>

    <div class="cartao">
      <h2>De onde vem esse total</h2>
      <dl class="composicao">
        <div><dt>O que eu já tinha</dt><dd>${formatarDinheiro(saldoInicial)}</dd></div>
        <div><dt>Entradas menos saídas, até hoje</dt><dd>${formatarDinheiro(dinheiroTotal - saldoInicial)}</dd></div>
        <div class="total"><dt>Dinheiro total</dt><dd>${formatarDinheiro(dinheiroTotal)}</dd></div>
        <div class="texto-suave"><dt>Parte que está nas caixinhas</dt><dd>${formatarDinheiro(nasCaixinhas)}</dd></div>
      </dl>
    </div>`;
}

function htmlNumeroDoRitmo() {
  const ritmo = calcularRitmo();
  if (!ritmo) return '<p class="numero">–</p><p class="nota">sem movimentações ainda</p>';

  let explicacao = `média dos últimos ${ritmo.quantidadeDeMeses} meses completos com registros`;
  if (ritmo.quantidadeDeMeses === 1) explicacao = 'o que sobrou no último mês completo';
  if (ritmo.usouMesAtual) explicacao = 'o que sobrou neste mês até agora';
  return `<p class="numero">${formatarDinheiro(ritmo.porMes)}/mês</p><p class="nota">${explicacao}</p>`;
}

// Responde: "no meu ritmo atual, eu chego lá?"
function htmlRitmo(dinheiroTotal, falta, mesesRestantes) {
  const prazo = dados.meta.prazo;
  const ritmo = calcularRitmo();

  if (falta === 0) {
    return '<p class="recado bom">🎉 <strong>Meta alcançada!</strong> Aproveite esse momento e, quando quiser, sonhe com a próxima.</p>';
  }
  if (mesesRestantes < 0) {
    return `<p class="recado atencao"><strong>O prazo terminou em ${nomeDoMes(prazo)}.</strong> Edite a meta para escolher uma nova data.</p>`;
  }
  if (!ritmo) {
    return '<p class="recado">Registre suas entradas e saídas para eu calcular se, no seu ritmo, você chega lá.</p>';
  }

  const previsao = dinheiroTotal + ritmo.porMes * mesesRestantes;
  if (previsao >= dados.meta.valorAlvo) {
    return `<p class="recado bom">💚 <strong>No seu ritmo atual, você chega lá!</strong>
      A previsão para ${nomeDoMes(prazo)} é ter ${formatarDinheiro(previsao)}.</p>`;
  }

  let conselho = 'Para avançar, é preciso que sobre dinheiro no fim do mês.';
  if (ritmo.porMes > 0) {
    const mesDaChegada = somarMeses(mesDeHoje(), Math.ceil(falta / ritmo.porMes));
    const diferenca = calcularValorPorMes(falta, prazo) - ritmo.porMes;
    conselho = `Você chegaria em ${nomeDoMes(mesDaChegada)}.`;
    if (diferenca > 0) conselho += ` Para chegar no prazo, guarde mais ${formatarDinheiro(diferenca)} por mês.`;
  }
  return `<p class="recado atencao">🌱 <strong>No seu ritmo atual, ainda não dá para chegar no prazo.</strong>
    A previsão para ${nomeDoMes(prazo)} é ter ${formatarDinheiro(previsao)}. ${conselho}</p>`;
}


/* ============================================================
   11. JANELAS E FORMULÁRIOS
   ============================================================ */

const formularioMovimentacao = buscarElemento('#formulario-movimentacao');
const formularioConta = buscarElemento('#formulario-conta');
const formularioPagamento = buscarElemento('#formulario-pagamento');
const formularioCaixinha = buscarElemento('#formulario-caixinha');
const formularioGuardar = buscarElemento('#formulario-guardar');
const formularioMeta = buscarElemento('#formulario-meta');
const formularioConfirmar = buscarElemento('#formulario-confirmar');

// Lembram o que está aberto em cada janela
let idEmEdicao = null;      // null quer dizer "estou criando um item novo"
let mesDoPagamento = '';     // de qual mês é a conta que está sendo paga
let operacaoDaCaixinha = ''; // 'guardar' ou 'resgatar'
let acaoAoConfirmar = null;

// Abre a janela em que o formulário está, sem erros antigos
function abrirJanela(formulario) {
  mostrarErro(formulario, '');
  formulario.closest('dialog').showModal();
}

function fecharJanela(formulario) {
  formulario.closest('dialog').close();
}

function mostrarErro(formulario, mensagem) {
  const campoDeErro = formulario.querySelector('.erro');
  if (campoDeErro) campoDeErro.textContent = mensagem;
}

let relogioDoAviso;
function mostrarAviso(mensagem) {
  const aviso = buscarElemento('#aviso');
  aviso.textContent = mensagem;
  aviso.classList.add('visivel');
  clearTimeout(relogioDoAviso);
  relogioDoAviso = setTimeout(() => aviso.classList.remove('visivel'), 3500);
}

function pedirConfirmacao(titulo, texto, textoDoBotao, acao) {
  buscarElemento('#titulo-confirmar').textContent = titulo;
  buscarElemento('#texto-confirmar').textContent = texto;
  buscarElemento('#botao-confirmar').textContent = textoDoBotao;
  acaoAoConfirmar = acao;
  abrirJanela(formularioConfirmar);
}

formularioConfirmar.addEventListener('submit', evento => {
  evento.preventDefault();
  fecharJanela(formularioConfirmar);
  acaoAoConfirmar();
});

/* ---------- Movimentação ---------- */

function htmlOpcoesDeCategoria(tipo) {
  return CATEGORIAS[tipo]
    .map(categoria => `<option value="${categoria.id}">${categoria.icone} ${categoria.nome}</option>`)
    .join('');
}

function preencherCategorias(tipo) {
  buscarElemento('#rotulo-categoria').textContent = tipo === 'entrada' ? 'Tipo de entrada' : 'Categoria';
  formularioMovimentacao.elements.categoria.innerHTML = htmlOpcoesDeCategoria(tipo);
}

function abrirMovimentacao(id = null) {
  const movimentacao = dados.movimentacoes.find(item => item.id === id);
  const campos = formularioMovimentacao.elements;
  const tipo = movimentacao ? movimentacao.tipo : 'saida';

  idEmEdicao = id;
  formularioMovimentacao.reset();
  preencherCategorias(tipo);
  campos.tipo.value = tipo;
  // Sugere hoje; se estiver vendo outro mês, sugere o primeiro dia dele
  campos.data.value = mesSelecionado === mesDeHoje() ? dataDeHoje() : mesSelecionado + '-01';

  if (movimentacao) {
    campos.valor.value = formatarParaCampo(movimentacao.valor);
    campos.categoria.value = movimentacao.categoria;
    campos.descricao.value = movimentacao.descricao;
    campos.data.value = movimentacao.data;
  }

  buscarElemento('#titulo-movimentacao').textContent = movimentacao ? 'Editar movimentação' : 'Nova movimentação';
  abrirJanela(formularioMovimentacao);
  campos.valor.focus();
}

// Trocar entre entrada e saída muda a lista de categorias
formularioMovimentacao.addEventListener('change', evento => {
  if (evento.target.name === 'tipo') preencherCategorias(evento.target.value);
});

formularioMovimentacao.addEventListener('submit', evento => {
  evento.preventDefault();
  const campos = formularioMovimentacao.elements;
  const valor = lerDinheiro(campos.valor.value);

  if (!valor) return mostrarErro(formularioMovimentacao, 'Digite um valor maior que zero, como 150,00.');
  if (!campos.data.value || !campos.data.validity.valid) {
    return mostrarErro(formularioMovimentacao, 'Escolha uma data válida.');
  }

  const movimentacao = {
    id: idEmEdicao || criarId(),
    tipo: campos.tipo.value,
    valor,
    categoria: campos.categoria.value,
    descricao: campos.descricao.value.trim(),
    data: campos.data.value
  };

  if (idEmEdicao) {
    // Se for o pagamento de uma conta fixa, continua ligado a ela
    const anterior = dados.movimentacoes.find(item => item.id === idEmEdicao);
    if (anterior.contaFixaId && movimentacao.tipo === 'saida') {
      movimentacao.contaFixaId = anterior.contaFixaId;
      movimentacao.mesDaConta = anterior.mesDaConta;
    }
    dados.movimentacoes = dados.movimentacoes.map(item => item.id === idEmEdicao ? movimentacao : item);
  } else {
    dados.movimentacoes.push(movimentacao);
  }

  fecharJanela(formularioMovimentacao);
  mesSelecionado = movimentacao.data.slice(0, 7); // mostra o mês do que foi salvo
  salvarEDesenhar('Movimentação salva 💜');
});

function excluirMovimentacao(id) {
  const movimentacao = dados.movimentacoes.find(item => item.id === id);
  const nome = movimentacao.descricao || buscarCategoria(movimentacao.tipo, movimentacao.categoria).nome;
  const ehContaFixa = dados.contasFixas.some(conta => conta.id === movimentacao.contaFixaId);
  const aviso = ehContaFixa ? ' A conta fixa volta a ficar pendente.' : '';
  pedirConfirmacao('Excluir movimentação?', `“${nome}”, de ${formatarDinheiro(movimentacao.valor)}, será apagada.${aviso}`, 'Excluir', () => {
    dados.movimentacoes = dados.movimentacoes.filter(item => item.id !== id);
    salvarEDesenhar('Movimentação excluída');
  });
}

/* ---------- Conta fixa ---------- */

formularioConta.elements.categoria.innerHTML = htmlOpcoesDeCategoria('saida');

// Se o dia já passou, sugere começar no próximo mês, para não criar um atraso à toa
function sugerirMesInicial() {
  const campos = formularioConta.elements;
  const jaPassou = campos.dia.value && montarData(mesDeHoje(), Number(campos.dia.value)) < dataDeHoje();
  campos.mesInicial.value = jaPassou ? somarMeses(mesDeHoje(), 1) : mesDeHoje();
}

formularioConta.elements.dia.addEventListener('input', sugerirMesInicial);

function abrirConta(id = null) {
  const conta = dados.contasFixas.find(item => item.id === id);
  const campos = formularioConta.elements;

  idEmEdicao = id;
  formularioConta.reset();
  campos.mesInicial.innerHTML = [mesDeHoje(), somarMeses(mesDeHoje(), 1)]
    .map(mes => `<option value="${mes}">${nomeDoMes(mes)}</option>`)
    .join('');
  buscarElemento('#campo-mes-inicial').hidden = Boolean(conta); // só ao criar

  if (conta) {
    campos.nome.value = conta.nome;
    campos.valor.value = formatarParaCampo(conta.valor);
    campos.dia.value = conta.dia;
    campos.categoria.value = conta.categoria;
  }

  buscarElemento('#titulo-conta').textContent = conta ? 'Editar conta fixa' : 'Nova conta fixa';
  abrirJanela(formularioConta);
}

formularioConta.addEventListener('submit', evento => {
  evento.preventDefault();
  const campos = formularioConta.elements;
  const nome = campos.nome.value.trim();
  const valor = lerDinheiro(campos.valor.value);

  if (!nome) return mostrarErro(formularioConta, 'Dê um nome para a conta.');
  if (!valor) return mostrarErro(formularioConta, 'Digite um valor maior que zero, como 150,00.');
  if (!campos.dia.value || !campos.dia.validity.valid) return mostrarErro(formularioConta, 'Digite um dia de 1 a 31.');

  const camposDaConta = { nome, valor, categoria: campos.categoria.value, dia: Number(campos.dia.value) };
  if (idEmEdicao) {
    dados.contasFixas = dados.contasFixas.map(item => item.id === idEmEdicao ? { ...item, ...camposDaConta } : item);
  } else {
    dados.contasFixas.push({ id: criarId(), ...camposDaConta, mesInicial: campos.mesInicial.value, mesesPulados: [] });
  }

  fecharJanela(formularioConta);
  salvarEDesenhar('Conta fixa salva 💜');
});

function excluirConta(id) {
  const conta = dados.contasFixas.find(item => item.id === id);
  pedirConfirmacao('Excluir conta fixa?', `O app não vai mais avisar sobre “${conta.nome}”. Os pagamentos já registrados continuam em Movimentações.`, 'Excluir', () => {
    dados.contasFixas = dados.contasFixas.filter(item => item.id !== id);
    salvarEDesenhar('Conta fixa excluída');
  });
}

function abrirPagamento(id, mes) {
  const conta = dados.contasFixas.find(item => item.id === id);
  idEmEdicao = id;
  mesDoPagamento = mes;
  formularioPagamento.elements.valor.value = formatarParaCampo(conta.valor);
  formularioPagamento.elements.data.value = dataDeHoje();
  buscarElemento('#titulo-pagamento').textContent = 'Pagar ' + conta.nome;
  buscarElemento('#texto-pagamento').textContent =
    `Conta de ${nomeDoMes(mes)}. O pagamento entra como saída em Movimentações.`;
  abrirJanela(formularioPagamento);
}

formularioPagamento.addEventListener('submit', evento => {
  evento.preventDefault();
  const conta = dados.contasFixas.find(item => item.id === idEmEdicao);
  const campos = formularioPagamento.elements;
  const valor = lerDinheiro(campos.valor.value);

  if (!valor) return mostrarErro(formularioPagamento, 'Digite um valor maior que zero, como 150,00.');
  if (!campos.data.value || !campos.data.validity.valid) return mostrarErro(formularioPagamento, 'Escolha uma data válida.');

  dados.movimentacoes.push({
    id: criarId(),
    tipo: 'saida',
    valor,
    categoria: conta.categoria,
    descricao: conta.nome,
    data: campos.data.value,
    contaFixaId: conta.id,
    mesDaConta: mesDoPagamento
  });
  fecharJanela(formularioPagamento);
  salvarEDesenhar('Conta paga 💜 A saída já está em Movimentações.');
});

function pularConta(id, mes) {
  const conta = dados.contasFixas.find(item => item.id === id);
  pedirConfirmacao('Pular esta conta?', `“${conta.nome}” de ${nomeDoMes(mes)} sai da lista sem registrar nenhuma saída. Use se ela não veio neste mês ou se você já registrou o pagamento em Movimentações.`, 'Pular', () => {
    conta.mesesPulados.push(mes);
    salvarEDesenhar('Conta pulada');
  });
}

// Volta a conta deste mês para "Para pagar"
function desfazerConta(id) {
  const conta = dados.contasFixas.find(item => item.id === id);
  const pagamento = buscarPagamento(conta, mesDeHoje());
  if (pagamento) return excluirMovimentacao(pagamento.id);
  conta.mesesPulados = conta.mesesPulados.filter(mes => mes !== mesDeHoje());
  salvarEDesenhar('A conta voltou para a lista');
}

/* ---------- Caixinha ---------- */

buscarElemento('#lista-icones').innerHTML = ICONES_DE_CAIXINHA
  .map(icone => `<label><input type="radio" name="icone" value="${icone}" aria-label="${icone}"><span aria-hidden="true">${icone}</span></label>`)
  .join('');

function abrirCaixinha(id = null, sugestao = null) {
  const caixinha = dados.caixinhas.find(item => item.id === id);
  const campos = formularioCaixinha.elements;

  idEmEdicao = id;
  formularioCaixinha.reset();
  campos.icone.value = '💜';

  if (sugestao) {
    campos.nome.value = sugestao.nome;
    campos.icone.value = sugestao.icone;
  }
  if (caixinha) {
    campos.nome.value = caixinha.nome;
    campos.icone.value = caixinha.icone;
    campos.valorAlvo.value = formatarParaCampo(caixinha.valorAlvo);
    campos.guardado.value = formatarParaCampo(caixinha.guardado);
    campos.prazo.value = caixinha.prazo;
  }

  buscarElemento('#titulo-caixinha').textContent = caixinha ? 'Editar caixinha' : 'Nova caixinha';
  abrirJanela(formularioCaixinha);
  if (sugestao) campos.valorAlvo.focus();
}

formularioCaixinha.addEventListener('submit', evento => {
  evento.preventDefault();
  const campos = formularioCaixinha.elements;
  const nome = campos.nome.value.trim();
  const valorAlvo = lerDinheiro(campos.valorAlvo.value);
  const guardado = lerDinheiro(campos.guardado.value || '0');

  if (!nome) return mostrarErro(formularioCaixinha, 'Dê um nome para a caixinha.');
  if (!valorAlvo) return mostrarErro(formularioCaixinha, 'Digite quanto você quer juntar, como 5.000,00.');
  if (guardado === null) return mostrarErro(formularioCaixinha, 'O valor já guardado não parece certo. Use um formato como 500,00.');
  if (!campos.prazo.validity.valid) return mostrarErro(formularioCaixinha, 'Escolha um prazo válido ou deixe em branco.');

  const caixinha = {
    id: idEmEdicao || criarId(),
    nome,
    icone: campos.icone.value,
    valorAlvo,
    guardado,
    prazo: campos.prazo.value
  };

  if (idEmEdicao) {
    dados.caixinhas = dados.caixinhas.map(item => item.id === idEmEdicao ? caixinha : item);
  } else {
    dados.caixinhas.push(caixinha);
  }

  fecharJanela(formularioCaixinha);
  salvarEDesenhar('Caixinha salva 💜');
});

function excluirCaixinha(id) {
  const caixinha = dados.caixinhas.find(item => item.id === id);
  pedirConfirmacao('Excluir caixinha?', `“${caixinha.nome}” será apagada. Os ${formatarDinheiro(caixinha.guardado)} guardados nela voltam a ficar livres no seu total.`, 'Excluir', () => {
    dados.caixinhas = dados.caixinhas.filter(item => item.id !== id);
    salvarEDesenhar('Caixinha excluída');
  });
}

function abrirGuardarOuResgatar(id, operacao) {
  const caixinha = dados.caixinhas.find(item => item.id === id);
  if (operacao === 'resgatar' && caixinha.guardado === 0) {
    return mostrarAviso('Esta caixinha ainda está vazia.');
  }

  idEmEdicao = id;
  operacaoDaCaixinha = operacao;
  formularioGuardar.reset();
  buscarElemento('#titulo-guardar').textContent =
    (operacao === 'guardar' ? 'Guardar em ' : 'Resgatar de ') + caixinha.nome;
  buscarElemento('#texto-guardar').textContent = `Guardado hoje: ${formatarDinheiro(caixinha.guardado)}`;
  abrirJanela(formularioGuardar);
}

formularioGuardar.addEventListener('submit', evento => {
  evento.preventDefault();
  const caixinha = dados.caixinhas.find(item => item.id === idEmEdicao);
  const valor = lerDinheiro(formularioGuardar.elements.valor.value);

  if (!valor) return mostrarErro(formularioGuardar, 'Digite um valor maior que zero, como 150,00.');
  if (operacaoDaCaixinha === 'resgatar' && valor > caixinha.guardado) {
    return mostrarErro(formularioGuardar, `Você pode resgatar até ${formatarDinheiro(caixinha.guardado)}.`);
  }

  const faltavaAlgo = caixinha.guardado < caixinha.valorAlvo;
  caixinha.guardado += operacaoDaCaixinha === 'guardar' ? valor : -valor;
  const alcancouAgora = faltavaAlgo && caixinha.guardado >= caixinha.valorAlvo;

  fecharJanela(formularioGuardar);
  if (alcancouAgora) salvarEDesenhar(`🎉 Você alcançou: ${caixinha.nome}!`);
  else salvarEDesenhar(operacaoDaCaixinha === 'guardar' ? 'Dinheiro guardado 💜' : 'Dinheiro resgatado');
});

/* ---------- Meta ---------- */

formularioMeta.elements.mes.innerHTML = NOMES_DOS_MESES
  .map((nome, posicao) => `<option value="${doisDigitos(posicao + 1)}">${nome}</option>`)
  .join('');

function abrirMeta() {
  const campos = formularioMeta.elements;
  const { valorAlvo, prazo, saldoInicial } = dados.meta;
  campos.valorAlvo.value = valorAlvo ? formatarParaCampo(valorAlvo) : '';
  campos.saldoInicial.value = saldoInicial ? formatarParaCampo(saldoInicial) : '';
  campos.ano.value = prazo.slice(0, 4);
  campos.mes.value = prazo.slice(5, 7);
  abrirJanela(formularioMeta);
}

formularioMeta.addEventListener('submit', evento => {
  evento.preventDefault();
  const campos = formularioMeta.elements;
  const valorAlvo = lerDinheiro(campos.valorAlvo.value);
  const saldoInicial = lerDinheiro(campos.saldoInicial.value || '0');

  if (!valorAlvo) return mostrarErro(formularioMeta, 'Digite quanto você quer ter, como 30.000,00.');
  if (!campos.ano.value || !campos.ano.validity.valid) return mostrarErro(formularioMeta, 'Digite um ano com 4 números, como 2027.');
  if (saldoInicial === null) return mostrarErro(formularioMeta, 'O valor que você já tinha não parece certo. Use um formato como 500,00.');

  dados.meta = { valorAlvo, saldoInicial, prazo: `${campos.ano.value}-${campos.mes.value}` };
  fecharJanela(formularioMeta);
  salvarEDesenhar('Meta salva 💜');
});


/* ============================================================
   12. DADOS DE EXEMPLO
   ============================================================ */

function criarDadosDeExemplo() {
  const exemplo = criarDadosVazios();
  const hoje = dataDeHoje();

  // [dia, tipo, categoria, descrição, valor em reais em cada um dos 6 meses]
  // O valor 0 quer dizer que não houve essa movimentação no mês.
  const modelo = [
    [5, 'entrada', 'salario', 'Salário', [4800, 4800, 4800, 5200, 5200, 5200]],
    [12, 'entrada', 'freelance', 'Projeto freelance', [600, 0, 950, 450, 0, 800]],
    [20, 'entrada', 'rendimentos', 'Rendimento da poupança', [62, 68, 75, 81, 88, 94]],
    [6, 'saida', 'moradia', 'Aluguel e condomínio', [1450, 1450, 1450, 1450, 1450, 1450]],
    [10, 'saida', 'moradia', 'Luz e internet', [238, 225, 241, 229, 252, 246.9]],
    [8, 'saida', 'alimentacao', 'Mercado do mês', [720, 695, 748, 710, 765, 732.45]],
    [17, 'saida', 'alimentacao', 'Restaurante com amigos', [130, 185, 98, 142, 210, 156]],
    [7, 'saida', 'transporte', 'Transporte e aplicativo', [230, 245, 198, 260, 222, 214.5]],
    [14, 'saida', 'saude', 'Farmácia', [0, 86, 45, 0, 112, 63.9]],
    [16, 'saida', 'lazer', 'Cinema e passeios', [160, 240, 120, 190, 175, 145]],
    [11, 'saida', 'educacao', 'Curso online', [0, 0, 189, 189, 189, 189]],
    [19, 'saida', 'compras', 'Roupas e casa', [210, 380, 0, 150, 420, 268]],
    [9, 'saida', 'assinaturas', 'Streaming e celular', [98, 98, 98, 98, 98, 98]]
  ];

  modelo.forEach(([dia, tipo, categoria, descricao, valores]) => {
    valores.forEach((valorEmReais, posicao) => {
      if (valorEmReais === 0) return;
      const mes = somarMeses(mesDeHoje(), posicao - 5); // o último valor é o do mês atual
      let data = `${mes}-${doisDigitos(dia)}`;
      if (data > hoje) data = hoje; // nada de movimentação no futuro
      exemplo.movimentacoes.push({
        id: criarId(), tipo, categoria, descricao, data, valor: Math.round(valorEmReais * 100)
      });
    });
  });

  // Contas fixas ligadas às saídas deste mês, que já aparecem como pagas
  [['Aluguel e condomínio', 6], ['Streaming e celular', 9], ['Curso online', 11]].forEach(([nome, dia]) => {
    const pagamento = exemplo.movimentacoes.filter(item => item.descricao === nome).pop();
    const conta = {
      id: criarId(), nome, valor: pagamento.valor, categoria: pagamento.categoria,
      dia, mesInicial: mesDeHoje(), mesesPulados: []
    };
    pagamento.contaFixaId = conta.id;
    pagamento.mesDaConta = mesDeHoje();
    exemplo.contasFixas.push(conta);
  });

  // Uma conta que venceu ontem e outra que vence em 2 dias, para mostrar os avisos
  [['Conta de água', 7840, 'moradia', -1], ['Academia', 9990, 'saude', 2]].forEach(([nome, valor, categoria, dias]) => {
    const vencimento = new Date();
    vencimento.setDate(vencimento.getDate() + dias);
    exemplo.contasFixas.push({
      id: criarId(), nome, valor, categoria, dia: vencimento.getDate(),
      mesInicial: `${vencimento.getFullYear()}-${doisDigitos(vencimento.getMonth() + 1)}`, mesesPulados: []
    });
  });

  const criarExemploDeCaixinha = (sugestao, valorAlvo, guardado, mesesDePrazo) => ({
    id: criarId(),
    ...sugestao,
    valorAlvo: valorAlvo * 100,
    guardado: guardado * 100,
    prazo: mesesDePrazo ? somarMeses(mesDeHoje(), mesesDePrazo) + '-28' : ''
  });
  const [baby, ape, viagem, emergencia] = SUGESTOES_DE_CAIXINHA;
  exemplo.caixinhas = [
    criarExemploDeCaixinha(baby, 10000, 2300, 18),
    criarExemploDeCaixinha(ape, 45000, 6800, 36),
    criarExemploDeCaixinha(viagem, 8000, 5200, 8),
    criarExemploDeCaixinha(emergencia, 15000, 7500, 0)
  ];

  exemplo.meta = { valorAlvo: 5000000, prazo: '2027-12', saldoInicial: 1400000 };
  return exemplo;
}

function carregarExemplo() {
  const trocarPeloExemplo = () => {
    dados = criarDadosDeExemplo();
    mesSelecionado = mesDeHoje();
    telaAtual = 'visao-geral';
    salvarEDesenhar('Dados de exemplo carregados ✨');
    window.scrollTo(0, 0);
  };

  if (!temDados()) return trocarPeloExemplo();
  pedirConfirmacao('Trocar pelos dados de exemplo?', 'Tudo o que está no app agora será substituído. Não dá para desfazer.', 'Substituir', trocarPeloExemplo);
}

function apagarTudo() {
  pedirConfirmacao('Apagar todos os dados?', 'Movimentações, contas fixas, caixinhas e meta serão apagadas. Não dá para desfazer.', 'Apagar tudo', () => {
    dados = criarDadosVazios();
    mesSelecionado = mesDeHoje();
    salvarEDesenhar('Tudo limpo para começar 🌷');
  });
}


/* ============================================================
   13. BACKUP (exportar e importar)
   ============================================================ */

// Baixa um arquivo com tudo o que está no app
function exportarBackup() {
  if (!temDados()) return mostrarAviso('Ainda não há dados para exportar.');

  const backup = { app: 'app-financas', versao: 2, exportadoEm: dataDeHoje(), dados };
  const arquivo = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const endereco = URL.createObjectURL(arquivo);

  // O navegador baixa o arquivo quando "clicamos" em um link com download
  const link = document.createElement('a');
  link.href = endereco;
  link.download = `minhas-financas-${dataDeHoje()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(endereco), 10000);
  mostrarAviso('Backup exportado 💜 Guarde o arquivo em um lugar seguro.');
}

// Confere cada item do arquivo e devolve dados limpos.
// Se algo estiver errado, para com um erro e nada é alterado no app.
function lerBackup(texto) {
  const conferir = (condicao, problema) => {
    if (!condicao) throw new Error(problema);
  };
  const dinheiroValido = valor => Number.isSafeInteger(valor) && valor >= 0;
  const textoValido = valor => typeof valor === 'string';
  const mesValido = valor => /^20\d\d-(0[1-9]|1[0-2])$/.test(valor);
  const dataValida = valor => {
    if (!/^20\d\d-\d\d-\d\d$/.test(valor) || !mesValido(valor.slice(0, 7))) return false;
    const [ano, mes, dia] = valor.split('-').map(Number);
    const ultimoDiaDoMes = new Date(ano, mes, 0).getDate();
    return dia >= 1 && dia <= ultimoDiaDoMes;
  };

  const backup = JSON.parse(texto);
  conferir(backup && backup.app === 'app-financas' && [1, 2].includes(backup.versao) && backup.dados, 'não é um backup deste app');
  // Backups da versão 1 são de antes das contas fixas existirem
  const { movimentacoes, contasFixas = [], caixinhas, meta } = backup.dados;
  conferir(Array.isArray(movimentacoes) && Array.isArray(contasFixas) && Array.isArray(caixinhas) && meta, 'faltam partes do backup');
  conferir(dinheiroValido(meta.valorAlvo) && dinheiroValido(meta.saldoInicial) && mesValido(meta.prazo), 'meta inválida');

  // Cada conta ganha um id novo; o mapa lembra qual era o antigo,
  // para os pagamentos continuarem ligados à conta certa.
  const idsNovos = new Map();
  const contasConferidas = contasFixas.map(item => {
    conferir(item && textoValido(item.id) && textoValido(item.nome) && dinheiroValido(item.valor) && item.valor > 0
      && textoValido(item.categoria) && Number.isInteger(item.dia) && item.dia >= 1 && item.dia <= 31
      && mesValido(item.mesInicial) && Array.isArray(item.mesesPulados) && item.mesesPulados.every(mesValido), 'conta fixa inválida');
    idsNovos.set(item.id, criarId());
    return {
      id: idsNovos.get(item.id), nome: item.nome, valor: item.valor, categoria: item.categoria,
      dia: item.dia, mesInicial: item.mesInicial, mesesPulados: item.mesesPulados
    };
  });

  return {
    contasFixas: contasConferidas,
    movimentacoes: movimentacoes.map(item => {
      conferir(item && ['entrada', 'saida'].includes(item.tipo) && dinheiroValido(item.valor) && item.valor > 0
        && textoValido(item.categoria) && textoValido(item.descricao) && dataValida(item.data), 'movimentação inválida');
      const movimentacao = {
        id: criarId(), tipo: item.tipo, valor: item.valor,
        categoria: item.categoria, descricao: item.descricao, data: item.data
      };
      if (idsNovos.has(item.contaFixaId) && mesValido(item.mesDaConta)) {
        movimentacao.contaFixaId = idsNovos.get(item.contaFixaId);
        movimentacao.mesDaConta = item.mesDaConta;
      }
      return movimentacao;
    }),
    caixinhas: caixinhas.map(item => {
      conferir(item && textoValido(item.nome) && textoValido(item.icone) && dinheiroValido(item.valorAlvo) && item.valorAlvo > 0
        && dinheiroValido(item.guardado) && (item.prazo === '' || dataValida(item.prazo)), 'caixinha inválida');
      return {
        id: criarId(), nome: item.nome, icone: item.icone,
        valorAlvo: item.valorAlvo, guardado: item.guardado, prazo: item.prazo
      };
    }),
    meta: { valorAlvo: meta.valorAlvo, prazo: meta.prazo, saldoInicial: meta.saldoInicial }
  };
}

async function importarBackup(arquivo) {
  let dadosDoBackup;
  try {
    dadosDoBackup = lerBackup(await arquivo.text());
  } catch (erro) {
    console.warn('Backup recusado:', erro.message);
    return mostrarAviso('Este arquivo não é um backup válido deste app. Seus dados não mudaram.');
  }

  const trocarPeloBackup = () => {
    dados = dadosDoBackup;
    mesSelecionado = mesDeHoje();
    telaAtual = 'visao-geral';
    salvarEDesenhar('Backup importado 💜');
    window.scrollTo(0, 0);
  };

  if (!temDados()) return trocarPeloBackup();
  const conteudo = contar(dadosDoBackup.movimentacoes.length, 'movimentação', 'movimentações')
    + ', ' + contar(dadosDoBackup.contasFixas.length, 'conta fixa', 'contas fixas')
    + ' e ' + contar(dadosDoBackup.caixinhas.length, 'caixinha', 'caixinhas');
  pedirConfirmacao('Trocar pelos dados do backup?', `O arquivo tem ${conteudo}. Tudo o que está no app agora será substituído. Não dá para desfazer.`, 'Substituir', trocarPeloBackup);
}

buscarElemento('#arquivo-backup').addEventListener('change', evento => {
  const arquivo = evento.target.files[0];
  if (arquivo) importarBackup(arquivo);
  evento.target.value = ''; // permite escolher o mesmo arquivo de novo
});


/* ============================================================
   14. CLIQUES E INÍCIO DO APP
   ============================================================ */

// Cada botão do HTML tem um data-acao="...". Aqui está o que cada um faz.
const ACOES = {
  'trocar-tela': botao => {
    telaAtual = botao.dataset.tela;
    desenharApp();
    window.scrollTo(0, 0);
  },
  'mudar-mes': botao => {
    const passo = botao.dataset.passo;
    mesSelecionado = somarMeses(mesSelecionado, Number(passo));
    desenharApp();
    // A tela foi redesenhada: devolve o foco para o mesmo botão
    buscarElemento(`#tela-${telaAtual} [data-passo="${passo}"]`).focus();
  },
  'nova-movimentacao': () => abrirMovimentacao(),
  'editar-movimentacao': botao => abrirMovimentacao(botao.dataset.id),
  'excluir-movimentacao': botao => excluirMovimentacao(botao.dataset.id),
  'nova-conta': () => abrirConta(),
  'editar-conta': botao => abrirConta(botao.dataset.id),
  'excluir-conta': botao => excluirConta(botao.dataset.id),
  'pagar-conta': botao => abrirPagamento(botao.dataset.id, botao.dataset.mes),
  'pular-conta': botao => pularConta(botao.dataset.id, botao.dataset.mes),
  'desfazer-conta': botao => desfazerConta(botao.dataset.id),
  'nova-caixinha': botao => abrirCaixinha(null, SUGESTOES_DE_CAIXINHA[botao.dataset.sugestao]),
  'editar-caixinha': botao => abrirCaixinha(botao.dataset.id),
  'excluir-caixinha': botao => excluirCaixinha(botao.dataset.id),
  'guardar': botao => abrirGuardarOuResgatar(botao.dataset.id, 'guardar'),
  'resgatar': botao => abrirGuardarOuResgatar(botao.dataset.id, 'resgatar'),
  'editar-meta': () => abrirMeta(),
  'carregar-exemplo': () => carregarExemplo(),
  'exportar-backup': () => exportarBackup(),
  'importar-backup': () => buscarElemento('#arquivo-backup').click(),
  'apagar-tudo': () => apagarTudo(),
  'fechar-janela': botao => botao.closest('dialog').close()
};

// Um único "ouvinte" cuida de todos os cliques da página
document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-acao]');
  if (botao) ACOES[botao.dataset.acao](botao);
});

// Ao sair de um campo de dinheiro, arruma o valor: "1500" vira "1.500,00"
document.addEventListener('focusout', evento => {
  if (!evento.target.classList.contains('campo-dinheiro')) return;
  const valor = lerDinheiro(evento.target.value);
  if (valor !== null) evento.target.value = formatarParaCampo(valor);
});

// Se o app estiver aberto em duas abas, uma acompanha a outra
window.addEventListener('storage', evento => {
  if (evento.key !== CHAVE_DOS_DADOS) return;
  dados = carregarDados();
  desenharApp();
});

// Se o app ficou aberto de um dia para o outro, atualiza os avisos ao voltar para ele
let diaDoDesenho = dataDeHoje();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || diaDoDesenho === dataDeHoje()) return;
  diaDoDesenho = dataDeHoje();
  desenharApp();
});

desenharApp();

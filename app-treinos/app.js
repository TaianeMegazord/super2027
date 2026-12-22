/* ============================================================
   TREINOS27

   Como o app funciona, em 3 passos:
     1. Os dados ficam em um objeto (e são salvos no navegador).
     2. As funções "tela..." transformam os dados em HTML.
     3. Quando você toca em algo, os dados mudam, são salvos
        e a tela é desenhada de novo.

   Partes deste arquivo:
     1. Configurações               9. Tela: Treinos
     2. HTML seguro                10. Tela: Corrida
     3. Datas, números e textos    11. Tela: Metas
     4. Conferir os dados          12. Tela: Corpo
     5. Guardar e carregar         13. Janelas e formulários
     6. Cálculos                   14. Backup
     7. Gráficos em SVG            15. Modo de demonstração
     8. Tela: Painel               16. Cliques e início do app

   Importante: nenhum total fica guardado. Tudo o que aparece nos
   gráficos é calculado na hora, a partir dos registros.
   ============================================================ */


/* ============================================================
   1. CONFIGURAÇÕES (fáceis de mudar)
   ============================================================ */

const CHAVE_DOS_DADOS = 'app-treinos-dados';
const VERSAO_DOS_DADOS = 1;
const PRIMEIRO_DIA_DA_SEMANA = 1; // 0 = domingo, 1 = segunda-feira
const TREINOS_POR_PAGINA = 40;
const SEMANAS_DO_GRAFICO = 12;

// Lembrete de backup
const DIAS_ENTRE_BACKUPS = 30;
const DIAS_AO_ADIAR_BACKUP = 7;
const REGISTROS_PARA_O_PRIMEIRO_BACKUP = 5;

// Plano mínimo: sugestão inicial e limite de minutos
const MINUTOS_DO_PLANO_MINIMO = 10;
const MAXIMO_DO_PLANO_MINIMO = 30;

// Nos primeiros dias do mês, o painel convida a ver a retrospectiva do mês anterior
const DIAS_DE_CONVITE_DA_RETROSPECTIVA = 7;

// Não mude um "id" que já esteja em uso: é ele que fica salvo.
// "km" diz se a distância é pedida: 'obrigatorio', 'opcional' ou nada.
const MODALIDADES = [
  { id: 'musculacao', nome: 'Musculação', cor: '#7c5cc4' },
  { id: 'caminhada', nome: 'Caminhada', cor: '#6cbf7b', km: 'opcional' },
  { id: 'corrida', nome: 'Corrida', cor: '#d4386c', km: 'obrigatorio' },
  { id: 'escada', nome: 'Escada', cor: '#d39a2d' },
  { id: 'tenis', nome: 'Tênis', cor: '#a9c22f' },
  { id: 'futebol', nome: 'Futebol', cor: '#1f6f54' },
  { id: 'hot-yoga', nome: 'Hot yoga', cor: '#ec7d45' },
  { id: 'hot-pilates', nome: 'Hot pilates', cor: '#9a2b42' },
  { id: 'pilates', nome: 'Pilates', cor: '#c79be8' },
  { id: 'spinning', nome: 'Spinning', cor: '#2672bd' },
  { id: 'yoga', nome: 'Yoga', cor: '#3fb8b0' },
  { id: 'danca', nome: 'Dança', cor: '#f2a0c4' },
  { id: 'outra', nome: 'Outra', cor: '#8a8494', km: 'opcional' }
];

const TIPOS_DE_CORRIDA = {
  continuo: 'Contínuo',
  intervalado: 'Intervalado',
  'corrida-caminhada': 'Corrida com caminhada'
};

const MEDIDAS_INICIAIS = [
  { id: 'cintura', nome: 'Cintura' },
  { id: 'abdomen', nome: 'Abdômen' },
  { id: 'quadril', nome: 'Quadril' },
  { id: 'braco', nome: 'Braço' },
  { id: 'coxa', nome: 'Coxa' }
];

// Cada tipo de meta sabe se calcular a partir das atividades do período.
// periodo: 'semana', 'mes' ou 'sempre' (olha todos os registros).
const TIPOS_DE_META = {
  'dias-semana': {
    nome: 'Treinar X dias por semana', rotulo: 'Quantos dias por semana?', periodo: 'semana',
    unidade: ['dia', 'dias'], inteiro: true, maximo: 7,
    titulo: alvo => `Treinar ${alvo} por semana`,
    calcular: atividades => contarDiasAtivos(atividades)
  },
  'horas-mes': {
    nome: 'Acumular X horas no mês', rotulo: 'Quantas horas no mês?', periodo: 'mes',
    unidade: ['hora', 'horas'], maximo: 700,
    titulo: alvo => `Acumular ${alvo} no mês`,
    calcular: atividades => somarMinutos(atividades) / 60
  },
  'km-corrida-semana': {
    nome: 'Correr X km por semana', rotulo: 'Quantos km por semana?', periodo: 'semana',
    unidade: ['km', 'km'], maximo: 1000,
    titulo: alvo => `Correr ${alvo} por semana`,
    calcular: atividades => somarKm(atividades.filter(ehCorrida))
  },
  'vezes-corrida-semana': {
    nome: 'Correr X vezes por semana', rotulo: 'Quantas vezes por semana?', periodo: 'semana',
    unidade: ['vez', 'vezes'], inteiro: true, maximo: 21,
    titulo: alvo => `Correr ${alvo} por semana`,
    calcular: atividades => atividades.filter(ehCorrida).length
  },
  'horas-corrida-mes': {
    nome: 'Correr X horas no mês', rotulo: 'Quantas horas no mês?', periodo: 'mes',
    unidade: ['hora', 'horas'], maximo: 700,
    titulo: alvo => `Correr ${alvo} no mês`,
    calcular: atividades => somarMinutos(atividades.filter(ehCorrida)) / 60
  },
  'vezes-musculacao-semana': {
    nome: 'Fazer musculação X vezes por semana', rotulo: 'Quantas vezes por semana?', periodo: 'semana',
    unidade: ['vez', 'vezes'], inteiro: true, maximo: 21,
    titulo: alvo => `Fazer musculação ${alvo} por semana`,
    calcular: atividades => atividades.filter(a => a.modalidade === 'musculacao').length
  },
  'distancia-corrida': {
    nome: 'Completar uma corrida de X km', rotulo: 'Qual distância, em km?', periodo: 'sempre',
    unidade: ['km', 'km'], maximo: 500,
    titulo: alvo => `Completar uma corrida de ${alvo}`,
    calcular: atividades => maiorValor(atividades.filter(ehCorrida).map(a => a.km))
  }
};


/* ============================================================
   2. HTML SEGURO

   Todo HTML do app é montado com html`...`. O que entra com ${...}
   tem os caracteres especiais trocados (< vira &lt;), então um texto
   digitado por você nunca é entendido como código pelo navegador.
   ============================================================ */

class HtmlSeguro {
  constructor(texto) { this.texto = texto; }
}

function escapar(valor) {
  return String(valor)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function paraHtml(valor) {
  if (valor === null || valor === undefined || valor === false) return '';
  if (Array.isArray(valor)) return valor.map(paraHtml).join('');
  if (valor instanceof HtmlSeguro) return valor.texto;
  return escapar(valor);
}

function html(partes, ...valores) {
  return new HtmlSeguro(partes.reduce((resultado, parte, i) => resultado + paraHtml(valores[i - 1]) + parte));
}

// Único lugar do app que escreve HTML na página
function colocarNaTela(elemento, conteudo) {
  if (!(conteudo instanceof HtmlSeguro)) throw new Error('Use html`...` para montar o conteúdo.');
  elemento.innerHTML = conteudo.texto;
}

function buscar(seletor) {
  return document.querySelector(seletor);
}

function icone(nome) {
  return html`<svg class="icone" aria-hidden="true"><use href="#icone-${nome}"/></svg>`;
}


/* ============================================================
   3. DATAS, NÚMEROS E TEXTOS
   Datas são guardadas como texto no formato '2027-01-31'. Assim dá
   para comparar com < e > e não há confusão de fuso horário.
   ============================================================ */

function doisDigitos(numero) {
  return String(numero).padStart(2, '0');
}

function textoDaData(data) {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
}

// Usa o meio-dia para o horário de verão nunca mudar o dia
function paraData(texto) {
  const [ano, mes, dia] = texto.split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12);
}

function hoje() {
  return textoDaData(new Date());
}

function horaDeAgora() {
  const agora = new Date();
  return `${doisDigitos(agora.getHours())}:${doisDigitos(agora.getMinutes())}`;
}

function somarDias(texto, dias) {
  const data = paraData(texto);
  data.setDate(data.getDate() + dias);
  return textoDaData(data);
}

function somarMeses(mes, quantidade) { // mes no formato '2027-01'
  const data = paraData(mes + '-01');
  data.setMonth(data.getMonth() + quantidade);
  return textoDaData(data).slice(0, 7);
}

function diasEntre(inicio, fim) {
  return Math.round((paraData(fim) - paraData(inicio)) / 86400000);
}

function inicioDaSemana(texto) {
  const diasDepoisDoInicio = (paraData(texto).getDay() - PRIMEIRO_DIA_DA_SEMANA + 7) % 7;
  return somarDias(texto, -diasDepoisDoInicio);
}

// Primeiro e último dia da semana, do mês ou do ano que contém a data
function limitesDoPeriodo(periodo, data = hoje()) {
  if (periodo === 'semana') {
    const inicio = inicioDaSemana(data);
    return { inicio, fim: somarDias(inicio, 6) };
  }
  if (periodo === 'mes') {
    const mes = data.slice(0, 7);
    return { inicio: mes + '-01', fim: somarDias(somarMeses(mes, 1) + '-01', -1) };
  }
  if (periodo === 'ano') {
    const ano = data.slice(0, 4);
    return { inicio: ano + '-01-01', fim: ano + '-12-31' };
  }
  return { inicio: '0000-01-01', fim: '9999-12-31' };
}

function formatarData(texto, opcoes = { day: '2-digit', month: '2-digit', year: 'numeric' }) {
  return paraData(texto).toLocaleDateString('pt-BR', opcoes);
}

function dataPorExtenso(texto) {
  return formatarData(texto, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function dataCurta(texto) {
  return formatarData(texto, { day: '2-digit', month: '2-digit' });
}

function nomeDoMes(mes) {
  return formatarData(mes + '-01', { month: 'long', year: 'numeric' });
}

function formatarNumero(numero, casas = 1) {
  return numero.toLocaleString('pt-BR', { maximumFractionDigits: casas });
}

function formatarKm(km) {
  return formatarNumero(km, 2) + ' km';
}

// 200 vira "3h 20min"
function formatarDuracao(minutos) {
  const total = Math.round(minutos);
  if (minutos > 0 && total === 0) return 'menos de 1 min';
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  if (!horas) return `${resto} min`;
  return resto ? `${horas}h ${resto}min` : `${horas}h`;
}

// Tempo exato de uma atividade, com segundos quando houver
function formatarTempo(atividade) {
  if (!atividade.segundos) return formatarDuracao(atividade.minutos);
  const horas = Math.floor(atividade.minutos / 60);
  return `${horas ? horas + 'h ' : ''}${atividade.minutos % 60}min ${doisDigitos(atividade.segundos)}s`;
}

// 6.5 minutos por km vira "6:30"
function formatarRitmo(minutosPorKm) {
  const segundos = Math.round(minutosPorKm * 60);
  return `${Math.floor(segundos / 60)}:${doisDigitos(segundos % 60)}`;
}

function plural(quantidade, singular, nomePlural) {
  return `${formatarNumero(quantidade, 2)} ${quantidade > 0 && quantidade < 2 ? singular : nomePlural}`;
}

function juntarComE(textos) {
  return new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(textos);
}

// Aceita "5,2" e "5.2". Campo vazio vira null e texto inválido vira NaN.
function lerNumero(texto) {
  const limpo = String(texto ?? '').trim().replace(',', '.');
  if (!limpo) return null;
  return /^\d+(\.\d+)?$/.test(limpo) ? Number(limpo) : NaN;
}

function criarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}


/* ============================================================
   4. CONFERIR OS DADOS
   Usado ao abrir o app e ao importar um backup. Confere item por
   item e devolve uma cópia limpa. Se algo estiver errado, dá erro.
   ============================================================ */

function criarDadosVazios() {
  return {
    versao: VERSAO_DOS_DADOS,
    // { id, data: '2027-01-31', hora: '07:30' ou '', observacao, atividades: [
    //   { modalidade, minutos, segundos, esforco: 1 a 10, km: número ou null,
    //     tipoCorrida, local,                                       (só na corrida)
    //     exercicios: [{ nome, series: [{ repeticoes, carga }] }] } (só na musculação)
    // ] }
    treinos: [],
    // ['2027-01-31', ...]
    descansos: [],
    // { id, tipo, alvo, situacao: 'ativa', 'concluida' ou 'arquivada', criadaEm,
    //   encerradaEm: data ou '', comemoradaEm: início do último período comemorado ou '' }
    metas: [],
    corpo: {
      medidas: MEDIDAS_INICIAIS.map(medida => ({ ...medida })), // { id, nome }
      registros: [] // { id, data, peso: número ou null, valores: { cintura: 70 }, observacao }
    },
    distanciaAlvo: 10,
    // A versão pequenininha do treino: { modalidade, minutos, descricao } ou null
    planoMinimo: null,
    // Datas do último backup exportado e do adiamento do lembrete (ou ''),
    // e se algo mudou depois do último backup
    backup: { ultimoEm: '', adiadoAte: '', temNovidades: false }
  };
}

function exigir(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}

function conferirTexto(valor, tamanhoMaximo, nome) {
  exigir(typeof valor === 'string' && valor.length <= tamanhoMaximo, `${nome} com formato inesperado`);
  return valor;
}

function conferirNumero(valor, minimo, maximo, nome) {
  exigir(typeof valor === 'number' && Number.isFinite(valor) && valor >= minimo && valor <= maximo, `${nome} com valor inesperado`);
  return valor;
}

function conferirInteiro(valor, minimo, maximo, nome) {
  exigir(Number.isInteger(valor), `${nome} com valor inesperado`);
  return conferirNumero(valor, minimo, maximo, nome);
}

function conferirLista(valor, nome) {
  exigir(Array.isArray(valor), `lista de ${nome} ausente`);
  return valor;
}

function conferirData(valor) {
  const valida = typeof valor === 'string' && /^(19|20)\d\d-\d\d-\d\d$/.test(valor) && textoDaData(paraData(valor)) === valor;
  exigir(valida, 'uma data inválida');
  return valor;
}

function conferirId(valor) {
  exigir(typeof valor === 'string' && /^[\w-]{1,60}$/.test(valor) && valor !== '__proto__', 'um identificador inválido');
  return valor;
}

function conferirIdsUnicos(lista) {
  exigir(new Set(lista.map(item => item.id)).size === lista.length, 'registros repetidos');
  return lista;
}

function conferirObjeto(valor, nome) {
  exigir(valor && typeof valor === 'object' && !Array.isArray(valor), `${nome} com formato inesperado`);
  return valor;
}

function conferirAtividade(atividade) {
  conferirObjeto(atividade, 'atividade');
  const modalidade = MODALIDADES.find(m => m.id === atividade.modalidade);
  exigir(modalidade, 'uma modalidade desconhecida');

  const limpa = {
    modalidade: modalidade.id,
    minutos: conferirInteiro(atividade.minutos, 0, 1440, 'duração'),
    segundos: conferirInteiro(atividade.segundos ?? 0, 0, 59, 'duração'),
    esforco: conferirInteiro(atividade.esforco, 1, 10, 'esforço'),
    km: null
  };
  exigir(limpa.minutos + limpa.segundos > 0, 'uma atividade sem duração');

  if (modalidade.km === 'obrigatorio' || (modalidade.km && atividade.km != null)) {
    limpa.km = conferirNumero(atividade.km, 0.01, 500, 'distância');
  }
  if (modalidade.id === 'corrida') {
    exigir(Object.hasOwn(TIPOS_DE_CORRIDA, atividade.tipoCorrida), 'um tipo de corrida desconhecido');
    limpa.tipoCorrida = atividade.tipoCorrida;
    limpa.local = conferirTexto(atividade.local ?? '', 80, 'local');
  }
  if (modalidade.id === 'musculacao') {
    limpa.exercicios = conferirLista(atividade.exercicios ?? [], 'exercícios').map(exercicio => ({
      nome: conferirTexto(conferirObjeto(exercicio, 'exercício').nome, 60, 'exercício'),
      series: conferirLista(exercicio.series, 'séries').map(serie => ({
        repeticoes: conferirInteiro(conferirObjeto(serie, 'série').repeticoes, 1, 1000, 'repetições'),
        carga: conferirNumero(serie.carga, 0, 1000, 'carga')
      }))
    }));
  }
  return limpa;
}

function conferirMeta(meta) {
  conferirObjeto(meta, 'meta');
  exigir(Object.hasOwn(TIPOS_DE_META, meta.tipo), 'um tipo de meta desconhecido');
  exigir(['ativa', 'concluida', 'arquivada'].includes(meta.situacao), 'uma meta com situação desconhecida');
  const tipo = TIPOS_DE_META[meta.tipo];
  const conferirAlvo = tipo.inteiro ? conferirInteiro : conferirNumero;
  return {
    id: conferirId(meta.id),
    tipo: meta.tipo,
    alvo: conferirAlvo(meta.alvo, tipo.inteiro ? 1 : 0.1, tipo.maximo, 'meta'),
    situacao: meta.situacao,
    criadaEm: conferirData(meta.criadaEm),
    encerradaEm: meta.encerradaEm ? conferirData(meta.encerradaEm) : '',
    comemoradaEm: meta.comemoradaEm ? conferirTexto(meta.comemoradaEm, 10, 'meta') : ''
  };
}

// Dados salvos antes de existir o lembrete não têm esta parte
function conferirBackup(backup, temRegistros) {
  if (backup === undefined) return { ultimoEm: '', adiadoAte: '', temNovidades: temRegistros };
  conferirObjeto(backup, 'backup');
  return {
    ultimoEm: backup.ultimoEm ? conferirData(backup.ultimoEm) : '',
    adiadoAte: backup.adiadoAte ? conferirData(backup.adiadoAte) : '',
    temNovidades: Boolean(backup.temNovidades)
  };
}

function conferirPlanoMinimo(plano) {
  if (plano == null) return null; // dados salvos antes de existir o plano mínimo
  conferirObjeto(plano, 'plano mínimo');
  exigir(modalidadeDe(plano.modalidade), 'uma modalidade desconhecida');
  return {
    modalidade: plano.modalidade,
    minutos: conferirInteiro(plano.minutos, 1, MAXIMO_DO_PLANO_MINIMO, 'plano mínimo'),
    descricao: conferirTexto(plano.descricao, 120, 'plano mínimo')
  };
}

function conferirDados(dados) {
  conferirObjeto(dados, 'arquivo');
  exigir(Number.isInteger(dados.versao), 'versão ausente');
  exigir(dados.versao <= VERSAO_DOS_DADOS, 'dados de uma versão mais nova do app');

  const corpo = conferirObjeto(dados.corpo, 'corpo');
  const medidas = conferirIdsUnicos(conferirLista(corpo.medidas, 'medidas').map(medida => ({
    id: conferirId(conferirObjeto(medida, 'medida').id),
    nome: conferirTexto(medida.nome, 40, 'medida')
  })));

  return {
    versao: VERSAO_DOS_DADOS,
    treinos: conferirIdsUnicos(conferirLista(dados.treinos, 'treinos').map(treino => {
      conferirObjeto(treino, 'treino');
      const atividades = conferirLista(treino.atividades, 'atividades').map(conferirAtividade);
      exigir(atividades.length > 0, 'um treino sem atividades');
      exigir(treino.hora === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(treino.hora), 'uma hora inválida');
      return {
        id: conferirId(treino.id), data: conferirData(treino.data), hora: treino.hora,
        observacao: conferirTexto(treino.observacao, 500, 'observação'), atividades
      };
    })),
    descansos: [...new Set(conferirLista(dados.descansos, 'descansos').map(conferirData))],
    metas: conferirIdsUnicos(conferirLista(dados.metas, 'metas').map(conferirMeta)),
    corpo: {
      medidas,
      registros: conferirIdsUnicos(conferirLista(corpo.registros, 'registros do corpo').map(registro => {
        conferirObjeto(registro, 'registro do corpo');
        const valoresSalvos = conferirObjeto(registro.valores, 'medidas');
        const valores = {};
        for (const { id } of medidas) {
          if (Object.hasOwn(valoresSalvos, id)) valores[id] = conferirNumero(valoresSalvos[id], 1, 500, 'medida');
        }
        return {
          id: conferirId(registro.id), data: conferirData(registro.data),
          peso: registro.peso == null ? null : conferirNumero(registro.peso, 1, 500, 'peso'),
          valores, observacao: conferirTexto(registro.observacao, 500, 'observação')
        };
      }))
    },
    distanciaAlvo: conferirNumero(dados.distanciaAlvo, 0.1, 500, 'distância-alvo'),
    planoMinimo: conferirPlanoMinimo(dados.planoMinimo),
    backup: conferirBackup(dados.backup, dados.treinos.length + corpo.registros.length > 0)
  };
}


/* ============================================================
   5. GUARDAR E CARREGAR (localStorage)
   ============================================================ */

let meusDados = criarDadosVazios();
let dadosFicticios = null;     // só existe durante o modo de demonstração
let textoComProblema = null;   // guarda os dados salvos quando não dá para lê-los
let armazenamentoBloqueado = false;

// O que está na tela
let telaAtual = 'painel';
let periodoDoPainel = 'semana';
let mesDoCalendario = hoje().slice(0, 7);
let filtroDePeriodo = 'tudo';
let filtroDeModalidade = '';
let visaoDosTreinos = 'historico'; // ou 'cargas'
let exercicioEscolhido = '';
let treinosVisiveis = TREINOS_POR_PAGINA;
let diaDesenhado = hoje();

// Os dados que aparecem na tela: os seus ou os da demonstração
function dadosAtuais() {
  return dadosFicticios || meusDados;
}

function carregarDados() {
  let texto = null;
  textoComProblema = null;
  try {
    texto = localStorage.getItem(CHAVE_DOS_DADOS);
  } catch (erro) {
    armazenamentoBloqueado = true;
  }
  meusDados = criarDadosVazios();
  if (texto === null) return;
  try {
    meusDados = conferirDados(JSON.parse(texto));
  } catch (erro) {
    console.warn('Não consegui ler os dados salvos:', erro);
    textoComProblema = texto; // nada é apagado: a pessoa decide o que fazer
  }
}

function guardarNoNavegador(dados, { avisar = true } = {}) {
  try {
    localStorage.setItem(CHAVE_DOS_DADOS, JSON.stringify(dados));
    return true;
  } catch (erro) {
    console.warn('Não consegui salvar:', erro);
    if (!avisar) return false;
    const cheio = erro.name === 'QuotaExceededError' || erro.name === 'NS_ERROR_DOM_QUOTA_REACHED';
    mostrarAviso(cheio
      ? 'O espaço do navegador está cheio e não consegui salvar esta mudança. O que já estava salvo continua aqui. Exporte um backup em "Dados" e libere espaço no navegador.'
      : 'Não consegui salvar: o navegador está bloqueando o armazenamento. Confira se você não está em uma janela anônima.', 12000);
    return false;
  }
}

// Toda mudança passa por aqui. A mudança é feita em uma cópia: se não
// der para salvar, os dados de antes continuam valendo.
function mudarDados(fazerMudanca, { comemorar = true } = {}) {
  const copia = structuredClone(dadosAtuais());
  fazerMudanca(copia);
  copia.backup.temNovidades = true;
  const alcancadas = atualizarMetas(copia);

  if (dadosFicticios) {
    dadosFicticios = copia;
  } else {
    if (!guardarNoNavegador(copia)) return false;
    meusDados = copia;
  }
  desenharApp();
  if (comemorar && alcancadas.length) setTimeout(() => abrirComemoracao(alcancadas), 200);
  return true;
}


/* ============================================================
   6. CÁLCULOS (sempre a partir dos registros)
   ============================================================ */

function modalidadeDe(id) {
  return MODALIDADES.find(modalidade => modalidade.id === id);
}

function ehCorrida(atividade) {
  return atividade.modalidade === 'corrida';
}

function minutosDe(atividade) {
  return atividade.minutos + atividade.segundos / 60;
}

function somar(numeros) {
  return numeros.reduce((total, numero) => total + numero, 0);
}

function maiorValor(numeros) {
  return numeros.reduce((maior, numero) => Math.max(maior, numero), 0);
}

function somarMinutos(atividades) {
  return somar(atividades.map(minutosDe));
}

function somarKm(atividades) {
  return somar(atividades.map(atividade => atividade.km || 0));
}

function contarDiasAtivos(atividades) {
  return new Set(atividades.map(atividade => atividade.data)).size;
}

function ritmoDe(corrida) {
  return minutosDe(corrida) / corrida.km;
}

// Do mais antigo para o mais novo
function porData(a, b) {
  return (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''));
}

// Todas as atividades em uma lista só, cada uma sabendo de qual treino veio
function listarAtividades(treinos) {
  return treinos.flatMap(treino => treino.atividades.map(atividade => (
    { ...atividade, treinoId: treino.id, data: treino.data, hora: treino.hora }
  )));
}

function atividadesEntre(atividades, { inicio, fim }) {
  return atividades.filter(atividade => atividade.data >= inicio && atividade.data <= fim);
}

// [{ modalidade, minutos }], da maior para a menor
function tempoPorModalidade(atividades) {
  return MODALIDADES
    .map(modalidade => ({ modalidade, minutos: somarMinutos(atividades.filter(a => a.modalidade === modalidade.id)) }))
    .filter(item => item.minutos > 0)
    .sort((a, b) => b.minutos - a.minutos);
}

// ----- Exercícios -----

// "Agachamento", "agachamento " e "AGACHAMENTO" contam como o mesmo exercício
function chaveDoExercicio(nome) {
  return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

// [{ chave, nome, dias: [{ data, carga, repeticoes }] }], do mais registrado para o menos.
// Cada dia guarda a maior carga usada nele. Séries sem carga ficam de fora.
function evolucaoDosExercicios(treinos) {
  const exercicios = new Map();
  for (const treino of [...treinos].sort(porData)) {
    for (const { nome, series } of treino.atividades.flatMap(atividade => atividade.exercicios || [])) {
      const chave = chaveDoExercicio(nome);
      for (const { carga, repeticoes } of series) {
        if (!carga) continue;
        if (!exercicios.has(chave)) exercicios.set(chave, { chave, nome, dias: [] });
        const exercicio = exercicios.get(chave);
        exercicio.nome = nome; // vale o jeito mais recente de escrever
        let dia = exercicio.dias[exercicio.dias.length - 1];
        if (dia?.data !== treino.data) {
          dia = { data: treino.data, carga: 0, repeticoes: 0 };
          exercicio.dias.push(dia);
        }
        // Com a mesma carga, fica a série com mais repetições
        if (carga > dia.carga || (carga === dia.carga && repeticoes > dia.repeticoes)) Object.assign(dia, { carga, repeticoes });
      }
    }
  }
  return [...exercicios.values()].sort((x, y) => y.dias.length - x.dias.length || x.nome.localeCompare(y.nome, 'pt-BR'));
}

// ----- Metas -----

function alcancou(valor, alvo) {
  return valor + 0.000001 >= alvo; // folga para somas como 0,1 + 0,2
}

// Metas encerradas mostram o período em que foram encerradas
function progressoDaMeta(meta, treinos) {
  const tipo = TIPOS_DE_META[meta.tipo];
  const limites = limitesDoPeriodo(tipo.periodo, meta.encerradaEm || hoje());
  const valor = tipo.calcular(atividadesEntre(listarAtividades(treinos), limites));
  return { valor, fracao: alcancou(valor, meta.alvo) ? 1 : valor / meta.alvo, inicio: limites.inicio };
}

// Em quantas semanas (ou meses) a meta foi alcançada desde que foi criada
function contarPeriodosAlcancados(meta, treinos) {
  const tipo = TIPOS_DE_META[meta.tipo];
  if (tipo.periodo === 'sempre') return 0;
  const primeiroPeriodo = limitesDoPeriodo(tipo.periodo, meta.criadaEm).inicio;
  const ultimoDia = limitesDoPeriodo(tipo.periodo, meta.encerradaEm || hoje()).fim;
  const periodos = new Map();
  for (const atividade of listarAtividades(treinos)) {
    if (atividade.data < primeiroPeriodo || atividade.data > ultimoDia) continue;
    const { inicio } = limitesDoPeriodo(tipo.periodo, atividade.data);
    periodos.set(inicio, [...(periodos.get(inicio) || []), atividade]);
  }
  return [...periodos.values()].filter(lista => alcancou(tipo.calcular(lista), meta.alvo)).length;
}

function tituloDaMeta(meta) {
  const tipo = TIPOS_DE_META[meta.tipo];
  return tipo.titulo(plural(meta.alvo, ...tipo.unidade));
}

// Metas de semana e de mês continuam ativas e recomeçam a cada período.
// A meta de distância é concluída sozinha quando a corrida acontece.
// Devolve as metas que acabaram de ser alcançadas, para comemorar.
function atualizarMetas(dados) {
  const alcancadas = [];
  for (const meta of dados.metas) {
    if (meta.situacao === 'arquivada') continue;
    const { fracao, inicio } = progressoDaMeta(meta, dados.treinos);
    const completa = fracao === 1;

    if (TIPOS_DE_META[meta.tipo].periodo === 'sempre') {
      if (completa && meta.situacao === 'ativa') {
        Object.assign(meta, { situacao: 'concluida', encerradaEm: hoje() });
        alcancadas.push(meta);
      } else if (!completa && meta.situacao === 'concluida') {
        // A corrida foi editada ou excluída: a meta volta a ficar em andamento
        Object.assign(meta, { situacao: 'ativa', encerradaEm: '' });
      }
    } else if (meta.situacao === 'ativa') {
      if (completa && meta.comemoradaEm !== inicio) {
        meta.comemoradaEm = inicio;
        alcancadas.push(meta);
      } else if (!completa && meta.comemoradaEm === inicio) {
        meta.comemoradaEm = '';
      }
    }
  }
  return alcancadas;
}


/* ============================================================
   7. GRÁFICOS EM SVG
   As telas deixam um espaço <div data-grafico="nome">. Depois que a
   tela aparece, medimos a largura e desenhamos o gráfico no tamanho
   certo. Assim as letras não encolhem no celular.
   ============================================================ */

const PASSOS_COMUNS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];
const PASSOS_DO_RITMO = [5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600, 10800, 36000, 86400]; // segundos

let graficosDaTela = {}; // nome do gráfico: função que recebe a largura e devolve o SVG

function espacoDoGrafico(nome, desenhar) {
  graficosDaTela[nome] = desenhar;
  return html`<div class="grafico" data-grafico="${nome}"></div>`;
}

function desenharGraficos() {
  document.querySelectorAll('[data-grafico]').forEach(espaco => {
    colocarNaTela(espaco, graficosDaTela[espaco.dataset.grafico](Math.max(240, espaco.clientWidth)));
  });
}

// Escolhe marcas redondas para o eixo, com no máximo uns 4 intervalos
function escolherPasso(amplitude, passos) {
  return passos.find(passo => amplitude / passo <= 4) || amplitude / 4;
}

// barras: [{ rotulo, valor, dica }]. Rótulo vazio não é escrito.
function graficoDeBarras({ largura, barras, formatarValor, descricao }) {
  const altura = 230, esquerda = 44, topo = 24, base = altura - 28;
  const maior = maiorValor(barras.map(barra => barra.valor));
  const passo = escolherPasso(maior || 1, PASSOS_COMUNS);
  const maximo = Math.max(passo, Math.ceil(maior / passo - 0.000001) * passo);
  const alturaDe = valor => (valor / maximo) * (base - topo);
  const espaco = (largura - esquerda) / barras.length;
  const larguraDaBarra = Math.min(24, espaco * 0.66);
  const indiceDoMaior = maior > 0 ? barras.findIndex(barra => barra.valor === maior) : -1;
  const marcas = Array.from({ length: Math.round(maximo / passo) + 1 }, (_, i) => i * passo);

  return html`<svg width="${largura}" height="${altura}" role="img" aria-label="${descricao}">
    ${marcas.map(marca => html`
      <line class="linha-de-grade" x1="${esquerda}" x2="${largura}" y1="${base - alturaDe(marca)}" y2="${base - alturaDe(marca)}"/>
      <text x="${esquerda - 8}" y="${base - alturaDe(marca) + 4}" text-anchor="end">${formatarNumero(marca)}</text>`)}
    ${barras.map((barra, i) => {
      const meio = esquerda + espaco * (i + 0.5);
      const alto = barra.valor > 0 ? Math.max(3, alturaDe(barra.valor)) : 0;
      const raio = Math.min(4, larguraDaBarra / 2, alto);
      const x = meio - larguraDaBarra / 2;
      return html`<g>
        <rect class="area-do-toque" x="${esquerda + espaco * i}" y="${topo - 20}" width="${espaco}" height="${base - topo + 20}" data-dica="${barra.dica}"/>
        ${alto > 0 && html`<path class="barra-do-grafico" pointer-events="none" d="M${x} ${base}V${base - alto + raio}q0 ${-raio} ${raio} ${-raio}h${larguraDaBarra - 2 * raio}q${raio} 0 ${raio} ${raio}V${base}z"/>`}
        ${i === indiceDoMaior && html`<text class="valor-direto" x="${Math.min(meio, largura - 28)}" y="${base - alto - 7}" text-anchor="middle" pointer-events="none">${formatarValor(barra.valor)}</text>`}
        ${barra.rotulo && html`<text x="${meio}" y="${altura - 8}" text-anchor="middle">${barra.rotulo}</text>`}
      </g>`;
    })}
  </svg>`;
}

// pontos: [{ data, valor, dica }], em ordem de data.
// "inverter" coloca os valores menores em cima (bom para o ritmo).
function graficoDeLinha({ largura, pontos, inicio, fim, formatarMarca, passos = PASSOS_COMUNS, inverter, descricao }) {
  const altura = 230, esquerda = 48, direita = largura - 26, topo = 26, base = altura - 34;
  const valores = pontos.map(ponto => ponto.valor);
  const menorValor = Math.min(...valores), maximoValor = Math.max(...valores);
  const passo = escolherPasso(Math.max(maximoValor - menorValor, passos[0] * 2), passos);
  let minimo = Math.floor(menorValor / passo + 0.000001) * passo;
  let maximo = Math.ceil(maximoValor / passo - 0.000001) * passo;
  if (minimo === maximo) { minimo -= passo; maximo += passo; }

  const totalDeDias = diasEntre(inicio, fim);
  const xDe = data => totalDeDias ? esquerda + 12 + (diasEntre(inicio, data) / totalDeDias) * (direita - esquerda - 12) : (esquerda + direita) / 2;
  const yDe = valor => {
    const fracao = (valor - minimo) / (maximo - minimo);
    return inverter ? topo + fracao * (base - topo) : base - fracao * (base - topo);
  };
  const marcas = Array.from({ length: Math.round((maximo - minimo) / passo) + 1 }, (_, i) => minimo + i * passo);
  const lugares = pontos.map(ponto => ({ ...ponto, x: xDe(ponto.data), y: yDe(ponto.valor) }));
  const datasDoEixo = totalDeDias < 2 ? [...new Set([inicio, fim])] : [inicio, somarDias(inicio, Math.round(totalDeDias / 2)), fim];
  const mostrarAno = inicio.slice(0, 4) !== fim.slice(0, 4);
  const ultimo = lugares[lugares.length - 1];
  const penultimo = lugares[lugares.length - 2];
  // Com muitos registros, só o último ponto fica à vista: os outros aparecem ao tocar
  const apertado = (direita - esquerda) / pontos.length < 16;
  // O último valor vai para baixo quando a linha vem de cima, para não ficar sobre ela
  const valorEmbaixo = penultimo && penultimo.y < ultimo.y && ultimo.y + 20 < base;

  return html`<svg width="${largura}" height="${altura}" role="img" aria-label="${descricao}">
    ${marcas.map(marca => html`
      <line class="linha-de-grade" x1="${esquerda}" x2="${largura}" y1="${yDe(marca)}" y2="${yDe(marca)}"/>
      <text x="${esquerda - 8}" y="${yDe(marca) + 4}" text-anchor="end">${formatarMarca(marca)}</text>`)}
    ${datasDoEixo.map(data => html`<text x="${xDe(data)}" y="${altura - 6}" text-anchor="middle">${
      formatarData(data, { day: '2-digit', month: '2-digit', ...(mostrarAno && { year: '2-digit' }) })}</text>`)}
    <polyline class="linha-do-grafico" points="${lugares.map(lugar => `${lugar.x},${lugar.y}`).join(' ')}"/>
    ${lugares.map((lugar, i) => {
      // Cada ponto responde ao toque até a metade do caminho para o vizinho
      const comeco = i ? (lugares[i - 1].x + lugar.x) / 2 : esquerda;
      const final = i < lugares.length - 1 ? (lugar.x + lugares[i + 1].x) / 2 : largura;
      return html`<g>
        <rect class="area-do-toque" x="${comeco}" y="${topo - 14}" width="${Math.max(0, final - comeco)}" height="${base - topo + 14}" data-dica="${lugar.dica}"/>
        <line class="guia-do-ponto" x1="${lugar.x}" x2="${lugar.x}" y1="${topo}" y2="${base}" pointer-events="none"/>
        <circle class="ponto-do-grafico ${apertado && lugar !== ultimo ? 'discreto' : ''}" cx="${lugar.x}" cy="${lugar.y}" r="5" pointer-events="none"/>
      </g>`;
    })}
    <text class="valor-direto" x="${Math.min(ultimo.x, largura - 24)}" y="${valorEmbaixo ? ultimo.y + 21 : ultimo.y - 11}" text-anchor="middle" pointer-events="none">${formatarMarca(ultimo.valor)}</text>
  </svg>`;
}

// O círculo tem pathLength 100, então cada fatia é uma porcentagem
function rosca(itens) {
  const total = somar(itens.map(item => item.minutos));
  const vao = itens.length > 1 ? 0.5 : 0; // espacinho entre as fatias
  let jaDesenhado = 0;
  return html`<svg class="rosca" viewBox="0 0 190 190" role="img" aria-label="${'Tempo por modalidade: ' +
      itens.map(item => `${item.modalidade.nome} ${porcentagem(item.minutos, total)}`).join(', ')}">
    ${itens.map(item => {
      const fatia = (item.minutos / total) * 100;
      const inicio = jaDesenhado;
      jaDesenhado += fatia;
      return html`<circle cx="95" cy="95" r="80" pathLength="100" stroke="${item.modalidade.cor}" transform="rotate(-90 95 95)"
        stroke-dasharray="${Math.max(0.4, fatia - vao)} 200" stroke-dashoffset="${-inicio}"
        data-dica="${`${item.modalidade.nome}\n${formatarDuracao(item.minutos)} (${porcentagem(item.minutos, total)})`}"/>`;
    })}
    <text x="95" y="93" font-size="24" font-weight="700" letter-spacing="-0.8">${formatarDuracao(total)}</text>
    <text x="95" y="114" font-size="13">no total</text>
  </svg>`;
}

function porcentagem(parte, total) {
  const valor = (parte / total) * 100;
  return valor < 1 ? 'menos de 1%' : `${Math.round(valor)}%`;
}

function anelDeProgresso(fracao) {
  const inteiro = Math.floor(fracao * 100 + 0.000001); // 99,6% ainda não é 100%
  return html`<div class="anel" role="img" aria-label="${inteiro}% da meta">
    <svg viewBox="0 0 108 108" aria-hidden="true">
      <circle cx="54" cy="54" r="48"/>
      ${fracao > 0 && html`<circle class="preenchido" cx="54" cy="54" r="48" pathLength="100" stroke-dasharray="${fracao * 100} 200"/>`}
    </svg>
    <strong aria-hidden="true">${inteiro}%</strong>
  </div>`;
}

// Mesmos números do gráfico, em texto, para quem prefere ler ou usa leitor de tela
function tabelaDoGrafico(colunas, linhas) {
  return html`<details class="tabela-do-grafico"><summary>Ver em tabela</summary>${tabela(colunas, linhas, 'Dados do gráfico')}</details>`;
}

function tabela(colunas, linhas, nome) {
  return html`<div class="rolagem-da-tabela" tabindex="0" role="region" aria-label="${nome}"><table>
    <thead><tr>${colunas.map(coluna => html`<th scope="col">${coluna}</th>`)}</tr></thead>
    <tbody>${linhas.map(linha => html`<tr>${linha.map(celula => celula instanceof HtmlSeguro && celula.texto.startsWith('<td') ? celula : html`<td>${celula}</td>`)}</tr>`)}</tbody>
  </table></div>`;
}


/* ============================================================
   8. TELA: PAINEL
   ============================================================ */

function telaPainel() {
  const { treinos, descansos } = dadosAtuais();
  const atividades = listarAtividades(treinos);
  const nomesDosPeriodos = { semana: 'Semana', mes: 'Mês', ano: 'Ano' };
  const doPeriodo = atividadesEntre(atividades, limitesDoPeriodo(periodoDoPainel));
  const horasNo = periodo => formatarDuracao(somarMinutos(atividadesEntre(atividades, limitesDoPeriodo(periodo))));
  const ondeEstou = { semana: 'nesta semana', mes: 'neste mês', ano: 'neste ano' }[periodoDoPainel];
  const diasAtivos = contarDiasAtivos(doPeriodo);

  return html`
    <div class="topo-da-tela">
      <div>
        <h1 tabindex="-1">Seu painel</h1>
        <p>${fraseDoPainel(atividades, descansos)}</p>
      </div>
      <button type="button" class="botao botao-principal" id="registrar-treino" data-acao="novo-treino">${icone('mais')}Registrar treino</button>
    </div>

    <div class="grade">
      ${lembreteDeBackup()}
      ${conviteDaRetrospectiva()}
      ${planoMinimoNoPainel(atividades)}
      ${!treinos.length && html`<section class="cartao vazio">
        ${icone('flor')}
        <h2>Que bom ter você aqui</h2>
        <p>Os gráficos ganham vida no seu primeiro treino. Pode ser uma caminhada curtinha, uma aula ou um alongamento: tudo conta, e não há pressa.</p>
        <div class="linha-de-botoes" style="justify-content:center">
          <button type="button" class="botao botao-principal" id="primeiro-treino" data-acao="novo-treino">Registrar meu primeiro treino</button>
          <button type="button" class="botao botao-suave" id="ver-demonstracao" data-acao="entrar-na-demonstracao">Ver uma demonstração</button>
        </div>
      </section>`}

      <div class="linha-de-botoes">
        <div class="seletor" role="group" aria-label="Período do painel">
          ${Object.entries(nomesDosPeriodos).map(([periodo, nome]) => html`
            <button type="button" id="periodo-${periodo}" data-acao="trocar-periodo" data-periodo="${periodo}" aria-pressed="${periodo === periodoDoPainel}">${nome}</button>`)}
        </div>
      </div>

      <dl class="numeros">
        <div class="cartao numero"><dt>Na semana</dt><dd>${horasNo('semana')}</dd></div>
        <div class="cartao numero"><dt>No mês</dt><dd>${horasNo('mes')}</dd></div>
        <div class="cartao numero"><dt>No ano</dt><dd>${horasNo('ano')}</dd></div>
        <div class="cartao numero"><dt>Dias ativos</dt><dd>${diasAtivos}<small>${ondeEstou}</small></dd></div>
      </dl>

      <section class="cartao ${treinos.length ? 'cinco' : ''}" aria-labelledby="titulo-calendario">${calendario()}</section>

      ${treinos.length > 0 && html`
        <section class="cartao sete">
          <div class="topo-do-cartao"><h2>Horas de treino</h2><span class="texto-suave pequeno">${nomeDoPeriodoAtual()}</span></div>
          ${doPeriodo.length ? graficoDeHoras(doPeriodo) : semTreinosNoPeriodo(ondeEstou)}
        </section>
        <section class="cartao seis">
          <div class="topo-do-cartao"><h2>Tempo por modalidade</h2><span class="texto-suave pequeno">${nomeDoPeriodoAtual()}</span></div>
          ${doPeriodo.length ? roscaDoPainel(doPeriodo) : semTreinosNoPeriodo(ondeEstou)}
        </section>
        <section class="cartao seis">${metasDoPainel()}</section>`}
    </div>`;
}

function fraseDoPainel(atividades, descansos) {
  if (!atividades.length) return 'Um cantinho para ver o que você já fez e seguir no seu tempo.';
  const dias = contarDiasAtivos(atividadesEntre(atividades, limitesDoPeriodo('semana')));
  if (dias >= 2) return `${dias} dias de movimento nesta semana. Que bonito de ver!`;
  if (dias === 1) return 'Você já se movimentou nesta semana. Cada treino conta.';
  if (descansos.includes(hoje())) return 'Hoje é dia de descanso, e ele também faz parte do caminho.';
  if (hoje() === inicioDaSemana(hoje())) return 'Semana novinha. Comece quando e como fizer sentido para você.';
  return 'Semana difícil? Recomeçar já é ótimo.';
}

function nomeDoPeriodoAtual() {
  const { inicio, fim } = limitesDoPeriodo(periodoDoPainel);
  if (periodoDoPainel === 'semana') return `${dataCurta(inicio)} a ${dataCurta(fim)}`;
  if (periodoDoPainel === 'mes') return nomeDoMes(inicio.slice(0, 7));
  return inicio.slice(0, 4);
}

function semTreinosNoPeriodo(ondeEstou) {
  return html`<p class="vazio-pequeno">Ainda sem treinos ${ondeEstou}. Quando houver, eles aparecem aqui. O que você já fez continua guardado em Treinos.</p>`;
}

function graficoDeHoras(atividades) {
  const barras = barrasDeHoras(atividades);
  const colunaDaData = periodoDoPainel === 'ano' ? 'Mês' : 'Dia';
  return html`
    <p class="texto-suave pequeno">Em horas, ${periodoDoPainel === 'ano' ? 'por mês' : 'por dia'}</p>
    ${espacoDoGrafico('horas', largura => graficoDeBarras({
      largura, barras, formatarValor: horas => formatarDuracao(horas * 60),
      descricao: `Gráfico de barras com as horas de treino. Total: ${formatarDuracao(somarMinutos(atividades))}. Os valores estão na tabela abaixo.`
    }))}
    ${tabelaDoGrafico([colunaDaData, 'Tempo'], barras.filter(barra => barra.valor > 0).map(barra => [barra.nome, formatarDuracao(barra.valor * 60)]))}`;
}

function barrasDeHoras(atividades) {
  const { inicio, fim } = limitesDoPeriodo(periodoDoPainel);
  const criarBarra = (rotulo, nome, lista) => {
    const minutos = somarMinutos(lista);
    return { rotulo, nome, valor: minutos / 60, dica: `${nome}\n${minutos ? formatarDuracao(minutos) : 'Sem registro'}` };
  };

  if (periodoDoPainel === 'ano') {
    return Array.from({ length: 12 }, (_, i) => {
      const mes = `${inicio.slice(0, 4)}-${doisDigitos(i + 1)}`;
      return criarBarra(formatarData(mes + '-01', { month: 'narrow' }), nomeDoMes(mes), atividades.filter(a => a.data.startsWith(mes)));
    });
  }
  return Array.from({ length: diasEntre(inicio, fim) + 1 }, (_, i) => {
    const data = somarDias(inicio, i);
    const dia = Number(data.slice(8));
    const rotuloDoMes = dia === 1 || dia % 5 === 0 ? dia : '';
    const rotulo = periodoDoPainel === 'semana' ? nomeCurtoDoDia(data) : rotuloDoMes;
    return criarBarra(rotulo, `${nomeCurtoDoDia(data)}, ${dataCurta(data)}`, atividades.filter(a => a.data === data));
  });
}

function nomeCurtoDoDia(data) {
  return formatarData(data, { weekday: 'short' }).replace('.', '');
}

function roscaDoPainel(atividades) {
  const itens = tempoPorModalidade(atividades);
  const total = somarMinutos(atividades);
  return html`<div class="rosca-e-legenda">
    ${rosca(itens)}
    <ul class="legenda">${itens.map(item => html`<li>
      <span class="cor-da-modalidade" style="--cor:${item.modalidade.cor}"></span>
      <span>${item.modalidade.nome}</span>
      <strong>${formatarDuracao(item.minutos)}</strong>
      <span class="texto-suave pequeno">${porcentagem(item.minutos, total)}</span>
    </li>`)}</ul>
  </div>`;
}

function metasDoPainel() {
  const ativas = dadosAtuais().metas.filter(meta => meta.situacao === 'ativa');
  return html`
    <div class="topo-do-cartao"><h2>Metas em andamento</h2><a class="botao botao-texto" href="#metas">Ver metas</a></div>
    ${ativas.length
      ? html`<div class="lista-de-aneis">${ativas.map(metaComAnel)}</div>`
      : html`<p class="vazio-pequeno">Nenhuma meta em andamento. Se fizer sentido para você, crie uma bem pequenininha para começar.</p>`}`;
}

// ----- Plano mínimo -----

function textoDoPlano({ modalidade, minutos }) {
  return `${minutos} min de ${modalidade === 'outra' ? 'movimento' : modalidadeDe(modalidade).nome.toLowerCase()}`;
}

// Com um plano criado, aparece enquanto hoje não tem treino nem descanso.
// Sem plano, o convite só aparece quando a semana já começou e ainda não houve treino.
function planoMinimoNoPainel(atividades) {
  const { planoMinimo, descansos } = dadosAtuais();
  if (atividades.some(atividade => atividade.data === hoje()) || descansos.includes(hoje())) return '';

  if (planoMinimo) {
    return html`<section class="cartao convite">
      <div>
        <h2>Se hoje estiver difícil: ${textoDoPlano(planoMinimo)}</h2>
        ${planoMinimo.descricao && html`<p>${planoMinimo.descricao}</p>`}
        <p class="texto-suave">Fazer só isso já conta como dia ativo. E, se não der, está tudo bem também.</p>
      </div>
      <button type="button" class="botao botao-suave" id="fazer-plano" data-acao="fazer-plano-minimo">Registrar o mínimo</button>
    </section>`;
  }
  const semanaJaComecou = hoje() !== inicioDaSemana(hoje());
  const treinouNestaSemana = atividadesEntre(atividades, limitesDoPeriodo('semana')).length > 0;
  if (!atividades.length || !semanaJaComecou || treinouNestaSemana) return '';
  return html`<section class="cartao convite">
    <div><h2>Um plano para os dias difíceis</h2><p class="texto-suave">Escolha uma versão pequenininha do seu treino, de uns ${MINUTOS_DO_PLANO_MINIMO} minutos, para quando a energia estiver baixa.</p></div>
    <button type="button" class="botao botao-suave" id="convite-plano" data-acao="editar-plano-minimo">Criar plano mínimo</button>
  </section>`;
}

// ----- Calendário -----

function calendario() {
  const { treinos, descansos } = dadosAtuais();
  const { inicio, fim } = limitesDoPeriodo('mes', mesDoCalendario + '-01');
  const atividadesDoMes = atividadesEntre(listarAtividades(treinos), { inicio, fim });
  const diasVaziosNoInicio = diasEntre(inicioDaSemana(inicio), inicio);
  const dias = Array.from({ length: Number(fim.slice(8)) }, (_, i) => somarDias(inicio, i));
  const modalidadesDoMes = tempoPorModalidade(atividadesDoMes).map(item => item.modalidade);
  const temDescanso = descansos.some(data => data >= inicio && data <= fim);

  return html`
    <div class="navegacao-do-mes">
      <button type="button" class="botao botao-suave botao-redondo" id="mes-anterior" data-acao="mudar-mes" data-quantidade="-1" aria-label="Mês anterior">${icone('anterior')}</button>
      <h2 id="titulo-calendario" aria-live="polite">${nomeDoMes(mesDoCalendario)}</h2>
      <button type="button" class="botao botao-suave botao-redondo" id="mes-seguinte" data-acao="mudar-mes" data-quantidade="1" aria-label="Próximo mês" ${mesDoCalendario >= hoje().slice(0, 7) ? 'disabled' : ''}>${icone('proximo')}</button>
    </div>
    <div class="calendario">
      ${Array.from({ length: 7 }, (_, i) => html`<span class="nome-do-dia" aria-hidden="true">${nomeCurtoDoDia(somarDias(inicioDaSemana(inicio), i))}</span>`)}
      ${Array.from({ length: diasVaziosNoInicio }, () => html`<span></span>`)}
      ${dias.map(data => diaDoCalendario(data, atividadesDoMes.filter(a => a.data === data), descansos.includes(data)))}
    </div>
    <ul class="legenda-do-calendario">
      ${modalidadesDoMes.map(modalidade => html`<li><span class="cor-da-modalidade" style="--cor:${modalidade.cor}"></span>${modalidade.nome}</li>`)}
      ${temDescanso && html`<li><span class="cor-de-descanso"></span>Descanso</li>`}
      ${!modalidadesDoMes.length && !temDescanso && html`<li>Toque em um dia para registrar um treino ou um descanso.</li>`}
    </ul>
    ${modalidadesDoMes.length > 0 && html`<button type="button" class="botao botao-suave botao-largo" id="ver-retrospectiva" data-acao="abrir-retrospectiva" data-mes="${mesDoCalendario}">${icone('flor')}Retrospectiva de ${formatarData(inicio, { month: 'long' })}</button>`}`;
}

// O dia ganha a cor da modalidade que ocupou mais tempo
function diaDoCalendario(data, atividades, descanso) {
  const modalidades = tempoPorModalidade(atividades).map(item => item.modalidade);
  const futuro = data > hoje();
  const classes = ['dia', data === hoje() && 'hoje', futuro && 'futuro',
    modalidades.length ? 'treinado' : descanso && 'descanso'].filter(Boolean).join(' ');
  const situacao = modalidades.length ? 'treino de ' + juntarComE(modalidades.map(m => m.nome.toLowerCase()))
    : descanso ? 'descanso' : futuro ? 'dia futuro' : 'sem registro';
  const cores = modalidades.length ? `--cor:${modalidades[0].cor};--cor-do-texto:${corDoTextoSobre(modalidades[0].cor)}` : '';

  return html`<button type="button" class="${classes}" id="dia-${data}" data-acao="abrir-dia" data-dia="${data}"
      style="${cores}" aria-label="${formatarData(data, { day: 'numeric', month: 'long' })}${data === hoje() ? ', hoje' : ''}: ${situacao}" ${futuro ? 'disabled' : ''}>
    ${Number(data.slice(8))}
    ${modalidades.length > 1 && html`<span class="pontinhos">${modalidades.slice(0, 3).map(m => html`<i style="--cor:${m.cor}"></i>`)}</span>`}
    ${!modalidades.length && descanso && icone('lua')}
  </button>`;
}

// ----- Retrospectiva do mês -----

function conviteDaRetrospectiva() {
  if (Number(hoje().slice(8)) > DIAS_DE_CONVITE_DA_RETROSPECTIVA) return '';
  const mes = somarMeses(hoje().slice(0, 7), -1);
  if (!dadosAtuais().treinos.some(treino => treino.data.startsWith(mes))) return '';
  return html`<section class="cartao convite">
    <div><h2>Sua retrospectiva está pronta</h2><p class="texto-suave">Um olhar carinhoso para o que você viveu em ${nomeDoMes(mes)}.</p></div>
    <button type="button" class="botao botao-suave" id="convite-retrospectiva" data-acao="abrir-retrospectiva" data-mes="${mes}">Ver retrospectiva</button>
  </section>`;
}

function abrirRetrospectiva(mes) {
  const { treinos, descansos } = dadosAtuais();
  const { inicio, fim } = limitesDoPeriodo('mes', mes + '-01');
  const atividades = atividadesEntre(listarAtividades(treinos), { inicio, fim });
  const dias = contarDiasAtivos(atividades);
  const descansosDoMes = descansos.filter(data => data >= inicio && data <= fim).length;
  const treinosDoMes = treinos.filter(treino => treino.data.startsWith(mes)).length;
  const momentos = momentosDoMes(mes);
  const numero = (nome, valor) => html`<div><dt>${nome}</dt><dd>${valor}</dd></div>`;

  abrirJanela({
    titulo: `Retrospectiva de ${nomeDoMes(mes)}`,
    conteudo: html`<div class="corpo-da-janela">
      <div class="abertura-da-retrospectiva">
        ${icone('flor')}
        <p class="destaque">${plural(dias, 'dia', 'dias')} de movimento</p>
        <p>${mes === hoje().slice(0, 7) ? 'E o mês ainda está acontecendo.' : dias < 4 ? 'Meses mais quietos também fazem parte da sua história.' : 'Cada um deles foi um cuidado seu com você.'}</p>
      </div>
      <dl class="numeros-da-retrospectiva">
        ${numero('Tempo total', formatarDuracao(somarMinutos(atividades)))}
        ${numero(treinosDoMes === 1 ? 'Treino' : 'Treinos', treinosDoMes)}
        ${descansosDoMes > 0 && numero(descansosDoMes === 1 ? 'Dia de descanso' : 'Dias de descanso', descansosDoMes)}
      </dl>
      ${momentos.length > 0 && html`<section>
        <h3>Momentos para guardar</h3>
        <ul class="momentos">${momentos.map(momento => html`<li><strong>${momento.titulo}</strong><span>${momento.texto}</span></li>`)}</ul>
      </section>`}
      <section>
        <h3>Onde o seu tempo floresceu</h3>
        ${roscaDoPainel(atividades)}
      </section>
      <div class="rodape-da-janela"><button type="button" class="botao botao-principal" data-acao="fechar-janela">Guardar com carinho</button></div>
    </div>`
  });
}

// Lista de { titulo, texto }. Só entram conquistas que existem nos registros;
// "a maior até então" só aparece quando há meses anteriores para comparar.
function momentosDoMes(mes) {
  const { treinos, metas } = dadosAtuais();
  const { inicio, fim } = limitesDoPeriodo('mes', mes + '-01');
  const todas = listarAtividades(treinos);
  const doMes = atividadesEntre(todas, { inicio, fim });
  const anteriores = todas.filter(atividade => atividade.data < inicio);
  const momentos = [];
  const guardar = (titulo, texto) => momentos.push({ titulo, texto });

  // Mês anterior: só contamos quando houve mais tempo, sem apontar quando houve menos
  const mesAnterior = somarMeses(mes, -1);
  const minutosAntes = somarMinutos(anteriores.filter(atividade => atividade.data.startsWith(mesAnterior)));
  const minutosAMais = somarMinutos(doMes) - minutosAntes;
  if (minutosAntes > 0 && minutosAMais >= 1) guardar('Mais tempo para você', `${formatarDuracao(minutosAMais)} a mais que em ${nomeDoMes(mesAnterior)}`);

  const semanas = new Map();
  for (const atividade of doMes) {
    const semana = inicioDaSemana(atividade.data);
    semanas.set(semana, [...(semanas.get(semana) || []), atividade]);
  }
  const [semana, daSemana] = [...semanas].sort((x, y) => contarDiasAtivos(y[1]) - contarDiasAtivos(x[1]) || somarMinutos(y[1]) - somarMinutos(x[1]))[0];
  if (contarDiasAtivos(daSemana) > 1) {
    // A semana pode começar ou terminar em outro mês: mostramos só os dias deste
    const de = semana < inicio ? inicio : semana;
    const ate = somarDias(semana, 6) > fim ? fim : somarDias(semana, 6);
    guardar('Semana mais movimentada', `${contarDiasAtivos(daSemana)} dias ativos, de ${dataCurta(de)} a ${dataCurta(ate)}`);
  }

  const corridas = doMes.filter(ehCorrida).sort(porData);
  if (corridas.length) {
    const corridasAntes = anteriores.filter(ehCorrida);
    const maior = corridas.reduce((atual, corrida) => corrida.km > atual.km ? corrida : atual);
    const rapida = corridas.reduce((atual, corrida) => ritmoDe(corrida) < ritmoDe(atual) ? corrida : atual);
    const recordeDeKm = corridasAntes.length && corridasAntes.every(corrida => corrida.km < maior.km);
    const recordeDeRitmo = corridasAntes.length && corridasAntes.every(corrida => ritmoDe(corrida) > ritmoDe(rapida));
    guardar('Correndo', `${formatarKm(somarKm(corridas))} em ${plural(corridas.length, 'corrida', 'corridas')}`);
    guardar('Corrida mais longa', `${formatarKm(maior.km)} em ${dataCurta(maior.data)}${recordeDeKm ? ', a sua maior até então' : ''}`);
    guardar('Melhor ritmo', `${formatarRitmo(ritmoDe(rapida))} min/km em ${dataCurta(rapida.data)}${recordeDeRitmo ? ', o seu melhor até então' : ''}`);
  }

  const maiorCarga = dias => maiorValor(dias.map(dia => dia.carga));
  const cargasNovas = evolucaoDosExercicios(treinos).map(({ nome, dias }) => ({
    nome, antes: maiorCarga(dias.filter(dia => dia.data < inicio)), agora: maiorCarga(dias.filter(dia => dia.data >= inicio && dia.data <= fim))
  })).filter(({ antes, agora }) => antes > 0 && agora > antes);
  if (cargasNovas.length) guardar('Mais força', juntarComE(cargasNovas.slice(0, 3).map(({ nome, agora }) => `${nome} com ${formatarNumero(agora, 2)} kg`)));

  const novidades = MODALIDADES.filter(({ id }) => doMes.some(a => a.modalidade === id) && !anteriores.some(a => a.modalidade === id));
  if (anteriores.length && novidades.length) guardar('Experimentou pela primeira vez', juntarComE(novidades.map(modalidade => modalidade.nome)));

  const concluidas = metas.filter(meta => meta.situacao === 'concluida' && meta.encerradaEm.startsWith(mes));
  if (concluidas.length) guardar(concluidas.length > 1 ? 'Metas concluídas' : 'Meta concluída', juntarComE(concluidas.map(tituloDaMeta)));
  return momentos;
}

// Escolhe branco ou ameixa, o que tiver mais contraste com a cor de fundo
function corDoTextoSobre(corDeFundo) {
  const luminosidade = cor => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255)
      .map(canal => canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contraste = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const fundo = luminosidade(corDeFundo);
  return contraste(fundo, 1) >= contraste(fundo, luminosidade('#2a122a')) ? '#ffffff' : '#2a122a';
}


/* ============================================================
   9. TELA: TREINOS
   ============================================================ */

const FILTROS_DE_PERIODO = { tudo: 'Tudo', 7: '7 dias', 30: '30 dias', 90: '90 dias', ano: 'Este ano' };

function telaTreinos() {
  const { treinos } = dadosAtuais();
  const visoes = { historico: 'Histórico', cargas: 'Evolução de carga' };

  return html`
    <div class="topo-da-tela">
      <div>
        <h1 tabindex="-1">Treinos</h1>
        <p>${visaoDosTreinos === 'cargas' && treinos.length ? 'A força que você vem construindo, um treino de cada vez.' : 'Tudo o que você já fez, do mais novo para o mais antigo.'}</p>
      </div>
      <button type="button" class="botao botao-principal" id="registrar-treino" data-acao="novo-treino">${icone('mais')}Registrar treino</button>
    </div>
    ${!treinos.length ? html`<section class="cartao vazio">
        ${icone('treinos')}
        <h2>Sua história começa aqui</h2>
        <p>Quando você registrar um treino, ele fica guardado nesta tela para você olhar para trás com carinho.</p>
      </section>`
    : html`
      <div class="seletor seletor-de-visao" role="group" aria-label="O que mostrar">
        ${Object.entries(visoes).map(([visao, nome]) => html`
          <button type="button" id="visao-${visao}" data-acao="trocar-visao" data-visao="${visao}" aria-pressed="${visao === visaoDosTreinos}">${nome}</button>`)}
      </div>
      ${visaoDosTreinos === 'cargas' ? evolucaoDeCarga() : historicoDeTreinos()}`}`;
}

function historicoDeTreinos() {
  const { treinos } = dadosAtuais();
  const inicio = filtroDePeriodo === 'tudo' ? '' : filtroDePeriodo === 'ano' ? hoje().slice(0, 4) + '-01-01' : somarDias(hoje(), 1 - Number(filtroDePeriodo));
  const filtrados = treinos
    .filter(treino => treino.data >= inicio)
    .filter(treino => !filtroDeModalidade || treino.atividades.some(a => a.modalidade === filtroDeModalidade))
    .sort(porData).reverse();
  const atividades = listarAtividades(filtrados).filter(a => !filtroDeModalidade || a.modalidade === filtroDeModalidade);

  return html`
      <div class="filtros">
        <div class="seletor" role="group" aria-label="Filtrar por período">
          ${['7', '30', '90', 'ano', 'tudo'].map(filtro => html`
            <button type="button" id="filtro-${filtro}" data-acao="filtrar-periodo" data-filtro="${filtro}" aria-pressed="${filtro === filtroDePeriodo}">${FILTROS_DE_PERIODO[filtro]}</button>`)}
        </div>
        <div class="campo">
          <label for="filtro-modalidade">Modalidade</label>
          <select id="filtro-modalidade">
            <option value="">Todas</option>
            ${MODALIDADES.map(m => html`<option value="${m.id}" ${m.id === filtroDeModalidade ? 'selected' : ''}>${m.nome}</option>`)}
          </select>
        </div>
      </div>
      <p class="texto-suave" role="status">${filtrados.length
        ? `${plural(filtrados.length, 'treino', 'treinos')} · ${formatarDuracao(somarMinutos(atividades))}${filtroDeModalidade ? ' de ' + modalidadeDe(filtroDeModalidade).nome.toLowerCase() : ''}`
        : 'Nenhum treino com esses filtros.'}</p>
      ${filtrados.length ? listaDeTreinosPorMes(filtrados.slice(0, treinosVisiveis))
        : html`<section class="cartao vazio">
            <p>Não encontrei treinos com esses filtros, mas o seu histórico continua guardado.</p>
            <button type="button" class="botao botao-suave" id="limpar-filtros" data-acao="limpar-filtros">Ver todos os treinos</button>
          </section>`}
      ${filtrados.length > treinosVisiveis && html`<p style="text-align:center;margin-top:20px">
        <button type="button" class="botao botao-suave" id="mostrar-mais" data-acao="mostrar-mais">Mostrar mais treinos</button></p>`}`;
}

// Um exercício por vez, com todos os registros que existirem
function evolucaoDeCarga() {
  const exercicios = evolucaoDosExercicios(dadosAtuais().treinos);
  if (!exercicios.length) {
    return html`<section class="cartao vazio">
      ${icone('treinos')}
      <h2>Suas cargas vão aparecer aqui</h2>
      <p>Ao registrar uma musculação, adicione os exercícios com a carga usada. O gráfico nasce no primeiro registro.</p>
    </section>`;
  }

  const exercicio = exercicios.find(item => item.chave === exercicioEscolhido) || exercicios[0];
  const { nome, dias } = exercicio;
  const primeiro = dias[0];
  const ultimo = dias[dias.length - 1];
  const maior = dias.reduce((atual, dia) => dia.carga > atual.carga ? dia : atual);
  const emKg = carga => formatarNumero(carga, 2) + ' kg';

  return html`
    <div class="filtros">
      <div class="campo">
        <label for="escolher-exercicio">Exercício</label>
        <select id="escolher-exercicio">
          ${exercicios.map(item => html`<option value="${item.chave}" ${item === exercicio ? 'selected' : ''}>${item.nome}</option>`)}
        </select>
      </div>
    </div>
    <div class="grade">
      <dl class="numeros">
        <div class="cartao numero"><dt>Maior carga</dt><dd>${emKg(maior.carga)}<small>em ${formatarData(maior.data)}</small></dd></div>
        <div class="cartao numero"><dt>Primeiro registro</dt><dd>${emKg(primeiro.carga)}<small>em ${formatarData(primeiro.data)}</small></dd></div>
        <div class="cartao numero"><dt>Mais recente</dt><dd>${emKg(ultimo.carga)}<small>em ${formatarData(ultimo.data)}</small></dd></div>
        <div class="cartao numero"><dt>Você já fez em</dt><dd>${dias.length}<small>${dias.length === 1 ? 'dia' : 'dias'}</small></dd></div>
      </dl>
      <section class="cartao">
        <h2>${nome}</h2>
        <p class="texto-suave pequeno">Maior carga de cada dia, em kg. Subir, manter ou aliviar: tudo faz parte do treino.</p>
        ${espacoDoGrafico('cargas', largura => graficoDeLinha({
          largura, inicio: primeiro.data, fim: ultimo.data,
          pontos: dias.map(dia => ({ data: dia.data, valor: dia.carga, dica: `${formatarData(dia.data)}\n${emKg(dia.carga)} em ${plural(dia.repeticoes, 'repetição', 'repetições')}` })),
          formatarMarca: carga => formatarNumero(carga, 2),
          descricao: `Gráfico de linha com a maior carga de ${nome} em ${plural(dias.length, 'dia', 'dias')}. Os valores estão na tabela abaixo.`
        }))}
        ${tabelaDoGrafico(['Data', 'Maior carga', 'Repetições'], [...dias].reverse().map(dia => [formatarData(dia.data), emKg(dia.carga), dia.repeticoes]))}
      </section>
    </div>`;
}

function listaDeTreinosPorMes(treinos) {
  const meses = [...new Set(treinos.map(treino => treino.data.slice(0, 7)))];
  return meses.map(mes => html`
    <h2 class="titulo-do-mes">${nomeDoMes(mes)}</h2>
    <ul class="lista">${treinos.filter(treino => treino.data.startsWith(mes)).map(treino => html`<li class="cartao">${resumoDoTreino(treino, 'h3')}</li>`)}</ul>`);
}

// Usado na tela Treinos e na janela do dia
function resumoDoTreino(treino, comTitulo) {
  const quando = formatarData(treino.data, { weekday: 'long', day: 'numeric', month: 'long' });
  const nome = `treino de ${quando}${treino.hora ? ' às ' + treino.hora : ''}`;
  return html`
    <div class="topo-do-treino">
      ${comTitulo ? html`<h3>${quando}</h3>` : html`<h3>Treino</h3>`}
      <span class="texto-suave">${[treino.hora, formatarDuracao(somarMinutos(treino.atividades))].filter(Boolean).join(' · ')}</span>
    </div>
    <ul class="atividades">${treino.atividades.map(resumoDaAtividade)}</ul>
    ${treino.observacao && html`<p class="observacao">${treino.observacao}</p>`}
    <div class="linha-de-botoes" style="margin:10px 0 0 -14px">
      <button type="button" class="botao botao-texto" id="repetir-${treino.id}" data-acao="repetir-treino" data-id="${treino.id}" aria-label="Repetir ${nome}">Repetir</button>
      <button type="button" class="botao botao-texto" id="editar-${treino.id}" data-acao="editar-treino" data-id="${treino.id}" aria-label="Editar ${nome}">Editar</button>
      <button type="button" class="botao botao-texto" id="excluir-${treino.id}" data-acao="excluir-treino" data-id="${treino.id}" aria-label="Excluir ${nome}">Excluir</button>
    </div>`;
}

function resumoDaAtividade(atividade) {
  const modalidade = modalidadeDe(atividade.modalidade);
  const detalhes = [
    formatarTempo(atividade),
    atividade.km && formatarKm(atividade.km),
    ehCorrida(atividade) && `${formatarRitmo(ritmoDe(atividade))} min/km`,
    `esforço ${atividade.esforco} de 10`,
    ehCorrida(atividade) && TIPOS_DE_CORRIDA[atividade.tipoCorrida].toLowerCase(),
    atividade.local
  ].filter(Boolean);

  return html`<li class="atividade">
    <span class="cor-da-modalidade" style="--cor:${modalidade.cor}"></span>
    <strong>${modalidade.nome}</strong>
    <div class="detalhes">${detalhes.join(' · ')}
      ${atividade.exercicios?.length > 0 && html`<ul class="exercicios">${atividade.exercicios.map(exercicio => html`
        <li><strong>${exercicio.nome}</strong>: ${exercicio.series.map(textoDaSerie).join(', ')}</li>`)}</ul>`}
    </div>
  </li>`;
}

function textoDaSerie(serie) {
  return `${serie.repeticoes} × ${serie.carga ? formatarNumero(serie.carga, 2) + ' kg' : 'sem carga'}`;
}


/* ============================================================
   10. TELA: CORRIDA
   ============================================================ */

function telaCorrida() {
  const { treinos, distanciaAlvo } = dadosAtuais();
  const corridas = listarAtividades(treinos).filter(ehCorrida).sort(porData);
  const maiorDistancia = maiorValor(corridas.map(corrida => corrida.km));
  const melhor = corridas.reduce((atual, corrida) => !atual || ritmoDe(corrida) < ritmoDe(atual) ? corrida : atual, null);
  const chegou = corridas.length > 0 && alcancou(maiorDistancia, distanciaAlvo);
  const progresso = Math.min(100, Math.floor((maiorDistancia / distanciaAlvo) * 100 + 0.000001));

  return html`
    <div class="topo-da-tela">
      <div>
        <h1 tabindex="-1">Corrida</h1>
        <p>No seu ritmo, um quilômetro de cada vez.</p>
      </div>
      <button type="button" class="botao botao-principal" id="registrar-corrida" data-acao="nova-corrida">${icone('mais')}Registrar corrida</button>
    </div>

    <div class="grade">
      <section class="cartao">
        <div class="topo-do-cartao">
          <h2 class="destaque">Rumo ${distanciaAlvo < 2 ? 'ao' : 'aos'} ${formatarKm(distanciaAlvo)}</h2>
          <button type="button" class="botao botao-suave" id="mudar-distancia" data-acao="mudar-distancia">Mudar distância</button>
        </div>
        <div class="barra-de-progresso" role="progressbar" aria-label="Maior corrida em relação à distância-alvo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${chegou ? 100 : progresso}">
          <span style="width:${chegou ? 100 : progresso}%"></span>
        </div>
        <p style="margin-top:12px">${!corridas.length ? 'A barra começa a crescer na sua primeira corrida.'
          : chegou ? `Você chegou lá! Sua maior corrida tem ${formatarKm(maiorDistancia)}. Se quiser, escolha uma nova distância para sonhar.`
          : `Sua maior corrida tem ${formatarKm(maiorDistancia)}: ${progresso}% do caminho já é seu.`}</p>
      </section>

      ${!corridas.length ? html`<section class="cartao vazio">
          ${icone('corrida')}
          <h2>Vamos dar o primeiro passo?</h2>
          <p>Trote, corrida com caminhada, esteira ou parque: do jeito que for, vale. Registre a primeira e acompanhe o seu ritmo por aqui.</p>
          <button type="button" class="botao botao-principal" id="primeira-corrida" data-acao="nova-corrida">Registrar minha primeira corrida</button>
        </section>`
      : html`
        <dl class="numeros">
          <div class="cartao numero"><dt>Melhor ritmo</dt><dd>${formatarRitmo(ritmoDe(melhor))}<small>min/km, em ${formatarData(melhor.data)}</small></dd></div>
          <div class="cartao numero"><dt>Total percorrido</dt><dd>${formatarNumero(somarKm(corridas), 1)}<small>km</small></dd></div>
          <div class="cartao numero"><dt>Maior corrida</dt><dd>${formatarNumero(maiorDistancia, 2)}<small>km</small></dd></div>
          <div class="cartao numero"><dt>Corridas</dt><dd>${corridas.length}<small>${corridas.length === 1 ? 'registrada' : 'registradas'}</small></dd></div>
        </dl>
        ${graficosDaCorrida(corridas)}
        <section class="cartao">
          <h2>Suas corridas</h2>
          ${tabela(['Data', 'Ritmo (min/km)', 'Distância', 'Tempo', 'Tipo', 'Local', 'Esforço', html`<span class="so-leitor-de-tela">Ações</span>`],
            [...corridas].reverse().map((corrida, i) => [
              formatarData(corrida.data),
              html`<td><strong>${formatarRitmo(ritmoDe(corrida))}</strong> ${corrida === melhor && html`<span class="etiqueta">Melhor ritmo</span>`}</td>`,
              formatarKm(corrida.km), formatarTempo(corrida), TIPOS_DE_CORRIDA[corrida.tipoCorrida],
              html`<td class="${corrida.local.length > 20 ? 'texto-longo' : ''}">${corrida.local || '–'}</td>`, `${corrida.esforco} de 10`,
              html`<button type="button" class="botao botao-texto" id="editar-corrida-${i}" data-acao="editar-treino" data-id="${corrida.treinoId}" aria-label="Editar corrida de ${formatarData(corrida.data)}">Editar</button>`
            ]), 'Suas corridas')}
        </section>`}
    </div>`;
}

function graficosDaCorrida(corridas) {
  const primeiraSemana = somarDias(inicioDaSemana(hoje()), -7 * (SEMANAS_DO_GRAFICO - 1));
  const recentes = corridas.filter(corrida => corrida.data >= primeiraSemana && corrida.data <= hoje());
  if (!recentes.length) {
    return html`<section class="cartao"><p class="vazio-pequeno">Sem corridas nas últimas ${SEMANAS_DO_GRAFICO} semanas, e tudo bem. Quando você voltar, os gráficos voltam junto.</p></section>`;
  }

  const semanas = Array.from({ length: SEMANAS_DO_GRAFICO }, (_, i) => {
    const inicio = somarDias(primeiraSemana, i * 7);
    const km = somarKm(atividadesEntre(recentes, { inicio, fim: somarDias(inicio, 6) }));
    const nome = `${dataCurta(inicio)} a ${dataCurta(somarDias(inicio, 6))}`;
    return { rotulo: i % 3 === 2 ? dataCurta(inicio) : '', nome, valor: km, dica: `${nome}\n${km ? formatarKm(km) : 'Sem corridas'}` };
  });
  const pontos = recentes.map(corrida => ({
    data: corrida.data, valor: ritmoDe(corrida) * 60,
    dica: `${formatarData(corrida.data)}\n${formatarRitmo(ritmoDe(corrida))} min/km em ${formatarKm(corrida.km)}\n${TIPOS_DE_CORRIDA[corrida.tipoCorrida]}`
  }));

  return html`
    <section class="cartao seis">
      <h2>Evolução do ritmo</h2>
      <p class="texto-suave pequeno">Em min/km, nas últimas ${SEMANAS_DO_GRAFICO} semanas. Mais para cima é mais rápido.</p>
      ${espacoDoGrafico('ritmo', largura => graficoDeLinha({
        largura, pontos, inicio: primeiraSemana, fim: hoje(), inverter: true, passos: PASSOS_DO_RITMO,
        formatarMarca: segundos => formatarRitmo(segundos / 60),
        descricao: `Gráfico de linha com o ritmo de ${plural(pontos.length, 'corrida', 'corridas')}. Os valores estão na tabela abaixo.`
      }))}
      ${tabelaDoGrafico(['Data', 'Ritmo', 'Distância'], recentes.map(corrida => [formatarData(corrida.data), formatarRitmo(ritmoDe(corrida)) + ' min/km', formatarKm(corrida.km)]))}
    </section>
    <section class="cartao seis">
      <h2>Km por semana</h2>
      <p class="texto-suave pequeno">Nas últimas ${SEMANAS_DO_GRAFICO} semanas</p>
      ${espacoDoGrafico('km', largura => graficoDeBarras({
        largura, barras: semanas, formatarValor: formatarKm,
        descricao: `Gráfico de barras com os quilômetros por semana. Total: ${formatarKm(somarKm(recentes))}. Os valores estão na tabela abaixo.`
      }))}
      ${tabelaDoGrafico(['Semana', 'Distância'], semanas.filter(semana => semana.valor > 0).map(semana => [semana.nome, formatarKm(semana.valor)]))}
    </section>`;
}


/* ============================================================
   11. TELA: METAS
   ============================================================ */

function telaMetas() {
  const { metas } = dadosAtuais();
  const com = situacao => metas.filter(meta => meta.situacao === situacao);
  const ativas = com('ativa');
  const secaoRecolhida = (situacao, titulo) => com(situacao).length > 0 && html`
    <details class="secao-recolhida" data-lembrar-aberto="${situacao}">
      <summary>${titulo} (${com(situacao).length})</summary>
      <ul class="lista lista-de-metas">${com(situacao).map(cartaoDaMeta)}</ul>
    </details>`;

  return html`
    <div class="topo-da-tela">
      <div>
        <h1 tabindex="-1">Metas</h1>
        <p>Combinados gentis com você. O progresso vem direto dos seus treinos, e dá para mudar de ideia quando quiser.</p>
      </div>
      <button type="button" class="botao botao-principal" id="nova-meta" data-acao="nova-meta">${icone('mais')}Criar meta</button>
    </div>
    ${ativas.length ? html`<ul class="lista lista-de-metas">${ativas.map(cartaoDaMeta)}</ul>`
      : html`<section class="cartao vazio">
          ${icone('metas')}
          <h2>${metas.length ? 'Nenhuma meta em andamento' : 'Que tal uma meta pequenininha?'}</h2>
          <p>Treinar 2 dias por semana já é um lindo começo. Metas de semana e de mês recomeçam sozinhas: todo período é uma nova chance.</p>
        </section>`}
    ${secaoRecolhida('concluida', 'Concluídas')}
    ${secaoRecolhida('arquivada', 'Arquivadas')}
    ${cartaoDoPlanoMinimo()}`;
}

function cartaoDoPlanoMinimo() {
  const { planoMinimo } = dadosAtuais();
  return html`<section class="cartao convite plano-minimo">
    <div>
      <h2>Plano mínimo</h2>
      ${planoMinimo ? html`<p><strong>${textoDoPlano(planoMinimo)}</strong></p>${planoMinimo.descricao && html`<p>${planoMinimo.descricao}</p>`}` : ''}
      <p class="texto-suave">${planoMinimo ? 'Ele fica no painel nos dias em que você ainda não registrou nada.' : 'Uma versão pequenininha do seu treino para os dias difíceis. Pouco também é continuar.'}</p>
    </div>
    <div class="linha-de-botoes">
      ${planoMinimo && html`<button type="button" class="botao botao-texto" id="remover-plano" data-acao="remover-plano-minimo" aria-label="Remover plano mínimo">Remover</button>`}
      <button type="button" class="botao botao-suave" id="editar-plano" data-acao="editar-plano-minimo">${planoMinimo ? 'Editar plano mínimo' : 'Criar plano mínimo'}</button>
    </div>
  </section>`;
}

function metaComAnel(meta) {
  const tipo = TIPOS_DE_META[meta.tipo];
  const { valor, fracao } = progressoDaMeta(meta, dadosAtuais().treinos);
  const vezes = contarPeriodosAlcancados(meta, dadosAtuais().treinos);
  const quando = meta.encerradaEm ? '' : { semana: ' nesta semana', mes: ' neste mês', sempre: ' na maior corrida' }[tipo.periodo];
  const nomeDoPeriodo = tipo.periodo === 'semana' ? ['semana', 'semanas'] : ['mês', 'meses'];
  // Arredonda para baixo, para "9,96 de 10" não aparecer como "10 de 10"
  const valorMostrado = tipo.unidade[1] === 'horas' ? formatarDuracao(Math.floor(valor * 60 + 0.0001)) : formatarNumero(Math.floor(valor * 100 + 0.0001) / 100, 2);

  return html`<div class="meta-com-anel">
    ${anelDeProgresso(fracao)}
    <div>
      <h3>${tituloDaMeta(meta)}</h3>
      <p class="texto-suave">${valor > 0 || meta.encerradaEm ? `${valorMostrado} de ${plural(meta.alvo, ...tipo.unidade)}${quando}` : 'Começa quando você quiser'}</p>
      ${fracao === 1 && meta.situacao === 'ativa' && html`<p><span class="etiqueta">Alcançada!</span></p>`}
      ${vezes > 0 && html`<p class="texto-suave pequeno">Alcançada em ${plural(vezes, ...nomeDoPeriodo)}</p>`}
      ${meta.encerradaEm && html`<p class="texto-suave pequeno">${meta.situacao === 'concluida' ? 'Concluída' : 'Arquivada'} em ${formatarData(meta.encerradaEm)}</p>`}
    </div>
  </div>`;
}

function cartaoDaMeta(meta) {
  const recorrente = TIPOS_DE_META[meta.tipo].periodo !== 'sempre';
  const podeConcluir = recorrente && meta.situacao === 'ativa' && contarPeriodosAlcancados(meta, dadosAtuais().treinos) > 0;
  const podeReativar = meta.situacao === 'arquivada' || (meta.situacao === 'concluida' && recorrente);
  const botao = (acao, nome, mostrar = true) => mostrar && html`
    <button type="button" class="botao botao-texto" id="${acao}-${meta.id}" data-acao="${acao}" data-id="${meta.id}" aria-label="${nome}: ${tituloDaMeta(meta)}">${nome}</button>`;

  return html`<li class="cartao cartao-de-meta">
    ${metaComAnel(meta)}
    <div class="linha-de-botoes">
      ${botao('concluir-meta', 'Concluir', podeConcluir)}
      ${botao('editar-meta', 'Editar', meta.situacao === 'ativa')}
      ${botao('reativar-meta', 'Reativar', podeReativar)}
      ${botao('arquivar-meta', 'Arquivar', meta.situacao !== 'arquivada')}
      ${botao('excluir-meta', 'Excluir')}
    </div>
  </li>`;
}


/* ============================================================
   12. TELA: CORPO
   ============================================================ */

function telaCorpo() {
  const { medidas, registros } = dadosAtuais().corpo;
  const emOrdem = [...registros].sort(porData);
  const series = [
    { nome: 'Peso', unidade: 'kg', valorDe: registro => registro.peso },
    ...medidas.map(medida => ({ nome: medida.nome, unidade: 'cm', valorDe: registro => registro.valores[medida.id] ?? null }))
  ];

  return html`
    <div class="topo-da-tela">
      <div>
        <h1 tabindex="-1">Corpo</h1>
        <p>Esta parte é totalmente opcional. São só números, sem julgamentos: eles não medem o seu esforço nem o seu valor.</p>
      </div>
      <div class="linha-de-botoes">
        <button type="button" class="botao botao-suave" id="editar-campos" data-acao="editar-medidas">Editar campos</button>
        <button type="button" class="botao botao-principal" id="novo-registro" data-acao="novo-registro">${icone('mais')}Adicionar registro</button>
      </div>
    </div>
    ${!registros.length ? html`<section class="cartao vazio">
        ${icone('corpo')}
        <h2>Só se fizer bem para você</h2>
        <p>Se quiser acompanhar peso ou medidas, este espaço está pronto. Se não quiser, pode ignorar sem culpa: o resto do app funciona igualzinho.</p>
      </section>`
    : html`<div class="grade">
        ${series.map((serie, i) => graficoDaMedida(serie, i, emOrdem))}
        <section class="cartao">
          <h2>Histórico</h2>
          ${tabela(['Data', ...series.map(serie => `${serie.nome} (${serie.unidade})`), 'Observação', html`<span class="so-leitor-de-tela">Ações</span>`],
            [...emOrdem].reverse().map(registro => [
              formatarData(registro.data),
              ...series.map(serie => serie.valorDe(registro) === null ? '–' : formatarNumero(serie.valorDe(registro), 2)),
              html`<td class="texto-longo">${registro.observacao || '–'}</td>`,
              html`<button type="button" class="botao botao-texto" id="editar-${registro.id}" data-acao="editar-registro" data-id="${registro.id}" aria-label="Editar registro de ${formatarData(registro.data)}">Editar</button>
                <button type="button" class="botao botao-texto" id="excluir-${registro.id}" data-acao="excluir-registro" data-id="${registro.id}" aria-label="Excluir registro de ${formatarData(registro.data)}">Excluir</button>`
            ]), 'Histórico de peso e medidas')}
        </section>
      </div>`}`;
}

function graficoDaMedida({ nome, unidade, valorDe }, indice, registros) {
  const pontos = registros.filter(registro => valorDe(registro) !== null).map(registro => ({
    data: registro.data, valor: valorDe(registro),
    dica: `${formatarData(registro.data)}\n${formatarNumero(valorDe(registro), 2)} ${unidade}`
  }));
  if (!pontos.length) return '';
  return html`<section class="cartao seis">
    <div class="topo-do-cartao"><h2>${nome}</h2><span class="texto-suave pequeno">em ${unidade}</span></div>
    ${espacoDoGrafico('medida-' + indice, largura => graficoDeLinha({
      largura, pontos, inicio: pontos[0].data, fim: pontos[pontos.length - 1].data,
      formatarMarca: valor => formatarNumero(valor, 2),
      descricao: `Gráfico de linha de ${nome} com ${plural(pontos.length, 'registro', 'registros')}. Os valores estão na tabela do histórico.`
    }))}
  </section>`;
}


/* ============================================================
   13. JANELAS E FORMULÁRIOS
   ============================================================ */

// Cria uma janela por cima da tela. "podeFechar" é chamada quando a
// pessoa tenta sair e pode responder que não (mudanças não salvas).
function abrirJanela({ titulo, conteudo, aoFechar, podeFechar }) {
  const janela = document.createElement('dialog');
  const idDoTitulo = 'titulo-' + criarId();
  const quemAbriu = document.activeElement;
  janela.setAttribute('aria-labelledby', idDoTitulo);
  colocarNaTela(janela, html`
    <div class="topo-da-janela">
      <h2 id="${idDoTitulo}" tabindex="-1">${titulo}</h2>
      <button type="button" class="botao botao-texto botao-redondo" data-acao="fechar-janela" aria-label="Fechar">${icone('fechar')}</button>
    </div>
    ${conteudo}`);
  document.body.append(janela);

  janela.tentarFechar = async () => {
    if (!podeFechar || await podeFechar()) janela.close();
  };
  janela.addEventListener('cancel', evento => { // tecla Esc
    if (evento.target !== janela) return;
    evento.preventDefault();
    janela.tentarFechar();
  });
  janela.addEventListener('close', () => {
    if (janela.contains(buscar('#aviso'))) document.body.append(buscar('#aviso'));
    janela.remove();
    // Devolve o foco para o botão que abriu a janela, mesmo que a tela tenha sido redesenhada
    const destino = quemAbriu?.isConnected ? quemAbriu : quemAbriu?.id && document.getElementById(quemAbriu.id);
    if (!document.querySelector('dialog[open]') || destino) (destino || buscar('#conteudo h1'))?.focus({ preventScroll: true });
    if (aoFechar) aoFechar();
  });

  janela.showModal();
  janela.querySelector('h2').focus();
  return janela;
}

function janelaDe(elemento) {
  return elemento.closest('dialog');
}

// Devolve true ou false. Uso: if (await pedirConfirmacao({...})) { ... }
function pedirConfirmacao({ titulo, texto, botao, cancelar = 'Cancelar' }) {
  return new Promise(responder => {
    let resposta = false;
    const janela = abrirJanela({
      titulo,
      conteudo: html`<div class="corpo-da-janela">
        <p>${texto}</p>
        <div class="rodape-da-janela">
          <button type="button" class="botao botao-suave" data-acao="fechar-janela">${cancelar}</button>
          <button type="button" class="botao botao-principal" data-confirmar>${botao}</button>
        </div>
      </div>`,
      aoFechar: () => responder(resposta)
    });
    janela.querySelector('[data-confirmar]').addEventListener('click', () => {
      resposta = true;
      janela.close();
    });
  });
}

function confirmarDescarte() {
  return pedirConfirmacao({
    titulo: 'Sair sem salvar?', texto: 'O que você preencheu aqui ainda não foi salvo.',
    botao: 'Sair sem salvar', cancelar: 'Continuar preenchendo'
  });
}

let relogioDoAviso;

function mostrarAviso(texto, duracao = 4500) {
  const aviso = buscar('#aviso');
  // Dentro da janela aberta, senão o leitor de tela não anuncia
  const janelas = document.querySelectorAll('dialog[open]');
  (janelas[janelas.length - 1] || document.body).append(aviso);
  aviso.textContent = texto;
  if (aviso.showPopover) {
    if (aviso.matches(':popover-open')) aviso.hidePopover();
    aviso.showPopover();
  }
  clearTimeout(relogioDoAviso);
  relogioDoAviso = setTimeout(esconderAviso, duracao);
}

function esconderAviso() {
  const aviso = buscar('#aviso');
  aviso.textContent = '';
  if (aviso.hidePopover && aviso.matches(':popover-open')) aviso.hidePopover();
}

// erros: [{ campo: 'id-do-campo', texto: 'o que ajustar' }]
function mostrarErros(formulario, erros) {
  formulario.querySelectorAll('.erro-do-campo').forEach(erro => erro.remove());
  formulario.querySelectorAll('[aria-invalid]').forEach(campo => {
    campo.removeAttribute('aria-invalid');
    campo.removeAttribute('aria-describedby');
  });
  erros.forEach(({ campo, texto }, i) => {
    const elemento = document.getElementById(campo);
    const erro = document.createElement('p');
    erro.className = 'erro-do-campo';
    erro.id = campo + '-erro';
    erro.textContent = texto;
    elemento.setAttribute('aria-invalid', 'true');
    elemento.setAttribute('aria-describedby', erro.id);
    (elemento.closest('.campo') || elemento).append(erro);
    if (i === 0) (elemento.matches('input, select, textarea') ? elemento : elemento.querySelector('input, button') || elemento).focus();
  });
  return erros.length > 0;
}

function conferirDataDoFormulario(data, idDoCampo, erros) {
  if (!data) erros.push({ campo: idDoCampo, texto: 'Escolha uma data.' });
  else if (data > hoje()) erros.push({ campo: idDoCampo, texto: 'Esse dia ainda vai chegar. Escolha hoje ou um dia que já passou.' });
  else if (data < '1950-01-01') erros.push({ campo: idDoCampo, texto: 'Confira o ano, por favor.' });
}

// Lê um número digitado e anota um erro gentil se ele não servir
function lerCampoNumerico(texto, { campo, minimo, maximo, inteiro, obrigatorio, exemplo }, erros) {
  const numero = lerNumero(texto);
  if (numero === null && !obrigatorio) return null;
  const serve = numero !== null && numero >= minimo && numero <= maximo && (!inteiro || Number.isInteger(numero));
  if (!serve) erros.push({ campo, texto: `Use um número${inteiro ? ' inteiro' : ''} de ${formatarNumero(minimo, 2)} a ${formatarNumero(maximo)}${exemplo ? `, como ${exemplo}` : ''}.` });
  return serve ? numero : null;
}

// ----- Dia do calendário -----

function abrirDia(data) {
  const treinosDoDia = dadosAtuais().treinos.filter(treino => treino.data === data).sort(porData);
  const descanso = dadosAtuais().descansos.includes(data);
  const titulo = dataPorExtenso(data);

  abrirJanela({
    titulo: titulo[0].toUpperCase() + titulo.slice(1),
    conteudo: html`<div class="corpo-da-janela">
      ${treinosDoDia.map(treino => html`<div class="bloco-de-atividade"><div>${resumoDoTreino(treino)}</div></div>`)}
      ${!treinosDoDia.length && html`<p>${descanso ? 'Dia de descanso. Recuperar também é cuidar de você.' : 'Nada registrado neste dia, e está tudo bem.'}</p>`}
      <div class="rodape-da-janela">
        ${!treinosDoDia.length && html`<button type="button" class="botao botao-suave" data-acao="alternar-descanso" data-dia="${data}">${icone('lua')}${descanso ? 'Desmarcar descanso' : 'Marcar descanso'}</button>`}
        <button type="button" class="botao botao-principal" data-acao="novo-treino" data-dia="${data}">${icone('mais')}Adicionar treino</button>
      </div>
    </div>`
  });
}

// ----- Treino -----
// O rascunho guarda o que está sendo digitado (tudo como texto).
// Os dados de verdade só mudam quando você toca em "Salvar treino".

let rascunho = null;
let rascunhoInicial = '';

function criarAtividadeEmBranco(modalidade = '') {
  return { modalidade, minutos: '', segundos: '', esforco: '', km: '', tipoCorrida: 'continuo', local: '', exercicios: [] };
}

function numeroParaCampo(numero) {
  return numero == null ? '' : String(numero).replace('.', ',');
}

function treinoParaRascunho(treino) {
  return {
    ...treino,
    atividades: treino.atividades.map(atividade => ({
      ...criarAtividadeEmBranco(atividade.modalidade),
      minutos: String(atividade.minutos),
      segundos: atividade.segundos ? String(atividade.segundos) : '',
      esforco: String(atividade.esforco),
      km: numeroParaCampo(atividade.km),
      tipoCorrida: atividade.tipoCorrida || 'continuo',
      local: atividade.local || '',
      exercicios: (atividade.exercicios || []).map(exercicio => ({
        nome: exercicio.nome,
        series: exercicio.series.map(serie => ({ repeticoes: String(serie.repeticoes), carga: numeroParaCampo(serie.carga || null) }))
      }))
    }))
  };
}

// Copia um treino para hoje. O esforço e a observação ficam em branco,
// porque são de cada dia. Nada é salvo até tocar em "Salvar treino".
function copiarParaHoje(treino) {
  const copia = treinoParaRascunho(treino);
  copia.atividades.forEach(atividade => { atividade.esforco = ''; });
  return { ...copia, id: '', data: hoje(), hora: horaDeAgora(), observacao: '' };
}

function abrirFormularioDeTreino({ treino, repetir, planoMinimo, data = hoje(), modalidade } = {}) {
  rascunho = repetir ? copiarParaHoje(repetir)
    : treino ? treinoParaRascunho(treino)
    : { id: '', data, hora: data === hoje() ? horaDeAgora() : '', observacao: '', atividades: [criarAtividadeEmBranco(modalidade)] };
  if (planoMinimo) Object.assign(rascunho.atividades[0], { modalidade: planoMinimo.modalidade, minutos: String(planoMinimo.minutos) });
  rascunhoInicial = JSON.stringify(rascunho);

  const janela = abrirJanela({
    titulo: planoMinimo ? 'Plano mínimo de hoje' : repetir ? 'Repetir treino' : treino ? 'Editar treino' : modalidade === 'corrida' ? 'Registrar corrida' : 'Registrar treino',
    podeFechar: () => JSON.stringify(rascunho) === rascunhoInicial || confirmarDescarte(),
    conteudo: html`<form class="corpo-da-janela" id="formulario-treino" data-plano-minimo="${planoMinimo ? 'sim' : ''}" novalidate>
      ${planoMinimo && html`<p class="texto-suave">Deixei quase tudo pronto. Ajuste se fez um pouquinho diferente e conte como foi o esforço.</p>`}
      ${repetir && html`<p class="texto-suave">Copiei o treino de ${formatarData(repetir.data)}. Ajuste o que mudou e conte como foi o esforço desta vez.</p>`}
      <div class="campos-lado-a-lado">
        <div class="campo"><label for="treino-data">Data</label>
          <input type="date" id="treino-data" data-campo="data" max="${hoje()}" value="${rascunho.data}"></div>
        <div class="campo"><label for="treino-hora">Hora (opcional)</label>
          <input type="time" id="treino-hora" data-campo="hora" value="${rascunho.hora}"></div>
      </div>
      <div id="lista-de-atividades" class="lista"></div>
      <datalist id="nomes-de-exercicios">${nomesDeExercicios().map(nome => html`<option value="${nome}"></option>`)}</datalist>
      <button type="button" class="botao botao-suave" data-acao="adicionar-atividade">${icone('mais')}Adicionar outra atividade</button>
      <div class="campo"><label for="treino-observacao">Observação (opcional)</label>
        <textarea id="treino-observacao" data-campo="observacao" maxlength="500" placeholder="Como você se sentiu?">${rascunho.observacao}</textarea></div>
      <div class="rodape-da-janela">
        <button type="button" class="botao botao-suave" data-acao="fechar-janela">Cancelar</button>
        <button type="submit" class="botao botao-principal">Salvar treino</button>
      </div>
    </form>`
  });
  desenharAtividadesDoRascunho();

  // Tudo o que é digitado vai para o rascunho, seguindo o caminho em data-campo
  janela.addEventListener('input', evento => {
    const caminho = evento.target.dataset.campo;
    if (!caminho) return;
    const partes = caminho.split('.');
    const ultima = partes.pop();
    partes.reduce((objeto, parte) => objeto[parte], rascunho)[ultima] = evento.target.value;
  });
  // Ao trocar a modalidade, os campos mudam
  janela.addEventListener('change', evento => {
    if (evento.target.dataset.campo?.endsWith('.modalidade')) desenharAtividadesDoRascunho(evento.target.id);
  });
}

// Sugestões ao digitar um exercício: ajuda a manter o mesmo nome na evolução de carga
function nomesDeExercicios() {
  const nomes = new Map();
  for (const { nome } of listarAtividades([...dadosAtuais().treinos].sort(porData)).flatMap(atividade => atividade.exercicios || [])) {
    nomes.set(chaveDoExercicio(nome), nome);
  }
  return [...nomes.values()].sort((x, y) => x.localeCompare(y, 'pt-BR'));
}

function desenharAtividadesDoRascunho(idParaFocar) {
  colocarNaTela(buscar('#lista-de-atividades'), html`${rascunho.atividades.map(camposDaAtividade)}`);
  if (idParaFocar) document.getElementById(idParaFocar)?.focus();
}

function camposDaAtividade(atividade, i) {
  const id = `atividade-${i}`;
  const caminho = `atividades.${i}`;
  const modalidade = modalidadeDe(atividade.modalidade);
  const corrida = atividade.modalidade === 'corrida';
  const campoDeTexto = (nome, rotulo, extras = html`inputmode="decimal"`) => html`
    <div class="campo"><label for="${id}-${nome}">${rotulo}</label>
      <input type="text" id="${id}-${nome}" data-campo="${caminho}.${nome}" value="${atividade[nome]}" autocomplete="off" ${extras}></div>`;

  return html`<div class="bloco-de-atividade" role="group" aria-label="Atividade ${i + 1}">
    ${rascunho.atividades.length > 1 && html`<div class="topo-do-cartao"><h3>Atividade ${i + 1}</h3>
      <button type="button" class="botao botao-texto" data-acao="remover-atividade" data-indice="${i}" aria-label="Remover atividade ${i + 1}">Remover</button></div>`}
    <div class="campo"><label for="${id}-modalidade">Modalidade</label>
      <select id="${id}-modalidade" data-campo="${caminho}.modalidade">
        <option value="">Escolha uma modalidade</option>
        ${MODALIDADES.map(m => html`<option value="${m.id}" ${m.id === atividade.modalidade ? 'selected' : ''}>${m.nome}</option>`)}
      </select></div>
    ${corrida && html`<div class="campos-lado-a-lado empilhar-no-celular">
      <div class="campo"><label for="${id}-tipoCorrida">Tipo</label>
        <select id="${id}-tipoCorrida" data-campo="${caminho}.tipoCorrida">
          ${Object.entries(TIPOS_DE_CORRIDA).map(([tipo, nome]) => html`<option value="${tipo}" ${tipo === atividade.tipoCorrida ? 'selected' : ''}>${nome}</option>`)}
        </select></div>
      ${campoDeTexto('local', 'Local (opcional)', html`maxlength="80" placeholder="Ex.: parque"`)}
    </div>`}
    <div class="campos-lado-a-lado">
      ${campoDeTexto('minutos', corrida ? 'Tempo (minutos)' : 'Duração (minutos)', html`inputmode="numeric"`)}
      ${corrida && campoDeTexto('segundos', 'Segundos (opcional)', html`inputmode="numeric"`)}
      ${modalidade?.km && campoDeTexto('km', modalidade.km === 'opcional' ? 'Distância em km (opcional)' : 'Distância (km)', html`inputmode="decimal" placeholder="Ex.: 5,2"`)}
    </div>
    <fieldset class="campo" id="${id}-esforco">
      <legend>Como foi o esforço? <span class="texto-suave">(1 bem leve, 10 máximo)</span></legend>
      <div class="escala-de-esforco">${Array.from({ length: 10 }, (_, n) => html`
        <label><input type="radio" name="${id}-esforco" value="${n + 1}" data-campo="${caminho}.esforco" ${atividade.esforco === String(n + 1) ? 'checked' : ''}><span>${n + 1}</span></label>`)}</div>
    </fieldset>
    ${atividade.modalidade === 'musculacao' && html`
      ${atividade.exercicios.map((exercicio, j) => camposDoExercicio(exercicio, i, j))}
      <button type="button" class="botao botao-suave" id="${id}-novo-exercicio" data-acao="adicionar-exercicio" data-indice="${i}">${icone('mais')}Adicionar exercício</button>`}
  </div>`;
}

function camposDoExercicio(exercicio, i, j) {
  const id = `atividade-${i}-exercicio-${j}`;
  const caminho = `atividades.${i}.exercicios.${j}`;
  return html`<div class="bloco-de-exercicio" role="group" aria-label="Exercício ${j + 1}">
    <div class="linha-da-medida">
      <div class="campo"><label for="${id}-nome">Exercício</label>
        <input type="text" id="${id}-nome" data-campo="${caminho}.nome" value="${exercicio.nome}" maxlength="60" placeholder="Ex.: agachamento" list="nomes-de-exercicios" autocomplete="off"></div>
      <button type="button" class="botao botao-texto botao-redondo" data-acao="remover-exercicio" data-indice="${i}" data-exercicio="${j}" aria-label="Remover exercício ${j + 1}">${icone('fechar')}</button>
    </div>
    ${exercicio.series.map((serie, k) => html`<div class="linha-da-serie">
      <span>Série ${k + 1}</span>
      <div class="campo"><label for="${id}-serie-${k}-repeticoes">Reps<span class="so-leitor-de-tela"> da série ${k + 1}</span></label>
        <input type="text" inputmode="numeric" id="${id}-serie-${k}-repeticoes" data-campo="${caminho}.series.${k}.repeticoes" value="${serie.repeticoes}" autocomplete="off"></div>
      <div class="campo"><label for="${id}-serie-${k}-carga">Carga (kg)<span class="so-leitor-de-tela"> da série ${k + 1}</span></label>
        <input type="text" inputmode="decimal" id="${id}-serie-${k}-carga" data-campo="${caminho}.series.${k}.carga" value="${serie.carga}" autocomplete="off"></div>
      ${exercicio.series.length > 1 ? html`<button type="button" class="botao botao-texto botao-redondo" data-acao="remover-serie" data-indice="${i}" data-exercicio="${j}" data-serie="${k}" aria-label="Remover série ${k + 1}">${icone('fechar')}</button>` : html`<i></i>`}
    </div>`)}
    <button type="button" class="botao botao-texto" data-acao="adicionar-serie" data-indice="${i}" data-exercicio="${j}">${icone('mais')}Adicionar série igual</button>
    <p class="texto-suave pequeno">Sem peso extra? Deixe a carga em branco.</p>
  </div>`;
}

function salvarTreino(formulario) {
  const erros = [];
  conferirDataDoFormulario(rascunho.data, 'treino-data', erros);

  const atividades = rascunho.atividades.map((digitada, i) => {
    const id = `atividade-${i}`;
    const modalidade = modalidadeDe(digitada.modalidade);
    if (!modalidade) erros.push({ campo: `${id}-modalidade`, texto: 'Escolha uma modalidade.' });
    const corrida = digitada.modalidade === 'corrida';

    const atividade = { modalidade: digitada.modalidade };
    atividade.segundos = corrida ? lerCampoNumerico(digitada.segundos, { campo: `${id}-segundos`, minimo: 0, maximo: 59, inteiro: true }, erros) || 0 : 0;
    atividade.minutos = lerCampoNumerico(digitada.minutos, { campo: `${id}-minutos`, minimo: atividade.segundos ? 0 : 1, maximo: 1440, inteiro: true, obrigatorio: true }, erros);
    atividade.km = modalidade?.km ? lerCampoNumerico(digitada.km, { campo: `${id}-km`, minimo: 0.01, maximo: 500, obrigatorio: modalidade.km === 'obrigatorio', exemplo: '5,2' }, erros) : null;
    atividade.esforco = Number(digitada.esforco);
    if (!atividade.esforco) erros.push({ campo: `${id}-esforco`, texto: 'Escolha um número de 1 a 10.' });

    if (corrida) {
      atividade.tipoCorrida = digitada.tipoCorrida;
      atividade.local = digitada.local.trim();
    }
    if (digitada.modalidade === 'musculacao') {
      atividade.exercicios = digitada.exercicios.map((exercicio, j) => {
        const idDoExercicio = `${id}-exercicio-${j}`;
        if (!exercicio.nome.trim()) erros.push({ campo: `${idDoExercicio}-nome`, texto: 'Dê um nome ao exercício.' });
        return {
          nome: exercicio.nome.trim(),
          series: exercicio.series.map((serie, k) => ({
            repeticoes: lerCampoNumerico(serie.repeticoes, { campo: `${idDoExercicio}-serie-${k}-repeticoes`, minimo: 1, maximo: 1000, inteiro: true, obrigatorio: true }, erros),
            carga: lerCampoNumerico(serie.carga, { campo: `${idDoExercicio}-serie-${k}-carga`, minimo: 0, maximo: 1000 }, erros) || 0
          }))
        };
      });
    }
    return atividade;
  });
  if (mostrarErros(formulario, erros)) return;

  const treino = { id: rascunho.id || criarId(), data: rascunho.data, hora: rascunho.hora, observacao: rascunho.observacao.trim(), atividades };
  const salvou = mudarDados(dados => {
    dados.treinos = dados.treinos.filter(t => t.id !== treino.id);
    dados.treinos.push(treino);
    dados.descansos = dados.descansos.filter(data => data !== treino.data); // dia com treino deixa de ser descanso
  });
  if (!salvou) return; // a janela continua aberta e nada do que foi digitado se perde
  janelaDe(formulario).close();
  mostrarAviso(formulario.dataset.planoMinimo
    ? 'Treino salvo. Em dia difícil, aparecer já é muito. Que orgulho!'
    : 'Treino salvo. Que bom que você se movimentou!');
}

async function excluirTreino(id, janelaDoDia) {
  if (!await pedirConfirmacao({ titulo: 'Excluir este treino?', texto: 'Ele sai do histórico e dos gráficos. Não dá para desfazer.', botao: 'Excluir treino', cancelar: 'Manter treino' })) return;
  if (!mudarDados(dados => { dados.treinos = dados.treinos.filter(treino => treino.id !== id); })) return;
  janelaDoDia?.close();
  mostrarAviso('Treino excluído.');
}

// ----- Meta -----

function abrirFormularioDeMeta(meta) {
  const tipoInicial = meta?.tipo || 'dias-semana';
  let mudou = false;
  const janela = abrirJanela({
    titulo: meta ? 'Editar meta' : 'Criar meta',
    podeFechar: () => !mudou || confirmarDescarte(),
    conteudo: html`<form class="corpo-da-janela" id="formulario-meta" data-id="${meta?.id || ''}" novalidate>
      <div class="campo"><label for="meta-tipo">O que você quer cultivar?</label>
        <select id="meta-tipo">${Object.entries(TIPOS_DE_META).map(([id, tipo]) => html`<option value="${id}" ${id === tipoInicial ? 'selected' : ''}>${tipo.nome}</option>`)}</select></div>
      <div class="campo"><label for="meta-alvo" id="rotulo-do-alvo">${TIPOS_DE_META[tipoInicial].rotulo}</label>
        <input type="text" inputmode="decimal" id="meta-alvo" value="${numeroParaCampo(meta?.alvo)}" autocomplete="off"></div>
      <p class="texto-suave">Comece com algo que caiba até nas semanas corridas. Dá para ajustar depois.</p>
      <div class="rodape-da-janela">
        <button type="button" class="botao botao-suave" data-acao="fechar-janela">Cancelar</button>
        <button type="submit" class="botao botao-principal">Salvar meta</button>
      </div>
    </form>`
  });
  janela.addEventListener('input', () => { mudou = true; });
  janela.querySelector('#meta-tipo').addEventListener('change', evento => {
    janela.querySelector('#rotulo-do-alvo').textContent = TIPOS_DE_META[evento.target.value].rotulo;
  });
}

function salvarMeta(formulario) {
  const erros = [];
  const tipo = buscar('#meta-tipo').value;
  const { inteiro, maximo } = TIPOS_DE_META[tipo];
  const alvo = lerCampoNumerico(buscar('#meta-alvo').value, { campo: 'meta-alvo', minimo: inteiro ? 1 : 0.1, maximo, inteiro, obrigatorio: true }, erros);
  if (mostrarErros(formulario, erros)) return;

  const id = formulario.dataset.id;
  const salvou = mudarDados(dados => {
    const existente = dados.metas.find(meta => meta.id === id);
    if (existente) Object.assign(existente, { tipo, alvo, comemoradaEm: '' });
    else dados.metas.push({ id: criarId(), tipo, alvo, situacao: 'ativa', criadaEm: hoje(), encerradaEm: '', comemoradaEm: '' });
  });
  if (!salvou) return;
  janelaDe(formulario).close();
  mostrarAviso('Meta salva. Um passo de cada vez.');
}

function mudarSituacaoDaMeta(id, situacao, mensagem) {
  const salvou = mudarDados(dados => {
    const meta = dados.metas.find(m => m.id === id);
    // Uma meta concluída que vai para o arquivo guarda a data em que terminou
    if (meta) Object.assign(meta, { situacao, encerradaEm: situacao === 'ativa' ? '' : meta.encerradaEm || hoje() });
  });
  if (salvou) mostrarAviso(mensagem);
}

const FRASES_DE_COMEMORACAO = [
  'Você cuidou de você, e isso merece ser celebrado.',
  'Foi no seu tempo e do seu jeito. Que orgulho!',
  'Respira e aproveita: essa conquista é toda sua.'
];

function abrirComemoracao(metas) {
  const totalJaAlcancado = dadosAtuais().treinos.length;
  abrirJanela({
    titulo: metas.length > 1 ? 'Metas alcançadas!' : 'Meta alcançada!',
    conteudo: html`<div class="corpo-da-janela comemoracao">
      ${icone('flor')}
      ${metas.map(meta => html`<p class="destaque" style="font-size:1.4rem">${tituloDaMeta(meta)}</p>`)}
      <p>${FRASES_DE_COMEMORACAO[totalJaAlcancado % FRASES_DE_COMEMORACAO.length]}</p>
      <button type="button" class="botao botao-principal" data-acao="fechar-janela">Celebrar e seguir</button>
    </div>`
  });
}

// ----- Plano mínimo -----

function abrirFormularioDoPlano() {
  const plano = dadosAtuais().planoMinimo;
  let mudou = false;
  const janela = abrirJanela({
    titulo: 'Plano mínimo',
    podeFechar: () => !mudou || confirmarDescarte(),
    conteudo: html`<form class="corpo-da-janela" id="formulario-plano" novalidate>
      <p class="texto-suave">Pense em algo que caiba até no dia mais cansado.</p>
      <div class="campos-lado-a-lado">
        <div class="campo"><label for="plano-modalidade">Modalidade</label>
          <select id="plano-modalidade">
            <option value="">Escolha</option>
            ${MODALIDADES.map(m => html`<option value="${m.id}" ${m.id === plano?.modalidade ? 'selected' : ''}>${m.nome}</option>`)}
          </select></div>
        <div class="campo"><label for="plano-minutos">Minutos</label>
          <input type="text" inputmode="numeric" id="plano-minutos" value="${plano?.minutos ?? MINUTOS_DO_PLANO_MINIMO}" autocomplete="off"></div>
      </div>
      <div class="campo"><label for="plano-descricao">Como vai ser? (opcional)</label>
        <input type="text" id="plano-descricao" maxlength="120" value="${plano?.descricao || ''}" placeholder="Ex.: uma volta no quarteirão ouvindo música" autocomplete="off"></div>
      <div class="rodape-da-janela">
        <button type="button" class="botao botao-suave" data-acao="fechar-janela">Cancelar</button>
        <button type="submit" class="botao botao-principal">Salvar plano</button>
      </div>
    </form>`
  });
  janela.addEventListener('input', () => { mudou = true; });
}

function salvarPlanoMinimo(formulario) {
  const erros = [];
  const modalidade = buscar('#plano-modalidade').value;
  if (!modalidade) erros.push({ campo: 'plano-modalidade', texto: 'Escolha uma modalidade.' });
  const minutos = lerCampoNumerico(buscar('#plano-minutos').value, { campo: 'plano-minutos', minimo: 1, maximo: MAXIMO_DO_PLANO_MINIMO, inteiro: true, obrigatorio: true }, erros);
  if (mostrarErros(formulario, erros)) return;

  const descricao = buscar('#plano-descricao').value.trim();
  if (!mudarDados(dados => { dados.planoMinimo = { modalidade, minutos, descricao }; })) return;
  janelaDe(formulario).close();
  mostrarAviso('Plano mínimo salvo. Ele espera por você, sem pressa.');
}

// ----- Distância-alvo da corrida -----

function abrirFormularioDeDistancia() {
  abrirJanela({
    titulo: 'Mudar distância',
    conteudo: html`<form class="corpo-da-janela" id="formulario-distancia" novalidate>
      <div class="campo"><label for="distancia-alvo">Rumo a quantos km?</label>
        <input type="text" inputmode="decimal" id="distancia-alvo" value="${numeroParaCampo(dadosAtuais().distanciaAlvo)}" autocomplete="off"></div>
      <div class="rodape-da-janela">
        <button type="button" class="botao botao-suave" data-acao="fechar-janela">Cancelar</button>
        <button type="submit" class="botao botao-principal">Salvar distância</button>
      </div>
    </form>`
  });
}

function salvarDistancia(formulario) {
  const erros = [];
  const distancia = lerCampoNumerico(buscar('#distancia-alvo').value, { campo: 'distancia-alvo', minimo: 0.1, maximo: 500, obrigatorio: true }, erros);
  if (mostrarErros(formulario, erros)) return;
  if (!mudarDados(dados => { dados.distanciaAlvo = distancia; })) return;
  janelaDe(formulario).close();
  mostrarAviso('Distância atualizada.');
}

// ----- Registro do corpo -----

function abrirFormularioDoCorpo(registro) {
  const { medidas } = dadosAtuais().corpo;
  let mudou = false;
  const janela = abrirJanela({
    titulo: registro ? 'Editar registro' : 'Novo registro',
    podeFechar: () => !mudou || confirmarDescarte(),
    conteudo: html`<form class="corpo-da-janela" id="formulario-corpo" data-id="${registro?.id || ''}" novalidate>
      <p class="texto-suave">Preencha só o que quiser.</p>
      <div class="campos-lado-a-lado">
        <div class="campo"><label for="corpo-data">Data</label>
          <input type="date" id="corpo-data" max="${hoje()}" value="${registro?.data || hoje()}"></div>
        <div class="campo"><label for="corpo-peso">Peso (kg)</label>
          <input type="text" inputmode="decimal" id="corpo-peso" value="${numeroParaCampo(registro?.peso)}" autocomplete="off"></div>
        ${medidas.map(medida => html`<div class="campo"><label for="medida-${medida.id}">${medida.nome} (cm)</label>
          <input type="text" inputmode="decimal" id="medida-${medida.id}" value="${numeroParaCampo(registro?.valores[medida.id])}" autocomplete="off"></div>`)}
      </div>
      <div class="campo"><label for="corpo-observacao">Observação (opcional)</label>
        <textarea id="corpo-observacao" maxlength="500">${registro?.observacao || ''}</textarea></div>
      <div class="rodape-da-janela">
        <button type="button" class="botao botao-suave" data-acao="fechar-janela">Cancelar</button>
        <button type="submit" class="botao botao-principal">Salvar registro</button>
      </div>
    </form>`
  });
  janela.addEventListener('input', () => { mudou = true; });
}

function salvarRegistroDoCorpo(formulario) {
  const erros = [];
  const data = buscar('#corpo-data').value;
  conferirDataDoFormulario(data, 'corpo-data', erros);
  const ler = campo => lerCampoNumerico(document.getElementById(campo).value, { campo, minimo: 1, maximo: 500, exemplo: '62,5' }, erros);

  const peso = ler('corpo-peso');
  const valores = {};
  for (const { id } of dadosAtuais().corpo.medidas) {
    const valor = document.getElementById('medida-' + id) && ler('medida-' + id);
    if (valor !== null) valores[id] = valor;
  }
  if (!erros.length && peso === null && !Object.keys(valores).length) {
    erros.push({ campo: 'corpo-peso', texto: 'Preencha o peso ou pelo menos uma medida.' });
  }
  if (mostrarErros(formulario, erros)) return;

  const registro = { id: formulario.dataset.id || criarId(), data, peso, valores, observacao: buscar('#corpo-observacao').value.trim() };
  const salvou = mudarDados(dados => {
    dados.corpo.registros = dados.corpo.registros.filter(r => r.id !== registro.id);
    dados.corpo.registros.push(registro);
  });
  if (!salvou) return;
  janelaDe(formulario).close();
  mostrarAviso('Registro salvo.');
}

async function excluirRegistroDoCorpo(id) {
  if (!await pedirConfirmacao({ titulo: 'Excluir este registro?', texto: 'Ele sai do histórico e dos gráficos. Não dá para desfazer.', botao: 'Excluir registro', cancelar: 'Manter registro' })) return;
  if (mudarDados(dados => { dados.corpo.registros = dados.corpo.registros.filter(registro => registro.id !== id); })) mostrarAviso('Registro excluído.');
}

// ----- Campos de medida -----

let rascunhoDeMedidas = [];

function abrirFormularioDeMedidas() {
  rascunhoDeMedidas = dadosAtuais().corpo.medidas.map(medida => ({ ...medida }));
  const inicial = JSON.stringify(rascunhoDeMedidas);
  const janela = abrirJanela({
    titulo: 'Campos de medida',
    podeFechar: () => JSON.stringify(rascunhoDeMedidas) === inicial || confirmarDescarte(),
    conteudo: html`<form class="corpo-da-janela" id="formulario-medidas" novalidate>
      <div id="lista-de-medidas" class="lista"></div>
      <button type="button" class="botao botao-suave" data-acao="adicionar-medida">${icone('mais')}Adicionar campo</button>
      <div class="rodape-da-janela">
        <button type="button" class="botao botao-suave" data-acao="fechar-janela">Cancelar</button>
        <button type="submit" class="botao botao-principal">Salvar campos</button>
      </div>
    </form>`
  });
  desenharRascunhoDeMedidas();
  janela.addEventListener('input', evento => {
    const { indice } = evento.target.dataset;
    if (indice !== undefined) rascunhoDeMedidas[indice].nome = evento.target.value;
  });
}

function desenharRascunhoDeMedidas(idParaFocar) {
  colocarNaTela(buscar('#lista-de-medidas'), rascunhoDeMedidas.length
    ? html`${rascunhoDeMedidas.map((medida, i) => html`<div class="linha-da-medida">
        <div class="campo"><label for="nome-da-medida-${i}">Campo ${i + 1}</label>
          <input type="text" id="nome-da-medida-${i}" data-indice="${i}" value="${medida.nome}" maxlength="40" autocomplete="off"></div>
        <button type="button" class="botao botao-texto" data-acao="remover-medida" data-posicao="${i}" aria-label="Remover campo ${medida.nome || i + 1}">Remover</button>
      </div>`)}`
    : html`<p class="texto-suave">Nenhum campo por aqui. O peso continua disponível.</p>`);
  if (idParaFocar) document.getElementById(idParaFocar)?.focus();
}

async function salvarMedidas(formulario) {
  const erros = [];
  const nomes = rascunhoDeMedidas.map(medida => medida.nome.trim());
  nomes.forEach((nome, i) => {
    if (!nome) erros.push({ campo: `nome-da-medida-${i}`, texto: 'Dê um nome a este campo.' });
    else if (nomes.findIndex(outro => outro.toLowerCase() === nome.toLowerCase()) < i) erros.push({ campo: `nome-da-medida-${i}`, texto: 'Já existe um campo com este nome.' });
  });
  if (mostrarErros(formulario, erros)) return;

  const { medidas, registros } = dadosAtuais().corpo;
  const removidas = medidas.filter(medida => !rascunhoDeMedidas.some(m => m.id === medida.id));
  const comValores = removidas.filter(medida => registros.some(registro => medida.id in registro.valores));
  if (comValores.length && !await pedirConfirmacao({
    titulo: 'Remover também os valores?',
    texto: `Os valores já registrados em ${juntarComE(comValores.map(medida => medida.nome))} serão apagados junto. Não dá para desfazer.`,
    botao: 'Remover campo e valores', cancelar: 'Voltar'
  })) return;

  const salvou = mudarDados(dados => {
    dados.corpo.medidas = rascunhoDeMedidas.map((medida, i) => ({ id: medida.id, nome: nomes[i] }));
    dados.corpo.registros.forEach(registro => removidas.forEach(medida => { delete registro.valores[medida.id]; }));
    // Registros que ficaram totalmente vazios não precisam continuar
    dados.corpo.registros = dados.corpo.registros.filter(r => r.peso !== null || r.observacao || Object.keys(r.valores).length);
  });
  if (!salvou) return;
  janelaDe(formulario).close();
  mostrarAviso('Campos atualizados.');
}


/* ============================================================
   14. BACKUP
   ============================================================ */

function precisaLembrarDoBackup() {
  const { backup, treinos, corpo } = meusDados;
  if (dadosFicticios || !backup.temNovidades || hoje() < backup.adiadoAte) return false;
  if (backup.ultimoEm) return diasEntre(backup.ultimoEm, hoje()) >= DIAS_ENTRE_BACKUPS;
  return treinos.length + corpo.registros.length >= REGISTROS_PARA_O_PRIMEIRO_BACKUP;
}

function lembreteDeBackup() {
  if (!precisaLembrarDoBackup()) return '';
  const { ultimoEm } = meusDados.backup;
  return html`<section class="cartao convite">
    <div>
      <h2>Que tal guardar uma cópia?</h2>
      <p class="texto-suave">${ultimoEm ? `Seu último backup foi em ${formatarData(ultimoEm)}.` : 'Seu histórico já está ganhando forma, e ele mora só neste navegador.'} Um arquivo de backup protege tudo o que você já registrou.</p>
    </div>
    <div class="linha-de-botoes">
      <button type="button" class="botao botao-texto" id="adiar-backup" data-acao="adiar-backup">Agora não</button>
      <button type="button" class="botao botao-suave" id="lembrete-exportar" data-acao="exportar-backup">Exportar backup</button>
    </div>
  </section>`;
}

// Anota algo sobre o backup. Se não couber no navegador, vale enquanto o app estiver aberto.
function anotarBackup(novidade) {
  meusDados = { ...meusDados, backup: { ...meusDados.backup, ...novidade } };
  guardarNoNavegador(meusDados, { avisar: false });
  desenharApp();
}

function adiarBackup() {
  anotarBackup({ adiadoAte: somarDias(hoje(), DIAS_AO_ADIAR_BACKUP) });
  mostrarAviso('Combinado. Quando quiser, o backup fica em "Dados".');
}

function abrirDados() {
  const naDemonstracao = Boolean(dadosFicticios);
  abrirJanela({
    titulo: 'Seus dados',
    conteudo: html`<div class="corpo-da-janela opcoes-de-dados">
      ${naDemonstracao && html`<p>Você está na demonstração. Para exportar ou importar, volte antes aos seus dados.</p>`}
      <div>
        <h3>Exportar backup</h3>
        <p class="texto-suave">Baixa um arquivo JSON com tudo o que você registrou.${!naDemonstracao && meusDados.backup.ultimoEm && ` Último backup: ${formatarData(meusDados.backup.ultimoEm)}.`}</p>
        <button type="button" class="botao botao-suave" data-acao="exportar-backup" ${naDemonstracao ? 'disabled' : ''}>Exportar backup</button>
      </div>
      <div>
        <h3>Importar backup</h3>
        <p class="texto-suave">O arquivo é conferido primeiro, e nada muda sem a sua confirmação.</p>
        <button type="button" class="botao botao-suave" data-acao="importar-backup" ${naDemonstracao ? 'disabled' : ''}>Importar backup</button>
      </div>
      <div>
        <h3>Modo de demonstração</h3>
        <p class="texto-suave">Mostra o app preenchido com dados fictícios, separados dos seus.</p>
        ${naDemonstracao
          ? html`<button type="button" class="botao botao-principal" data-acao="sair-da-demonstracao">Voltar aos meus dados</button>`
          : html`<button type="button" class="botao botao-suave" data-acao="entrar-na-demonstracao">Ver demonstração</button>`}
      </div>
    </div>`
  });
}

function baixarArquivo(nome, texto) {
  const endereco = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = endereco;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(endereco), 10000);
}

function exportarBackup() {
  const situacao = { ultimoEm: hoje(), adiadoAte: '', temNovidades: false };
  const backup = { app: 'Treinos27', exportadoEm: new Date().toISOString(), dados: { ...meusDados, backup: situacao } };
  baixarArquivo(`treinos27-backup-${hoje()}.json`, JSON.stringify(backup, null, 2));
  document.querySelectorAll('dialog[open]').forEach(janela => janela.close());
  anotarBackup(situacao);
  mostrarAviso('Backup exportado. Guarde o arquivo em um lugar seguro.');
}

async function importarBackup(arquivo) {
  let novosDados;
  try {
    exigir(arquivo.size < 20 * 1024 * 1024, 'arquivo grande demais');
    let conteudo;
    try {
      conteudo = JSON.parse(await arquivo.text());
    } catch (erro) {
      throw new Error('o arquivo não está no formato JSON');
    }
    exigir(conteudo && conteudo.app === 'Treinos27', 'o arquivo não é um backup do Treinos27');
    novosDados = conferirDados(conteudo.dados);
    // O próprio arquivo é o backup mais recente destes dados
    const exportadoEm = new Date(conteudo.exportadoEm);
    const dia = Number.isNaN(exportadoEm.getTime()) ? hoje() : textoDaData(exportadoEm);
    novosDados.backup = { ultimoEm: dia > hoje() || dia < '2000-01-01' ? hoje() : dia, adiadoAte: '', temNovidades: false };
  } catch (erro) {
    mostrarAviso(`Não consegui usar esse arquivo: ${erro.message}. Os seus dados continuam como estavam.`, 9000);
    return;
  }

  const resumo = dados => juntarComE([plural(dados.treinos.length, 'treino', 'treinos'), plural(dados.metas.length, 'meta', 'metas'), plural(dados.corpo.registros.length, 'registro do corpo', 'registros do corpo')]);
  const confirmou = await pedirConfirmacao({
    titulo: 'Substituir os seus dados?',
    texto: `O backup tem ${resumo(novosDados)}. Ele vai entrar no lugar do que está neste navegador${textoComProblema ? '' : ` (${resumo(meusDados)})`}. Não dá para desfazer.`,
    botao: 'Substituir pelos do backup'
  });
  if (!confirmou || dadosFicticios) return;

  atualizarMetas(novosDados);
  if (!guardarNoNavegador(novosDados)) return;
  meusDados = novosDados;
  textoComProblema = null;
  document.querySelectorAll('dialog[open]').forEach(janela => janela.close());
  desenharApp();
  mostrarAviso('Backup importado. Tudo no lugar!');
}

// Aparece no lugar das telas quando os dados salvos não podem ser lidos
function telaDeRecuperacao() {
  return html`<section class="cartao vazio">
    ${icone('dados')}
    <h1 tabindex="-1" style="font-size:1.6rem">Não consegui ler os seus dados</h1>
    <p>Algo mudou no que estava salvo neste navegador. Pode ficar em paz: nada foi apagado. Baixe uma cópia antes de qualquer coisa e, se tiver um backup, importe-o aqui.</p>
    <div class="linha-de-botoes" style="justify-content:center">
      <button type="button" class="botao botao-principal" data-acao="baixar-copia">Baixar uma cópia</button>
      <button type="button" class="botao botao-suave" data-acao="importar-backup">Importar backup</button>
      <button type="button" class="botao botao-texto" data-acao="comecar-do-zero">Começar do zero</button>
    </div>
  </section>`;
}

async function comecarDoZero() {
  if (!await pedirConfirmacao({ titulo: 'Começar do zero?', texto: 'Os dados que não consegui ler serão apagados deste navegador. Se ainda não baixou uma cópia, vale fazer isso antes.', botao: 'Apagar e começar do zero' })) return;
  const vazios = criarDadosVazios();
  if (!guardarNoNavegador(vazios)) return;
  meusDados = vazios;
  textoComProblema = null;
  desenharApp();
}


/* ============================================================
   15. MODO DE DEMONSTRAÇÃO
   Dados inventados, que vivem só na memória e somem ao sair.
   ============================================================ */

function criarDadosFicticios() {
  const dados = criarDadosVazios();
  const estaSemana = inicioDaSemana(hoje());
  const totalDeSemanas = 26;
  const atividade = (modalidade, minutos, esforco, km = null) => ({ modalidade, minutos, segundos: 0, esforco, km });
  const corrida = (km, ritmo, esforco, tipoCorrida, local) => {
    const segundos = Math.round(km * ritmo * 60);
    return { modalidade: 'corrida', minutos: Math.floor(segundos / 60), segundos: segundos % 60, esforco, km, tipoCorrida, local };
  };
  const musculacao = (minutos, esforco, carga) => ({
    ...atividade('musculacao', minutos, esforco),
    exercicios: [
      { nome: 'Agachamento', series: [12, 10, 10].map(repeticoes => ({ repeticoes, carga })) },
      { nome: 'Remada', series: [12, 12, 10].map(repeticoes => ({ repeticoes, carga: Math.round(carga * 0.6) })) },
      { nome: 'Prancha com toque no ombro', series: [{ repeticoes: 20, carga: 0 }] }
    ]
  });

  for (let semana = 0; semana < totalDeSemanas; semana++) {
    const segunda = somarDias(estaSemana, (semana - totalDeSemanas + 1) * 7);
    const variacao = (semana * 7) % 5; // muda um pouquinho cada semana
    const semanaLeve = semana % 9 === 4;
    const adicionar = (dia, hora, atividades, observacao = '') => {
      const data = somarDias(segunda, dia);
      if (data <= hoje()) dados.treinos.push({ id: `demo-${semana}-${dia}`, data, hora, observacao, atividades });
    };
    const descansar = dia => {
      const data = somarDias(segunda, dia);
      if (data <= hoje()) dados.descansos.push(data);
    };

    const aulas = ['pilates', 'yoga', 'hot-yoga', 'spinning', 'tenis', 'danca'];
    adicionar(0, '07:10', [atividade('caminhada', 20 + variacao, 3, 1.8), musculacao(45, 6 + variacao % 3, 20 + Math.floor(semana / 3) * 2.5)]);
    if (semanaLeve) {
      descansar(2);
      adicionar(5, '09:30', [atividade('caminhada', 40, 3, 3.4)], 'Semana corrida, mas a caminhada fez bem.');
      continue;
    }
    adicionar(1, '18:40', [corrida(Number((2.5 + semana * 0.09).toFixed(1)), 7.7 - semana * 0.045 + variacao * 0.05, 6 + variacao % 3, semana % 3 ? 'continuo' : 'intervalado', 'Esteira')]);
    adicionar(2, '19:00', [atividade(aulas[semana % aulas.length], 50, 5 + variacao % 3)]);
    descansar(3);
    if (variacao !== 2) adicionar(4, '07:15', [musculacao(50, 7, 22.5 + Math.floor(semana / 3) * 2.5)]);
    adicionar(5, '08:00', [corrida(Number((3 + semana * 0.17).toFixed(1)), 8 - semana * 0.04 + variacao * 0.04, 7, semana < 8 ? 'corrida-caminhada' : 'continuo', 'Parque')], semana % 4 === 0 ? 'Dia bonito, corri sem pressa.' : '');
    descansar(6);
  }

  dados.planoMinimo = { modalidade: 'yoga', minutos: 10, descricao: 'Alongar na sala com uma música calma.' };

  const inicio = somarDias(estaSemana, -7 * (totalDeSemanas - 1));
  const meta = (id, tipo, alvo, situacao = 'ativa') => ({ id, tipo, alvo, situacao, criadaEm: inicio, encerradaEm: situacao === 'ativa' ? '' : somarDias(hoje(), -30), comemoradaEm: '' });
  dados.metas = [meta('demo-dias', 'dias-semana', 4), meta('demo-horas', 'horas-mes', 14), meta('demo-10km', 'distancia-corrida', 10),
    meta('demo-5km', 'distancia-corrida', 5, 'concluida'), meta('demo-forca', 'vezes-musculacao-semana', 3, 'arquivada')];

  for (let i = 0; i < 7; i++) {
    const data = somarDias(hoje(), (i - 6) * 21);
    const onda = [0, 0.4, -0.3, 0.2, 0.6, -0.1, 0.3][i];
    dados.corpo.registros.push({
      id: 'demo-corpo-' + i, data, peso: Number((64 + onda).toFixed(1)), observacao: i === 6 ? 'Me sentindo com mais disposição.' : '',
      valores: { cintura: 73 + onda, quadril: 99 - onda, braco: 28 + i * 0.2, coxa: 56 + onda * 2 }
    });
  }
  dados.corpo.registros.forEach(registro => Object.keys(registro.valores).forEach(id => { registro.valores[id] = Number(registro.valores[id].toFixed(1)); }));
  atualizarMetas(dados); // para não comemorar o que já estava pronto
  return dados;
}

function trocarModoDeDemonstracao(ligar) {
  document.querySelectorAll('dialog[open]').forEach(janela => janela.close());
  dadosFicticios = ligar ? criarDadosFicticios() : null;
  if (ligar) periodoDoPainel = 'mes';
  mesDoCalendario = hoje().slice(0, 7);
  filtroDePeriodo = 'tudo';
  filtroDeModalidade = '';
  visaoDosTreinos = 'historico';
  exercicioEscolhido = '';
  if (telaAtual !== 'painel') location.hash = 'painel';
  desenharApp();
  scrollTo(0, 0);
  buscar('#conteudo h1').focus({ preventScroll: true });
  if (!ligar) mostrarAviso('Você voltou aos seus dados. Nada da demonstração foi salvo.');
}


/* ============================================================
   16. CLIQUES E INÍCIO DO APP
   ============================================================ */

const TELAS = {
  painel: { nome: 'Painel', desenhar: telaPainel },
  treinos: { nome: 'Treinos', desenhar: telaTreinos },
  corrida: { nome: 'Corrida', desenhar: telaCorrida },
  metas: { nome: 'Metas', desenhar: telaMetas },
  corpo: { nome: 'Corpo', desenhar: telaCorpo }
};

function desenharApp() {
  const conteudo = buscar('#conteudo');
  const idComFoco = conteudo.contains(document.activeElement) ? document.activeElement.id : '';
  const secoesAbertas = [...conteudo.querySelectorAll('details[open][data-lembrar-aberto]')].map(secao => secao.dataset.lembrarAberto);
  const precisaRecuperar = textoComProblema !== null && !dadosFicticios;

  diaDesenhado = hoje();
  graficosDaTela = {};
  esconderDica();
  document.title = `${TELAS[telaAtual].nome} · Treinos27`;
  buscar('#faixa-demonstracao').hidden = !dadosFicticios;
  buscar('#botao-dados').hidden = precisaRecuperar;
  document.querySelectorAll('.menu a').forEach(link => {
    if (link.hash === '#' + telaAtual) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  colocarNaTela(conteudo, precisaRecuperar ? telaDeRecuperacao() : TELAS[telaAtual].desenhar());
  secoesAbertas.forEach(nome => conteudo.querySelector(`[data-lembrar-aberto="${nome}"]`)?.setAttribute('open', ''));
  desenharGraficos();
  if (idComFoco) (document.getElementById(idComFoco) || conteudo.querySelector('h1')).focus({ preventScroll: true });
}

function abrirTelaDoEndereco() {
  const nome = location.hash.slice(1);
  if (nome === 'conteudo') return; // link "Pular para o conteúdo"
  const trocou = telaAtual !== (Object.hasOwn(TELAS, nome) ? nome : 'painel');
  telaAtual = Object.hasOwn(TELAS, nome) ? nome : 'painel';
  treinosVisiveis = TREINOS_POR_PAGINA;
  document.querySelectorAll('dialog[open]').forEach(janela => janela.close());
  desenharApp();
  if (trocou) {
    scrollTo(0, 0);
    buscar('#conteudo h1').focus({ preventScroll: true });
  }
}

const treinoPorId = id => dadosAtuais().treinos.find(treino => treino.id === id);

// Cada botão tem um data-acao="nome". Aqui fica o que cada nome faz.
const ACOES = {
  'fechar-janela': botao => janelaDe(botao).tentarFechar(),

  // Painel
  'trocar-periodo': botao => { periodoDoPainel = botao.dataset.periodo; desenharApp(); },
  'mudar-mes': botao => { mesDoCalendario = somarMeses(mesDoCalendario, Number(botao.dataset.quantidade)); desenharApp(); },
  'abrir-retrospectiva': botao => abrirRetrospectiva(botao.dataset.mes),
  'abrir-dia': botao => abrirDia(botao.dataset.dia),
  'alternar-descanso': botao => {
    const { dia } = botao.dataset;
    const estavaMarcado = dadosAtuais().descansos.includes(dia);
    const salvou = mudarDados(dados => {
      dados.descansos = dados.descansos.filter(data => data !== dia);
      if (!estavaMarcado) dados.descansos.push(dia);
    });
    if (!salvou) return;
    janelaDe(botao).close();
    mostrarAviso(estavaMarcado ? 'Descanso desmarcado.' : 'Descanso marcado. Ele também faz parte do caminho.');
  },

  // Treinos
  'novo-treino': botao => { janelaDe(botao)?.close(); abrirFormularioDeTreino({ data: botao.dataset.dia }); },
  'nova-corrida': () => abrirFormularioDeTreino({ modalidade: 'corrida' }),
  'repetir-treino': botao => { janelaDe(botao)?.close(); abrirFormularioDeTreino({ repetir: treinoPorId(botao.dataset.id) }); },
  'trocar-visao': botao => { visaoDosTreinos = botao.dataset.visao; desenharApp(); },
  'editar-treino': botao => { janelaDe(botao)?.close(); abrirFormularioDeTreino({ treino: treinoPorId(botao.dataset.id) }); },
  'excluir-treino': botao => excluirTreino(botao.dataset.id, janelaDe(botao)),
  'filtrar-periodo': botao => { filtroDePeriodo = botao.dataset.filtro; treinosVisiveis = TREINOS_POR_PAGINA; desenharApp(); },
  'limpar-filtros': () => { filtroDePeriodo = 'tudo'; filtroDeModalidade = ''; desenharApp(); },
  'mostrar-mais': () => { treinosVisiveis += TREINOS_POR_PAGINA; desenharApp(); },

  // Formulário de treino
  'adicionar-atividade': () => {
    rascunho.atividades.push(criarAtividadeEmBranco());
    desenharAtividadesDoRascunho(`atividade-${rascunho.atividades.length - 1}-modalidade`);
  },
  'remover-atividade': botao => {
    rascunho.atividades.splice(botao.dataset.indice, 1);
    desenharAtividadesDoRascunho('atividade-0-modalidade');
  },
  'adicionar-exercicio': botao => {
    const { exercicios } = rascunho.atividades[botao.dataset.indice];
    exercicios.push({ nome: '', series: [{ repeticoes: '', carga: '' }] });
    desenharAtividadesDoRascunho(`atividade-${botao.dataset.indice}-exercicio-${exercicios.length - 1}-nome`);
  },
  'remover-exercicio': botao => {
    rascunho.atividades[botao.dataset.indice].exercicios.splice(botao.dataset.exercicio, 1);
    desenharAtividadesDoRascunho(`atividade-${botao.dataset.indice}-novo-exercicio`);
  },
  'adicionar-serie': botao => {
    const { indice, exercicio } = botao.dataset;
    const { series } = rascunho.atividades[indice].exercicios[exercicio];
    series.push({ ...series[series.length - 1] });
    desenharAtividadesDoRascunho(`atividade-${indice}-exercicio-${exercicio}-serie-${series.length - 1}-repeticoes`);
  },
  'remover-serie': botao => {
    const { indice, exercicio, serie } = botao.dataset;
    rascunho.atividades[indice].exercicios[exercicio].series.splice(serie, 1);
    desenharAtividadesDoRascunho(`atividade-${indice}-exercicio-${exercicio}-serie-0-repeticoes`);
  },

  // Corrida e metas
  'mudar-distancia': abrirFormularioDeDistancia,
  'fazer-plano-minimo': () => abrirFormularioDeTreino({ planoMinimo: dadosAtuais().planoMinimo }),
  'editar-plano-minimo': abrirFormularioDoPlano,
  'remover-plano-minimo': () => {
    if (mudarDados(dados => { dados.planoMinimo = null; })) mostrarAviso('Plano mínimo removido. Dá para criar outro quando quiser.');
  },
  'nova-meta': () => abrirFormularioDeMeta(),
  'editar-meta': botao => abrirFormularioDeMeta(dadosAtuais().metas.find(meta => meta.id === botao.dataset.id)),
  'concluir-meta': botao => {
    const meta = dadosAtuais().metas.find(m => m.id === botao.dataset.id);
    mudarSituacaoDaMeta(meta.id, 'concluida', 'Meta concluída. Que caminho bonito!');
    if (dadosAtuais().metas.find(m => m.id === meta.id)?.situacao === 'concluida') abrirComemoracao([meta]);
  },
  'arquivar-meta': botao => mudarSituacaoDaMeta(botao.dataset.id, 'arquivada', 'Meta arquivada. Mudar de ideia também é cuidado.'),
  'reativar-meta': botao => mudarSituacaoDaMeta(botao.dataset.id, 'ativa', 'Meta de volta. Bom recomeço!'),
  'excluir-meta': async botao => {
    const { id } = botao.dataset;
    if (!await pedirConfirmacao({ titulo: 'Excluir esta meta?', texto: 'Só a meta é apagada. Os seus treinos continuam guardados.', botao: 'Excluir meta', cancelar: 'Manter meta' })) return;
    if (mudarDados(dados => { dados.metas = dados.metas.filter(meta => meta.id !== id); })) mostrarAviso('Meta excluída.');
  },

  // Corpo
  'novo-registro': () => abrirFormularioDoCorpo(),
  'editar-registro': botao => abrirFormularioDoCorpo(dadosAtuais().corpo.registros.find(registro => registro.id === botao.dataset.id)),
  'excluir-registro': botao => excluirRegistroDoCorpo(botao.dataset.id),
  'editar-medidas': abrirFormularioDeMedidas,
  'adicionar-medida': () => {
    rascunhoDeMedidas.push({ id: criarId(), nome: '' });
    desenharRascunhoDeMedidas(`nome-da-medida-${rascunhoDeMedidas.length - 1}`);
  },
  'remover-medida': botao => {
    rascunhoDeMedidas.splice(botao.dataset.posicao, 1);
    desenharRascunhoDeMedidas('nome-da-medida-0');
  },

  // Dados
  'abrir-dados': abrirDados,
  'exportar-backup': exportarBackup,
  'adiar-backup': adiarBackup,
  'importar-backup': () => buscar('#arquivo-backup').click(),
  'entrar-na-demonstracao': () => trocarModoDeDemonstracao(true),
  'sair-da-demonstracao': () => trocarModoDeDemonstracao(false),
  'baixar-copia': () => baixarArquivo(`treinos27-copia-${hoje()}.json`, textoComProblema),
  'comecar-do-zero': comecarDoZero
};

const FORMULARIOS = {
  'formulario-treino': salvarTreino,
  'formulario-meta': salvarMeta,
  'formulario-plano': salvarPlanoMinimo,
  'formulario-distancia': salvarDistancia,
  'formulario-corpo': salvarRegistroDoCorpo,
  'formulario-medidas': salvarMedidas
};

document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-acao]');
  if (botao) ACOES[botao.dataset.acao](botao);
});

buscar('#aviso').addEventListener('click', esconderAviso);

document.addEventListener('submit', evento => {
  evento.preventDefault();
  FORMULARIOS[evento.target.id](evento.target);
});

// Ao mexer em um campo com erro, a mensagem some na hora
document.addEventListener('input', evento => {
  const campo = evento.target.closest('.campo');
  campo?.querySelector('.erro-do-campo')?.remove();
  const comErro = campo?.matches('[aria-invalid]') ? campo : campo?.querySelector('[aria-invalid]');
  comErro?.removeAttribute('aria-invalid');
  comErro?.removeAttribute('aria-describedby');
});

document.addEventListener('change', evento => {
  if (evento.target.id === 'filtro-modalidade') {
    filtroDeModalidade = evento.target.value;
    treinosVisiveis = TREINOS_POR_PAGINA;
    desenharApp();
  }
  if (evento.target.id === 'escolher-exercicio') {
    exercicioEscolhido = evento.target.value;
    desenharApp();
  }
  if (evento.target.id === 'arquivo-backup' && evento.target.files[0]) {
    importarBackup(evento.target.files[0]);
    evento.target.value = ''; // permite escolher o mesmo arquivo de novo
  }
});

// ----- Etiqueta dos gráficos (mouse e toque) -----

function esconderDica() {
  buscar('#dica').hidden = true;
}

function mostrarDica(evento) {
  const alvo = evento.target.closest?.('[data-dica]');
  if (!alvo) return esconderDica();
  const dica = buscar('#dica');
  dica.textContent = alvo.dataset.dica;
  dica.hidden = false;
  const { width, height } = dica.getBoundingClientRect();
  dica.style.left = Math.max(8, Math.min(evento.clientX - width / 2, document.documentElement.clientWidth - width - 8)) + 'px';
  dica.style.top = Math.max(8, evento.clientY - height - 16) + 'px';
}

document.addEventListener('pointermove', mostrarDica);
document.addEventListener('pointerdown', mostrarDica);
document.addEventListener('scroll', esconderDica, { passive: true });

// ----- Outras situações -----

let larguraDesenhada = innerWidth;
window.addEventListener('resize', () => {
  if (innerWidth === larguraDesenhada) return;
  larguraDesenhada = innerWidth;
  desenharGraficos();
});

// Se o app estiver aberto em duas abas, uma acompanha a outra
window.addEventListener('storage', evento => {
  if (evento.key !== CHAVE_DOS_DADOS && evento.key !== null) return;
  carregarDados();
  if (!dadosFicticios) desenharApp();
});

// Se o app ficou aberto de um dia para o outro, atualiza o "hoje"
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && diaDesenhado !== hoje()) desenharApp();
});

window.addEventListener('hashchange', abrirTelaDoEndereco);

carregarDados();
abrirTelaDoEndereco();
if (armazenamentoBloqueado) {
  mostrarAviso('O navegador está bloqueando o armazenamento, então nada será salvo agora. Confira se você não está em uma janela anônima.', 12000);
}

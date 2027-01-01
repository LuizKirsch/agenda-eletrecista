const osService = require('../services/os.service');
const { httpErro, lerCampos } = require('../middlewares/erros');
const { ehData, ehHora } = require('../services/horario');

function lerId(valor) {
  const n = Number(valor);
  return valor !== null && valor !== '' && Number.isInteger(n) && n > 0 ? n : null;
}

// Valida data/início/fim; `sufixo` identifica a linha nas mensagens (ex.: " (2ª atividade)").
function lerHorario(obj, sufixo = '') {
  const { data, hora_inicio: horaInicio, hora_fim: horaFim } = obj ?? {};
  if (!ehData(data)) throw httpErro(400, `Preencha o campo Data${sufixo}.`);
  if (!ehHora(horaInicio)) throw httpErro(400, `Preencha o campo Início${sufixo}.`);
  if (!ehHora(horaFim)) throw httpErro(400, `Preencha o campo Fim${sufixo}.`);
  if (horaFim <= horaInicio) throw httpErro(400, `O horário de fim precisa ser depois do início${sufixo}.`);
  return { data, hora_inicio: horaInicio, hora_fim: horaFim };
}

function lerOs(body) {
  const clienteId = lerId(body?.cliente_id);
  if (!clienteId) throw httpErro(400, 'Selecione o cliente.');
  const enderecoId = lerId(body.endereco_id);
  if (!enderecoId) throw httpErro(400, 'Selecione o endereço.');
  const eletricistaId = lerId(body.eletricista_id);
  if (!eletricistaId) throw httpErro(400, 'Selecione o eletricista responsável.');
  const observacao = typeof body.observacao === 'string' && body.observacao.trim() ? body.observacao.trim() : null;
  if (!Array.isArray(body.atividades) || !body.atividades.length) throw httpErro(400, 'Adicione ao menos uma atividade.');

  const atividades = body.atividades.map((linha, i) => {
    const sufixo = ` (${i + 1}ª atividade)`;
    const id = lerId(linha?.id);
    const tipoId = lerId(linha?.tipo_atividade_id);
    // linha nova sem tipo é atividade avulsa e precisa de descrição (RF 6.3); a existente mantém a dela e o service confere
    const avulsaNova = !tipoId && !id;
    if (avulsaNova && typeof linha?.descricao !== 'string') throw httpErro(400, `Selecione o tipo de atividade${sufixo}.`);
    const descricao = avulsaNova
      ? lerCampos(linha, { descricao: { rotulo: `Descrição${sufixo}`, max: 100, obrigatorio: true } }).descricao
      : null;
    // sem eletricista na linha, a atividade herda o responsável da OS (RF 6.22)
    return { id, tipo_atividade_id: tipoId, descricao, eletricista_id: lerId(linha?.eletricista_id) ?? eletricistaId, ...lerHorario(linha, sufixo) };
  });
  return { cliente_id: clienteId, endereco_id: enderecoId, eletricista_id: eletricistaId, observacao, atividades };
}

async function detalhar(req, res) {
  res.json(await osService.detalhar(req.params.id));
}

async function criar(req, res) {
  res.status(201).json(await osService.criar(lerOs(req.body)));
}

async function atualizar(req, res) {
  res.json(await osService.atualizar(req.params.id, lerOs(req.body)));
}

async function excluir(req, res) {
  await osService.excluir(req.params.id);
  res.status(204).end();
}

async function deslocar(req, res) {
  const atividadeId = lerId(req.body?.atividade_id);
  if (!atividadeId) throw httpErro(404, 'Atividade não encontrada.');
  const { data, hora_inicio: horaInicio } = req.body;
  if (!ehData(data)) throw httpErro(400, 'Preencha o campo Data.');
  if (!ehHora(horaInicio)) throw httpErro(400, 'Preencha o campo Início.');
  res.json(await osService.deslocar(req.params.id, { atividade_id: atividadeId, data, hora_inicio: horaInicio }));
}

async function concluir(req, res) {
  res.json(await osService.concluir(req.params.id));
}

module.exports = { lerId, lerHorario, detalhar, criar, atualizar, excluir, deslocar, concluir };

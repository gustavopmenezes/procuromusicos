/**
 * procuromusicos.org: recebe o formulário do site, grava na planilha e avisa por e-mail.
 *
 * Como instalar (uma vez, ~2 min, logado como agnos.techs@gmail.com):
 * 1. Abra https://script.google.com e crie um projeto novo (ou Extensões > Apps Script na planilha).
 * 2. Apague o que tiver e cole este arquivo inteiro. Salve.
 * 3. Implantar > Nova implantação > tipo "App da Web".
 *    Executar como: Eu. Quem pode acessar: Qualquer pessoa. Implantar.
 * 4. Autorize (o Google vai avisar que o app não é verificado: Avançado > Acessar).
 * 5. Copie a URL que termina em /exec e cole em FORM_URL no index.html do site.
 */

const AVISAR = 'agnos.techs@gmail.com';
const PLANILHA_ID = '1Laj2WIuGrVZXbg8qMU80cNOS0WUJ0DzlIuuougRegbM'; // procuromusicos - cadastros
const CAMPOS = ['quando', 'tipo', 'nome', 'cidade', 'contato', 'instrumentos', 'estilos',
  'formacao', 'link', 'evento', 'data', 'orcamento', 'mensagem'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const p = (e && e.parameter) || {};
    if (p.site_url) return resposta(); // campo-armadilha contra robô: humano não preenche

    const planilha = SpreadsheetApp.openById(PLANILHA_ID);
    const aba = planilha.getSheets()[0];
    const linha = CAMPOS.map(function (c) {
      return c === 'quando' ? new Date() : limpar(p[c]);
    });
    aba.appendRow(linha);

    const resumo = CAMPOS
      .filter(function (c) { return c !== 'quando' && p[c]; })
      .map(function (c) { return c + ': ' + limpar(p[c]); })
      .join('\n');
    MailApp.sendEmail(AVISAR,
      'procuromusicos: novo cadastro (' + (limpar(p.tipo) || '?') + ')',
      resumo + '\n\nPlanilha: ' + planilha.getUrl());
    return resposta();
  } finally {
    lock.releaseLock();
  }
}

// Evita fórmula injetada na planilha (texto começando com = + - @) e corta textos enormes.
function limpar(v) {
  var s = String(v || '').slice(0, 1000).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function resposta() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

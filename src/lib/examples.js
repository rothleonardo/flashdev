// Baralhos de exemplo, no mesmo formato da importação.
const card = (pergunta, resposta, aceitas = [], explicacao = '') => ({ pergunta, resposta, aceitas, explicacao });

export const EXAMPLE_DECKS = [
  {
    baralho: 'Inglês: vocabulário de programação',
    categoria: 'ingles',
    cards: [
      card('Como se diz "implantar" (colocar em produção)?', 'deploy', ['to deploy'], 'We deploy on Fridays.'),
      card('Traduza: "branch"', 'ramificação', ['ramo', 'galho'], 'Create a new branch.'),
      card('Traduza: "array"', 'vetor', ['lista', 'arranjo'], 'An array of numbers.'),
      card('Como se diz "depurar" em inglês?', 'debug', ['to debug'], 'I need to debug this.'),
      card('Traduza: "feature"', 'funcionalidade', ['recurso'], 'This feature is new.'),
      card('Como se diz "senha" em inglês?', 'password', [], 'Reset your password.'),
    ],
  },
  {
    baralho: 'Inglês: verbos irregulares',
    categoria: 'ingles',
    cards: [
      card('Passado simples de "write"', 'wrote', [], 'I wrote a script.'),
      card('Passado simples de "run"', 'ran', [], 'The test ran twice.'),
      card('Passado simples de "build"', 'built', [], 'She built an API.'),
      card('Particípio de "break"', 'broken', [], 'The build is broken.'),
    ],
  },
  {
    baralho: 'JavaScript',
    categoria: 'programacao',
    diferenciarMaiusculas: true,
    cards: [
      card('Qual palavra declara uma variável que não pode ser reatribuída?', 'const', [], 'const PI = 3.14'),
      card('Qual operador compara valor e tipo?', '===', [], '1 === "1" é false'),
      card('Qual método transforma cada item de um array e devolve outro?', 'map()', ['map', '.map()'], '[1, 2].map(n => n * 2)'),
      card('Qual palavra espera uma Promise dentro de uma função async?', 'await', [], 'const r = await fetch(url)'),
    ],
  },
  {
    baralho: 'Node.js',
    categoria: 'programacao',
    diferenciarMaiusculas: true,
    cards: [
      card('Qual comando cria o package.json?', 'npm init', ['npm init -y']),
      card('Qual objeto guarda as variáveis de ambiente?', 'process.env', [], 'process.env.PORT'),
      card('Qual módulo nativo lê e grava arquivos?', 'fs', ['node:fs'], "import fs from 'node:fs'"),
    ],
  },
];

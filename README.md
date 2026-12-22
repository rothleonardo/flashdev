# FlashDev

Flash cards para treinar programação e inglês, com repetição espaçada, resposta digitada,
estatísticas e importação de cards em JSON. Front-end em Vite e JavaScript puro; banco e login no Supabase.

## Testar sem Supabase
`npm install && npm run demo` abre o site com dados de exemplo salvos no navegador, sem login.

## 1. Supabase
1. Crie um projeto em https://supabase.com.
2. No **SQL Editor**, cole e rode `supabase/schema.sql` inteiro (uma vez).
3. Em **Project Settings > API**, copie a URL do projeto e a chave pública (`publishable` ou `anon`).

## 2. Rodar no computador
```sh
cp .env.example .env   # preencha a URL e a chave
npm install
npm run dev            # http://localhost:5173
```
No Supabase, em **Authentication > URL Configuration**, adicione `http://localhost:5173` em *Redirect URLs*.

## 3. Publicar na Cloudflare Pages
1. Suba o projeto para o GitHub (o `.env` já está no `.gitignore`).
2. Na Cloudflare, crie um projeto Pages ligado ao repositório:
   comando de build `npm run build`, pasta de saída `dist`.
3. Nas variáveis de ambiente do projeto, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY`, e publique de novo.
4. Em **Custom domains**, adicione o seu domínio.
5. No Supabase, coloque `https://seu-dominio` em *Site URL* e em *Redirect URLs*.

**Nunca** use a chave `service_role`/`secret` aqui. Quem protege os dados são as regras RLS do `schema.sql`.

## Importar cards
Na tela **Importar JSON**, o botão "Copiar prompt para a IA" dá o texto pronto. Formato:
```json
{
  "baralho": "Git básico",
  "categoria": "programacao",
  "diferenciarMaiusculas": true,
  "cards": [{ "pergunta": "…", "resposta": "…", "aceitas": ["…"], "explicacao": "…" }]
}
```
`categoria`: `ingles`, `programacao` ou `outro`. Só `pergunta` e `resposta` são obrigatórios em cada card.
Limites: 500 cards e 1 MB por vez.

## Testes
`npm test` testa a lógica e roda o `schema.sql` num PostgreSQL em memória para conferir o isolamento entre usuários.

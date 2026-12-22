import '@fontsource-variable/geist';
import '@fontsource-variable/jetbrains-mono';
import './style.css';
import { supabase, configured } from './api.js';
import { h, icon, message } from './ui.js';
import { authView } from './views/auth.js';
import { homeView } from './views/home.js';
import { studyView } from './views/study.js';
import { deckView } from './views/deck.js';
import { importView } from './views/import.js';
import { statsView } from './views/stats.js';

const root = document.getElementById('app');
let session = null;
let leaving = new AbortController();
let recovering = new URLSearchParams(window.location.search).has('recuperar');

async function route() {
  leaving.abort();
  leaving = new AbortController();
  const { signal } = leaving;

  if (!session) return authView(root);
  if (recovering) {
    return authView(root, 'reset', () => {
      recovering = false;
      history.replaceState(null, '', '/');
      route();
    });
  }

  const [name = '', id] = window.location.hash.replace(/^#\/?/, '').split('/');
  const main = h('main', { class: 'page' }, h('p', { class: 'muted' }, 'Carregando…'));
  const navLink = (text, href, active) => h('a', { href, class: active ? 'active' : '', 'aria-current': active ? 'page' : false }, text);
  const nav = name !== 'estudar' && h('nav', {},
    h('a', { class: 'brand', href: '#/' }, icon('cards'), 'FlashDev'),
    h('div', {},
      navLink('Baralhos', '#/', name !== 'estatisticas'),
      navLink('Estatísticas', '#/estatisticas', name === 'estatisticas'),
      h('button', { class: 'link', onClick: () => supabase.auth.signOut() }, 'Sair'),
    ),
  );
  root.replaceChildren(...[nav, main].filter(Boolean));

  try {
    const views = {
      estudar: () => studyView(id, signal),
      baralho: () => deckView(id),
      importar: () => importView(id),
      estatisticas: () => statsView(),
    };
    const content = await (views[name] ?? homeView)();
    if (!signal.aborted) main.replaceChildren(...[content].flat());
  } catch (error) {
    if (signal.aborted) return;
    main.replaceChildren(
      h('h1', {}, 'Não deu para carregar'),
      h('p', { class: 'errors' }, message(error)),
      h('button', { class: 'primary', onClick: route }, 'Tentar de novo'),
    );
  }
}

if (!configured) {
  root.replaceChildren(h('main', { class: 'auth' },
    h('h1', {}, 'Falta configurar o Supabase'),
    h('p', {}, 'Copie .env.example para .env, preencha VITE_SUPABASE_URL e VITE_SUPABASE_KEY e reinicie o servidor.'),
  ));
} else {
  window.addEventListener('hashchange', route);
  supabase.auth.onAuthStateChange((event, next) => {
    if (event === 'PASSWORD_RECOVERY') recovering = true;
    const changed = session?.user.id !== next?.user.id;
    session = next;
    // Renovar o token não pode reiniciar a tela no meio do estudo.
    if (changed || event === 'INITIAL_SESSION' || event === 'PASSWORD_RECOVERY') setTimeout(route);
  });
}

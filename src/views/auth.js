import { supabase } from '../api.js';
import { h, icon, field, busy } from '../ui.js';

const MODES = {
  login: { title: 'Entrar', action: 'Entrar' },
  signup: { title: 'Criar conta', action: 'Criar conta' },
  forgot: { title: 'Recuperar senha', action: 'Enviar link' },
  reset: { title: 'Nova senha', action: 'Salvar nova senha' },
};

export function authView(root, mode = 'login', onReset) {
  const { title, action } = MODES[mode];
  const status = h('p', { class: 'status', role: 'status' });
  const email = h('input', { type: 'email', required: true, autocomplete: 'email', placeholder: 'voce@exemplo.com' });
  const password = h('input', {
    type: 'password',
    required: true,
    minLength: 8,
    autocomplete: mode === 'login' ? 'current-password' : 'new-password',
  });
  const submit = h('button', { class: 'primary block', type: 'submit' }, action);
  const link = (text, target) => h('button', { type: 'button', class: 'link', onClick: () => authView(root, target) }, text);

  async function send() {
    status.textContent = '';
    const redirect = window.location.origin;
    let result;
    if (mode === 'login') result = await supabase.auth.signInWithPassword({ email: email.value, password: password.value });
    else if (mode === 'signup') result = await supabase.auth.signUp({ email: email.value, password: password.value, options: { emailRedirectTo: redirect } });
    else if (mode === 'forgot') result = await supabase.auth.resetPasswordForEmail(email.value, { redirectTo: `${redirect}/?recuperar=1` });
    else result = await supabase.auth.updateUser({ password: password.value });

    if (result.error) {
      const known = {
        invalid_credentials: 'E-mail ou senha incorretos.',
        email_not_confirmed: 'Confirme seu e-mail antes de entrar. Veja sua caixa de entrada.',
      };
      status.textContent = known[result.error.code] ?? result.error.message;
    } else if (mode === 'signup' && !result.data.session) {
      status.textContent = 'Enviamos um link de confirmação para o seu e-mail.';
    } else if (mode === 'forgot') {
      status.textContent = 'Se o e-mail tiver conta, você vai receber um link para criar outra senha.';
    } else if (mode === 'reset') {
      onReset();
    }
  }

  root.replaceChildren(
    h('main', { class: 'auth' },
      h('h1', { class: 'brand' }, icon('cards'), 'FlashDev'),
      h('p', { class: 'muted' }, 'Programação e inglês, um card por vez'),
      h('form', { class: 'panel', onSubmit: (e) => { e.preventDefault(); busy(submit, send); } },
        h('h2', {}, title),
        mode !== 'reset' && field('E-mail', email),
        mode !== 'forgot' && field(mode === 'reset' ? 'Nova senha' : 'Senha', password, mode !== 'login' && 'Pelo menos 8 caracteres'),
        submit,
        status,
        mode === 'login' && h('p', {}, 'Ainda não tem conta? ', link('Criar conta', 'signup')),
        mode === 'login' && h('p', {}, link('Esqueci a senha', 'forgot')),
        (mode === 'signup' || mode === 'forgot') && h('p', {}, link('Voltar para o login', 'login')),
      ),
    ),
  );
}

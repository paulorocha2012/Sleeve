import { fixFieldsMessage, isValidEmail, LIMITS, reviewFormStatus, validateLogin, validateSignUp } from '../forms';

describe('isValidEmail', () => {
  it.each(['voce@email.com', '  a@b.co  '])('aceita %p', (email) => expect(isValidEmail(email)).toBe(true));
  it.each(['', 'sem-arroba', 'a@b', 'a b@c.com'])('recusa %p', (email) => expect(isValidEmail(email)).toBe(false));
});

describe('validateLogin', () => {
  it('pede e-mail e senha', () => {
    expect(validateLogin('', '')).toEqual({ email: 'Informe seu e-mail.', password: 'Informe sua senha.' });
  });
  it('avisa e-mail malformado', () => {
    expect(validateLogin('x', 'y').email).toMatch(/não parece válido/);
  });
  it('sem erros quando está tudo certo', () => {
    expect(validateLogin('a@b.com', '123')).toEqual({});
  });
});

describe('validateSignUp', () => {
  const ok = { name: 'Ana', email: 'ana@email.com', password: 'abcdef', confirm: 'abcdef' };

  it('aceita dados válidos', () => expect(validateSignUp(ok)).toEqual({}));

  it('aponta cada campo errado', () => {
    expect(validateSignUp({ name: 'A', email: 'x', password: '123', confirm: '' })).toEqual({
      name: expect.any(String),
      email: expect.stringMatching(/não parece válido/),
      password: `A senha precisa ter pelo menos ${LIMITS.minPassword} caracteres.`,
      confirm: 'As senhas não são iguais.',
    });
  });

  it('limita o tamanho da senha (o servidor também limita)', () => {
    const long = 'a'.repeat(LIMITS.maxPassword + 1);
    expect(validateSignUp({ ...ok, password: long, confirm: long }).password).toMatch(/até 128/);
  });

  it('pede o e-mail quando vazio', () => {
    expect(validateSignUp({ ...ok, email: ' ' }).email).toBe('Informe seu e-mail.');
  });
});

it('fixFieldsMessage usa singular e plural', () => {
  expect(fixFieldsMessage(1)).toBe('Falta corrigir 1 campo.');
  expect(fixFieldsMessage(3)).toBe('Falta corrigir 3 campos.');
});

describe('reviewFormStatus', () => {
  it('nova avaliação vazia: não pode salvar e diz o que falta', () => {
    expect(reviewFormStatus({ verdict: null, text: '  ' })).toMatchObject({
      hasContent: false,
      canSave: false,
      missing: 'Escolha gostei ou não gostei e escreva sua crítica.',
    });
  });

  it('falta só o veredito ou só a crítica', () => {
    expect(reviewFormStatus({ verdict: null, text: 'oi' }).missing).toBe('Falta escolher: gostei ou não gostei.');
    expect(reviewFormStatus({ verdict: 'gostei', text: '' }).missing).toBe('Falta escrever sua crítica.');
  });

  it('nova avaliação completa pode salvar', () => {
    expect(reviewFormStatus({ verdict: 'gostei', text: ' Bom ' })).toMatchObject({ trimmed: 'Bom', canSave: true, missing: null });
  });

  it('edição só pode salvar se algo mudou', () => {
    const original = { verdict: 'gostei' as const, text: 'Bom' };
    expect(reviewFormStatus({ verdict: 'gostei', text: 'Bom ', original })).toMatchObject({ changed: false, canSave: false, missing: 'Nada mudou ainda.' });
    expect(reviewFormStatus({ verdict: 'nao_gostei', text: 'Bom', original })).toMatchObject({ changed: true, canSave: true });
  });
});

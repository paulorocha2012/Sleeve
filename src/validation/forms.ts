import { Verdict } from '@/types';

/**
 * Regras dos formulários do app (Etapa 8: saíram de dentro das telas).
 *
 * Por que separar? As telas ficam só com a parte visual, e as regras viram
 * funções puras (entra valor, sai mensagem) fáceis de testar. Os limites
 * são os mesmos do servidor (`server/src/validation.js`) — o app valida para
 * avisar rápido; quem garante de verdade é o servidor.
 */
export const LIMITS = {
  minName: 2,
  minPassword: 6,
  maxPassword: 128,
  maxReviewText: 500,
} as const;

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export interface LoginErrors {
  email?: string;
  password?: string;
}

export function validateLogin(email: string, password: string): LoginErrors {
  const errors: LoginErrors = {};
  if (!email.trim()) errors.email = 'Informe seu e-mail.';
  else if (!isValidEmail(email)) errors.email = 'Esse e-mail não parece válido. Confira se tem "@" e domínio (ex.: voce@email.com).';
  if (!password) errors.password = 'Informe sua senha.';
  return errors;
}

export type SignUpField = 'name' | 'email' | 'password' | 'confirm';
export type SignUpErrors = Partial<Record<SignUpField, string>>;

export function validateSignUp(values: Record<SignUpField, string>): SignUpErrors {
  const errors: SignUpErrors = {};
  if (values.name.trim().length < LIMITS.minName) errors.name = 'Informe seu nome (pelo menos 2 letras).';
  if (!values.email.trim()) errors.email = 'Informe seu e-mail.';
  else if (!isValidEmail(values.email)) errors.email = 'Esse e-mail não parece válido (ex.: voce@email.com).';
  if (values.password.length < LIMITS.minPassword) {
    errors.password = `A senha precisa ter pelo menos ${LIMITS.minPassword} caracteres.`;
  } else if (values.password.length > LIMITS.maxPassword) {
    errors.password = `A senha pode ter até ${LIMITS.maxPassword} caracteres.`;
  }
  if (values.confirm !== values.password) errors.confirm = 'As senhas não são iguais.';
  return errors;
}

/** Mensagem do leitor de tela quando o cadastro tem campos a corrigir. */
export function fixFieldsMessage(count: number) {
  return count === 1 ? 'Falta corrigir 1 campo.' : `Falta corrigir ${count} campos.`;
}

interface ReviewFormInput {
  verdict: Verdict | null;
  text: string;
  /** Avaliação já publicada, quando a tela está em modo de edição. */
  original?: { verdict: Verdict; text: string };
}

/**
 * Estado do formulário de avaliação: se tem algo preenchido, se mudou
 * (edição), se pode salvar e, quando não pode, o que falta.
 */
export function reviewFormStatus({ verdict, text, original }: ReviewFormInput) {
  const trimmed = text.trim();
  const hasContent = verdict !== null || trimmed.length > 0;
  const changed = original !== undefined && (verdict !== original.verdict || trimmed !== original.text);
  const canSave = verdict !== null && trimmed.length > 0 && (original === undefined || changed);

  let missing: string | null = null;
  if (verdict === null && trimmed.length === 0) missing = 'Escolha gostei ou não gostei e escreva sua crítica.';
  else if (verdict === null) missing = 'Falta escolher: gostei ou não gostei.';
  else if (trimmed.length === 0) missing = 'Falta escrever sua crítica.';
  else if (original !== undefined && !changed) missing = 'Nada mudou ainda.';

  return { trimmed, hasContent, changed, canSave, missing };
}

/** Testes de componentes isolados (Testing Library): renderiza e simula toques. */
import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PrimaryButton } from '../PrimaryButton';
import { TextField } from '../TextField';
import { LikeToggle } from '../LikeToggle';
import { ConfirmDialog } from '../ConfirmDialog';
import { Avatar, initialsOf } from '../Avatar';
import { InlineError } from '../InlineError';
import { Verdict } from '@/types';

describe('PrimaryButton', () => {
  it('chama onPress ao tocar', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Publicar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Publicar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('desabilitado não responde e avisa o leitor de tela', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Publicar" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Publicar' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('carregando troca o rótulo e fica ocupado', async () => {
    await render(<PrimaryButton label="Entrar" loadingLabel="Entrando…" loading onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeBusy();
  });
});

describe('TextField', () => {
  it('rótulo vira o nome acessível; erro aparece e vira a dica', async () => {
    await render(<TextField label="E-mail" value="" onChangeText={jest.fn()} error="E-mail inválido." />);
    const input = screen.getByLabelText('E-mail');
    expect(screen.getByText('E-mail inválido.')).toBeOnTheScreen();
    expect(input).toHaveProp('accessibilityHint', 'E-mail inválido.');
  });

  it('mostra o texto de apoio e repassa foco/saída', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextField label="Senha" helper="Mínimo de 6 caracteres." onFocus={onFocus} onBlur={onBlur} />);
    const input = screen.getByLabelText('Senha');
    await fireEvent(input, 'focus');
    await fireEvent(input, 'blur');
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
    expect(screen.getByText('Mínimo de 6 caracteres.')).toBeOnTheScreen();
  });
});

it('LikeToggle funciona como grupo de opções', async () => {
  function Harness() {
    const [value, setValue] = useState<Verdict | null>(null);
    return <LikeToggle value={value} onChange={setValue} />;
  }
  await render(<Harness />);
  await fireEvent.press(screen.getByRole('radio', { name: 'Não gostei' }));
  expect(screen.getByRole('radio', { name: 'Não gostei' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Gostei' })).not.toBeChecked();
});

describe('ConfirmDialog', () => {
  it('confirma, cancela e fecha tocando fora', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(
      <ConfirmDialog visible title="Apagar?" message="Não dá para desfazer." confirmLabel="Apagar" onConfirm={onConfirm} onCancel={onCancel} />,
    );
    expect(screen.getByRole('header', { name: 'Apagar?' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Apagar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await fireEvent.press(screen.getByLabelText('Fechar diálogo'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});

it('Avatar mostra as iniciais por baixo da foto e fica fora do leitor de tela', async () => {
  expect(initialsOf('Paulo Rocha Lima')).toBe('PR');
  await render(<Avatar name="Paulo R." uri="file:///foto.jpg" />);
  // É decorativo (o nome aparece em texto ao lado), por isso fica escondido do leitor de tela.
  expect(screen.queryByText('PR')).not.toBeOnTheScreen();
  expect(screen.getByText('PR', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('InlineError mostra a mensagem e o botão de tentar de novo', async () => {
  const onRetry = jest.fn();
  await render(<InlineError message="Sem conexão." onRetry={onRetry} />);
  expect(screen.getByText('Sem conexão.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /Tentar de novo/ }));
  expect(onRetry).toHaveBeenCalled();
});

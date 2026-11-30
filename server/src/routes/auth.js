const crypto = require('crypto');
const express = require('express');
const { hashPassword, checkPassword } = require('../security/password');
const { createSession, endSession } = require('../security/tokens');
const { isEmail, normalizeEmail, signUpError } = require('../validation');
const { requireAuth } = require('../middleware/auth');

/**
 * Rotas de conta: cadastro, login e logout.
 * Respostas de sucesso: { user: { id, name, email }, token }.
 * A senha (nem o hash dela) nunca volta para o app.
 */
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

function authRoutes({ store, config, limiter }) {
  const router = express.Router();
  const { data, save } = store;

  function startSession(user) {
    const token = createSession(data.sessions, user.id, config.tokenTtlDays);
    save();
    return { user: publicUser(user), token };
  }

  router.post('/signup', (req, res) => {
    const body = req.body || {};
    const error = signUpError(body);
    if (error) return res.status(400).json({ error });
    const email = normalizeEmail(body.email);
    if (data.users.some((u) => u.email === email)) {
      return res.status(409).json({ error: 'Já existe uma conta com esse e-mail.' });
    }
    const user = { id: crypto.randomUUID(), name: body.name.trim(), email, password: hashPassword(body.password) };
    data.users.push(user);
    res.status(201).json(startSession(user));
  });

  router.post('/login', (req, res) => {
    const { email, password } = req.body || {};
    if (!isEmail(email) || typeof password !== 'string') {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }
    const key = normalizeEmail(email);

    const wait = limiter.secondsBlocked(key);
    if (wait > 0) {
      res.set('Retry-After', String(wait));
      return res.status(429).json({ error: `Muitas tentativas. Tente de novo em ${Math.ceil(wait / 60)} min.` });
    }

    const user = data.users.find((u) => u.email === key);
    // Mesma mensagem para e-mail inexistente e senha errada: não revela quem tem conta.
    if (!user || !checkPassword(password, user.password)) {
      limiter.registerFailure(key);
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }
    limiter.registerSuccess(key);
    res.json(startSession(user));
  });

  router.post('/logout', requireAuth(store), (req, res) => {
    endSession(data.sessions, req.token);
    save();
    res.sendStatus(204);
  });

  return router;
}

module.exports = { authRoutes, publicUser };

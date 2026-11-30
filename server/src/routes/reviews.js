const crypto = require('crypto');
const express = require('express');
const { cleanAlbum, reviewError } = require('../validation');
const { requireAuth } = require('../middleware/auth');

/**
 * Rotas de avaliações: listar (feed de todo mundo), criar, editar e apagar.
 * Etapa 6: cada avaliação guarda um resumo do álbum (vindo do MusicBrainz).
 */
function reviewRoutes({ store }) {
  const router = express.Router();
  const auth = requireAuth(store);
  const { data, save } = store;

  // Feed: da mais recente para a mais antiga. Público (não precisa de login).
  router.get('/', (req, res) => {
    res.json([...data.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  });

  router.post('/', auth, (req, res) => {
    const body = req.body || {};
    const album = cleanAlbum(body.album);
    if (!album) return res.status(400).json({ error: 'Álbum inválido.' });
    const error = reviewError(body);
    if (error) return res.status(400).json({ error });
    if (data.reviews.some((r) => r.albumId === album.id && r.userId === req.user.id)) {
      return res.status(409).json({ error: 'Você já avaliou este álbum. Edite a avaliação existente.' });
    }
    const review = {
      id: crypto.randomUUID(),
      albumId: album.id,
      album,
      userId: req.user.id,
      author: req.user.name,
      verdict: body.verdict,
      text: body.text.trim(),
      createdAt: new Date().toISOString(),
    };
    data.reviews.push(review);
    save();
    res.status(201).json(review);
  });

  // Apaga todas as avaliações do usuário logado ("Apagar meus dados").
  // Fica antes de "/:id" para "mine" não ser lido como um id.
  router.delete('/mine', auth, (req, res) => {
    data.reviews = data.reviews.filter((r) => r.userId !== req.user.id);
    save();
    res.sendStatus(204);
  });

  /** Encontra a avaliação e confere se é do usuário logado (autorização). */
  function ownReview(req, res, next) {
    const review = data.reviews.find((r) => r.id === req.params.id);
    if (!review) return res.status(404).json({ error: 'Essa avaliação não existe mais.' });
    if (review.userId !== req.user.id) return res.status(403).json({ error: 'Você só pode alterar as suas avaliações.' });
    req.review = review;
    next();
  }

  router.put('/:id', auth, ownReview, (req, res) => {
    const body = req.body || {};
    const error = reviewError(body);
    if (error) return res.status(400).json({ error });
    req.review.verdict = body.verdict;
    req.review.text = body.text.trim();
    req.review.updatedAt = new Date().toISOString();
    save();
    res.json(req.review);
  });

  router.delete('/:id', auth, ownReview, (req, res) => {
    data.reviews = data.reviews.filter((r) => r.id !== req.review.id);
    save();
    res.sendStatus(204);
  });

  return router;
}

module.exports = { reviewRoutes };

/**
 * Validação de tudo que chega do app (refeito na Etapa 8, antes ficava
 * espalhado no index.js).
 *
 * O app também valida, mas só para dar retorno rápido na tela. Quem garante
 * as regras é o servidor: qualquer pessoa pode mandar requisições direto,
 * sem passar pelo app.
 *
 * Cada função devolve a mensagem de erro (em português, pronta para a tela)
 * ou null quando está tudo certo.
 */
const LIMITS = {
  minName: 2,
  maxName: 80,
  maxEmail: 254,
  minPassword: 6,
  /** Teto para não deixar o scrypt trabalhar com textos gigantes. */
  maxPassword: 128,
  maxReviewText: 500,
  maxAlbumField: 300,
};

const VERDICTS = ['gostei', 'nao_gostei'];
const ALBUM_TYPES = ['Álbum', 'EP'];
const MBID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isText = (v) => typeof v === 'string';

function isEmail(value) {
  return isText(value) && value.trim().length <= LIMITS.maxEmail && EMAIL.test(value.trim());
}

const normalizeEmail = (email) => email.trim().toLowerCase();

function signUpError({ name, email, password } = {}) {
  if (!isText(name) || name.trim().length < LIMITS.minName) return 'Informe seu nome (pelo menos 2 letras).';
  if (name.trim().length > LIMITS.maxName) return `O nome pode ter até ${LIMITS.maxName} caracteres.`;
  if (!isEmail(email)) return 'E-mail inválido.';
  if (!isText(password) || password.length < LIMITS.minPassword) {
    return `A senha precisa ter pelo menos ${LIMITS.minPassword} caracteres.`;
  }
  if (password.length > LIMITS.maxPassword) return `A senha pode ter até ${LIMITS.maxPassword} caracteres.`;
  return null;
}

function reviewError({ verdict, text } = {}) {
  if (!VERDICTS.includes(verdict)) return 'Escolha gostei ou não gostei.';
  if (!isText(text) || text.trim().length === 0) return 'Escreva sua crítica.';
  if (text.trim().length > LIMITS.maxReviewText) return `A crítica pode ter até ${LIMITS.maxReviewText} caracteres.`;
  return null;
}

const isAlbumField = (v) => isText(v) && v.trim().length > 0 && v.trim().length <= LIMITS.maxAlbumField;

/**
 * Confere o resumo do álbum enviado pelo app e devolve só os campos
 * conhecidos (ou null se for inválido). Campos extras são descartados.
 * `id` é o MBID do MusicBrainz.
 */
function cleanAlbum(album) {
  if (!album || typeof album !== 'object') return null;
  const { id, title, artist, year, type } = album;
  if (!isText(id) || !MBID.test(id)) return null;
  if (!isAlbumField(title) || !isAlbumField(artist) || !ALBUM_TYPES.includes(type)) return null;
  if (year !== null && !(Number.isInteger(year) && year > 1800 && year < 3000)) return null;
  return { id: id.toLowerCase(), title: title.trim(), artist: artist.trim(), year, type };
}

module.exports = { LIMITS, isEmail, normalizeEmail, signUpError, reviewError, cleanAlbum };

const { verifyPassword, verifyUsername } = require('../lib/auth.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const userOk = verifyUsername(body && body.username, process.env.ADMIN_USERNAME);
  const passOk = verifyPassword(body && body.password, process.env.ADMIN_PASSWORD_HASH);
  return (userOk && passOk) ? res.status(200).json({ ok: true }) : res.status(401).json({ ok: false });
};

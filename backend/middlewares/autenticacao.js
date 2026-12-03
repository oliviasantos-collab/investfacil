const jwt = require('jsonwebtoken');
const db = require('../db');

async function verificarToken(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({
            mensagem: 'Acesso não autorizado.'
        });
    }

    const token = authorization.split(' ')[1];

    let dados;

    try {
        dados = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });
    } catch (erro) {
        return res.status(401).json({
            mensagem: 'Token inválido ou expirado.'
        });
    }

    try {
        const [perfis] = await db.query(
            'SELECT user_id, perfil FROM PERFIS WHERE user_id = ?',
            [dados.user_id]
        );

        if (perfis.length === 0) {
            return res.status(401).json({
                mensagem: 'Usuário não encontrado.'
            });
        }

        req.usuario = perfis[0];

        next();

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao verificar usuário.'
        });
    }
}

function verificarAdmin(req, res, next) {
    if (!req.usuario || req.usuario.perfil !== 'admin') {
        return res.status(403).json({
            mensagem: 'Acesso exclusivo para administradores.'
        });
    }

    next();
}

module.exports = {
    verificarToken,
    verificarAdmin
};
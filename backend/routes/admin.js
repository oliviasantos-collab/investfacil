const express = require('express');
const db = require('../db');

const {
    verificarToken,
    verificarAdmin
} = require('../middlewares/autenticacao');

const router = express.Router();

router.get('/indicadores',
    verificarToken,
    verificarAdmin,
    async (req, res) => {
        try {
            const [dados] = await db.query(`
                SELECT
                (SELECT COUNT(*) FROM USUARIOS) AS usuarios,
                (SELECT COUNT(*) FROM CARTEIRAS) AS carteiras,
                (SELECT COUNT(*) FROM INVESTIMENTOS) AS investimentos,
                (SELECT COALESCE(SUM(valor_aplicado), 0)
                 FROM INVESTIMENTOS
                 WHERE status = 'ativo') AS total
            `);

            res.json(dados[0]);
        } catch (erro) {
            res.status(500).json({
                mensagem: 'Erro ao consultar indicadores'
            });
        }
    }
);

module.exports = router;
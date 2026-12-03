const express = require('express');
const db = require('../db');
const { verificarToken } = require('../middlewares/autenticacao');

const router = express.Router();

router.use(verificarToken);

router.use((req, res, next) => {
    if (req.usuario.perfil !== 'usuario') {
        return res.status(403).json({
            mensagem: 'Acesso negado'
        });
    }
    next();
});

router.get('/tipos', async (req, res) => {
    try {
        const [dados] = await db.query(
            'SELECT * FROM TIPOS_INVESTIMENTOS'
        );
        res.json(dados);
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro na consulta' });
    }
});

router.get('/', async (req, res) => {
    try {
        const [dados] = await db.query(`
            SELECT i.*, c.nome AS carteira, t.nome AS tipo
            FROM INVESTIMENTOS i
            JOIN CARTEIRAS c ON i.id_carteira = c.id_carteira
            JOIN TIPOS_INVESTIMENTOS t
            ON i.id_tipo_investimento = t.id_tipo_investimento
            WHERE c.user_id = ?
        `, [req.usuario.user_id]);

        res.json(dados);
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro na consulta' });
    }
});

router.post('/', async (req, res) => {
    const {
        id_carteira,
        id_tipo_investimento,
        nome,
        valor_aplicado,
        data_aplicacao
    } = req.body;

    if (!nome || !data_aplicacao ||
        !Number.isFinite(Number(valor_aplicado)) ||
        Number(valor_aplicado) <= 0) {
        return res.status(400).json({
            mensagem: 'Dados invalidos'
        });
    }

    try {
        const [resultado] = await db.query(`
            INSERT INTO INVESTIMENTOS
            (id_carteira, id_tipo_investimento, nome,
            valor_aplicado, data_aplicacao, status)
            SELECT id_carteira, ?, ?, ?, ?, 'ativo'
            FROM CARTEIRAS
            WHERE id_carteira = ? AND user_id = ?
        `, [
            id_tipo_investimento, nome, valor_aplicado,
            data_aplicacao, id_carteira, req.usuario.user_id
        ]);

        if (!resultado.affectedRows) {
            return res.status(404).json({
                mensagem: 'Carteira nao encontrada'
            });
        }

        res.status(201).json({
            mensagem: 'Investimento cadastrado!'
        });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao cadastrar' });
    }
});

router.put('/:id', async (req, res) => {
    const { nome, valor_aplicado, status } = req.body;

    if (!nome ||
        !Number.isFinite(Number(valor_aplicado)) ||
        Number(valor_aplicado) <= 0 ||
        !['ativo', 'resgatado'].includes(status)) {
        return res.status(400).json({
            mensagem: 'Dados invalidos'
        });
    }

    try {
        const [resultado] = await db.query(`
            UPDATE INVESTIMENTOS i
            JOIN CARTEIRAS c ON i.id_carteira = c.id_carteira
            SET i.nome = ?, i.valor_aplicado = ?, i.status = ?
            WHERE i.id_investimento = ? AND c.user_id = ?
        `, [
            nome, valor_aplicado, status,
            req.params.id, req.usuario.user_id
        ]);

        if (!resultado.affectedRows) {
            return res.status(404).json({
                mensagem: 'Investimento nao encontrado'
            });
        }

        res.json({ mensagem: 'Investimento atualizado!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao atualizar' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const [resultado] = await db.query(`
            DELETE i FROM INVESTIMENTOS i
            JOIN CARTEIRAS c ON i.id_carteira = c.id_carteira
            WHERE i.id_investimento = ? AND c.user_id = ?
        `, [req.params.id, req.usuario.user_id]);

        if (!resultado.affectedRows) {
            return res.status(404).json({
                mensagem: 'Investimento nao encontrado'
            });
        }

        res.json({ mensagem: 'Investimento excluido!' });
    } catch (erro) {
        res.status(409).json({
            mensagem: 'Nao foi possivel excluir o investimento'
        });
    }
});

module.exports = router;
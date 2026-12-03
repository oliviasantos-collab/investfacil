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

router.get('/', async (req, res) => {
    try {
        const [dados] = await db.query(`
            SELECT m.*, i.nome AS investimento
            FROM MOVIMENTACOES_INVESTIMENTOS m
            JOIN INVESTIMENTOS i
            ON m.id_investimento = i.id_investimento
            JOIN CARTEIRAS c
            ON i.id_carteira = c.id_carteira
            WHERE c.user_id = ?
        `, [req.usuario.user_id]);

        res.json(dados);
    } catch (erro) {
        res.status(500).json({
            mensagem: 'Erro ao consultar movimentacoes'
        });
    }
});

router.post('/', async (req, res) => {
    const {
        id_investimento, tipo, valor, data_movimentacao
    } = req.body;

    if (!['aplicacao', 'resgate'].includes(tipo) ||
        !Number.isFinite(Number(valor)) ||
        Number(valor) <= 0 || !data_movimentacao) {
        return res.status(400).json({
            mensagem: 'Dados invalidos'
        });
    }

    try {
        const [resultado] = await db.query(`
            INSERT INTO MOVIMENTACOES_INVESTIMENTOS
            (id_investimento, tipo, valor, data_movimentacao)
            SELECT i.id_investimento, ?, ?, ?
            FROM INVESTIMENTOS i
            JOIN CARTEIRAS c
            ON i.id_carteira = c.id_carteira
            WHERE i.id_investimento = ? AND c.user_id = ?
        `, [
            tipo, valor, data_movimentacao,
            id_investimento, req.usuario.user_id
        ]);

        if (!resultado.affectedRows) {
            return res.status(404).json({
                mensagem: 'Investimento nao encontrado'
            });
        }

        res.status(201).json({
            mensagem: 'Movimentacao registrada!'
        });
    } catch (erro) {
        res.status(500).json({
            mensagem: 'Erro ao registrar movimentacao'
        });
    }
});

router.put('/:id', async (req, res) => {
    const { tipo, valor, data_movimentacao } = req.body;

    if (!['aplicacao', 'resgate'].includes(tipo) ||
        !Number.isFinite(Number(valor)) ||
        Number(valor) <= 0 || !data_movimentacao) {
        return res.status(400).json({
            mensagem: 'Dados invalidos'
        });
    }

    try {
        const [resultado] = await db.query(`
            UPDATE MOVIMENTACOES_INVESTIMENTOS m
            JOIN INVESTIMENTOS i
            ON m.id_investimento = i.id_investimento
            JOIN CARTEIRAS c
            ON i.id_carteira = c.id_carteira
            SET m.tipo = ?, m.valor = ?,
                m.data_movimentacao = ?
            WHERE m.id_movimentacao_investimento = ?
            AND c.user_id = ?
        `, [
            tipo, valor, data_movimentacao,
            req.params.id, req.usuario.user_id
        ]);

        if (!resultado.affectedRows) {
            return res.status(404).json({
                mensagem: 'Movimentacao nao encontrada'
            });
        }

        res.json({
            mensagem: 'Movimentacao atualizada!'
        });
    } catch (erro) {
        res.status(500).json({
            mensagem: 'Erro ao atualizar movimentacao'
        });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const [resultado] = await db.query(`
            DELETE m FROM MOVIMENTACOES_INVESTIMENTOS m
            JOIN INVESTIMENTOS i
            ON m.id_investimento = i.id_investimento
            JOIN CARTEIRAS c
            ON i.id_carteira = c.id_carteira
            WHERE m.id_movimentacao_investimento = ?
            AND c.user_id = ?
        `, [req.params.id, req.usuario.user_id]);

        if (!resultado.affectedRows) {
            return res.status(404).json({
                mensagem: 'Movimentacao nao encontrada'
            });
        }

        res.json({
            mensagem: 'Movimentacao excluida!'
        });
    } catch (erro) {
        res.status(500).json({
            mensagem: 'Erro ao excluir movimentacao'
        });
    }
});

module.exports = router;
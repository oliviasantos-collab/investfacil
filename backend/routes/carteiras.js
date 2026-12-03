const express = require('express');
const db = require('../db');
const { verificarToken } = require('../middlewares/autenticacao');

const router = express.Router();

router.use(verificarToken);

// Permitir gerenciamento apenas por usuários comuns
router.use((req, res, next) => {
    if (req.usuario.perfil !== 'usuario') {
        return res.status(403).json({
            mensagem: 'Acesso exclusivo para usuários comuns.'
        });
    }

    next();
});

// LISTAR CARTEIRAS
router.get('/', async (req, res) => {
    try {
        const [carteiras] = await db.query(
            'SELECT * FROM CARTEIRAS WHERE user_id = ?',
            [req.usuario.user_id]
        );

        res.json(carteiras);

    } catch (erro) {
        res.status(500).json({
            mensagem: 'Erro ao consultar carteiras.'
        });
    }
});

// CRIAR CARTEIRA
router.post('/', async (req, res) => {
    const { nome, objetivo } = req.body;

    if (typeof nome !== 'string' || !nome.trim() ||
        nome.length > 100 ||
        (objetivo != null &&
        (typeof objetivo !== 'string' || objetivo.length > 255))) {
        return res.status(400).json({
            mensagem: 'Informe um nome e um objetivo válidos.'
        });
    }

    try {
        const [resultado] = await db.query(
            `INSERT INTO CARTEIRAS
            (user_id, nome, objetivo, ativo)
            VALUES (?, ?, ?, ?)`,
            [req.usuario.user_id, nome.trim(), objetivo || null, true]
        );

        res.status(201).json({
            mensagem: 'Carteira criada com sucesso!',
            id_carteira: resultado.insertId
        });

    } catch (erro) {
        res.status(500).json({
            mensagem: 'Erro ao criar carteira.'
        });
    }
});

// EDITAR CARTEIRA
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { nome, objetivo, ativo } = req.body;

    if (typeof nome !== 'string' || !nome.trim() ||
        nome.length > 100 ||
        typeof ativo !== 'boolean' ||
        (objetivo != null &&
        (typeof objetivo !== 'string' || objetivo.length > 255))) {
        return res.status(400).json({
            mensagem: 'Dados da carteira inválidos.'
        });
    }

    try {
        const [resultado] = await db.query(
            `UPDATE CARTEIRAS
             SET nome = ?, objetivo = ?, ativo = ?
             WHERE id_carteira = ? AND user_id = ?`,
            [nome.trim(), objetivo || null, ativo, id, req.usuario.user_id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Carteira não encontrada.'
            });
        }

        res.json({
            mensagem: 'Carteira atualizada com sucesso!'
        });

    } catch (erro) {
        res.status(500).json({
            mensagem: 'Erro ao atualizar carteira.'
        });
    }
});

// EXCLUIR CARTEIRA
router.delete('/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [resultado] = await db.query(
            `DELETE FROM CARTEIRAS
             WHERE id_carteira = ? AND user_id = ?`,
            [id, req.usuario.user_id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Carteira não encontrada.'
            });
        }

        res.json({
            mensagem: 'Carteira excluída com sucesso!'
        });

    } catch (erro) {
        if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                mensagem: 'A carteira possui investimentos vinculados.'
            });
        }

        res.status(500).json({
            mensagem: 'Erro ao excluir carteira.'
        });
    }
});

module.exports = router;
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

// CADASTRO
router.post('/cadastro', async (req, res) => {
    const { nome, email, senha } = req.body;

    if (
        typeof nome !== 'string' ||
        typeof email !== 'string' ||
        typeof senha !== 'string' ||
        !nome.trim() ||
        !email.trim() ||
        senha.length < 8 ||
        Buffer.byteLength(senha, 'utf8') > 72
    ) {
        return res.status(400).json({
            mensagem: 'Informe nome, email e uma senha válida de pelo menos 8 caracteres.'
        });
    }

    let conexao;

    try {
        conexao = await db.getConnection();
        await conexao.beginTransaction();

        const senhaHash = await bcrypt.hash(senha, 12);

        const [resultado] = await conexao.query(
            'INSERT INTO USUARIOS (email, senha_hash) VALUES (?, ?)',
            [email.trim().toLowerCase(), senhaHash]
        );

        await conexao.query(
            'INSERT INTO PERFIS (user_id, nome, perfil) VALUES (?, ?, ?)',
            [resultado.insertId, nome.trim(), 'usuario']
        );

        await conexao.commit();

        res.status(201).json({
            mensagem: 'Usuário cadastrado com sucesso!'
        });

    } catch (erro) {
        if (conexao) await conexao.rollback();

        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Este email já está cadastrado.'
            });
        }

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao cadastrar usuário.'
        });

    } finally {
        if (conexao) conexao.release();
    }
});

// LOGIN
router.post('/login', async (req, res) => {
    const { email, senha } = req.body;

    if (
        typeof email !== 'string' ||
        typeof senha !== 'string' ||
        !email.trim() ||
        !senha
    ) {
        return res.status(400).json({
            mensagem: 'Informe email e senha.'
        });
    }

    try {
        const [usuarios] = await db.query(
            `SELECT u.user_id, u.email, u.senha_hash,
                    p.nome, p.perfil
             FROM USUARIOS u
             INNER JOIN PERFIS p
             ON u.user_id = p.user_id
             WHERE u.email = ?`,
            [email.trim().toLowerCase()]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                mensagem: 'Email ou senha incorretos.'
            });
        }

        const usuario = usuarios[0];

        const senhaCorreta = await bcrypt.compare(
            senha,
            usuario.senha_hash
        );

        if (!senhaCorreta) {
            return res.status(401).json({
                mensagem: 'Email ou senha incorretos.'
            });
        }

        const token = jwt.sign(
            {
                user_id: usuario.user_id,
                perfil: usuario.perfil
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h', algorithm: 'HS256' }
        );

        res.json({
            mensagem: 'Login realizado com sucesso!',
            token,
            usuario: {
                user_id: usuario.user_id,
                nome: usuario.nome,
                email: usuario.email,
                perfil: usuario.perfil
            }
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao realizar login.'
        });
    }
});

module.exports = router;
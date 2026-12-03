const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());

app.use('/auth', require('./routes/auth'));
app.use('/carteiras', require('./routes/carteiras'));
app.use('/investimentos', require('./routes/investimentos'));
app.use('/admin', require('./routes/admin'));
app.use('/movimentacoes', require('./routes/movimentacoes'));

app.get('/', (req, res) => {
    res.json({
        mensagem: 'API InvestFacil funcionando!'
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
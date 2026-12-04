# InvestFácil — Controle de Investimentos

## Identificação

Aluna: Olivia Cunha Santos
Curso: Sistemas de Informação
Instituição: UNIVALE
Disciplina: Desenvolvimento Front-end

## Sobre o projeto

O InvestFácil é uma aplicação web desenvolvida para facilitar o controle e a organização de investimentos pessoais. O sistema permite gerenciar carteiras, acompanhar investimentos e organizar movimentações financeiras.

## Objetivo

Facilitar o acompanhamento dos investimentos dos usuários, proporcionando uma interface simples e organizada para o gerenciamento de suas informações financeiras.

## Tecnologias utilizadas

 React
 Vite
 JavaScript
 Tailwind CSS
 Node.js
 Express
 MySQL
 JWT
 Bcrypt
 Git e GitHub
 Railway
 Vercel

## Perfis de acesso

**Usuário:** gerenciamento de suas carteiras e investimentos.

**Administrador:** consulta de indicadores gerais do sistema.

## Banco de dados

O banco de dados relacional MySQL possui seis tabelas:

 USUARIOS
 PERFIS
 CARTEIRAS
 TIPOS_INVESTIMENTOS
 INVESTIMENTOS
 MOVIMENTACOES_INVESTIMENTOS

## Arquitetura do sistema

O projeto está dividido em três partes principais:

frontend: interface e interação com o usuário.
backend: API REST, autenticação, regras de negócio e comunicação com o banco de dados.
database: scripts SQL para criação da estrutura do banco de dados.

A comunicação entre o frontend e o backend ocorre por requisições HTTP. A autenticação utiliza tokens JWT e as senhas são armazenadas utilizando hash.

## Execução local

Para executar o backend, acesse a pasta backend, instale as dependências com `npm install`, configure as variáveis de ambiente e execute `node index.js`.

Para executar o frontend, acesse a pasta frontend, instale as dependências com `npm install` e execute `npm run dev`.

É necessário configurar o banco MySQL utilizando o script SQL disponível na pasta database.

## Publicação

Aplicação: https://investfacil-two.vercel.app
 API: https://investfacil-production-1533af85.up.railway.app
 Repositório: https://github.com/oliviasantos-collab/investfacil

## Considerações finais

O desenvolvimento do InvestFácil possibilitou a aplicação prática dos conhecimentos de desenvolvimento front-end, integração com APIs, banco de dados, autenticação, versionamento e publicação de aplicações web.

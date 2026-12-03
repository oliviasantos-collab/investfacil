CREATE DATABASE IF NOT EXISTS investfacil_db;
USE investfacil_db;


CREATE TABLE IF NOT EXISTS USUARIOS (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS PERFIS (
    id_perfil INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    nome VARCHAR(100) NOT NULL,
    perfil ENUM('admin', 'usuario') NOT NULL DEFAULT 'usuario',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES USUARIOS(user_id)
);

CREATE TABLE IF NOT EXISTS CARTEIRAS (
    id_carteira INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    objetivo VARCHAR(255),
    ativo BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (user_id) REFERENCES USUARIOS(user_id)
);

CREATE TABLE IF NOT EXISTS TIPOS_INVESTIMENTOS (
    id_tipo_investimento INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao VARCHAR(255),
    risco ENUM('baixo', 'medio', 'alto') NOT NULL
);

CREATE TABLE IF NOT EXISTS INVESTIMENTOS (
    id_investimento INT AUTO_INCREMENT PRIMARY KEY,
    id_carteira INT NOT NULL,
    id_tipo_investimento INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    valor_aplicado DECIMAL(12,2) NOT NULL,
    data_aplicacao DATE NOT NULL,
    status ENUM('ativo', 'resgatado') DEFAULT 'ativo',
    FOREIGN KEY (id_carteira) REFERENCES CARTEIRAS(id_carteira),
    FOREIGN KEY (id_tipo_investimento)
        REFERENCES TIPOS_INVESTIMENTOS(id_tipo_investimento)
);

CREATE TABLE IF NOT EXISTS MOVIMENTACOES_INVESTIMENTOS (
    id_movimentacao_investimento INT AUTO_INCREMENT PRIMARY KEY,
    id_investimento INT NOT NULL,
    tipo ENUM('aplicacao', 'resgate') NOT NULL,
    valor DECIMAL(12,2) NOT NULL,
    data_movimentacao DATE NOT NULL,
    FOREIGN KEY (id_investimento)
        REFERENCES INVESTIMENTOS(id_investimento)
);

SHOW TABLES;
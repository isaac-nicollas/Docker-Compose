# 🏦 BancoDigital — Docker Compose

Sistema bancário fullstack desenvolvido com **Next.js** e **PostgreSQL**, orquestrado com **Docker Compose**.

> Projeto da disciplina **Sistemas para Internet** — Prof. Igo Moura  
> Tópico: Orquestração de Múltiplos Containers com Docker Compose

---

## 📋 Sobre o Projeto

O **BancoDigital** é uma aplicação web que simula operações bancárias básicas:

- **Abertura de contas** com nome, CPF e saldo inicial
- **Depósito** — adiciona saldo à conta
- **Saque** — remove saldo com validação de saldo suficiente
- **Transferência** — movimenta valor entre duas contas (transação atômica)
- **Extrato** — histórico de todas as transações por conta ou geral
- **Dashboard** — visão geral de todas as contas e saldo total

---

## 🛠️ Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| Frontend + Backend | Next.js 14 (App Router) |
| Banco de Dados | PostgreSQL 15 |
| Orquestração | Docker Compose |
| Linguagem | JavaScript (Node.js 18) |

---

## 📁 Estrutura do Projeto

```
banco-digital/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── contas/route.js       # GET (listar) e POST (criar conta)
│   │   │   └── transacoes/route.js   # GET (extrato) e POST (operações)
│   │   ├── page.js                   # Interface principal
│   │   └── layout.js
│   └── lib/
│       └── db.js                     # Conexão com PostgreSQL + init das tabelas
├── Dockerfile
├── docker-compose.yml
├── .env
└── package.json
```

---

## 🗄️ Modelo de Dados

### Tabela `contas`
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | SERIAL PK | Identificador único |
| titular | VARCHAR(100) | Nome do titular |
| cpf | VARCHAR(11) | CPF único |
| saldo | NUMERIC(10,2) | Saldo atual |
| criado_em | TIMESTAMP | Data de abertura |

### Tabela `transacoes`
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | SERIAL PK | Identificador único |
| conta_id | FK → contas | Conta relacionada |
| tipo | VARCHAR(20) | deposito / saque / transferencia_saida / transferencia_entrada |
| valor | NUMERIC(10,2) | Valor da operação |
| descricao | TEXT | Descrição opcional |
| realizado_em | TIMESTAMP | Data/hora da operação |

---

## 🚀 Como Rodar o Projeto

### Pré-requisitos
- [Docker](https://docs.docker.com/get-docker/) instalado
- [Docker Compose](https://docs.docker.com/compose/) instalado

### Passo a Passo

**1. Clone o repositório**
```bash
git clone https://github.com/seu-usuario/banco-digital.git
cd banco-digital
```

**2. Configure as variáveis de ambiente**
```bash
# Crie o arquivo .env na raiz do projeto
cp .env.example .env
# (ou crie manualmente com o conteúdo abaixo)
```

Conteúdo do `.env`:
```env
DB_USER=aluno_ifma
DB_PASSWORD=senha_segura_123
DB_NAME=banco_digital
```

**3. Suba o ambiente**
```bash
docker-compose up -d
```

**4. Acesse a aplicação**
```
http://localhost:3000
```

---

## ✅ Comandos Úteis

| Comando | Descrição |
|---------|-----------|
| `docker-compose up -d` | Sobe todos os containers em segundo plano |
| `docker-compose logs -f` | Acompanha os logs em tempo real |
| `docker-compose down` | Para e remove os containers (dados persistem no volume) |
| `docker-compose down -v` | Para containers E apaga o volume (dados são perdidos) |
| `docker-compose ps` | Lista os containers em execução |
| `docker-compose build` | Reconstrói a imagem da aplicação |

---

## 🔥 Prova de Fogo — Testando a Persistência

Esta é a etapa que comprova que os dados **não são perdidos** ao derrubar os containers, graças ao uso de **volumes** no Docker Compose.

```bash
# 1. Suba o ambiente
docker-compose up -d

# 2. Acesse http://localhost:3000, crie contas e faça operações

# 3. Derrube TUDO
docker-compose down

# 4. Suba novamente
docker-compose up -d

# 5. Acesse http://localhost:3000 — todos os dados continuam lá! ✅
```

**Por quê funciona?**  
O volume `dados_banco` é gerenciado pelo Docker e persiste no host mesmo após `docker-compose down`. Apenas `docker-compose down -v` apagaria o volume.

---

## 🌐 Como Funciona a Rede Interna

O Docker Compose cria automaticamente uma rede interna chamada `rede-banco`. Dentro dela, os containers se comunicam pelo **nome do serviço** como hostname.

Por isso, no código da aplicação, a variável `DB_HOST` é definida como `db` — que é exatamente o nome do serviço no `docker-compose.yml`. O Docker resolve esse nome para o IP interno do container do PostgreSQL automaticamente (DNS interno).

```
[Navegador] → localhost:3000 → [container: banco-web] → db:5432 → [container: banco-postgres]
```

---

## 📄 Arquitetura Docker

```yaml
services:
  db:       # PostgreSQL 15 com volume para persistência
  web:      # Next.js, depende do db (healthcheck)

networks:
  rede-banco:  # Rede interna isolada

volumes:
  dados_banco: # Volume persistente para os dados do PostgreSQL
```

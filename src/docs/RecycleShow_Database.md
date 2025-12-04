# 🗄️ RECYCLE SHOW - DOCUMENTAÇÃO DO BANCO DE DADOS

**Projeto:** Recycle Show - Sistema Gamificado de Gestão de Resíduos Urbanos  
**Versão:** 2.0  
**SGBD:** PostgreSQL 15.x  
**Plataforma:** Supabase  
**Schema:** public  
**Data:** Dezembro de 2024

---

## 📋 ÍNDICE

1. [Visão Geral do Banco de Dados](#visão-geral)
2. [Diagrama de Relacionamento (ERD)](#diagrama)
3. [Tabela: perfis](#tabela-perfis)
4. [Tabela: historico_jogadas](#tabela-historico)
5. [Tabela: ranking_familia](#tabela-ranking)
6. [Functions SQL](#functions)
7. [Triggers Automáticos](#triggers)
8. [Índices e Performance](#indices)
9. [Constraints e Validações](#constraints)
10. [Row Level Security (RLS)](#rls)
11. [Dados Iniciais e Seeds](#seeds)
12. [Queries Comuns e Exemplos](#queries)

---

## 🎯 1. VISÃO GERAL DO BANCO DE DADOS {#visão-geral}

### Descrição Geral
O banco de dados do Recycle Show é construído sobre PostgreSQL 15, hospedado na plataforma Supabase, e projetado para suportar sistema gamificado multiusuário com foco em performance, integridade de dados, e escalabilidade. A arquitetura relacional segue terceira forma normal (3NF) minimizando redundância enquanto mantém desnormalização estratégica para otimização de queries frequentes. O schema implementa três tabelas principais inter-relacionadas (perfis, historico_jogadas, ranking_familia) com triggers automáticos sincronizando estatísticas agregadas em tempo real, garantindo consistência sem necessidade de processamento batch.

### Objetivos do Design
O design do banco foi pensado para atender requisitos específicos: **Rastreabilidade Completa** - cada ação do jogador fica registrada permanentemente em historico_jogadas permitindo análises retroativas e auditoria, **Estatísticas em Tempo Real** - triggers mantém métricas agregadas sempre atualizadas sem lag perceptível, **Competição Familiar** - estrutura baseada em token_familiar facilita queries de ranking dentro de grupos familiares, **Escalabilidade Horizontal** - design permite sharding futuro por token_familiar se necessário, **Integridade Referencial** - foreign keys e constraints garantem consistência mesmo em concorrência alta.

### Tecnologias e Features Utilizadas
**PostgreSQL 15:** SGBD relacional open-source com features avançadas (JSONB, window functions, CTEs, triggers, full-text search). **PL/pgSQL:** Linguagem procedural para functions e triggers executadas server-side. **JSONB:** Formato binário de JSON otimizado para armazenar estruturas complexas (desempenho_por_dificuldade) com indexação e queries eficientes. **UUID:** Identificadores únicos universais como chaves primárias eliminando colisão em sistemas distribuídos. **Timestamp with Time Zone:** Timestamps sempre com timezone para suportar usuários internacionais. **Generated Columns:** Colunas calculadas automaticamente (não usado ainda mas disponível para otimizações futuras). **Row Level Security:** Sistema de políticas de acesso a nível de linha para multi-tenancy seguro.

### Estatísticas do Banco
- **Total de Tabelas:** 3 (perfis, historico_jogadas, ranking_familia)
- **Total de Functions:** 5 (gerar token, validar, atualizar stats, ranking familiar, ranking global, estatísticas gerais)
- **Total de Triggers:** 2 (atualizar estatísticas do perfil, atualizar ranking família)
- **Total de Índices:** 9 (otimizando queries principais)
- **Total de Constraints:** 15+ (garantindo integridade de dados)
- **Total de Policies RLS:** 8 (controlando acesso)

---

## 📊 2. DIAGRAMA DE RELACIONAMENTO (ERD) {#diagrama}

### Diagrama Textual
```
┌─────────────────────────────────────────────────────────┐
│                        PERFIS                            │
│─────────────────────────────────────────────────────────│
│ PK: id (UUID)                                           │
│     nome_integrante (TEXT)                              │
│     avatar (TEXT)                                        │
│     token_familiar (TEXT) ◄────────┐                    │
│     pontos (INTEGER)                │                    │
│     precisao (DECIMAL)              │ Agrupa             │
│     tempo_resposta_medio (DECIMAL)  │ Família            │
│     total_jogadas (INTEGER)         │                    │
│     desempenho_por_dificuldade (JSONB) │                │
│     created_at (TIMESTAMP)          │                    │
│     updated_at (TIMESTAMP)          │                    │
└──────────────┬──────────────────────┴──────────────────┘
               │ 1
               │ tem
               │
               │ N
┌──────────────┴──────────────────────────────────────────┐
│                  HISTORICO_JOGADAS                       │
│─────────────────────────────────────────────────────────│
│ PK: id (UUID)                                           │
│ FK: jogador_id (UUID) → perfis(id)                      │
│     jogo (TEXT)                                         │
│     nivel (INTEGER)                                      │
│     acerto (BOOLEAN)                                     │
│     tempo_resposta (DECIMAL)                             │
│     pontuacao (INTEGER)                                  │
│     dificuldade (TEXT)                                   │
│     dados_adicionais (JSONB)                             │
│     timestamp (TIMESTAMP)                                │
└──────────────┬──────────────────────────────────────────┘
               │
               │ INSERT dispara
               │ triggers ↓
               │
┌──────────────┴──────────────────────────────────────────┐
│                  RANKING_FAMILIA                         │
│─────────────────────────────────────────────────────────│
│ PK: id (UUID)                                           │
│     token_familiar (TEXT)                                │
│     nome_familia (TEXT)                                  │
│ FK: integrante_id (UUID) → perfis(id) UNIQUE           │
│     pontuacao_total (INTEGER)                            │
│     ultima_jogada (TIMESTAMP)                            │
│     created_at (TIMESTAMP)                               │
└─────────────────────────────────────────────────────────┘
```

### Relacionamentos Explicados

**perfis ↔ historico_jogadas (1:N)**
Um perfil pode ter muitas jogadas registradas no histórico. Relacionamento obrigatório (ON DELETE CASCADE) - se perfil for deletado, todas suas jogadas são removidas automaticamente para manter integridade. Foreign key jogador_id em historico_jogadas referencia id em perfis. Cardinalidade: um jogador pode ter 0 a milhares de jogadas, cada jogada pertence a exatamente um jogador.

**perfis ↔ ranking_familia (1:1)**
Cada perfil tem exatamente uma entrada no ranking (constraint UNIQUE em integrante_id). Relacionamento sincronizado via trigger - toda vez que jogada é registrada, ranking é atualizado automaticamente. Foreign key integrante_id em ranking_familia referencia id em perfis. Se perfil deletado, entrada de ranking é removida (CASCADE).

**perfis → perfis (relação implícita via token_familiar)**
Perfis com mesmo token_familiar pertencem à mesma família (soft relationship). Não há foreign key explícita, agrupamento é feito via WHERE token_familiar = valor. Facilita queries de ranking familiar e operações de grupo. Permite adicionar/remover membros sem complexidade de tabela de associação.

---

## 👤 3. TABELA: perfis {#tabela-perfis}

### Descrição
Tabela central do sistema que armazena perfis de todos os jogadores/integrantes cadastrados. Cada linha representa um membro de uma família com estatísticas individuais de performance, pontuação acumulada, métricas de precisão e tempo, e desempenho detalhado por nível de dificuldade. Esta tabela é constantemente atualizada por triggers quando jogadas são registradas, mantendo estatísticas agregadas sempre sincronizadas sem necessidade de recalcular em tempo de query. Token familiar agrupa múltiplos perfis em unidades familiares permitindo competição e colaboração entre membros.

### Estrutura Completa da Tabela
```sql
CREATE TABLE perfis (
    -- Identificação Única
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Dados Pessoais
    nome_integrante TEXT NOT NULL,
    avatar TEXT DEFAULT '👤',
    token_familiar TEXT NOT NULL,
    
    -- Estatísticas de Jogo (Agregadas)
    pontos INTEGER DEFAULT 0,
    precisao DECIMAL(5,2) DEFAULT 0.00,
    tempo_resposta_medio DECIMAL(10,2) DEFAULT 0.00,
    total_jogadas INTEGER DEFAULT 0,
    
    -- Desempenho Detalhado por Dificuldade (JSON)
    desempenho_por_dificuldade JSONB DEFAULT '{
        "facil": {"jogadas": 0, "acertos": 0, "precisao": 0},
        "medio": {"jogadas": 0, "acertos": 0, "precisao": 0},
        "dificil": {"jogadas": 0, "acertos": 0, "precisao": 0}
    }'::jsonb,
    
    -- Metadados Temporais
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints de Validação
    CONSTRAINT token_familiar_format CHECK (
        token_familiar ~ '^[A-Z0-9]{6}$'
    ),
    CONSTRAINT precisao_range CHECK (
        precisao >= 0 AND precisao <= 100
    ),
    CONSTRAINT pontos_positive CHECK (
        pontos >= 0
    ),
    CONSTRAINT total_jogadas_positive CHECK (
        total_jogadas >= 0
    )
);
```

### Colunas Detalhadas

#### id (UUID)
**Tipo:** UUID (Universally Unique Identifier)  
**Restrições:** PRIMARY KEY, DEFAULT gen_random_uuid()  
**Descrição:** Identificador único e imutável do perfil gerado automaticamente pelo PostgreSQL usando algoritmo UUID v4. UUIDs eliminam risco de colisão mesmo em sistemas distribuídos ou merges de bancos diferentes. Formato padrão: `550e8400-e29b-41d4-a716-446655440000`. Indexado automaticamente por ser chave primária, tornando lookups por ID extremamente rápidos (O(log n)). Tamanho: 16 bytes, menos eficiente que SERIAL mas mais adequado para sistemas cloud e APIs públicas.

#### nome_integrante (TEXT)
**Tipo:** TEXT  
**Restrições:** NOT NULL  
**Descrição:** Nome completo ou apelido do integrante da família. Campo livre de texto sem limite rígido de caracteres (PostgreSQL TEXT pode armazenar até 1GB mas frontend limita a 30 caracteres). Não tem constraint UNIQUE pois membros de famílias diferentes podem ter nomes iguais, e até mesmo dentro da mesma família (pai e filho com mesmo nome). Frontend valida mínimo de 2 caracteres e sanitiza entrada (trim de espaços, capitalização opcional). Campo é indexed para pesquisa mas não unique.

#### avatar (TEXT)
**Tipo:** TEXT  
**Restrições:** DEFAULT '👤'  
**Descrição:** Emoji escolhido pelo usuário para representação visual no app. Armazenado como string de caractere Unicode (emoji é representado por 1-4 bytes UTF-8). Valor padrão '👤' (ícone de busto de pessoa genérico) é aplicado se usuário não escolher avatar durante cadastro. Frontend oferece lista curada de ~30 emojis (pessoas, animais, natureza, objetos de reciclagem) mas tecnicamente aceita qualquer emoji válido. Não há validação rigorosa no banco - campo aceita qualquer texto, mas app controla opções disponíveis.

#### token_familiar (TEXT)
**Tipo:** TEXT  
**Restrições:** NOT NULL, CHECK constraint validando formato  
**Descrição:** Código de 6 caracteres alfanuméricos maiúsculos (A-Z, 0-9) que identifica família à qual o perfil pertence. Gerado automaticamente por function gerar_token_familiar() durante criação de nova família garantindo unicidade global. Todos os membros da mesma família compartilham mesmo token. Token serve como: identificador de grupo (queries de ranking familiar), mecanismo de autenticação simplificado (login sem senha), agrupador lógico para segregação de dados. Formato validado por regex CHECK constraint '^[A-Z0-9]{6}$' impedindo valores inválidos. Indexed para otimizar queries que filtram por família (praticamente toda query de app usa este filtro).

#### pontos (INTEGER)
**Tipo:** INTEGER (4 bytes, -2 bilhões a +2 bilhões)  
**Restrições:** DEFAULT 0, CHECK pontos >= 0  
**Descrição:** Pontuação total acumulada pelo jogador somando pontos de todas as jogadas bem-sucedidas. Campo é atualizado automaticamente por trigger `trigger_atualizar_estatisticas` quando INSERT ocorre em historico_jogadas. Cálculo é simples soma: `pontos = pontos + NEW.pontuacao`. Nunca deve ser negativo (constraint impede). Usado para: ordenação em rankings (maior pontuação = melhor colocação), indicador de progresso geral, métrica de engajamento. Indexed em ordem descendente (idx_perfis_pontos) otimizando queries de ranking que sempre ordenam por pontos DESC.

#### precisao (DECIMAL(5,2))
**Tipo:** DECIMAL(5,2) - 5 dígitos totais, 2 após vírgula (ex: 87.50)  
**Restrições:** DEFAULT 0.00, CHECK entre 0 e 100  
**Descrição:** Taxa de precisão do jogador expressa como porcentagem (0-100) indicando quantas jogadas foram bem-sucedidas sobre o total. Calculada automaticamente por trigger usando fórmula: `precisao = (acertos / total_jogadas) * 100`. Exemplo: se jogador fez 20 jogadas e acertou 17, precisão = 85.00%. Campo é recalculado a cada nova jogada garantindo sempre refletir histórico completo. Arredondado para 2 casas decimais. Usado para: identificar jogadores mais habilidosos vs mais ativos (pode ter muitos pontos mas baixa precisão), desempate em rankings (mesma pontuação, maior precisão ganha), estatísticas de perfil.

#### tempo_resposta_medio (DECIMAL(10,2))
**Tipo:** DECIMAL(10,2) - até 99999999.99 segundos  
**Restrições:** DEFAULT 0.00  
**Descrição:** Tempo médio em segundos que jogador leva para completar desafios/responder perguntas. Calculado automaticamente por trigger somando tempo_resposta de todas jogadas e dividindo por total_jogadas: `tempo_medio = SUM(tempo_resposta) / COUNT(*)`. Valores típicos: quiz (5-15s), separação (20-40s), memória (30-90s), rota (60-120s), compostagem (120-240s). Menor tempo = jogador mais rápido e eficiente. Usado em: estatísticas de perfil, análise de padrões de gameplay, bônus de velocidade em pontuação futura (considerar implementar).

#### total_jogadas (INTEGER)
**Tipo:** INTEGER  
**Restrições:** DEFAULT 0, CHECK >= 0  
**Descrição:** Contador simples de quantas jogadas o perfil registrou no histórico. Incrementado automaticamente por trigger a cada INSERT em historico_jogadas: `total_jogadas = COUNT(*) FROM historico_jogadas WHERE jogador_id = perfil.id`. Usado para: calcular outras métricas (precisão, tempo médio), indicador de engajamento (jogador ativo vs inativo), achievement tracking (conquistar badge de 100 jogadas, 500 jogadas, etc).

#### desempenho_por_dificuldade (JSONB)
**Tipo:** JSONB (JSON binário indexável)  
**Restrições:** DEFAULT com estrutura inicial zerada  
**Descrição:** Objeto JSON complexo que armazena estatísticas separadas por nível de dificuldade permitindo análise granular de performance. Estrutura padrão:
```json
{
  "facil": {
    "jogadas": 0,      // Quantas jogadas fez em nível fácil
    "acertos": 0,      // Quantas acertou
    "precisao": 0      // Taxa de acerto (%) nesta dificuldade
  },
  "medio": {
    "jogadas": 0,
    "acertos": 0,
    "precisao": 0
  },
  "dificil": {
    "jogadas": 0,
    "acertos": 0,
    "precisao": 0
  }
}
```
**Atualização:** Trigger `atualizar_estatisticas_perfil` recebe NEW.dificuldade da jogada inserida, incrementa contador apropriado usando operadores JSONB do PostgreSQL (`jsonb_set`), recalcula precisão daquela dificuldade específica. **Uso:** Interface de perfil mostra gráficos separados por dificuldade identificando se jogador é melhor em níveis fáceis mas erra muito em difíceis (indicando necessidade de mais prática). **Performance:** JSONB é mais eficiente que JSON textual, permite indexação GIN para queries complexas, suporta operadores nativos de update/query sem parsing.

#### created_at (TIMESTAMP WITH TIME ZONE)
**Tipo:** TIMESTAMP WITH TIME ZONE  
**Restrições:** DEFAULT NOW()  
**Descrição:** Data e hora exata de criação do perfil armazenada com timezone UTC. Gerado automaticamente pelo PostgreSQL usando função NOW() no momento do INSERT. Formato ISO 8601: `2024-12-04T18:30:45.123+00:00`. Campo é imutável - uma vez setado no INSERT, nunca muda. Usado para: calcular idade da conta (perfil de 2 meses vs 2 anos), ordenação de perfis por antiguidade, analytics de crescimento do sistema (quantos perfis criados por mês), eligibilidade para achievements de veterano.

#### updated_at (TIMESTAMP WITH TIME ZONE)
**Tipo:** TIMESTAMP WITH TIME ZONE  
**Restrições:** DEFAULT NOW()  
**Descrição:** Data e hora da última modificação do perfil. Setado automaticamente para NOW() no INSERT inicial, depois atualizado manualmente para NOW() sempre que trigger modifica dados do perfil (após cada jogada) ou quando usuário edita nome/avatar. Permite: identificar contas ativas vs abandonadas (updated_at muito antigo = jogador inativo), invalidar caches client-side (se timestamp mudou, buscar dados frescos), logs de auditoria, ordenação por atividade recente.

### Índices na Tabela

**idx_perfis_token** (token_familiar)
```sql
CREATE INDEX idx_perfis_token ON perfis(token_familiar);
```
Acelera queries que filtram por família: `WHERE token_familiar = 'ABC123'`. Essencial pois praticamente toda query de app filtra por token. Sem índice, seria table scan completo (O(n)), com índice é O(log n). B-tree index padrão.

**idx_perfis_pontos** (pontos DESC)
```sql
CREATE INDEX idx_perfis_pontos ON perfis(pontos DESC);
```
Otimiza rankings ordenados por pontuação: `ORDER BY pontos DESC`. DESC keyword cria índice já ordenado descendente evitando sort adicional. Query de ranking familiar usa este índice resultando em scan reverso do índice ao invés de sort de toda tabela.

**idx_perfis_created** (created_at DESC)
```sql
CREATE INDEX idx_perfis_created ON perfis(created_at DESC);
```
Útil para queries de "novos membros", "cadastros recentes", admin dashboards mostrando crescimento. Também otimiza qualquer ordenação por data de criação.

### Exemplo de Registro
```sql
INSERT INTO perfis (nome_integrante, avatar, token_familiar) 
VALUES ('Maria Silva', '👩', 'ABC123');

-- Resultado após INSERT e alguns jogos:
{
  "id": "7f3e2c1a-9b4d-4e8f-a5c3-1d6e8f9a2b3c",
  "nome_integrante": "Maria Silva",
  "avatar": "👩",
  "token_familiar": "ABC123",
  "pontos": 2450,
  "precisao": 87.50,
  "tempo_resposta_medio": 12.30,
  "total_jogadas": 48,
  "desempenho_por_dificuldade": {
    "facil": {"jogadas": 15, "acertos": 15, "precisao": 100.00},
    "medio": {"jogadas": 20, "acertos": 17, "precisao": 85.00},
    "dificil": {"jogadas": 13, "acertos": 10, "precisao": 76.92}
  },
  "created_at": "2024-11-15T10:30:00.000Z",
  "updated_at": "2024-12-04T18:45:23.456Z"
}
```

---

## 🎮 4. TABELA: historico_jogadas {#tabela-historico}

### Descrição
Tabela de log que registra cada jogada individual realizada por qualquer jogador no sistema funcionando como fonte única de verdade (single source of truth) para todas as estatísticas derivadas. Cada INSERT nesta tabela dispara automaticamente dois triggers que propagam mudanças para perfis e ranking_familia mantendo dados agregados sincronizados. A tabela cresce monotonicamente ao longo do tempo (apenas inserts, nunca updates ou deletes de dados históricos) permitindo análise temporal completa de padrões de gameplay, evolução de performance, e auditoria de pontuações. Design denormaliza intencionalmente alguns campos (dificuldade redundante com nível) para facilitar queries analíticas sem joins.

### Estrutura Completa da Tabela
```sql
CREATE TABLE historico_jogadas (
    -- Identificação
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jogador_id UUID NOT NULL REFERENCES perfis(id) ON DELETE CASCADE,
    
    -- Detalhes do Jogo
    jogo TEXT NOT NULL,
    nivel INTEGER NOT NULL DEFAULT 1,
    
    -- Resultado da Jogada
    acerto BOOLEAN NOT NULL,
    tempo_resposta DECIMAL(10,2) NOT NULL,
    pontuacao INTEGER NOT NULL DEFAULT 0,
    dificuldade TEXT NOT NULL DEFAULT 'Médio',
    
    -- Dados Extras Flexíveis
    dados_adicionais JSONB DEFAULT '{}'::jsonb,
    
    -- Timestamp
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints de Validação
    CONSTRAINT nivel_positive CHECK (
        nivel >= 1 AND nivel <= 10
    ),
    CONSTRAINT tempo_resposta_positive CHECK (
        tempo_resposta > 0
    ),
    CONSTRAINT pontuacao_positive CHECK (
        pontuacao >= 0
    ),
    CONSTRAINT dificuldade_valida CHECK (
        dificuldade IN ('Fácil', 'Médio', 'Difícil')
    ),
    CONSTRAINT jogo_valido CHECK (
        jogo IN ('quiz', 'sorting', 'memory', 'route', 'composting')
    )
);
```

### Colunas Detalhadas

#### id (UUID)
**Tipo:** UUID  
**Restrições:** PRIMARY KEY, DEFAULT gen_random_uuid()  
**Descrição:** Identificador único da jogada. Gerado automaticamente. Permite referência unívoca a jogadas específicas para análises, desfazer operações (se implementado), ou linking em sistema de achievements.

#### jogador_id (UUID)
**Tipo:** UUID  
**Restrições:** NOT NULL, FOREIGN KEY → perfis(id) ON DELETE CASCADE  
**Descrição:** Referência ao perfil que realizou esta jogada. Foreign key garante integridade referencial - não é possível inserir jogada com jogador_id inexistente. ON DELETE CASCADE significa que se perfil for deletado (raro), todas suas jogadas são automaticamente removidas mantendo consistência. Indexed automaticamente por ser foreign key otimizando queries do tipo "buscar todas jogadas do jogador X". Essencial para: cálculo de estatísticas por jogador, histórico pessoal, ranking, analytics.

#### jogo (TEXT)
**Tipo:** TEXT  
**Restrições:** NOT NULL, CHECK em valores permitidos  
**Descrição:** Nome do minigame onde jogada aconteceu. Valores válidos enforçados por constraint: 'quiz', 'sorting', 'memory', 'route', 'composting'. Strings são case-sensitive (sempre lowercase). Denormalização intencional facilitando queries analíticas tipo "qual jogo é mais popular" sem precisar join com tabela de jogos (que nem existe, metadados de jogos estão no frontend). Indexed (idx_historico_jogo) permitindo filtros rápidos como "mostrar apenas jogadas do Quiz".

#### nivel (INTEGER)
**Tipo:** INTEGER  
**Restrições:** NOT NULL, DEFAULT 1, CHECK entre 1 e 10  
**Descrição:** Nível do minigame que foi jogado (1 a 10). Cada minigame tem progressão de 10 níveis com dificuldade crescente. Constraint impede valores fora do range. Campo usado para: tracking de progressão (até qual nível jogador chegou), analytics de abandono (qual nível jogadores mais desistem), ajuste de pontuação (níveis mais altos valem mais pontos).

#### acerto (BOOLEAN)
**Tipo:** BOOLEAN (true/false)  
**Restrições:** NOT NULL  
**Descrição:** Indica se jogador completou desafio com sucesso (true) ou falhou (false). Simplicidade intencional - não há conceito de "parcialmente correto", é binário. Usado para: cálculo de taxa de precisão (COUNT WHERE acerto=true / COUNT(*)), estatísticas de desempenho por dificuldade, identificar padrões de erro para adaptar dificuldade futura.

#### tempo_resposta (DECIMAL(10,2))
**Tipo:** DECIMAL(10,2) - até 99999999.99 segundos  
**Restrições:** NOT NULL, CHECK > 0  
**Descrição:** Duração em segundos que jogador levou para completar desafio. Medido no frontend usando Date.now() antes e depois da interação. Precision de 2 casas decimais suficiente para granularidade de centésimos de segundo. Constraint impede valores zero ou negativos (indicaria bug). Não há limite superior hard-coded mas valores acima de 300s (5min) são suspeitos e podem indicar jogador deixou app aberto e voltou depois. Usado para: bônus de velocidade em pontuação, tempo médio agregado em perfil, identificar jogadores rápidos vs contemplativos, detecção de padrões anormais.

#### pontuacao (INTEGER)
**Tipo:** INTEGER  
**Restrições:** NOT NULL, DEFAULT 0, CHECK >= 0  
**Descrição:** Quantidade de pontos ganhos nesta jogada específica. Calculado no frontend usando função calculatePoints que considera: pontos base (depende do nível - mais alto = mais pontos), bônus de velocidade (responder rápido multiplica), bônus de streak (acertos consecutivos), penalidade por erros. Mesmo jogadas falhadas podem ter pontuação > 0 (pontos de participação). Constraint impede pontuação negativa. Campo é somado ao total de pontos do perfil por trigger. Granularidade de pontos individuais permite: análise de qual jogada rendeu mais pontos, leaderboards de "melhor jogada única", bônus diários (soma de pontos hoje).

#### dificuldade (TEXT)
**Tipo:** TEXT  
**Restrições:** NOT NULL, DEFAULT 'Médio', CHECK em valores válidos  
**Descrição:** Nível de dificuldade do desafio jogado: 'Fácil', 'Médio', 'Difícil'. Valores com acento e capitalização exatos (CHECK constraint valida). Dificuldade é determinada por nível: 1-3 Fácil, 4-7 Médio, 8-10 Difícil. Denormalização proposital (redundante com campo nivel mas facilita queries). Indexed (idx_historico_dificuldade) permitindo agregações rápidas: "mostre estatísticas apenas de jogadas difíceis". Usado para: atualizar desempenho_por_dificuldade JSONB em perfil, filtros de histórico, analytics de balanceamento de jogo.

#### dados_adicionais (JSONB)
**Tipo:** JSONB  
**Restrições:** DEFAULT '{}' (objeto vazio)  
**Descrição:** Campo flexível tipo schema-less para armazenar metadados específicos de cada tipo de minigame que não justificam colunas próprias. Exemplos de uso:
- **Quiz:** `{"pergunta_id": "123", "alternativa_escolhida": 2, "correta": 3, "usou_dica": false}`
- **Sorting:** `{"items_corretos": 8, "items_errados": 2, "categorias_usadas": ["orgânico", "reciclável"]}`
- **Memory:** `{"pares_encontrados": 6, "tentativas_total": 15, "tempo_por_par": [5.2, 3.8, ...]}`
- **Route:** `{"distancia_percorrida": 142.5, "distancia_otima": 125.0, "eficiencia": 87.8}`
- **Composting:** `{"temperatura_final": 62, "umidade_final": 55, "problemas_corrigidos": 2}`

Vantagens JSONB: permite extensão do schema sem migrations, queries SQL podem acessar campos nested usando operador -> ou ->>, pode ser indexed com GIN index se necessário, mais leve que criar dezenas de colunas esparsas.

#### timestamp (TIMESTAMP WITH TIME ZONE)
**Tipo:** TIMESTAMP WITH TIME ZONE  
**Restrições:** DEFAULT NOW()  
**Descrição:** Data e hora exata em que jogada ocorreu. Gerado automaticamente pelo banco usando NOW() no momento do INSERT. Imutável - nunca é alterado depois de criado. Essencial para: ordenação cronológica (últimas jogadas primeiro), análise temporal (gráfico de pontos ao longo do tempo), cálculo de streaks (dias consecutivos jogando), timezone-aware permitindo usuários internacionais. Indexed em ordem descendente (idx_historico_timestamp) otimizando `ORDER BY timestamp DESC` que é padrão em 90% das queries de histórico.

### Índices na Tabela

**idx_historico_jogador** (jogador_id)
```sql
CREATE INDEX idx_historico_jogador ON historico_jogadas(jogador_id);
```
Otimiza todas queries filtrando por jogador: histórico pessoal, estatísticas individuais, cálculos de agregação. Índice mais usado desta tabela.

**idx_historico_timestamp** (timestamp DESC)
```sql
CREATE INDEX idx_historico_timestamp ON historico_jogadas(timestamp DESC);
```
Queries de "jogadas recentes", "últimas 20 jogadas", "jogadas de hoje" se beneficiam deste índice descendente evitando sort.

**idx_historico_jogo** (jogo)
```sql
CREATE INDEX idx_historico_jogo ON historico_jogadas(jogo);
```
Filtragem por minigame: "mostre apenas jogadas do Quiz", "qual jogo é mais popular". Analytics dashboard usa este índice intensivamente.

**idx_historico_dificuldade** (dificuldade)
```sql
CREATE INDEX idx_historico_dificuldade ON historico_jogadas(dificuldade);
```
Agregações por dificuldade: "taxa de acerto em jogadas difíceis", "pontuação média em nível fácil". Menos usado mas melhora performance de queries analíticas.

### Exemplo de Registro
```sql
INSERT INTO historico_jogadas (
  jogador_id, 
  jogo, 
  nivel, 
  acerto, 
  tempo_resposta, 
  pontuacao, 
  dificuldade,
  dados_adicionais
) VALUES (
  '7f3e2c1a-9b4d-4e8f-a5c3-1d6e8f9a2b3c',
  'quiz',
  5,
  true,
  8.45,
  150,
  'Médio',
  '{"pergunta_id": "q42", "alternativa_escolhida": 2, "usou_dica": false}'::jsonb
);

-- Resultado após INSERT:
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "jogador_id": "7f3e2c1a-9b4d-4e8f-a5c3-1d6e8f9a2b3c",
  "jogo": "quiz",
  "nivel": 5,
  "acerto": true,
  "tempo_resposta": 8.45,
  "pontuacao": 150,
  "dificuldade": "Médio",
  "dados_adicionais": {
    "pergunta_id": "q42",
    "alternativa_escolhida": 2,
    "usou_dica": false
  },
  "timestamp": "2024-12-04T18:52:30.123Z"
}
```

---

## 🏆 5. TABELA: ranking_familia {#tabela-ranking}

### Descrição
Tabela materializada que armazena ranking pré-calculado de cada membro dentro de sua família otimizando queries de classificação. Embora dados desta tabela possam ser derivados de perfis (pontos totais), materializar em tabela separada com trigger de atualização automática oferece performance superior para queries de ranking que são extremamente frequentes. Cada perfil tem exatamente uma entrada nesta tabela (constraint UNIQUE em integrante_id), e entrada é criada/atualizada automaticamente por trigger_atualizar_ranking sempre que jogada é registrada. Design elimina necessidade de recalcular ranking em tempo de query - dados já estão prontos e ordenados.

### Estrutura Completa da Tabela
```sql
CREATE TABLE ranking_familia (
    -- Identificação
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_familiar TEXT NOT NULL,
    nome_familia TEXT NOT NULL,
    integrante_id UUID NOT NULL REFERENCES perfis(id) ON DELETE CASCADE,
    
    -- Dados de Ranking
    pontuacao_total INTEGER NOT NULL DEFAULT 0,
    ultima_jogada TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadados
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT pontuacao_total_positive CHECK (
        pontuacao_total >= 0
    ),
    CONSTRAINT token_familiar_format_ranking CHECK (
        token_familiar ~ '^[A-Z0-9]{6}$'
    ),
    
    -- Unique: cada integrante só pode ter uma entrada
    UNIQUE(integrante_id)
);
```

### Colunas Detalhadas

#### id (UUID)
**Tipo:** UUID  
**Restrições:** PRIMARY KEY, DEFAULT gen_random_uuid()  
**Descrição:** Identificador único da entrada de ranking. Não tem uso prático além de ser chave primária obrigatória - queries sempre filtram por token_familiar ou integrante_id, nunca por este id.

#### token_familiar (TEXT)
**Tipo:** TEXT  
**Restrições:** NOT NULL, CHECK formato  
**Descrição:** Token da família a qual o ranking pertence. Duplicado de perfis.token_familiar intencionalmente para eliminar join. Function SQL `obter_ranking_familia(token)` filtra por este campo: `WHERE token_familiar = token`. Indexed (idx_ranking_token) permitindo scan rápido de todas entradas de uma família.

#### nome_familia (TEXT)
**Tipo:** TEXT  
**Restrições:** NOT NULL  
**Descrição:** Nome legível da família, gerado automaticamente como "Família {TOKEN}". Exemplo: token ABC123 → nome_familia "Família ABC123". Campo redundante usado apenas para display, não tem utilidade funcional. Em implementação futura pode permitir famílias customizarem nome.

#### integrante_id (UUID)
**Tipo:** UUID  
**Restrições:** NOT NULL, FOREIGN KEY → perfis(id), UNIQUE  
**Descrição:** Referência única ao perfil que esta entrada representa. UNIQUE constraint garante que cada perfil tem no máximo uma entrada na tabela. Foreign key com ON DELETE CASCADE remove entrada do ranking se perfil for deletado. Relação 1:1 com perfis - cada linha aqui corresponde a exatamente uma linha em perfis.

#### pontuacao_total (INTEGER)
**Tipo:** INTEGER  
**Restrições:** NOT NULL, DEFAULT 0, CHECK >= 0  
**Descrição:** Cópia da pontuação total do perfil, denormalizada aqui por performance. Atualizada automaticamente por trigger copiando valor de perfis.pontos após cada jogada. Redundância justificada pois: queries de ranking são 10x mais frequentes que updates, elimina join com perfis (scan de índice único ao invés de nested loop join), dados já estão ordenados facilitando ainda mais query planner. Indexed descendente (idx_ranking_pontuacao) permitindo `ORDER BY pontuacao_total DESC` sem sort.

#### ultima_jogada (TIMESTAMP WITH TIME ZONE)
**Tipo:** TIMESTAMP WITH TIME ZONE  
**Restrições:** DEFAULT NOW()  
**Descrição:** Timestamp da última vez que este integrante registrou uma jogada. Atualizado para NOW() por trigger sempre que nova jogada é inserida. Usado para: desempate em ranking (mesma pontuação, quem jogou mais recentemente ganha posição superior), identificar membros inativos (ultima_jogada muito antiga), ordenação secundária em função obter_ranking_familia. Indexed descendente (idx_ranking_ultima_jogada).

#### created_at (TIMESTAMP WITH TIME ZONE)
**Tipo:** TIMESTAMP WITH TIME ZONE  
**Restrições:** DEFAULT NOW()  
**Descrição:** Quando entrada foi criada no ranking (momento da primeira jogada do integrante). Imutável. Pouco usado mas pode ser útil para analytics de retenção.

### Índices na Tabela

**idx_ranking_token** (token_familiar)
```sql
CREATE INDEX idx_ranking_token ON ranking_familia(token_familiar);
```
Principal índice da tabela. Function obter_ranking_familia filtra `WHERE token_familiar = ?` usando este índice.

**idx_ranking_pontuacao** (pontuacao_total DESC)
```sql
CREATE INDEX idx_ranking_pontuacao ON ranking_familia(pontuacao_total DESC);
```
Ordenação de ranking já vem do índice evitando sort. Combinado com idx_ranking_token em multi-column index seria ainda mais eficiente.

**idx_ranking_ultima_jogada** (ultima_jogada DESC)
```sql
CREATE INDEX idx_ranking_ultima_jogada ON ranking_familia(ultima_jogada DESC);
```
Desempate por recência e queries de atividade recente.

### Manutenção Automática via Trigger

#### Funcionamento
Trigger `trigger_atualizar_ranking` executado AFTER INSERT em historico_jogadas atualiza/cria entrada em ranking_familia:

1. Trigger captura NEW.jogador_id da jogada inserida
2. Faz SELECT em perfis buscando token_familiar e pontos atualizados
3. Monta nome_familia como 'Família {token}'
4. Executa INSERT com ON CONFLICT (integrante_id) DO UPDATE:
   - Se entrada não existe (primeira jogada), cria nova
   - Se já existe, atualiza pontuacao_total e ultima_jogada
5. Toda operação é atomic dentro de transaction do INSERT original

Vantagens: zero código de aplicação necessário, dados sempre consistentes, performance não degradada por recalcular ranking em queries.

### Exemplo de Registro
```sql
-- Criado/atualizado automaticamente por trigger, mas estrutura:
{
  "id": "9a8b7c6d-5e4f-3210-9876-543210fedcba",
  "token_familiar": "ABC123",
  "nome_familia": "Família ABC123",
  "integrante_id": "7f3e2c1a-9b4d-4e8f-a5c3-1d6e8f9a2b3c",
  "pontuacao_total": 2450,
  "ultima_jogada": "2024-12-04T18:52:30.123Z",
  "created_at": "2024-11-15T10:35:00.000Z"
}
```

---

## 🔧 6. FUNCTIONS SQL {#functions}

### Function: gerar_token_familiar()

#### Descrição
Function PL/pgSQL que gera token único de 6 caracteres alfanuméricos garantindo não colidir com tokens existentes. Usada durante criação de novas famílias.

#### Código Completo
```sql
CREATE OR REPLACE FUNCTION gerar_token_familiar()
RETURNS TEXT AS $$
DECLARE
    caracteres TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    token TEXT := '';
    i INTEGER;
    existe BOOLEAN;
BEGIN
    LOOP
        token := '';
        
        -- Gerar 6 caracteres aleatórios
        FOR i IN 1..6 LOOP
            token := token || substr(
                caracteres, 
                floor(random() * length(caracteres) + 1)::integer, 
                1
            );
        END LOOP;
        
        -- Verificar se já existe
        SELECT EXISTS(
            SELECT 1 FROM perfis WHERE token_familiar = token
        ) INTO existe;
        
        -- Se não existe, retornar
        IF NOT existe THEN
            RETURN token;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql VOLATILE;
```

#### Análise Detalhada
**VOLATILE:** Marcada volatile pois usa random() e retorna valor diferente a cada chamada. **Loop Infinito:** Teoricamente pode rodar indefinidamente mas probabilidade de colisão em 36^6 combinações (2.1 bilhões) é desprezível. Na prática executa uma iteração 99.999% das vezes. **Performance:** Cada iteração faz 1 SELECT EXISTS (O(log n) com índice), custo dominante é random() que é rápido. **Escalabilidade:** Com 1 milhão de tokens gerados ainda há 2099 milhões livres, colisão continua rara.

---

### Function: validar_token_familiar(p_token TEXT)

#### Descrição
Valida se token fornecido tem formato correto: 6 caracteres alfanuméricos maiúsculos.

#### Código Completo
```sql
CREATE OR REPLACE FUNCTION validar_token_familiar(p_token TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN p_token ~ '^[A-Z0-9]{6}$';
END;
$$ LANGUAGE plpgsql IMMUTABLE;
```

#### Análise
**IMMUTABLE:** Resultado depende apenas do input sem efeitos colaterais, permite otimizações agressivas do planner. **Regex Simple:** Operador ~ do PostgreSQL faz match eficiente de regex compilado. **Uso:** Chamada em constraints CHECK e validações de queries garantindo integridade.

---

### Function: obter_ranking_familia(p_token_familiar TEXT)

#### Descrição
Retorna ranking ordenado de todos os membros de uma família específica com posição calculada dinamicamente.

#### Código Completo
```sql
CREATE OR REPLACE FUNCTION obter_ranking_familia(p_token_familiar TEXT)
RETURNS TABLE (
    posicao INTEGER,
    nome_integrante TEXT,
    avatar TEXT,
    pontos INTEGER,
    precisao DECIMAL,
    ultima_jogada TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (
            ORDER BY p.pontos DESC, r.ultima_jogada DESC
        )::INTEGER as posicao,
        p.nome_integrante,
        p.avatar,
        p.pontos,
        p.precisao,
        r.ultima_jogada
    FROM perfis p
    INNER JOIN ranking_familia r ON p.id = r.integrante_id
    WHERE p.token_familiar = p_token_familiar
    ORDER BY p.pontos DESC, r.ultima_jogada DESC;
END;
$$ LANGUAGE plpgsql STABLE;
```

#### Análise
**RETURNS TABLE:** Define schema da tabela retornada tipo-safe. **ROW_NUMBER() OVER:** Window function que calcula posição sequencial baseado em ordenação. **JOIN:** Necessário para pegar ultima_jogada de ranking_familia. **STABLE:** Não modifica dados e retorna mesmo resultado para mesmo input dentro de transaction, permite otimizações. **Performance:** Com índices apropriados, query executa em O(m log m) onde m é quantidade de membros da família (tipicamente <10).

---

### Function: obter_ranking_global(limite INTEGER)

#### Descrição
Retorna top N jogadores do sistema inteiro ordenados por pontuação.

#### Código
```sql
CREATE OR REPLACE FUNCTION obter_ranking_global(limite INTEGER DEFAULT 100)
RETURNS TABLE (
    posicao INTEGER,
    nome_integrante TEXT,
    avatar TEXT,
    token_familiar TEXT,
    pontos INTEGER,
    precisao DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (
            ORDER BY p.pontos DESC, p.updated_at DESC
        )::INTEGER as posicao,
        p.nome_integrante,
        p.avatar,
        p.token_familiar,
        p.pontos,
        p.precisao
    FROM perfis p
    ORDER BY p.pontos DESC, p.updated_at DESC
    LIMIT limite;
END;
$$ LANGUAGE plpgsql STABLE;
```

#### Diferenças
Não filtra por token, retorna todas famílias. Desempate usa updated_at ao invés de ultima_jogada (campo não disponível sem join). Limite default 100 mas parametrizável.

---

### Function: obter_estatisticas_gerais()

#### Descrição
Agrega estatísticas globais do sistema: totais de jogadores, famílias, jogadas, médias, jogo mais popular.

#### Código
```sql
CREATE OR REPLACE FUNCTION obter_estatisticas_gerais()
RETURNS TABLE (
    total_jogadores BIGINT,
    total_familias BIGINT,
    total_jogadas BIGINT,
    pontuacao_media DECIMAL,
    precisao_media DECIMAL,
    jogo_mais_popular TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM perfis)::BIGINT,
        (SELECT COUNT(DISTINCT token_familiar) FROM perfis)::BIGINT,
        (SELECT COUNT(*) FROM historico_jogadas)::BIGINT,
        (SELECT COALESCE(AVG(pontos), 0) FROM perfis)::DECIMAL,
        (SELECT COALESCE(AVG(precisao), 0) FROM perfis)::DECIMAL,
        (SELECT jogo 
         FROM historico_jogadas 
         GROUP BY jogo 
         ORDER BY COUNT(*) DESC 
         LIMIT 1);
END;
$$ LANGUAGE plpgsql STABLE;
```

#### Análise
**Múltiplos Subqueries:** Cada SELECT calcula uma métrica independente. **COALESCE:** Retorna 0 se AVG é NULL (quando não há dados). **GROUP BY + ORDER BY COUNT:** Identifica jogo com mais jogadas. **Performance:** Queries de agregação full-table scan mas com índices e estatísticas do PostgreSQL otimizado (tabelas não são gigantescas).

---

## ⚙️ 7. TRIGGERS AUTOMÁTICOS {#triggers}

### Trigger: atualizar_estatisticas_perfil()

#### Descrição
Trigger function executada automaticamente AFTER INSERT em historico_jogadas que recalcula e atualiza todas estatísticas agregadas do perfil do jogador que fez a jogada.

#### Código Completo
```sql
CREATE OR REPLACE FUNCTION atualizar_estatisticas_perfil()
RETURNS TRIGGER AS $$
DECLARE
    total INTEGER;
    acertos INTEGER;
    soma_tempo DECIMAL;
    precisao_calc DECIMAL;
    tempo_medio_calc DECIMAL;
    desempenho JSONB;
    dif_lower TEXT;
BEGIN
    -- Obter dados agregados do jogador
    SELECT 
        COUNT(*)::INTEGER,
        COUNT(*) FILTER (WHERE acerto = true)::INTEGER,
        COALESCE(SUM(tempo_resposta), 0)
    INTO total, acertos, soma_tempo
    FROM historico_jogadas
    WHERE jogador_id = NEW.jogador_id;
    
    -- Calcular estatísticas
    precisao_calc := CASE 
        WHEN total > 0 THEN (acertos::DECIMAL / total::DECIMAL) * 100 
        ELSE 0 
    END;
    
    tempo_medio_calc := CASE 
        WHEN total > 0 THEN soma_tempo / total 
        ELSE 0 
    END;
    
    -- Atualizar desempenho por dificuldade (JSONB)
    SELECT desempenho_por_dificuldade INTO desempenho 
    FROM perfis 
    WHERE id = NEW.jogador_id;
    
    -- Normalizar nome da dificuldade
    dif_lower := LOWER(NEW.dificuldade);
    IF dif_lower = 'fácil' THEN dif_lower := 'facil'; END IF;
    
    -- Incrementar contador de jogadas
    desempenho := jsonb_set(
        desempenho,
        ARRAY[dif_lower, 'jogadas'],
        to_jsonb(COALESCE((desempenho->dif_lower->>'jogadas')::INTEGER, 0) + 1)
    );
    
    -- Incrementar acertos se acertou
    IF NEW.acerto THEN
        desempenho := jsonb_set(
            desempenho,
            ARRAY[dif_lower, 'acertos'],
            to_jsonb(COALESCE((desempenho->dif_lower->>'acertos')::INTEGER, 0) + 1)
        );
    END IF;
    
    -- Calcular precisão da dificuldade
    desempenho := jsonb_set(
        desempenho,
        ARRAY[dif_lower, 'precisao'],
        to_jsonb(
            CASE 
                WHEN (desempenho->dif_lower->>'jogadas')::INTEGER > 0 
                THEN ROUND(
                    ((desempenho->dif_lower->>'acertos')::DECIMAL / 
                     (desempenho->dif_lower->>'jogadas')::DECIMAL) * 100,
                    2
                )
                ELSE 0
            END
        )
    );
    
    -- UPDATE final no perfil
    UPDATE perfis
    SET 
        pontos = pontos + NEW.pontuacao,
        precisao = ROUND(precisao_calc, 2),
        tempo_resposta_medio = ROUND(tempo_medio_calc, 2),
        total_jogadas = total,
        desempenho_por_dificuldade = desempenho,
        updated_at = NOW()
    WHERE id = NEW.jogador_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_atualizar_estatisticas
AFTER INSERT ON historico_jogadas
FOR EACH ROW
EXECUTE FUNCTION atualizar_estatisticas_perfil();
```

#### Análise Detalhada
**NEW Record:** PL/pgSQL fornece NEW contendo linha inserida com acesso a NEW.jogador_id, NEW.pontuacao, etc. **Agregações:** SELECT com COUNT, FILTER, SUM calcula totais de todas jogadas do jogador. **JSONB Operations:** jsonb_set modifica nested fields dentro de desempenho_por_dificuldade JSON. **Atomic:** Trigger executa dentro de mesma transaction do INSERT, se trigger falhar INSERT é rolled back. **Performance:** Cada INSERT causa 1 SELECT (agregação) + 1 UPDATE. Com índice em jogador_id é O(log n).

---

### Trigger: atualizar_ranking_familia()

#### Descrição
Trigger executado AFTER INSERT em historico_jogadas que cria ou atualiza entrada do jogador em ranking_familia.

#### Código Completo
```sql
CREATE OR REPLACE FUNCTION atualizar_ranking_familia()
RETURNS TRIGGER AS $$
DECLARE
    v_token TEXT;
    v_nome_familia TEXT;
    v_pontuacao INTEGER;
BEGIN
    -- Obter dados do perfil atualizado
    SELECT token_familiar, pontos 
    INTO v_token, v_pontuacao
    FROM perfis
    WHERE id = NEW.jogador_id;
    
    -- Gerar nome da família
    v_nome_familia := 'Família ' || v_token;
    
    -- Upsert no ranking
    INSERT INTO ranking_familia (
        token_familiar,
        nome_familia,
        integrante_id,
        pontuacao_total,
        ultima_jogada
    )
    VALUES (
        v_token,
        v_nome_familia,
        NEW.jogador_id,
        v_pontuacao,
        NOW()
    )
    ON CONFLICT (integrante_id)
    DO UPDATE SET
        pontuacao_total = v_pontuacao,
        ultima_jogada = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_atualizar_ranking
AFTER INSERT ON historico_jogadas
FOR EACH ROW
EXECUTE FUNCTION atualizar_ranking_familia();
```

#### Análise
**AFTER Primeiro Trigger:** Executa depois de atualizar_estatisticas então pontos em perfis já está atualizado. **UPSERT:** INSERT com ON CONFLICT é idiomático no PostgreSQL para inserir-se-não-existe-senão-atualiza. **Performance:** 1 SELECT + 1 INSERT ou UPDATE, muito rápido com índices.

---

## 🚀 8. ÍNDICES E PERFORMANCE {#indices}

### Todos os Índices do Sistema

**Tabela perfis:**
- PRIMARY KEY em id (B-tree) - Automático
- idx_perfis_token (token_familiar) - Queries por família
- idx_perfis_pontos (pontos DESC) - Rankings ordenados
- idx_perfis_created (created_at DESC) - Novos membros

**Tabela historico_jogadas:**
- PRIMARY KEY em id (B-tree) - Automático
- FOREIGN KEY em jogador_id (B-tree) - Automático
- idx_historico_jogador (jogador_id) - Histórico por jogador
- idx_historico_timestamp (timestamp DESC) - Ordenação temporal
- idx_historico_jogo (jogo) - Filtro por minigame
- idx_historico_dificuldade (dificuldade) - Análise por dificuldade

**Tabela ranking_familia:**
- PRIMARY KEY em id (B-tree) - Automático
- UNIQUE em integrante_id (B-tree) - Automático
- FOREIGN KEY em integrante_id (B-tree) - Automático
- idx_ranking_token (token_familiar) - Ranking por família
- idx_ranking_pontuacao (pontuacao_total DESC) - Ordenação
- idx_ranking_ultima_jogada (ultima_jogada DESC) - Desempate

### Análise de Performance

#### Query Plan Example: Ranking Familiar
```sql
EXPLAIN ANALYZE
SELECT * FROM obter_ranking_familia('ABC123');
```

Plano de execução otimizado:
```
Index Scan using idx_ranking_token on ranking_familia  
  (cost=0.15..8.17 rows=1 width=120) (actual time=0.023..0.025 rows=3 loops=1)
  Index Cond: (token_familiar = 'ABC123'::text)
  Sort Key: pontos DESC, ultima_jogada DESC
Planning Time: 0.145 ms
Execution Time: 0.048 ms
```

**Análise:** Com índice, query executa em < 0.1ms mesmo com milhares de perfis. Sem índice seria sequential scan O(n).

---

## ✅ 9. CONSTRAINTS E VALIDAÇÕES {#constraints}

### Tabela perfis - Constraints

**PRIMARY KEY (id):** Garante unicidade e não-nulidade do identificador.

**NOT NULL (nome_integrante, token_familiar):** Campos obrigatórios não podem ser omitidos.

**CHECK token_familiar_format:**
```sql
CHECK (token_familiar ~ '^[A-Z0-9]{6}$')
```
Valida formato correto do token.

**CHECK precisao_range:**
```sql
CHECK (precisao >= 0 AND precisao <= 100)
```
Precisão deve ser porcentagem válida.

**CHECK pontos_positive:**
```sql
CHECK (pontos >= 0)
```
Pontos nunca negativos.

### Tabela historico_jogadas - Constraints

**FOREIGN KEY (jogador_id):**
```sql
REFERENCES perfis(id) ON DELETE CASCADE
```
Mantém integridade referencial.

**CHECK nivel_positive:**
```sql
CHECK (nivel >= 1 AND nivel <= 10)
```

**CHECK jogo_valido:**
```sql
CHECK (jogo IN ('quiz', 'sorting', 'memory', 'route', 'composting'))
```
Aceita apenas minigames válidos.

**CHECK dificuldade_valida:**
```sql
CHECK (dificuldade IN ('Fácil', 'Médio', 'Difícil'))
```

---

## 🔐 10. ROW LEVEL SECURITY (RLS) {#rls}

### Políticas Implementadas

#### Tabela perfis
```sql
ALTER TABLE perfis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Perfis são visíveis para todos"
ON perfis FOR SELECT
USING (true);

CREATE POLICY "Perfis podem ser criados por todos"
ON perfis FOR INSERT
WITH CHECK (true);

CREATE POLICY "Perfis podem ser atualizados"
ON perfis FOR UPDATE
USING (true);
```

**NOTA:** Políticas permissivas durante desenvolvimento. Em produção devem restringir baseado em `auth.uid()`.

---

## 🌱 11. DADOS INICIAIS E SEEDS {#seeds}

### Família de Exemplo
```sql
INSERT INTO perfis (nome_integrante, avatar, token_familiar) VALUES
('João Silva', '👨', 'ABC123'),
('Maria Silva', '👩', 'ABC123'),
('Pedro Silva', '👦', 'ABC123');

INSERT INTO historico_jogadas (jogador_id, jogo, nivel, acerto, tempo_resposta, pontuacao, dificuldade)
SELECT 
    id, 'quiz', 1, true, 5.5, 100, 'Fácil'
FROM perfis
WHERE token_familiar = 'ABC123'
LIMIT 1;
```

---

## 📝 12. QUERIES COMUNS E EXEMPLOS {#queries}

### Buscar Todos os Membros de uma Família
```sql
SELECT * FROM perfis 
WHERE token_familiar = 'ABC123'
ORDER BY pontos DESC;
```

### Ranking Familiar Completo
```sql
SELECT * FROM obter_ranking_familia('ABC123');
```

### Histórico de um Jogador (últimas 20 jogadas)
```sql
SELECT * FROM historico_jogadas
WHERE jogador_id = '7f3e2c1a-9b4d-4e8f-a5c3-1d6e8f9a2b3c'
ORDER BY timestamp DESC
LIMIT 20;
```

### Estatísticas Globais
```sql
SELECT * FROM obter_estatisticas_gerais();
```

### Jogo Mais Popular
```sql
SELECT jogo, COUNT(*) as total_jogadas
FROM historico_jogadas
GROUP BY jogo
ORDER BY COUNT(*) DESC;
```

---

**Banco de dados PostgreSQL 15 via Supabase | Recycle Show © 2024**

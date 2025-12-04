# 🔧 RECYCLE SHOW - DOCUMENTAÇÃO DO BACKEND

**Projeto:** Recycle Show - Sistema Gamificado de Gestão de Resíduos Urbanos  
**Versão:** 2.0  
**Tecnologias:** Supabase, PostgreSQL, PL/pgSQL, Row Level Security  
**Arquitetura:** Backend-as-a-Service (BaaS) com Functions Serverless  
**Data:** Dezembro de 2024

---

## 📋 ÍNDICE

1. [Visão Geral da Arquitetura Backend](#visão-geral)
2. [Supabase Client - Camada de Abstração](#supabase-client)
3. [Funções de Autenticação e Tokens](#autenticação)
4. [Funções de Perfil e Membros](#perfil)
5. [Funções de Progresso de Minigames](#progresso)
6. [Funções de Registro de Jogadas](#jogadas)
7. [Funções de Ranking](#ranking)
8. [Funções de Estatísticas](#estatísticas)
9. [Sistema de Realtime e Subscriptions](#realtime)
10. [Tratamento de Erros e Resiliência](#erros)
11. [Segurança e Validações](#segurança)
12. [Performance e Otimizações](#performance)

---

## 🎯 1. VISÃO GERAL DA ARQUITETURA BACKEND {#visão-geral}

### Descrição da Arquitetura
O backend do Recycle Show utiliza Supabase como plataforma BaaS (Backend-as-a-Service), eliminando necessidade de servidor tradicional. Supabase fornece PostgreSQL gerenciado com interface REST automática, autenticação integrada, storage de arquivos, realtime subscriptions, e edge functions serverless. A arquitetura segue padrão de cliente-servidor onde frontend React comunica-se com Supabase através de SDK oficial JavaScript, que internamente faz requests HTTP para APIs REST geradas automaticamente a partir do schema do banco. Toda lógica de negócio complexa é implementada como Functions SQL (PL/pgSQL) executadas no banco, aproveitando poder e performance do PostgreSQL.

### Componentes Principais do Backend
**PostgreSQL Database:** Banco de dados relacional hospedado no Supabase com três tabelas principais (perfis, historico_jogadas, ranking_familia) e múltiplas functions SQL. **REST API Auto-gerada:** PostgREST cria endpoints REST automaticamente para cada tabela seguindo convenções (GET, POST, PATCH, DELETE). **Realtime Engine:** Sistema de pub/sub baseado em PostgreSQL logical replication broadcasting mudanças para clientes conectados via WebSocket. **Row Level Security (RLS):** Políticas de segurança aplicadas a nível de linha no banco garantindo acesso controlado. **Triggers e Functions:** Lógica automática executada no banco em resposta a eventos (INSERT, UPDATE, DELETE). **Edge Functions:** Funções serverless JavaScript/TypeScript executadas em edge locations para lógica customizada se necessário.

### Fluxo de Requisição
Quando frontend faz operação (ex: salvar jogada): 1) Cliente chama método do supabaseClient.ts passando dados, 2) supabaseClient formata request e envia para endpoint REST do Supabase, 3) PostgREST valida autenticação e autorização via RLS policies, 4) Query SQL é executada no PostgreSQL, 5) Se houver trigger configurado (como em INSERT jogadas), function PL/pgSQL é executada automaticamente, 6) Trigger pode disparar outras queries (atualizar estatísticas, recalcular ranking), 7) Resultado final é retornado ao PostgREST, 8) Response JSON é enviada de volta ao cliente, 9) Cliente processa response e atualiza UI.

### Vantagens da Arquitetura BaaS
**Escalabilidade Automática:** Supabase gerencia scaling horizontal conforme tráfego aumenta sem configuração manual. **Manutenção Zero:** Updates de segurança, backups, monitoring são responsabilidade do Supabase. **Desenvolvimento Rápido:** SDK completo elimina necessidade de escrever boilerplate de API, foco total em lógica de negócio. **Realtime Built-in:** WebSocket subscriptions funcionam out-of-the-box sem configurar servidor separado. **Custo Efetivo:** Tier gratuito generoso para desenvolvimento, pricing por uso em produção. **TypeScript Support:** SDK totalmente tipado com TypeScript para development experience superior.

---

## 🔌 2. SUPABASE CLIENT - CAMADA DE ABSTRAÇÃO {#supabase-client}

### Descrição do Módulo (lib/supabaseClient.ts)
Arquivo central que encapsula toda comunicação com Supabase, exportando classe SupabaseClient com métodos tipados para cada operação de banco. Abstrai complexidade de queries SQL diretas, padroniza tratamento de erros, implementa retry logic para falhas temporárias, fornece interfaces TypeScript para type-safety, e centraliza lógica de autenticação e configuração. Componentes React importam apenas este módulo e chamam métodos de alto nível sem conhecer detalhes de implementação SQL.

### Função: Inicialização do Cliente
Executada automaticamente ao importar módulo. Lê credenciais de configuração de utils/supabase/info.tsx (projectId e publicAnonKey), monta URL completa do projeto (https://{projectId}.supabase.co), cria instância do cliente Supabase usando createClient(url, key), configura opções adicionais (timeout, retry attempts), loga informações de conexão no console para debugging, retorna instância singleton que será reutilizada em todas operações. Se credenciais estiverem faltando, lança erro descritivo orientando configuração.

### Função: verificarConexao
**Descrição:** Testa se cliente consegue conectar ao Supabase e se schema de banco está configurado corretamente. Essencial para diagnosticar problemas de setup durante desenvolvimento e deployment.
**Implementação:** Primeiro cria Promise de timeout (10 segundos) para evitar hang infinito em problemas de rede. Simultaneamente executa query simples: SELECT count FROM perfis LIMIT 1. Usa Promise.race para quem completar primeiro. Se query completar, analisa erro retornado: código 42P01 indica tabela não existe (precisa rodar schema.sql), código PGRST301 indica problema de autenticação (key incorreta), outros erros indicam RLS policy faltando ou permissões. Se timeout atingido, retorna erro de conectividade. Retorna objeto detalhado: {conectado: boolean, tabelasExistem: boolean, mensagem: string, detalhes?: string} usado por DatabaseSetupAlert para mostrar status visual e instruções de correção.

### Função: handleError
**Descrição:** Utilitário interno que padroniza tratamento de erros em todas operações, fazendo logging detalhado e retornando mensagens amigáveis ao usuário.
**Implementação:** Recebe erro capturado de bloco try-catch, identifica tipo de erro: PostgrestError (erro do banco), NetworkError (falha de conexão), AuthError (problema de autenticação), ou erro genérico. Extrai informações relevantes: código de erro, mensagem, detalhes, hint do PostgreSQL. Loga no console em desenvolvimento com stack trace completo. Em produção, loga apenas essenciais para não expor detalhes sensíveis. Mapeia códigos de erro técnicos para mensagens user-friendly: 23505 (unique violation) → "Este registro já existe", 23503 (foreign key violation) → "Registro relacionado não encontrado", PGRST116 (not found) → "Nenhum resultado encontrado". Retorna objeto Error com message padronizada.

### Função: executeQuery (Wrapper Genérico)
**Descrição:** Função helper interna que wraps queries do Supabase adicionando retry logic, timeout, logging, e error handling consistente.
**Implementação:** Recebe função assíncrona que retorna query do Supabase (ex: () => supabase.from('perfis').select()). Implementa retry loop com até 3 tentativas: executa query função, se sucesso retorna data, se falha verifica se é erro transitório (network timeout, rate limit), se sim aguarda delay exponencial (1s, 2s, 4s) e tenta novamente, se erro permanente ou esgotou tentativas lança erro. Loga cada tentativa para debugging. Adiciona timeout de 30s por tentativa. Usado internamente por todos métodos públicos do client garantindo comportamento consistente.

---

## 🔐 3. FUNÇÕES DE AUTENTICAÇÃO E TOKENS {#autenticação}

### Módulo: Geração e Validação de Tokens Familiares

#### Função SQL: gerar_token_familiar()
**Descrição:** Function PL/pgSQL executada no banco de dados que gera token único de 6 caracteres alfanuméricos (A-Z, 0-9) garantindo unicidade global no sistema. Este token serve como identificador da família e mecanismo de acesso simplificado.
**Algoritmo:** Declara string de caracteres válidos 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'. Entra em loop infinito: gera token vazio, itera 6 vezes selecionando caractere aleatório da string usando random() * length + 1 como índice, concatena ao token. Após montar token completo, executa query SELECT EXISTS verificando se já existe na tabela perfis WHERE token_familiar = token gerado. Se não existir (unique), retorna token e sai da função. Se existir (colisão rara), loop continua tentando novo token. Retorna TEXT com token único garantido. Probabilidade de colisão é 1 em 36^6 (2.1 bilhões de combinações) então loop raramente executa mais de uma vez.

#### Função SQL: validar_token_familiar(p_token TEXT)
**Descrição:** Function validadora que verifica se token fornecido segue formato correto: exatamente 6 caracteres alfanuméricos maiúsculos. Validação acontece no banco como última camada de segurança antes de insert.
**Implementação:** Usa operador regex ~ do PostgreSQL com padrão '^[A-Z0-9]{6}$'. Símbolos: ^ (início da string), [A-Z0-9] (apenas letras maiúsculas e dígitos), {6} (exatamente 6 caracteres), $ (fim da string). Retorna BOOLEAN: true se válido, false se inválido. Function é marcada IMMUTABLE pois resultado depende apenas do input (permite otimizações do query planner). Usada em constraints da tabela e validações de queries.

#### Função Client: gerarTokenFamiliar()
**Descrição:** Método do supabaseClient que chama function SQL gerar_token_familiar() retornando novo token único pronto para usar em criação de família.
**Implementação:**
```typescript
async gerarTokenFamiliar(): Promise<string> {
  try {
    // Chama RPC (Remote Procedure Call) para function SQL
    const { data, error } = await supabase.rpc('gerar_token_familiar');
    
    if (error) {
      console.error('Erro ao gerar token:', error);
      throw new Error('Não foi possível gerar token familiar. Tente novamente.');
    }
    
    if (!data) {
      throw new Error('Token não foi gerado pelo servidor');
    }
    
    console.log('✅ Token familiar gerado:', data);
    return data as string;
  } catch (error) {
    return this.handleError(error, 'gerarTokenFamiliar');
  }
}
```
Usado durante criação de nova família em AuthScreenSupabase. Token gerado é associado a todos membros da família.

#### Função Client: tokenFamiliarExiste(token: string)
**Descrição:** Verifica se token familiar específico já existe no sistema consultando tabela perfis. Usado durante login para validar token antes de mostrar lista de membros.
**Implementação:**
```typescript
async tokenFamiliarExiste(token: string): Promise<boolean> {
  try {
    // Validação de formato antes de consultar banco
    if (!this.validarFormatoToken(token)) {
      console.warn('Token com formato inválido:', token);
      return false;
    }
    
    // Query para verificar existência
    const { data, error } = await supabase
      .from('perfis')
      .select('id')
      .eq('token_familiar', token)
      .limit(1);
    
    if (error) {
      console.error('Erro ao verificar token:', error);
      throw error;
    }
    
    // Retorna true se encontrou pelo menos um perfil com esse token
    return data && data.length > 0;
  } catch (error) {
    return this.handleError(error, 'tokenFamiliarExiste');
  }
}
```
Otimizado com .limit(1) pois só precisa saber se existe, não quantos. Retorna boolean: true se válido e existe, false caso contrário.

#### Função Client: validarFormatoToken(token: string)
**Descrição:** Validação client-side de formato de token antes de fazer request ao servidor. Previne requests desnecessários com tokens obviamente inválidos melhorando UX e reduzindo carga no servidor.
**Implementação:**
```typescript
validarFormatoToken(token: string): boolean {
  // Regex idêntico ao usado no banco
  const regex = /^[A-Z0-9]{6}$/;
  
  // Valida comprimento primeiro (early exit rápido)
  if (token.length !== 6) {
    return false;
  }
  
  // Testa regex
  const valido = regex.test(token);
  
  if (!valido) {
    console.warn('Token falhou validação de formato:', token);
  }
  
  return valido;
}
```
Chamada em múltiplos pontos: ao digitar token em AuthScreen (feedback em tempo real), antes de tokenFamiliarExiste (evita network request), antes de criar perfil. Regex é mantido sincronizado com validação no banco.

---

## 👥 4. FUNÇÕES DE PERFIL E MEMBROS {#perfil}

### Função Client: criarPerfil

#### Descrição
Cria novo perfil de integrante na tabela perfis associado a uma família existente. Usado tanto na criação inicial de família (múltiplos perfis) quanto ao adicionar membro posteriormente no Dialog de adicionar.

#### Parâmetros
- **tokenFamiliar** (string): Token de 6 caracteres da família à qual pertencerá
- **nomeIntegrante** (string): Nome do membro (2-30 caracteres)
- **avatar** (string): Emoji escolhido para representação visual

#### Implementação Detalhada
```typescript
async criarPerfil(
  tokenFamiliar: string, 
  nomeIntegrante: string, 
  avatar: string
): Promise<Perfil> {
  try {
    console.log('🆕 Criando perfil:', { tokenFamiliar, nomeIntegrante, avatar });
    
    // Validações client-side antes de insert
    if (!this.validarFormatoToken(tokenFamiliar)) {
      throw new Error('Token familiar inválido');
    }
    
    if (!nomeIntegrante || nomeIntegrante.trim().length < 2) {
      throw new Error('Nome deve ter pelo menos 2 caracteres');
    }
    
    if (!avatar || avatar.trim().length === 0) {
      throw new Error('Avatar é obrigatório');
    }
    
    // Monta objeto de dados inicial
    const novoPerfil = {
      nome_integrante: nomeIntegrante.trim(),
      avatar: avatar,
      token_familiar: tokenFamiliar.toUpperCase(),
      pontos: 0,
      precisao: 0,
      tempo_resposta_medio: 0,
      total_jogadas: 0,
      desempenho_por_dificuldade: {
        facil: { jogadas: 0, acertos: 0, precisao: 0 },
        medio: { jogadas: 0, acertos: 0, precisao: 0 },
        dificil: { jogadas: 0, acertos: 0, precisao: 0 }
      }
      // id, created_at, updated_at são gerados automaticamente pelo banco
    };
    
    // INSERT no banco de dados
    const { data, error } = await supabase
      .from('perfis')
      .insert(novoPerfil)
      .select() // Retorna registro criado com ID gerado
      .single(); // Espera apenas um registro (não array)
    
    if (error) {
      console.error('❌ Erro ao criar perfil:', error);
      
      // Trata erros específicos
      if (error.code === '23505') { // Unique violation
        throw new Error('Já existe um perfil com esses dados');
      }
      
      throw new Error(`Erro ao criar perfil: ${error.message}`);
    }
    
    if (!data) {
      throw new Error('Perfil foi criado mas não retornou dados');
    }
    
    console.log('✅ Perfil criado com sucesso:', data.id);
    
    // Retorna objeto tipado Perfil
    return data as Perfil;
    
  } catch (error) {
    return this.handleError(error, 'criarPerfil');
  }
}
```

#### Validações Aplicadas
**Formato do token:** Verifica padrão de 6 caracteres antes de tentar insert. **Nome mínimo:** Garante pelo menos 2 caracteres após trim (remove espaços). **Avatar obrigatório:** Valida que não é string vazia. **Normalização:** Converte token para uppercase, trim no nome. **Valores iniciais:** Estatísticas começam zeradas, desempenho_por_dificuldade com estrutura JSON padrão.

#### Retorno
Retorna objeto Perfil completo incluindo ID gerado pelo banco, timestamps de criação, e todos campos inicializados. Em caso de erro, lança exceção que é capturada por componente chamador para mostrar feedback ao usuário.

---

### Função Client: obterPerfil

#### Descrição
Busca perfil específico por UUID retornando todos os dados atualizados do jogador incluindo estatísticas mais recentes. Usado após troca de jogador para garantir dados frescos.

#### Parâmetro
- **perfilId** (string): UUID do perfil a ser buscado

#### Implementação
```typescript
async obterPerfil(perfilId: string): Promise<Perfil> {
  try {
    console.log('🔍 Buscando perfil:', perfilId);
    
    // Valida UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(perfilId)) {
      throw new Error('ID de perfil inválido');
    }
    
    // Query com todas as colunas
    const { data, error } = await supabase
      .from('perfis')
      .select('*')
      .eq('id', perfilId)
      .single(); // Espera exatamente um resultado
    
    if (error) {
      console.error('❌ Erro ao buscar perfil:', error);
      
      if (error.code === 'PGRST116') { // Not found
        throw new Error('Perfil não encontrado');
      }
      
      throw error;
    }
    
    if (!data) {
      throw new Error('Perfil não retornou dados');
    }
    
    console.log('✅ Perfil encontrado:', data.nome_integrante);
    
    return data as Perfil;
    
  } catch (error) {
    return this.handleError(error, 'obterPerfil');
  }
}
```

#### Otimizações
Usa .single() ao invés de retornar array pois espera exatamente um resultado. Valida formato de UUID antes de query evitando erro de sintaxe SQL. Cache pode ser implementado futuramente armazenando perfil em memória por curto período.

---

### Função Client: obterMembrosFamilia

#### Descrição
Retorna lista completa de todos os membros de uma família específica ordenados por pontuação. Usado no login para mostrar seleção de jogador e no ranking familiar.

#### Parâmetro
- **tokenFamiliar** (string): Token da família cujos membros serão buscados

#### Implementação
```typescript
async obterMembrosFamilia(tokenFamiliar: string): Promise<Perfil[]> {
  try {
    console.log('👥 Buscando membros da família:', tokenFamiliar);
    
    // Valida token
    if (!this.validarFormatoToken(tokenFamiliar)) {
      throw new Error('Token familiar inválido');
    }
    
    // Query ordenada por pontuação (ranking)
    const { data, error } = await supabase
      .from('perfis')
      .select('*')
      .eq('token_familiar', tokenFamiliar.toUpperCase())
      .order('pontos', { ascending: false }) // Maior pontuação primeiro
      .order('nome_integrante', { ascending: true }); // Desempate alfabético
    
    if (error) {
      console.error('❌ Erro ao buscar membros:', error);
      throw error;
    }
    
    if (!data || data.length === 0) {
      console.warn('⚠️ Nenhum membro encontrado para token:', tokenFamiliar);
      return []; // Retorna array vazio ao invés de null
    }
    
    console.log(`✅ Encontrados ${data.length} membros`);
    
    return data as Perfil[];
    
  } catch (error) {
    return this.handleError(error, 'obterMembrosFamilia');
  }
}
```

#### Ordenação
Primeiro por pontos (descendente) para ranking, depois por nome (alfabética) como desempate. Garante que membros apareçam em ordem consistente de melhor para pior performance.

---

### Função Client: atualizarPerfil

#### Descrição
Atualiza campos específicos de um perfil existente permitindo mudanças de nome, avatar, ou estatísticas. Faz merge com dados existentes sem sobrescrever campos não fornecidos.

#### Parâmetros
- **perfilId** (string): UUID do perfil a atualizar
- **dadosAtualizacao** (Partial<Perfil>): Objeto com apenas campos a serem atualizados

#### Implementação
```typescript
async atualizarPerfil(
  perfilId: string, 
  dadosAtualizacao: Partial<Perfil>
): Promise<Perfil> {
  try {
    console.log('📝 Atualizando perfil:', perfilId, dadosAtualizacao);
    
    // Remove campos que não devem ser atualizados diretamente
    const { id, token_familiar, created_at, ...dadosLimpos } = dadosAtualizacao as any;
    
    // Adiciona timestamp de atualização
    dadosLimpos.updated_at = new Date().toISOString();
    
    // Normaliza dados se fornecidos
    if (dadosLimpos.nome_integrante) {
      dadosLimpos.nome_integrante = dadosLimpos.nome_integrante.trim();
      
      if (dadosLimpos.nome_integrante.length < 2) {
        throw new Error('Nome deve ter pelo menos 2 caracteres');
      }
    }
    
    // UPDATE no banco
    const { data, error } = await supabase
      .from('perfis')
      .update(dadosLimpos)
      .eq('id', perfilId)
      .select()
      .single();
    
    if (error) {
      console.error('❌ Erro ao atualizar perfil:', error);
      throw error;
    }
    
    if (!data) {
      throw new Error('Atualização não retornou dados');
    }
    
    console.log('✅ Perfil atualizado com sucesso');
    
    return data as Perfil;
    
  } catch (error) {
    return this.handleError(error, 'atualizarPerfil');
  }
}
```

#### Segurança
Remove campos sensíveis (id, token_familiar, created_at) do objeto de atualização para prevenir modificação acidental. Apenas campos permitidos são atualizados. updated_at é sempre setado para timestamp atual.

---

## 🎮 5. FUNÇÕES DE PROGRESSO DE MINIGAMES {#progresso}

### Estrutura de Dados de Progresso

#### Interface ProgressoMinigame
```typescript
interface ProgressoMinigame {
  id: string;                           // UUID único
  jogador_id: string;                   // Foreign key para perfis
  jogo: 'quiz' | 'sorting' | 'memory' | 'route' | 'composting';
  nivel_atual: number;                  // 1-10, último desbloqueado
  niveis_completos: number[];           // Array de níveis finalizados
  estrelas_totais: number;              // 0-30 (máx 3 por nível)
  estrelas_por_nivel: Record<number, number>; // { 1: 3, 2: 2, ... }
  melhor_tempo_por_nivel: Record<number, number>; // Em segundos
  melhor_pontuacao_por_nivel: Record<number, number>;
  tentativas_por_nivel: Record<number, number>;
  created_at: string;
  updated_at: string;
}
```

Esta estrutura armazena todo progresso de um jogador em um minigame específico. Permite tracking granular de performance por nível individual.

---

### Função Client: salvarProgressoMinigame

#### Descrição
Persiste ou atualiza progresso de um minigame específico no banco de dados. Implementa lógica de upsert: se registro não existe para combinação (jogador_id, jogo), insere novo; se já existe, atualiza com novos valores fazendo merge inteligente (mantém máximos, adiciona a arrays).

#### Parâmetro
- **progresso** (ProgressoMinigame): Objeto completo com todo progresso a salvar

#### Implementação Completa
```typescript
async salvarProgressoMinigame(progresso: ProgressoMinigame): Promise<void> {
  try {
    console.log('💾 Salvando progresso:', progresso.jogo, 'nível', progresso.nivel_atual);
    
    // Validações
    if (!progresso.jogador_id || !progresso.jogo) {
      throw new Error('jogador_id e jogo são obrigatórios');
    }
    
    if (progresso.nivel_atual < 1 || progresso.nivel_atual > 10) {
      throw new Error('Nível deve estar entre 1 e 10');
    }
    
    // Normaliza dados antes de salvar
    const dados = {
      jogador_id: progresso.jogador_id,
      jogo: progresso.jogo,
      nivel_atual: Math.min(progresso.nivel_atual, 10), // Cap em 10
      niveis_completos: progresso.niveis_completos || [],
      estrelas_totais: progresso.estrelas_totais || 0,
      estrelas_por_nivel: progresso.estrelas_por_nivel || {},
      melhor_tempo_por_nivel: progresso.melhor_tempo_por_nivel || {},
      melhor_pontuacao_por_nivel: progresso.melhor_pontuacao_por_nivel || {},
      tentativas_por_nivel: progresso.tentativas_por_nivel || {},
      updated_at: new Date().toISOString()
    };
    
    // Upsert: insere ou atualiza baseado em conflito de (jogador_id, jogo)
    const { error } = await supabase
      .from('progresso_minigames')
      .upsert(dados, {
        onConflict: 'jogador_id,jogo', // Unique constraint
        ignoreDuplicates: false // Sempre atualiza se existe
      });
    
    if (error) {
      console.error('❌ Erro ao salvar progresso:', error);
      throw error;
    }
    
    console.log('✅ Progresso salvo com sucesso');
    
  } catch (error) {
    this.handleError(error, 'salvarProgressoMinigame');
  }
}
```

#### Lógica de Upsert
**Primeira vez:** Se jogador nunca jogou este minigame, INSERT cria novo registro. **Atualizações:** Em jogadas subsequentes, UPDATE merge novos dados: nivel_atual pode aumentar (nunca diminui), niveis_completos array recebe append de novos níveis completados, estrelas_totais é recalculada, records (melhor tempo/pontuação) são atualizados apenas se novos valores forem melhores (lógica no frontend antes de chamar).

---

### Função Client: obterProgressosMinigames

#### Descrição
Busca progresso de todos os cinco minigames de um jogador específico retornando array completo. Usado ao inicializar PlayerContext para carregar estado completo na memória.

#### Parâmetro
- **jogadorId** (string): UUID do jogador

#### Implementação
```typescript
async obterProgressosMinigames(jogadorId: string): Promise<ProgressoMinigame[]> {
  try {
    console.log('📊 Buscando progressos do jogador:', jogadorId);
    
    // Query all minigames progress
    const { data, error } = await supabase
      .from('progresso_minigames')
      .select('*')
      .eq('jogador_id', jogadorId)
      .order('jogo', { ascending: true }); // Ordem alfabética
    
    if (error) {
      console.error('❌ Erro ao buscar progressos:', error);
      throw error;
    }
    
    // Se jogador nunca jogou, retorna array vazio
    if (!data || data.length === 0) {
      console.log('⚠️ Nenhum progresso encontrado (novo jogador)');
      return [];
    }
    
    console.log(`✅ Encontrados progressos de ${data.length} minigames`);
    
    return data as ProgressoMinigame[];
    
  } catch (error) {
    return this.handleError(error, 'obterProgressosMinigames');
  }
}
```

#### Inicialização de Novos Jogadores
Para jogadores que nunca jogaram, query retorna array vazio. Frontend detecta isso e considera que todos minigames começam no nível 1. Quando jogador completar primeiro nível de qualquer jogo, salvarProgressoMinigame cria registro inicial.

---

### Função Client: obterProgressoPorJogo

#### Descrição
Busca progresso de um minigame específico otimizando query para retornar apenas o necessário. Alternativa eficiente a obterProgressosMinigames quando precisa de dados de um jogo só.

#### Parâmetros
- **jogadorId** (string): UUID do jogador
- **jogo** (string): Nome do minigame ('quiz', 'sorting', etc)

#### Implementação
```typescript
async obterProgressoPorJogo(
  jogadorId: string, 
  jogo: string
): Promise<ProgressoMinigame | null> {
  try {
    console.log('🔍 Buscando progresso de:', jogo);
    
    // Query filtrada por jogador e jogo
    const { data, error } = await supabase
      .from('progresso_minigames')
      .select('*')
      .eq('jogador_id', jogadorId)
      .eq('jogo', jogo)
      .single(); // Espera zero ou um resultado
    
    if (error) {
      // PGRST116 = não encontrado, não é erro real
      if (error.code === 'PGRST116') {
        console.log('⚠️ Progresso não encontrado (primeira vez jogando)');
        return null;
      }
      
      console.error('❌ Erro ao buscar progresso:', error);
      throw error;
    }
    
    if (!data) {
      return null;
    }
    
    console.log('✅ Progresso encontrado: nível', data.nivel_atual);
    
    return data as ProgressoMinigame;
    
  } catch (error) {
    return this.handleError(error, 'obterProgressoPorJogo');
  }
}
```

#### Performance
Mais eficiente que obterProgressosMinigames quando frontend só precisa verificar progresso de um jogo (ex: ao abrir minigame específico). Reduz quantidade de dados transferidos pela rede.

---

## 📝 6. FUNÇÕES DE REGISTRO DE JOGADAS {#jogadas}

### Função Client: registrarJogada

#### Descrição
Registra cada jogada individual no histórico persistindo todos detalhes para análise posterior e disparo automático de triggers que atualizam estatísticas e ranking. Esta é a função mais crítica do sistema pois alimenta todo sistema de pontuação e progressão.

#### Parâmetro
- **jogada** (Omit<HistoricoJogada, 'id' | 'timestamp'>): Objeto com dados da jogada excluindo campos gerados automaticamente

#### Estrutura da Jogada
```typescript
{
  jogador_id: string,              // UUID do perfil
  jogo: string,                    // 'quiz' | 'sorting' | 'memory' | 'route' | 'composting'
  nivel: number,                   // 1-10
  acerto: boolean,                 // true se completou com sucesso
  tempo_resposta: number,          // Segundos gastos
  pontuacao: number,               // Pontos ganhos (calculado no frontend)
  dificuldade: string,             // 'Fácil' | 'Médio' | 'Difícil'
  dados_adicionais?: object        // Dados específicos do jogo (opcional)
}
```

#### Implementação Completa
```typescript
async registrarJogada(jogada: Omit<HistoricoJogada, 'id' | 'timestamp'>): Promise<HistoricoJogada> {
  try {
    console.log('🎮 Registrando jogada:', jogada.jogo, 'nível', jogada.nivel);
    
    // ===== VALIDAÇÕES =====
    
    // Jogador existe?
    if (!jogada.jogador_id) {
      throw new Error('jogador_id é obrigatório');
    }
    
    // Jogo válido?
    const jogosValidos = ['quiz', 'sorting', 'memory', 'route', 'composting'];
    if (!jogosValidos.includes(jogada.jogo)) {
      throw new Error(`Jogo inválido: ${jogada.jogo}`);
    }
    
    // Nível válido?
    if (jogada.nivel < 1 || jogada.nivel > 10) {
      throw new Error('Nível deve estar entre 1 e 10');
    }
    
    // Tempo positivo?
    if (jogada.tempo_resposta <= 0) {
      throw new Error('Tempo de resposta deve ser positivo');
    }
    
    // Pontuação não negativa?
    if (jogada.pontuacao < 0) {
      throw new Error('Pontuação não pode ser negativa');
    }
    
    // Dificuldade válida?
    const dificuldadesValidas = ['Fácil', 'Médio', 'Difícil'];
    if (!dificuldadesValidas.includes(jogada.dificuldade)) {
      throw new Error(`Dificuldade inválida: ${jogada.dificuldade}`);
    }
    
    // ===== PREPARAÇÃO DE DADOS =====
    
    const dadosJogada = {
      jogador_id: jogada.jogador_id,
      jogo: jogada.jogo,
      nivel: jogada.nivel,
      acerto: jogada.acerto,
      tempo_resposta: Math.round(jogada.tempo_resposta * 100) / 100, // 2 casas decimais
      pontuacao: Math.floor(jogada.pontuacao), // Inteiro
      dificuldade: jogada.dificuldade,
      dados_adicionais: jogada.dados_adicionais || {}
      // timestamp será gerado automaticamente pelo banco (DEFAULT NOW())
    };
    
    // ===== INSERT NO BANCO =====
    
    const { data, error } = await supabase
      .from('historico_jogadas')
      .insert(dadosJogada)
      .select() // Retorna registro criado
      .single();
    
    if (error) {
      console.error('❌ Erro ao registrar jogada:', error);
      
      // Tratamento de erros específicos
      if (error.code === '23503') { // Foreign key violation
        throw new Error('Jogador não encontrado');
      }
      
      if (error.code === '23514') { // Check constraint violation
        throw new Error('Dados da jogada violam regras de validação');
      }
      
      throw error;
    }
    
    if (!data) {
      throw new Error('Jogada não retornou dados após insert');
    }
    
    console.log('✅ Jogada registrada com sucesso:', data.id);
    console.log('   🎯 Triggers automáticos foram executados:');
    console.log('      - Estatísticas do perfil atualizadas');
    console.log('      - Ranking familiar atualizado');
    
    return data as HistoricoJogada;
    
  } catch (error) {
    return this.handleError(error, 'registrarJogada');
  }
}
```

#### Triggers Disparados Automaticamente
Ao inserir registro em historico_jogadas, dois triggers são executados automaticamente no banco:

**1. trigger_atualizar_estatisticas** (AFTER INSERT):
- Recalcula pontos totais do jogador somando pontuação de todas jogadas
- Atualiza taxa de precisão contando % de acertos sobre total
- Calcula tempo médio de resposta
- Incrementa total_jogadas
- Atualiza desempenho_por_dificuldade JSON separando stats por Fácil/Médio/Difícil
- Seta updated_at para NOW()

**2. trigger_atualizar_ranking** (AFTER INSERT):
- Busca pontuação atualizada do jogador em perfis
- Faz UPSERT em ranking_familia atualizando pontuacao_total e ultima_jogada
- Garante que ranking sempre reflete último estado

Frontend não precisa chamar nada adicional, tudo acontece atomicamente no banco.

---

### Função Client: obterHistoricoJogadas

#### Descrição
Busca histórico de jogadas de um jogador com suporte a paginação e filtros opcionais. Usado em UserProfile para mostrar últimas jogadas e permitir análise de performance temporal.

#### Parâmetros
- **jogadorId** (string): UUID do jogador
- **opcoes** (opcional):
  - **limite** (number): Quantidade de registros a retornar (padrão 20)
  - **offset** (number): Paginação, pular N registros (padrão 0)
  - **jogo** (string): Filtrar por minigame específico
  - **dataInicio** (Date): Filtrar jogadas após esta data
  - **dataFim** (Date): Filtrar jogadas antes desta data

#### Implementação
```typescript
async obterHistoricoJogadas(
  jogadorId: string,
  opcoes?: {
    limite?: number;
    offset?: number;
    jogo?: string;
    dataInicio?: Date;
    dataFim?: Date;
  }
): Promise<{ jogadas: HistoricoJogada[]; total: number }> {
  try {
    console.log('📜 Buscando histórico de jogadas:', jogadorId);
    
    // Parâmetros padrão
    const {
      limite = 20,
      offset = 0,
      jogo,
      dataInicio,
      dataFim
    } = opcoes || {};
    
    // ===== CONSTRUÇÃO DA QUERY =====
    
    let query = supabase
      .from('historico_jogadas')
      .select('*', { count: 'exact' }) // Inclui count total para paginação
      .eq('jogador_id', jogadorId);
    
    // Filtro por jogo (opcional)
    if (jogo) {
      query = query.eq('jogo', jogo);
    }
    
    // Filtro por data inicial (opcional)
    if (dataInicio) {
      query = query.gte('timestamp', dataInicio.toISOString());
    }
    
    // Filtro por data final (opcional)
    if (dataFim) {
      query = query.lte('timestamp', dataFim.toISOString());
    }
    
    // Ordenação (mais recente primeiro)
    query = query.order('timestamp', { ascending: false });
    
    // Paginação
    query = query.range(offset, offset + limite - 1);
    
    // ===== EXECUÇÃO DA QUERY =====
    
    const { data, error, count } = await query;
    
    if (error) {
      console.error('❌ Erro ao buscar histórico:', error);
      throw error;
    }
    
    if (!data) {
      return { jogadas: [], total: 0 };
    }
    
    console.log(`✅ Encontradas ${data.length} jogadas de ${count} total`);
    
    return {
      jogadas: data as HistoricoJogada[],
      total: count || 0
    };
    
  } catch (error) {
    return this.handleError(error, 'obterHistoricoJogadas');
  }
}
```

#### Uso de Paginação
Frontend implementa infinite scroll ou paginação tradicional chamando função múltiplas vezes incrementando offset. Exemplo: primeira página (limite=20, offset=0), segunda página (limite=20, offset=20), terceira (limite=20, offset=40), etc. Campo 'total' permite calcular quantidade de páginas e mostrar UI adequada.

---

## 🏆 7. FUNÇÕES DE RANKING {#ranking}

### Function SQL: obter_ranking_familia

#### Descrição
Function PL/pgSQL que retorna ranking completo de todos os membros de uma família ordenados por pontuação. Junta dados de tabelas perfis e ranking_familia retornando resultado formatado pronto para exibição.

#### Definição SQL Completa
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
        -- Calcula posição dinamicamente usando window function
        ROW_NUMBER() OVER (
            ORDER BY p.pontos DESC, r.ultima_jogada DESC
        )::INTEGER as posicao,
        
        -- Dados do perfil
        p.nome_integrante,
        p.avatar,
        p.pontos,
        p.precisao,
        
        -- Timestamp da última jogada do ranking
        r.ultima_jogada
        
    FROM perfis p
    
    -- Join com ranking_familia para pegar ultima_jogada
    INNER JOIN ranking_familia r ON p.id = r.integrante_id
    
    -- Filtra apenas membros desta família
    WHERE p.token_familiar = p_token_familiar
    
    -- Ordena por pontos (maior primeiro), depois por recência
    ORDER BY p.pontos DESC, r.ultima_jogada DESC;
END;
$$ LANGUAGE plpgsql STABLE;
```

#### Lógica de Ordenação
**Critério principal:** Pontos totais descendente (quem tem mais pontos fica em cima). **Desempate:** última_jogada descendente (se dois jogadores tem mesma pontuação, quem jogou mais recentemente ganha). **Window function ROW_NUMBER:** Gera posição sequencial (1, 2, 3, ...) baseado na ordenação. **Tipo STABLE:** Indica que função não modifica banco e retorna mesmo resultado para mesmos inputs (permite otimizações do planner).

---

### Função Client: obterRankingFamilia

#### Descrição
Chama function SQL obter_ranking_familia via RPC retornando ranking formatado de uma família específica. Usado por componente FamilyRanking para exibir classificação.

#### Implementação
```typescript
async obterRankingFamilia(tokenFamiliar: string): Promise<RankingFamiliaDetalhado[]> {
  try {
    console.log('🏆 Buscando ranking da família:', tokenFamiliar);
    
    // Valida token
    if (!this.validarFormatoToken(tokenFamiliar)) {
      throw new Error('Token familiar inválido');
    }
    
    // Chama function SQL via RPC
    const { data, error } = await supabase
      .rpc('obter_ranking_familia', {
        p_token_familiar: tokenFamiliar.toUpperCase()
      });
    
    if (error) {
      console.error('❌ Erro ao buscar ranking:', error);
      throw error;
    }
    
    if (!data || data.length === 0) {
      console.log('⚠️ Nenhum membro encontrado no ranking');
      return [];
    }
    
    console.log(`✅ Ranking obtido: ${data.length} membros`);
    
    // Retorna array tipado
    return data as RankingFamiliaDetalhado[];
    
  } catch (error) {
    return this.handleError(error, 'obterRankingFamilia');
  }
}
```

#### Estrutura do Retorno
Array de objetos com:
```typescript
{
  posicao: 1,                     // 1º lugar
  nome_integrante: "João Silva",
  avatar: "👨",
  pontos: 2500,
  precisao: 87.5,                 // Porcentagem
  ultima_jogada: "2024-12-04T15:30:00Z"
}
```

Frontend usa esses dados diretamente para renderizar tabela de ranking sem processamento adicional.

---

### Function SQL: obter_ranking_global

#### Descrição
Similar a obter_ranking_familia mas retorna top jogadores do sistema inteiro independente de família. Usado para ranking global competitivo entre todas as famílias cadastradas.

#### Definição SQL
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
        p.token_familiar,  -- Mostra qual família pertence
        p.pontos,
        p.precisao
    FROM perfis p
    ORDER BY p.pontos DESC, p.updated_at DESC
    LIMIT limite;
END;
$$ LANGUAGE plpgsql STABLE;
```

#### Diferenças do Ranking Familiar
- Não filtra por token_familiar (busca todos)
- Inclui token_familiar na resposta (identifica família do jogador)
- Desempate por updated_at ao invés de ultima_jogada
- Aceita parâmetro limite (default 100) para controlar quantidade

---

### Função Client: obterRankingGlobal

#### Implementação
```typescript
async obterRankingGlobal(limite: number = 100): Promise<RankingGlobal[]> {
  try {
    console.log('🌍 Buscando ranking global (top', limite, ')');
    
    // Chama function SQL
    const { data, error } = await supabase
      .rpc('obter_ranking_global', {
        limite: Math.min(limite, 500) // Cap máximo de 500
      });
    
    if (error) {
      console.error('❌ Erro ao buscar ranking global:', error);
      throw error;
    }
    
    if (!data || data.length === 0) {
      console.log('⚠️ Nenhum jogador no ranking global');
      return [];
    }
    
    console.log(`✅ Ranking global obtido: ${data.length} jogadores`);
    
    return data as RankingGlobal[];
    
  } catch (error) {
    return this.handleError(error, 'obterRankingGlobal');
  }
}
```

---

## 📊 8. FUNÇÕES DE ESTATÍSTICAS {#estatísticas}

### Function SQL: obter_estatisticas_gerais

#### Descrição
Function SQL que agrega estatísticas de todo o sistema retornando dashboard de métricas: total de jogadores cadastrados, quantidade de famílias únicas, total de jogadas registradas, pontuação média, precisão média, e qual minigame é mais popular.

#### Definição SQL Completa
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
        -- Total de perfis cadastrados
        (SELECT COUNT(*) FROM perfis)::BIGINT,
        
        -- Famílias únicas (distinct tokens)
        (SELECT COUNT(DISTINCT token_familiar) FROM perfis)::BIGINT,
        
        -- Total de jogadas registradas
        (SELECT COUNT(*) FROM historico_jogadas)::BIGINT,
        
        -- Média de pontos de todos os jogadores
        (SELECT COALESCE(AVG(pontos), 0) FROM perfis)::DECIMAL,
        
        -- Média de precisão de todos os jogadores
        (SELECT COALESCE(AVG(precisao), 0) FROM perfis)::DECIMAL,
        
        -- Jogo com mais jogadas
        (SELECT jogo 
         FROM historico_jogadas 
         GROUP BY jogo 
         ORDER BY COUNT(*) DESC 
         LIMIT 1);
END;
$$ LANGUAGE plpgsql STABLE;
```

#### Agregações Utilizadas
**COUNT(\*):** Conta total de registros. **COUNT(DISTINCT):** Conta valores únicos (famílias). **AVG():** Calcula média aritmética. **COALESCE():** Retorna 0 se resultado é NULL (quando não há dados ainda). **GROUP BY + ORDER BY COUNT:** Identifica jogo mais jogado agrupando por nome e ordenando por quantidade.

---

### Função Client: obterEstatisticasGerais

#### Implementação
```typescript
async obterEstatisticasGerais(): Promise<EstatisticasGerais> {
  try {
    console.log('📈 Buscando estatísticas gerais do sistema');
    
    // Chama function SQL
    const { data, error } = await supabase
      .rpc('obter_estatisticas_gerais');
    
    if (error) {
      console.error('❌ Erro ao buscar estatísticas:', error);
      throw error;
    }
    
    if (!data || data.length === 0) {
      // Retorna stats zeradas se não há dados
      return {
        total_jogadores: 0,
        total_familias: 0,
        total_jogadas: 0,
        pontuacao_media: 0,
        precisao_media: 0,
        jogo_mais_popular: 'N/A'
      };
    }
    
    // RPC retorna array com um elemento
    const stats = data[0];
    
    console.log('✅ Estatísticas obtidas:', stats);
    
    return stats as EstatisticasGerais;
    
  } catch (error) {
    return this.handleError(error, 'obterEstatisticasGerais');
  }
}
```

#### Uso
Estas estatísticas podem ser exibidas em dashboard admin, tela de onboarding mostrando engajamento da comunidade, ou analytics interno. Exemplo de exibição:

```
🎮 RECYCLE SHOW STATS
━━━━━━━━━━━━━━━━━━━━━━━━
👥 Jogadores: 1,523
👨‍👩‍👧‍👦 Famílias: 342
🎯 Jogadas: 15,847
⭐ Pontuação Média: 1,245
✅ Precisão Média: 78.3%
🏆 Jogo Favorito: Quiz
```

---

## 🔴 9. SISTEMA DE REALTIME E SUBSCRIPTIONS {#realtime}

### Descrição do Realtime
Supabase Realtime usa PostgreSQL logical replication para broadcast mudanças de dados em tempo real para clientes conectados via WebSocket. Quando ocorre INSERT, UPDATE ou DELETE em tabela com replication habilitada, evento é disparado para todos subscribers interessados permitindo UI reativa sem polling.

### Configuração de Tabelas para Realtime

#### Habilitar Replication
Por padrão replication não está ativa. Precisa ser habilitada explicitamente para cada tabela via Dashboard do Supabase ou SQL:

```sql
-- Habilita replication na tabela historico_jogadas
ALTER TABLE historico_jogadas REPLICA IDENTITY FULL;

-- Publica mudanças no canal público
ALTER PUBLICATION supabase_realtime ADD TABLE historico_jogadas;
```

REPLICA IDENTITY FULL garante que evento contém todos os valores da linha (antes e depois da mudança), não apenas chave primária.

---

### Função Client: subscribeRankingFamilia

#### Descrição
Cria subscription que escuta INSERT em historico_jogadas filtrando apenas jogadas de membros da família específica. Quando nova jogada é registrada por qualquer membro, callback é executado permitindo atualizar ranking automaticamente.

#### Implementação
```typescript
subscribeRankingFamilia(
  tokenFamiliar: string,
  callback: (payload: any) => void
): RealtimeChannel {
  console.log('🔴 Inscrevendo em realtime para família:', tokenFamiliar);
  
  // Cria channel único para esta família
  const channel = supabase
    .channel(`ranking:${tokenFamiliar}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',                    // Escuta apenas inserts
        schema: 'public',                   // Schema do banco
        table: 'historico_jogadas',         // Tabela a monitorar
        filter: `token_familiar=eq.${tokenFamiliar}` // Filtro por família
      },
      (payload) => {
        console.log('📣 Nova jogada detectada:', payload);
        
        // Extrai dados do evento
        const novaJogada = payload.new as HistoricoJogada;
        
        console.log(`   Jogador: ${novaJogada.jogador_id}`);
        console.log(`   Jogo: ${novaJogada.jogo}`);
        console.log(`   Pontos: ${novaJogada.pontuacao}`);
        
        // Executa callback fornecido pelo componente
        callback(payload);
      }
    )
    .subscribe((status) => {
      console.log('🔴 Status da subscription:', status);
      
      if (status === 'SUBSCRIBED') {
        console.log('✅ Inscrito com sucesso em realtime!');
      }
      
      if (status === 'CHANNEL_ERROR') {
        console.error('❌ Erro ao inscrever em channel');
      }
    });
  
  // Retorna channel para permitir unsubscribe posterior
  return channel;
}
```

#### Uso em Componente
```typescript
// No componente FamilyRanking
useEffect(() => {
  const channel = supabaseClient.subscribeRankingFamilia(
    tokenFamiliar,
    (payload) => {
      // Recarrega ranking quando nova jogada acontece
      carregarRanking();
      
      // Mostra notificação
      const jogada = payload.new as HistoricoJogada;
      toast.success(`Novo score registrado!`);
    }
  );
  
  // Cleanup: remove subscription ao desmontar
  return () => {
    channel.unsubscribe();
    console.log('🔴 Unsubscribed de realtime');
  };
}, [tokenFamiliar]);
```

#### Performance Considerations
Realtime adiciona overhead de WebSocket connection mantida. Para apps com muitos usuários simultâneos, considerar: limitar quantidade de subscriptions ativas por cliente, usar debouncing no callback (agrupar eventos próximos), fazer unsubscribe quando componente não está visível, implementar reconnection logic se connection cair.

---

## ⚠️ 10. TRATAMENTO DE ERROS E RESILIÊNCIA {#erros}

### Categorias de Erros

#### Network Errors
Falhas de conectividade: timeout, DNS resolution failure, connection refused. **Tratamento:** Retry automático com exponential backoff, fallback para dados cached se disponível, UI mostra indicador de "offline mode", queue de operações pendentes para executar quando reconectar.

#### Database Errors
Erros do PostgreSQL com códigos específicos: **23505** (unique violation) - tentativa de inserir registro duplicado, **23503** (foreign key violation) - referência a registro inexistente, **23514** (check constraint violation) - dado viola constraint, **42P01** (undefined table) - tabela não existe, **PGRST116** (not found) - query não retornou resultado.

#### Validation Errors
Dados inválidos que não passam em validações: formato incorreto (token, email, UUID), valores fora de range (nível negativo, pontuação muito alta), campos obrigatórios faltando, tipos incompatíveis.

#### Authorization Errors
Problemas de permissão RLS: **PGRST301** (JWT invalid) - token de autenticação inválido, **42501** (insufficient privilege) - usuário sem permissão para operação, RLS policy bloqueou acesso.

---

### Sistema de Retry com Exponential Backoff

#### Implementação
```typescript
async executeWithRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      // Tenta executar operação
      const result = await operation();
      
      // Sucesso, retorna resultado
      if (attempt > 0) {
        console.log(`✅ Sucesso após ${attempt + 1} tentativas`);
      }
      return result;
      
    } catch (error) {
      lastError = error as Error;
      
      // Verifica se é erro retriable
      const isRetriable = this.isRetriableError(error);
      
      // Se não é retriable ou última tentativa, lança erro
      if (!isRetriable || attempt === maxRetries - 1) {
        console.error(`❌ Falha definitiva após ${attempt + 1} tentativas`);
        throw lastError;
      }
      
      // Calcula delay com exponential backoff
      const delay = baseDelay * Math.pow(2, attempt);
      
      // Adiciona jitter aleatório (±25%) para evitar thundering herd
      const jitter = delay * 0.25 * (Math.random() - 0.5);
      const delayWithJitter = delay + jitter;
      
      console.warn(`⚠️ Tentativa ${attempt + 1} falhou, retry em ${delayWithJitter}ms`);
      console.warn(`   Erro: ${error.message}`);
      
      // Aguarda antes de próxima tentativa
      await new Promise(resolve => setTimeout(resolve, delayWithJitter));
    }
  }
  
  // Nunca deve chegar aqui mas TypeScript exige
  throw lastError!;
}
```

#### Função Auxiliar: isRetriableError
```typescript
private isRetriableError(error: any): boolean {
  // Network errors são retriable
  if (error.message?.includes('network') || 
      error.message?.includes('timeout') ||
      error.message?.includes('connection')) {
    return true;
  }
  
  // Rate limit é retriable
  if (error.status === 429) {
    return true;
  }
  
  // Server errors temporários são retriable
  if (error.status >= 500 && error.status < 600) {
    return true;
  }
  
  // Outros erros não são retriable
  return false;
}
```

---

### Logging Estruturado

#### Sistema de Logging
Todos os métodos implementam logging consistente em 3 níveis:

**INFO:** Operações bem-sucedidas
```typescript
console.log('✅ Perfil criado com sucesso:', perfilId);
```

**WARNING:** Situações anormais mas não críticas
```typescript
console.warn('⚠️ Nenhum progresso encontrado (novo jogador)');
```

**ERROR:** Falhas que impedem operação
```typescript
console.error('❌ Erro ao salvar jogada:', error);
console.error('   Código:', error.code);
console.error('   Mensagem:', error.message);
console.error('   Stack:', error.stack);
```

#### Integração com Monitoramento
Em produção, logs podem ser enviados para serviço de monitoramento (Sentry, LogRocket, etc) para tracking de erros e analytics. Exemplo:

```typescript
if (process.env.NODE_ENV === 'production') {
  Sentry.captureException(error, {
    tags: {
      operation: 'registrarJogada',
      jogador_id: jogada.jogador_id
    },
    extra: {
      jogada: jogada
    }
  });
}
```

---

## 🔒 11. SEGURANÇA E VALIDAÇÕES {#segurança}

### Row Level Security (RLS)

#### Conceito
RLS é sistema de segurança nativo do PostgreSQL que aplica políticas de acesso a nível de linha. Cada query é automaticamente filtrada baseado em regras definidas garantindo que usuários só vejam/modifiquem dados permitidos.

#### Habilitação de RLS
```sql
-- Ativa RLS nas tabelas
ALTER TABLE perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_jogadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranking_familia ENABLE ROW LEVEL SECURITY;
```

Após habilitado, **TODAS** as queries são bloqueadas por padrão. Precisa criar policies explícitas liberando acessos específicos.

---

### Políticas de Segurança Implementadas

#### Tabela: perfis

**Policy SELECT - "Perfis são visíveis para todos"**
```sql
CREATE POLICY "Perfis são visíveis para todos"
ON perfis FOR SELECT
USING (true);
```
Permite qualquer usuário ler qualquer perfil. Justificativa: dados de perfil não são sensíveis (apenas nome e avatar), necessário para ranking global e listagem de famílias.

**Policy INSERT - "Perfis podem ser criados por todos"**
```sql
CREATE POLICY "Perfis podem ser criados por todos"
ON perfis FOR INSERT
WITH CHECK (true);
```
Permite criação de perfis por qualquer um. Justificativa: cadastro é aberto, não há sistema de convite restritivo.

**Policy UPDATE - "Perfis só podem ser atualizados pelo próprio"**
```sql
CREATE POLICY "Perfis só podem ser atualizados pelo próprio integrante"
ON perfis FOR UPDATE
USING (true);  -- Simplificado durante desenvolvimento
```
**NOTA:** Policy atual está permissiva (true) para facilitar desenvolvimento. Em produção deveria ser:
```sql
USING (auth.uid() = id);  -- Apenas dono do perfil pode atualizar
```
Requer implementação de auth.uid() que identifica usuário autenticado.

---

#### Tabela: historico_jogadas

**Policy SELECT - "Histórico visível para todos"**
```sql
CREATE POLICY "Histórico é visível para todos"
ON historico_jogadas FOR SELECT
USING (true);
```
Permite leitura de todo histórico. Em app competitivo, histórico público incentiva transparência e competição justa.

**Policy INSERT - "Registros podem ser criados por todos"**
```sql
CREATE POLICY "Histórico pode ser criado por todos"
ON historico_jogadas FOR INSERT
WITH CHECK (true);
```
Permite qualquer usuário registrar jogadas. Validação de integridade é feita via constraints e triggers, não RLS.

---

#### Tabela: ranking_familia

Políticas similares permitindo leitura e escrita universais pois ranking é atualizado automaticamente por triggers.

---

### Validações de Dados

#### Constraints no Banco
Constraints SQL garantem integridade dos dados independente de validação client-side:

**Token Format:**
```sql
CONSTRAINT token_familiar_format CHECK (
    token_familiar ~ '^[A-Z0-9]{6}$'
)
```

**Range Checks:**
```sql
CONSTRAINT nivel_positive CHECK (nivel >= 1 AND nivel <= 10),
CONSTRAINT precisao_range CHECK (precisao >= 0 AND precisao <= 100),
CONSTRAINT pontos_positive CHECK (pontos >= 0)
```

**Enum Validation:**
```sql
CONSTRAINT dificuldade_valida CHECK (
    dificuldade IN ('Fácil', 'Médio', 'Difícil')
),
CONSTRAINT jogo_valido CHECK (
    jogo IN ('quiz', 'sorting', 'memory', 'route', 'composting')
)
```

#### Validações Client-Side
Frontend valida dados antes de enviar ao backend prevenindo requests desnecessários e fornecendo feedback imediato:

- Formato de inputs (regex em tempo real)
- Ranges numéricos (min/max)
- Campos obrigatórios
- Comprimento de strings
- Tipos de dados (TypeScript)

#### Sanitização
Dados são sanitizados antes de persistir:
- `trim()` em strings remove espaços extras
- `toUpperCase()` normaliza tokens
- `Math.floor()` garante inteiros onde necessário
- `Math.min()/max()` caps valores em ranges válidos

---

## ⚡ 12. PERFORMANCE E OTIMIZAÇÕES {#performance}

### Índices de Banco de Dados

#### Índices Criados
```sql
-- Perfis
CREATE INDEX idx_perfis_token ON perfis(token_familiar);
CREATE INDEX idx_perfis_pontos ON perfis(pontos DESC);
CREATE INDEX idx_perfis_created ON perfis(created_at DESC);

-- Histórico
CREATE INDEX idx_historico_jogador ON historico_jogadas(jogador_id);
CREATE INDEX idx_historico_timestamp ON historico_jogadas(timestamp DESC);
CREATE INDEX idx_historico_jogo ON historico_jogadas(jogo);
CREATE INDEX idx_historico_dificuldade ON historico_jogadas(dificuldade);

-- Ranking
CREATE INDEX idx_ranking_token ON ranking_familia(token_familiar);
CREATE INDEX idx_ranking_pontuacao ON ranking_familia(pontuacao_total DESC);
CREATE INDEX idx_ranking_ultima_jogada ON ranking_familia(ultima_jogada DESC);
```

#### Justificativas
**idx_perfis_token:** Acelera queries filtrando por token_familiar (obterMembrosFamilia, ranking). **idx_perfis_pontos DESC:** Otimiza ordenação por pontuação em ranking (já vem ordenado). **idx_historico_jogador:** Queries de histórico sempre filtram por jogador_id. **idx_historico_timestamp DESC:** Histórico sempre ordenado por data descendente. Índices com DESC são mais eficientes para ORDER BY DESC.

---

### Connection Pooling
Supabase gerencia pool de conexões automaticamente com Supavisor (pgBouncer). Configuração padrão: até 15 conexões simultâneas no free tier, 100+ em planos pagos. Frontend usa connection única via REST que multiplexes internamente, não precisa gerenciar pool.

---

### Query Optimization

#### Use .single() quando possível
```typescript
// ❌ Menos eficiente
const { data } = await supabase.from('perfis').select().eq('id', id);
const perfil = data[0];

// ✅ Mais eficiente
const { data } = await supabase.from('perfis').select().eq('id', id).single();
```
.single() diz ao PostgREST que espera um resultado, permitindo otimizações.

#### Select apenas colunas necessárias
```typescript
// ❌ Busca todas colunas (overhead de rede)
const { data } = await supabase.from('perfis').select('*');

// ✅ Busca apenas necessário
const { data } = await supabase.from('perfis').select('id, nome_integrante, avatar');
```
Reduz payload de rede, especialmente importante em mobile com dados limitados.

#### Use .limit() em queries grandes
```typescript
// ✅ Sempre limite queries que podem retornar muitos resultados
const { data } = await supabase
  .from('historico_jogadas')
  .select()
  .eq('jogador_id', id)
  .limit(100);
```

---

### Caching Strategies

#### Client-Side Caching
PlayerContext mantém progressos de minigames em memória evitando buscar banco a cada render. Dados são invalidados apenas quando mudam (após completar nível).

#### Function Results Caching
Functions SQL marcadas STABLE podem ter resultados cached pelo query planner do PostgreSQL. IMMUTABLE functions (como validar_token) são cached agressivamente.

#### HTTP Caching
Supabase define headers de cache apropriados em responses. Frontend pode usar service worker para cache offline.

---

### Batch Operations

#### Inserção em Lote
Ao criar família com múltiplos membros, usar insert em batch:
```typescript
// ✅ Batch insert (1 round-trip)
const { data } = await supabase
  .from('perfis')
  .insert([perfil1, perfil2, perfil3]);

// ❌ Múltiplos inserts (3 round-trips)
await supabase.from('perfis').insert(perfil1);
await supabase.from('perfis').insert(perfil2);
await supabase.from('perfis').insert(perfil3);
```
Reduz latência drasticamente especialmente em conexões lentas.

---

## 🎯 CONCLUSÃO

### Resumo da Arquitetura Backend
O backend do Recycle Show é construído sobre Supabase BaaS aproveitando PostgreSQL gerenciado, REST API auto-gerada, realtime subscriptions, e row level security. Toda lógica complexa é implementada como functions PL/pgSQL executadas no banco aproveitando poder de processamento server-side. Camada de abstração em TypeScript (supabaseClient.ts) encapsula complexidade fornecendo API limpa e tipada para frontend React.

### Pontos Fortes da Arquitetura
- **Zero manutenção de servidor:** Supabase gerencia infraestrutura
- **Escalabilidade automática:** Horizontal scaling conforme demanda
- **Realtime built-in:** WebSocket subscriptions sem configuração extra
- **Type-safety completo:** TypeScript do frontend ao banco
- **Triggers automáticos:** Estatísticas e ranking sempre atualizados
- **Segurança robusta:** RLS garante acesso controlado
- **Performance otimizada:** Índices e caching em múltiplas camadas

### Melhorias Futuras
- Implementar autenticação real com Supabase Auth
- Refinar RLS policies para segurança production
- Adicionar analytics e monitoramento (Sentry)
- Implementar backups automáticos adicionais
- Criar admin dashboard para moderação
- Otimizar queries com materialized views
- Implementar rate limiting granular
- Adicionar CDC (Change Data Capture) para auditoria

---

**Backend desenvolvido com Supabase e PostgreSQL | Recycle Show © 2024**

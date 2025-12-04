# 📱 RECYCLE SHOW - DOCUMENTAÇÃO DO FRONTEND

**Projeto:** Recycle Show - Sistema Gamificado de Gestão de Resíduos Urbanos  
**Versão:** 2.0  
**Tecnologias:** React, TypeScript, Tailwind CSS, Supabase  
**Público-Alvo:** Jovens (12-18 anos) e suas famílias  
**Data:** Dezembro de 2024

---

## 📋 ÍNDICE

1. [Visão Geral do Sistema](#visão-geral)
2. [Arquitetura Frontend](#arquitetura)
3. [Componente Principal (App.tsx)](#app-principal)
4. [Sistema de Autenticação](#autenticação)
5. [Sistema de Contexto de Jogador](#contexto-jogador)
6. [Minigames](#minigames)
7. [Sistema de Ranking](#ranking)
8. [Perfil do Usuário](#perfil)
9. [Guia de Reciclagem](#guia)
10. [Componentes de UI](#componentes-ui)
11. [Bibliotecas e Utilitários](#bibliotecas)
12. [Fluxo de Dados](#fluxo-dados)

---

## 🎯 1. VISÃO GERAL DO SISTEMA {#visão-geral}

### Descrição Geral
O Recycle Show é uma aplicação web completa e altamente interativa desenvolvida para educar jovens e famílias sobre gestão de resíduos urbanos através de gamificação. O sistema permite que famílias criem grupos, onde cada membro possui seu próprio perfil com estatísticas individuais, competindo em cinco minigames educativos com progressão de 10 níveis cada. A arquitetura é baseada em React com TypeScript para type-safety, utilizando Tailwind CSS para estilização moderna e responsiva, e Supabase como backend-as-a-service para persistência de dados em tempo real.

### Objetivos do Frontend
O frontend foi projetado para oferecer uma experiência de usuário fluida, intuitiva e engajante. Implementa um sistema de navegação por tabs para acesso rápido às diferentes seções (Minigames, Ranking, Perfil, Guia), utiliza sistema de autenticação baseado em tokens familiares de 6 caracteres, gerencia estado global através de Context API, e sincroniza progresso em tempo real com o banco de dados Supabase. Toda a interface segue a paleta de cores da reciclagem (verde, azul, amarelo, vermelho, cinza) para reforçar o tema educativo.

### Principais Funcionalidades
- **Sistema de Famílias:** Criação de famílias com token único de 6 caracteres (A-Z, 0-9), permitindo múltiplos membros por família
- **Autenticação Simplificada:** Login sem senha usando apenas token familiar e seleção de perfil
- **Perfis Individuais:** Cada membro tem avatar personalizado (emoji), estatísticas próprias e progresso independente
- **Cinco Minigames:** Quiz de Conhecimento, Separação de Resíduos, Rota de Coleta, Memória Ecológica, Compostagem Inteligente
- **Sistema de Progressão:** 10 níveis por minigame com dificuldade crescente e desbloqueio sequencial
- **Ranking Familiar:** Competição em tempo real entre membros da mesma família
- **Persistência:** Todo progresso salvo automaticamente no Supabase

---

## 🏗️ 2. ARQUITETURA FRONTEND {#arquitetura}

### Estrutura de Diretórios
```
/
├── App.tsx                          # Componente raiz da aplicação
├── components/                      # Componentes React reutilizáveis
│   ├── AuthScreenSupabase.tsx      # Tela de login/registro
│   ├── PlayerContextSupabase.tsx   # Context API para estado global
│   ├── Minigames.tsx               # Hub de seleção de minigames
│   ├── QuizGame.tsx                # Minigame: Quiz de Conhecimento
│   ├── SortingGame.tsx             # Minigame: Separação de Resíduos
│   ├── RouteGame.tsx               # Minigame: Rota de Coleta
│   ├── MemoryGame.tsx              # Minigame: Jogo da Memória
│   ├── CompostingGame.tsx          # Minigame: Compostagem Inteligente
│   ├── FamilyRanking.tsx           # Sistema de ranking familiar
│   ├── UserProfile.tsx             # Perfil e estatísticas do jogador
│   ├── RecyclingGuide.tsx          # Guia educativo de reciclagem
│   ├── GameCard.tsx                # Card de apresentação de minigame
│   ├── GameOverScreen.tsx          # Tela de resultado pós-jogo
│   ├── Logo.tsx                    # Logo do Recycle Show
│   ├── DatabaseSetupAlert.tsx      # Alerta de configuração do BD
│   ├── DatabaseStatusBanner.tsx    # Banner de status da conexão
│   └── ui/                         # Componentes de UI reutilizáveis
├── lib/                            # Bibliotecas e utilitários
│   ├── supabaseClient.ts           # Cliente Supabase com funções CRUD
│   ├── gameUtils.ts                # Utilitários de jogos e avatares
│   ├── mockData.ts                 # Dados mock para minigames
│   └── usePendingMoves.ts          # Hook para movimentos pendentes
├── styles/                         # Estilos globais
│   └── globals.css                 # CSS global com tema Tailwind
└── utils/                          # Utilitários gerais
    └── supabase/                   # Configurações do Supabase
        └── info.tsx                # Credenciais do Supabase
```

### Padrões de Desenvolvimento
O projeto segue padrões modernos de React: componentes funcionais com hooks (useState, useEffect, useContext), TypeScript para tipagem estática garantindo menos erros em runtime, Context API para compartilhamento de estado entre componentes sem prop drilling, e composição de componentes para reusabilidade máxima. Todos os componentes seguem o princípio de responsabilidade única, facilitando manutenção e testes.

---

## 🚀 3. COMPONENTE PRINCIPAL (App.tsx) {#app-principal}

### Descrição
O App.tsx é o coração da aplicação, funcionando como componente raiz que orquestra toda a lógica de autenticação, navegação e gerenciamento de estado global. Este componente controla o fluxo principal do usuário: se está autenticado ou não, qual jogador está ativo, qual aba está selecionada, e coordena a comunicação entre todos os subcomponentes. É responsável por persistir a sessão do usuário no localStorage e restaurá-la automaticamente ao recarregar a página.

### Estados Principais
```typescript
// Dados da sessão e autenticação
const [tokenFamiliar, setTokenFamiliar] = useState<string | null>(null);
const [currentPlayer, setCurrentPlayer] = useState<Perfil | null>(null);
const [membros, setMembros] = useState<Perfil[]>([]);

// Navegação e UI
const [activeTab, setActiveTab] = useState('games');
const [loading, setLoading] = useState(true);

// Dialog de adicionar membro
const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
const [newMemberName, setNewMemberName] = useState('');
const [newMemberAvatar, setNewMemberAvatar] = useState('👨');
const [addingMember, setAddingMember] = useState(false);
const [addMemberError, setAddMemberError] = useState('');
```

### Função: Carregar Sessão Salva
Esta função é executada automaticamente quando o aplicativo inicia (useEffect com array de dependências vazio). Tenta recuperar o token familiar e o ID do jogador atual salvos no localStorage. Se ambos existirem, verifica no Supabase se o token ainda é válido, busca todos os membros da família, localiza o perfil do jogador ativo, e restaura toda a sessão. Se qualquer validação falhar (token inválido, jogador não encontrado), limpa todos os dados salvos e força novo login. Esta função garante persistência de sessão entre recarregamentos da página.

### Função: Realizar Login (handleLogin)
Chamada pelo componente AuthScreenSupabase quando um usuário faz login com sucesso. Recebe três parâmetros: o token familiar validado, o perfil do jogador selecionado, e a lista completa de membros da família. Atualiza os estados locais com esses dados, persiste o token e o ID do jogador no localStorage para futura recuperação automática, e automaticamente redireciona o usuário para a tela de minigames, permitindo começar a jogar imediatamente.

### Função: Trocar de Jogador (handleSwitchPlayer)
Permite trocar entre diferentes membros da família sem precisar fazer logout. Recebe o perfil do novo jogador como parâmetro, atualiza o currentPlayer local, salva o novo ID no localStorage. Em seguida, busca o perfil atualizado desse jogador no Supabase para garantir que está usando dados frescos (pontos, níveis, estatísticas mais recentes). Também recarrega a lista completa de membros para refletir qualquer mudança que possa ter ocorrido.

### Função: Adicionar Novo Membro (handleAddMember)
Abre um dialog modal onde usuários autenticados podem adicionar novos integrantes à família sem sair do app. Valida se o nome tem pelo menos 2 caracteres, chama a função criarPerfil do supabaseClient passando o token familiar atual, o nome e o avatar escolhido. Se bem-sucedido, recarrega a lista de membros atualizada, fecha o dialog, limpa os campos do formulário, e mostra notificação de sucesso via toast. Em caso de erro, exibe mensagem explicativa para o usuário.

### Função: Realizar Logout (handleLogout)
Desconecta o usuário atual do sistema. Limpa todos os estados locais (tokenFamiliar, currentPlayer, membros), remove os dados salvos do localStorage, reseta a aba ativa para 'games', e força o app a mostrar a tela de autenticação novamente. Não comunica com o backend porque não há sessão server-side, o logout é puramente client-side.

### Renderização Condicional Principal
O componente usa renderização condicional para decidir o que mostrar: se loading está true, exibe tela de carregamento com spinner e mensagem "Carregando...". Se não está carregando mas tokenFamiliar e currentPlayer são null, renderiza o componente AuthScreenSupabase (tela de login/registro). Se ambos existem (usuário autenticado), envolve todo o conteúdo principal com PlayerProviderSupabase (context provider) e renderiza o layout completo com header, tabs e conteúdo específico de cada aba.

### Layout do Header Autenticado
Quando autenticado, mostra um header fixo no topo contendo: Logo do Recycle Show à esquerda, informações do jogador atual no centro (avatar, nome, pontos totais), e um dropdown menu à direita. O dropdown é acionado clicando no avatar, oferecendo opções de trocar de jogador (abre modal com lista de membros), adicionar novo membro (abre dialog de cadastro), e sair (logout). Todo o header é responsivo, adaptando-se a diferentes tamanhos de tela.

### Sistema de Tabs de Navegação
Implementado com o componente Tabs do Radix UI, oferece quatro abas principais: Minigames (ícone Gamepad2, conteúdo Minigames.tsx), Ranking (ícone Trophy, conteúdo FamilyRanking.tsx), Meu Perfil (ícone User, conteúdo UserProfile.tsx), e Guia de Reciclagem (ícone BookOpen, conteúdo RecyclingGuide.tsx). A aba ativa é controlada pelo estado activeTab, permitindo navegação fluida sem recarregar a página. Cada TabsContent renderiza o componente correspondente recebendo props necessárias.

### Dialog de Adicionar Membro
Modal implementado com Dialog do Radix UI que aparece quando usuário clica em "Adicionar Membro" no dropdown. Contém formulário com dois campos: Input de texto para o nome do novo integrante (obrigatório, mínimo 2 caracteres), e grid de seleção de avatar com todos os avatares disponíveis da constante AVATARS. Botão de submit chama handleAddMember, mostra loading enquanto processa, exibe erro se falhar. Todo o dialog possui animações suaves de entrada/saída para melhor UX.

---

## 🔐 4. SISTEMA DE AUTENTICAÇÃO {#autenticação}

### Descrição do Componente AuthScreenSupabase
Componente responsável por toda a experiência de autenticação do usuário no Recycle Show. Apresenta interface dual com dois modos: Login (para famílias que já existem) e Criar Nova Família (para novos usuários). Utiliza sistema de autenticação baseado em tokens familiares ao invés de senhas tradicionais, simplificando o processo para o público jovem. O componente gerencia validações, comunicação com Supabase, feedback visual de erros, e transição suave para o app principal após autenticação bem-sucedida.

### Modos de Operação
O componente opera em dois modos distintos controlados pelo estado 'mode': **Modo Login** permite usuários existentes entrarem usando um token familiar de 6 caracteres (A-Z, 0-9), validando no banco se existe, mostrando membros da família, e permitindo seleção do jogador. **Modo Criar Família** permite novos usuários criarem uma família do zero, gerando automaticamente um token único, cadastrando múltiplos membros iniciais com nomes e avatares personalizados, e salvando tudo no Supabase antes de autenticar.

### Função: Validar e Fazer Login
Executada quando usuário clica em "Entrar" no modo login. Primeiro valida se o token tem exatamente 6 caracteres e contém apenas letras maiúsculas e números através de regex. Se válido, mostra loading e chama supabaseClient.tokenFamiliarExiste(token) para verificar se existe no banco. Se encontrado, busca todos os membros usando obterMembrosFamilia(token), atualiza estado local com a lista, e mostra interface de seleção de jogador. Se não encontrado ou ocorrer erro, exibe mensagem de erro clara para o usuário.

### Função: Selecionar Jogador
Após validar o token e carregar membros, usuário vê lista com avatar, nome e pontos de cada integrante. Ao clicar em um, a função setSeletedPlayer atualiza o estado local com o perfil escolhido, depois chama a prop onLogin passando token, perfil e membros. Esta prop é fornecida pelo App.tsx e finaliza o processo de autenticação, levando usuário para a tela principal autenticada.

### Função: Criar Nova Família
Processo multi-etapa para criação de família: coleta dados de múltiplos membros (nome e avatar para cada um), valida se há pelo menos um membro com nome válido, chama supabaseClient.gerarTokenFamiliar() que retorna token único gerado no backend. Para cada membro, chama criarPerfil(token, nome, avatar) criando registro no banco. Após todos criados, busca os perfis completos, automaticamente seleciona o primeiro membro como jogador ativo, e chama onLogin para autenticar. Todo o processo tem feedback visual de progresso e tratamento de erros.

### Sistema de Adição de Membros Iniciais
Durante criação de família, interface permite adicionar até 5 membros iniciais. Começa com um campo vazio. Botão "Adicionar Integrante" (ícone Plus) adiciona novo campo ao array. Cada campo tem Input para nome, grid de seleção de avatar com todos emojis disponíveis, e botão de remover (ícone X). Validação garante que pelo menos um membro tenha nome válido antes de permitir criação da família. Sistema previne duplicação de nomes dentro da mesma família.

### Validação de Token
Função utilitária que valida formato do token familiar: deve ter exatamente 6 caracteres, aceita apenas letras maiúsculas (A-Z) e números (0-9), usa regex `^[A-Z0-9]{6}$` para validação. Se usuário digitar letras minúsculas, automaticamente converte para maiúsculas. Mostra feedback visual instantâneo (borda vermelha se inválido, verde se válido). Validação acontece em tempo real enquanto usuário digita.

### Interface de Seleção de Avatar
Grid de avatares implementado com Tailwind CSS grid system mostrando todos os emojis disponíveis da constante AVATARS (em gameUtils.ts). Cada avatar é um botão clicável com tamanho grande (text-4xl), padding, borda, e hover effect. Avatar selecionado tem destaque visual com borda colorida e fundo diferenciado. Responsivo: mostra 6 colunas em desktop, 4 em tablet, 3 em mobile. Usado tanto na criação de família quanto ao adicionar membros posteriormente.

### Estados de Loading e Erro
Componente implementa states para gerenciar feedback ao usuário: `loadingLogin` indica que está validando token, `loadingCreate` indica que está criando família, `error` armazena mensagem de erro a ser exibida. Durante loading, botões de submit mostram spinner e texto "Processando...", ficando desabilitados. Erros são exibidos em Alert component vermelho com ícone de alerta. Sucesso é indicado com toast notification verde.

---

## 👤 5. SISTEMA DE CONTEXTO DE JOGADOR {#contexto-jogador}

### Descrição do PlayerContextSupabase
Implementa Context API do React para gerenciar e compartilhar o estado do jogador ativo globalmente na aplicação. Elimina necessidade de prop drilling (passar props por múltiplos níveis de componentes), permite que qualquer componente filho acesse dados do jogador atual e funções para atualizá-los. Também gerencia lista de progressos dos minigames em memória para performance, sincronizando com Supabase apenas quando necessário. É o sistema nervoso central que conecta todos os componentes do jogo.

### Interface PlayerContextType
Define a estrutura do contexto disponibilizado:
```typescript
interface PlayerContextType {
  currentPlayer: Perfil | null;           // Jogador ativo
  updatePlayer: (perfil: Perfil) => void; // Atualiza jogador
  progressoMinigames: ProgressoMinigame[]; // Lista de progressos
  carregarProgresso: () => Promise<void>;  // Busca do BD
  salvarProgresso: (progresso: ProgressoMinigame) => Promise<void>; // Salva no BD
  atualizarProgressoLocal: (progresso: ProgressoMinigame) => void;  // Atualiza memória
  obterProgressoPorJogo: (jogo: string) => ProgressoMinigame | undefined; // Helper
}
```

### Função: Carregar Progressos do Banco
Executada automaticamente quando context é montado e quando currentPlayer muda. Se há jogador autenticado, chama supabaseClient.obterProgressosMinigames(playerId) que retorna array com progresso de todos os minigames deste jogador. Atualiza estado local progressoMinigames com esses dados, permitindo acesso rápido sem consultar banco repetidamente. Se jogador sair (logout), limpa o array. Trata erros silenciosamente para não quebrar UX, logando no console.

### Função: Salvar Progresso no Banco (salvarProgresso)
Chamada pelos minigames quando jogador completa um nível ou atualiza estatísticas. Recebe objeto ProgressoMinigame com todos os dados (jogo, níveis desbloqueados, estrelas, melhor tempo, etc). Chama supabaseClient.salvarProgressoMinigame que faz upsert no banco (insere se não existe, atualiza se já existe). Após salvar com sucesso no banco, chama atualizarProgressoLocal para sincronizar o estado em memória. Se falhar, mostra toast de erro mas mantém dados locais até nova tentativa.

### Função: Atualizar Progresso Local (atualizarProgressoLocal)
Atualiza o array progressoMinigames em memória sem tocar no banco de dados, usado para feedback instantâneo na UI enquanto espera confirmação do backend. Recebe objeto ProgressoMinigame, encontra o índice no array pelo campo 'jogo', se encontrar substitui com novos dados, se não encontrar adiciona ao final. Esta separação entre estado local e banco permite UI responsiva mesmo com latência de rede, aplicando otimistic updates.

### Função: Obter Progresso por Jogo (obterProgressoPorJogo)
Função helper que facilita acesso ao progresso de um minigame específico. Recebe string com nome do jogo ('quiz', 'sorting', 'memory', 'route', 'composting'), procura no array progressoMinigames usando Array.find(), retorna o objeto completo se encontrar ou undefined se não. Componentes de minigame usam isso para determinar qual nível está desbloqueado, quantas estrelas o jogador tem, etc.

### Função: Atualizar Perfil do Jogador (updatePlayer)
Permite atualização do perfil do jogador ativo (nome, avatar, pontos, estatísticas). Recebe objeto Perfil completo com novos dados, atualiza estado currentPlayer localmente para reflexo imediato na UI. Não salva automaticamente no banco - componentes que usam devem chamar explicitamente funções do supabaseClient para persistir. Usado principalmente quando App.tsx recarrega dados frescos do banco após ações importantes.

### Provider e Consumo
PlayerProviderSupabase é o componente que envolve a árvore de componentes filhos, disponibilizando o contexto. App.tsx o usa envolvendo todo conteúdo autenticado. Componentes filhos consomem usando usePlayer() hook customizado que retorna o contexto completo. Exemplo de uso: `const { currentPlayer, salvarProgresso, obterProgressoPorJogo } = usePlayer();`. Se tentar usar fora do Provider, hook lança erro orientando sobre uso correto.

---

## 🎮 6. MINIGAMES {#minigames}

### Hub de Minigames (Minigames.tsx)

#### Descrição Geral
Componente que funciona como tela de seleção dos cinco minigames disponíveis no Recycle Show. Exibe cards grandes e coloridos representando cada jogo, mostrando informações sobre níveis desbloqueados, estrelas conquistadas, e permitindo iniciar o jogo escolhido. Também gerencia a tela de jogo ativa e a transição de volta ao hub. Interface gamificada com visual atrativo para engajar o público jovem, usando as cores temáticas da reciclagem em cada card.

#### Função: Renderizar Cards de Jogos
Mapeia array de objetos GAMES contendo metadados de cada minigame (id, nome, descrição, cor, ícone). Para cada jogo, renderiza GameCard component passando props com: dados do jogo, progresso atual do jogador buscado via obterProgressoPorJogo, callback onPlay para iniciar o jogo. Os cards são organizados em grid responsivo que adapta quantidade de colunas baseado no tamanho da tela (1 coluna mobile, 2 tablet, 3 desktop).

#### Função: Iniciar Minigame (onPlay)
Quando usuário clica em "Jogar" em um card, esta função é chamada recebendo o ID do jogo como parâmetro. Atualiza estado currentGame com este ID, fazendo componente renderizar condicionalmente o minigame específico ao invés do hub de seleção. Cada minigame tem sua própria lógica e interface, mas todos seguem mesmo padrão de props recebidas (nivelAtual, onComplete, onExit).

#### Função: Completar Nível (handleComplete)
Callback passado para cada minigame e executado quando jogador termina um nível. Recebe objeto com resultado da jogada: acertou ou errou, tempo gasto, pontos ganhos, nível jogado. Salva a jogada no histórico usando supabaseClient.registrarJogada, atualiza progresso do minigame desbloqueando próximo nível se aplicável, incrementa estrelas se foi bem-sucedido, atualiza pontos totais do jogador, e mostra tela de resultado com estatísticas. Todo este processo é atomic, revertendo mudanças se alguma etapa falhar.

#### Função: Sair do Minigame (handleExit)
Callback executado quando jogador clica em botão voltar durante um minigame ou após ver tela de resultado. Limpa estado currentGame voltando para null, fazendo componente renderizar novamente o hub de seleção. Garante que qualquer dado temporário do minigame é descartado, prevenindo vazamento de estado entre sessões de jogo diferentes.

---

### Quiz de Conhecimento (QuizGame.tsx)

#### Descrição do Minigame
Minigame educativo estilo quiz com perguntas de múltipla escolha sobre reciclagem e gestão de resíduos. Apresenta uma pergunta por vez com 4 alternativas, jogador seleciona uma resposta e recebe feedback imediato se acertou ou errou. Cada nível tem 5 perguntas, dificuldade aumenta progressivamente nos níveis mais altos com perguntas mais específicas e técnicas. Perguntas são embaralhadas aleatoriamente a cada jogada para evitar memorização mecânica.

#### Função: Carregar Perguntas do Nível
Executada ao montar componente e quando muda de nível. Busca perguntas apropriadas do mockData.ts baseado no nivelAtual prop, filtrando por dificuldade (níveis 1-3 são fáceis, 4-7 médios, 8-10 difíceis). Embaralha ordem das perguntas usando algoritmo Fisher-Yates, também embaralha ordem das alternativas dentro de cada pergunta. Inicializa estados: perguntaAtual = 0, respostas = [], tempoInicio = Date.now().

#### Função: Selecionar Resposta
Quando usuário clica em uma alternativa, registra timestamp, calcula tempo de resposta (Date.now() - tempoInicio), verifica se resposta está correta comparando com pergunta.respostaCorreta, adiciona ao array respostas com {perguntaId, respostaEscolhida, correta, tempo}. Mostra feedback visual (verde se correto, vermelho se errado) por 1.5 segundos, durante este tempo desabilita seleção de outras alternativas. Após delay, automaticamente avança para próxima pergunta ou finaliza se era a última.

#### Função: Calcular Resultado Final
Executada após responder última pergunta. Conta total de acertos no array respostas, calcula porcentagem de acerto, soma tempo total gasto, determina pontuação baseada em acertos e bônus de velocidade (resposta rápida = mais pontos). Determina se passou de nível (precisa de pelo menos 60% de acerto). Monta objeto resultado completo e chama prop onComplete passando todos os dados para o componente pai processar e salvar no banco.

#### Sistema de Dicas (Hints)
Cada pergunta pode ter campo opcional 'dica' com informação adicional. Botão "Ver Dica" (ícone HelpCircle) aparece no canto da pergunta, ao clicar mostra tooltip com a dica usando Tooltip component. Usar dica não afeta pontuação, objetivo é educacional. Algumas perguntas mais difíceis sempre incluem dica, outras não tem para manter desafio. Sistema incentiva aprendizado ao invés de apenas testar conhecimento.

#### Interface de Progresso
Header fixo no topo mostra: número da pergunta atual (ex: "Pergunta 3 de 5"), barra de progresso visual preenchida proporcionalmente, timer contando tempo desde início da pergunta atual. Rodapé mostra botão "Sair" permitindo abandonar quiz a qualquer momento sem penalidade. Design limpo e sem distrações para foco máximo nas perguntas.

---

### Separação de Resíduos (SortingGame.tsx)

#### Descrição do Minigame
Minigame interativo de drag-and-drop onde jogador precisa arrastar resíduos para a lixeira correta baseado no tipo de material. Interface mostra 4-5 lixeiras coloridas representando categorias (Orgânico-verde, Reciclável-azul, Não Reciclável-cinza, Perigoso-vermelho, Vidro-amarelo) e itens aleatórios que aparecem um por vez ou em conjunto. Jogador arrasta cada item para lixeira correspondente, recebe pontos se acertar e penalidade se errar. Níveis mais altos introduzem mais itens simultâneos e categorias mais específicas.

#### Função: Inicializar Nível
Carrega dados do nível atual de mockData.ts contendo: array de itens disponíveis, quantidade de items por rodada, lixeiras habilitadas, tempo limite. Embaralha array de itens, seleciona quantidade apropriada aleatoriamente, reseta score e contador de erros. Cria array bins contendo configuração de cada lixeira (nome, cor, tipo de resíduo aceito). Inicializa biblioteca react-dnd para funcionalidade drag-and-drop, definindo tipos de arrasto permitidos.

#### Função: Detectar Drop (onDrop)
Callback executado quando usuário solta um item arrastado sobre uma lixeira. Recebe parâmetros: itemId (ID do item arrastado) e binType (tipo da lixeira de destino). Busca configuração completa do item no mockData, compara item.categoria com binType esperado. Se match correto, toca som de acerto, incrementa score, mostra animação de sucesso (confete ou checkmark verde), remove item da tela. Se errado, toca som de erro, incrementa contador de erros, mostra feedback visual negativo, item volta para posição original.

#### Função: Sistema de Dicas Contextuais
Ao arrastar um item, sistema mostra dica sutil destacando lixeiras potencialmente corretas com brilho suave. Não revela resposta direta, apenas orienta (ex: item de plástico faz lixeira Reciclável brilhar levemente). Se jogador erra 3 vezes consecutivas no mesmo item, dica fica mais óbvia destacando apenas a lixeira correta. Incentiva aprendizado por tentativa e erro com suporte progressivo.

#### Função: Completar Rodada
Quando todos os itens foram classificados corretamente, calcula score final: pontos base por item correto + bônus de precisão (menos erros = mais bônus) + bônus de velocidade (completar rápido). Determina classificação em estrelas (1-3) baseado em score e taxa de erro. Mostra tela de resultado com estatísticas detalhadas: acertos, erros, taxa de precisão, tempo total. Botão "Próxima Rodada" avança para novo conjunto de itens do mesmo nível, botão "Avançar Nível" desbloqueia nível seguinte se aplicável.

#### Implementação de Drag-and-Drop
Usa biblioteca react-dnd para funcionalidade drag-and-drop robusta com suporte touch para mobile. Cada item é wrapped em DraggableItem component que define tipo, dados carregados, e preview durante arrasto. Lixeiras são wrapped em DroppableTarget component que define tipos aceitos e callbacks onDrop. Sistema é totalmente acessível via teclado também: Tab para focar item, Enter para pegar, Setas para mover, Enter novamente para soltar.

---

### Rota de Coleta (RouteGame.tsx)

#### Descrição do Minigame
Puzzle estratégico onde jogador precisa traçar a rota mais eficiente para caminhão de lixo visitar todos os pontos de coleta em um mapa urbano simplificado. Interface mostra grid representando bairro com casas que precisam de coleta (marcadas com ícone de lixeira), caminhão em posição inicial, e obstáculos (edifícios, parques). Jogador clica em sequência nos pontos formando rota, sistema calcula distância total e eficiência, comparando com rota ótima. Níveis mais altos têm mapas maiores e mais pontos de coleta.

#### Função: Gerar Mapa do Nível
Baseado no nivelAtual, gera grid 2D com dimensões apropriadas (nível 1: 5x5, nível 10: 10x10). Posiciona aleatoriamente pontos de coleta garantindo distribuição balanceada pelo mapa, coloca obstáculos estrategicamente para criar desafio (jogador precisa contorná-los), define posição inicial do caminhão (geralmente canto inferior esquerdo), e marca posição final (aterro sanitário). Armazena tudo em array 2D para renderização e cálculos de pathfinding.

#### Função: Selecionar Ponto de Coleta
Quando jogador clica em um ponto de coleta não visitado, adiciona ao array rotaSelecionada mantendo ordem, desenha linha conectando último ponto selecionado ao novo, atualiza distância total somando distância Euclidiana entre pontos, verifica se rota passa por obstáculo (se sim, mostra aviso e penaliza score). Visual feedback: pontos visitados mudam cor para verde, linha da rota fica destacada em azul, distância atual é atualizada em tempo real no canto da tela.

#### Função: Calcular Eficiência da Rota
Após jogador visitar todos os pontos de coleta e clicar em "Finalizar Rota", sistema calcula: distância total percorrida, rota ótima usando algoritmo heurístico (aproximação do caixeiro viajante usando nearest neighbor), compara distância do jogador com ótima calculando eficiência (%). Pontuação baseada em eficiência: >=90% = 3 estrelas, 70-89% = 2 estrelas, 50-69% = 1 estrela, <50% = falha. Mostra estatísticas detalhadas e visualização comparativa das duas rotas.

#### Algoritmo de Pathfinding (Opcional)
Para níveis avançados, sistema pode calcular rota automaticamente usando algoritmo A* considerando obstáculos. Mostra animação do caminhão seguindo a rota selecionada pelo jogador, permite "replay" para ver diferenças entre rota escolhida e rota ótima. Componente educativo explica conceitos de otimização de rotas e impacto ambiental de coleta eficiente (menos distância = menos combustível = menos emissão).

#### Função: Refazer Rota
Botão "Recomeçar" permite jogador limpar rota atual e tentar de novo sem penalidade antes de finalizar. Reseta array rotaSelecionada, limpa linhas desenhadas no mapa, restaura cor original dos pontos de coleta. Número ilimitado de tentativas incentiva experimentação e aprendizado de estratégias de otimização.

---

### Jogo da Memória Ecológica (MemoryGame.tsx)

#### Descrição do Minigame
Clássico jogo da memória com tema ambiental onde jogador precisa encontrar pares de cartas relacionadas à reciclagem. Tabuleiro com grid de cartas viradas para baixo, cada par relaciona um item reciclável com sua categoria ou impacto ambiental (ex: garrafa plástica + tempo de decomposição 450 anos). Jogador vira duas cartas por vez tentando achar pares, quanto menos tentativas e menos tempo levar, maior a pontuação. Níveis iniciais têm menos pares (8 cartas), níveis finais chegam a 24 cartas com temas mais complexos.

#### Função: Embaralhar e Distribuir Cartas
Baseado em nivelAtual, seleciona tema apropriado de mockData.ts (ex: "Tempo de Decomposição", "Reciclagem vs Compostagem", "Impacto Ambiental"). Carrega pares correspondentes ao tema, duplica cada item criando par, embaralha array completo usando Fisher-Yates garantindo distribuição aleatória. Cria objetos Card com {id, conteúdo, pareId, revelada, matched}, organiza em grid 4xN baseado em quantidade. Todas as cartas começam reveladas=false para não estragar surpresa.

#### Função: Revelar Carta (onCardClick)
Quando jogador clica em carta virada para baixo: valida se já não há duas cartas reveladas aguardando comparação, atualiza estado da carta para revelada=true disparando animação de flip CSS, adiciona carta ao array cartasSelecionadas. Se for segunda carta selecionada, automaticamente chama função de comparar após 0.5s delay permitindo jogador ver ambas. Previne clique na mesma carta duas vezes ou em cartas já matched.

#### Função: Comparar Pares
Executada automaticamente após seleção da segunda carta. Compara pareId de ambas cartas selecionadas, se match correto: marca ambas como matched=true, incrementa contador de pares encontrados, toca som de sucesso, adiciona pontos ao score, cartas ficam reveladas permanentemente com destaque verde. Se não match: aguarda 1 segundo mostrando cartas erradas, depois vira ambas de volta (revelada=false), incrementa contador de tentativas, toca som neutro. Limpa array cartasSelecionadas para permitir nova tentativa.

#### Função: Verificar Conclusão
Após cada par encontrado ou tentativa falha, verifica se todos os pares foram descobertos (cartasMatched.length === totalPares). Se sim, para timer, calcula score final baseado em: tempo total, número de tentativas, pontos bônus por memória excepcional (encontrar todos pares com mínimo de tentativas extras). Determina estrelas: tempo < 30s e tentativas < pares*1.5 = 3 estrelas, tempo < 60s = 2 estrelas, apenas completar = 1 estrela. Chama onComplete com resultado completo.

#### Sistema de Dicas
Após 5 tentativas sem sucesso, sistema oferece dica revelando temporariamente (2 segundos) dois pares corretos aleatórios que ainda não foram descobertos. Usar dica reduz pontuação final em 10%. Máximo de 2 dicas por nível. Botão "Usar Dica" só aparece após threshold de tentativas, incentivando esforço próprio antes de ajuda.

#### Animações e Feedback Visual
Cartas usam transform CSS para animação de flip 3D suave (0.6s duration). Ao encontrar par correto, cartas pulsam em verde e mostram checkmark. Ao errar, cartas tremem sutilmente antes de virar. Tabuleiro tem efeito parallax leve no fundo. Confete explode ao completar todos os pares. Toda interação tem resposta visual imediata mantendo jogador engajado.

---

### Compostagem Inteligente (CompostingGame.tsx)

#### Descrição do Minigame
Simulação interativa de composteira onde jogador aprende quais resíduos podem ser compostados e como manter equilíbrio ideal entre materiais "verdes" (ricos em nitrogênio) e "marrons" (ricos em carbono). Interface mostra composteira dividida em camadas, termômetro de calor indicando atividade microbiana, medidor de umidade, e fila de resíduos para adicionar. Jogador arrasta resíduos para composteira, sistema monitora proporção verde/marrom (ideal 2:1), temperatura (ideal 50-65°C), e umidade (ideal 40-60%). Níveis avançados introduzem pragas, mal-cheiro, e outros problemas reais de compostagem.

#### Função: Inicializar Composteira
Cria estado inicial da composteira com objetos monitorando: array de camadas (cada camada armazena itens adicionados), temperatura atual (começa em 20°C ambiente), umidade atual (começa em 30%), pH (neutro 7.0), timer de decomposição, contadores de material verde vs marrom. Define limites e regras para simulação física: temperatura aumenta com atividade microbiana, umidade evapora gradualmente, decomposição é mais rápida em condições ideais.

#### Função: Adicionar Resíduo à Composteira
Quando jogador arrasta resíduo para composteira: valida se item é compostável consultando mockData, se não compostável mostra feedback educativo explicando por quê (ex: "Plástico não se decompõe, polui o composto"), se compostável determina categoria (verde ou marrom), adiciona à camada superior da composteira, atualiza contadores de proporção, ajusta temperatura baseado em tipo (verdes esquentam mais), ajusta umidade (orgânicos úmidos aumentam), incrementa score. Sistema permite erros propositais para ensinar consequências.

#### Sistema de Monitoramento em Tempo Real
Timer executa a cada 2 segundos atualizando simulação: decrementa umidade gradualmente (evaporação natural), ajusta temperatura baseada em atividade microbiana e proporção de materiais, avança progresso de decomposição dos itens na composteira, verifica condições e gera eventos. Se temperatura muito alta (>70°C) mata microrganismos benéficos, se muito baixa (<40°C) decomposição lenta. Se umidade muito alta (>70%) gera mau cheiro, se muito baixa (<30%) decomposição para. Problemas aparecem como alertas na tela com instruções de correção.

#### Função: Resolver Problemas
Quando surgem problemas, interface mostra ações corretivas disponíveis: "Virar o Composto" (mistura camadas reduzindo temperatura), "Adicionar Serragem" (absorve umidade excessiva), "Regar Composto" (aumenta umidade se seco), "Adicionar Ativador" (acelera decomposição). Jogador seleciona ação adequada ao problema, sistema aplica efeitos nos medidores, mostra feedback se foi escolha correta. Resolver problema corretamente garante pontos bônus, ignorar problemas penaliza score e pode levar a falha do nível.

#### Função: Completar Ciclo de Compostagem
Nível é concluído quando tempo suficiente passou e todos os itens atingiram decomposição completa (depende de manter condições ideais). Sistema calcula qualidade do composto final (0-100) baseada em: proporção ideal de materiais mantida, temperatura média dentro de range ótimo, umidade adequada, pH balanceado, tempo total. Qualidade determina estrelas: >90 = 3 estrelas, 70-90 = 2 estrelas, 50-70 = 1 estrela, <50 = falha. Mostra estatísticas detalhadas e dicas para melhorar na próxima tentativa.

#### Componente Educativo
Durante gameplay, tooltips e pop-ups educativos aparecem explicando conceitos: diferença entre materiais verdes e marrons, papel de microrganismos na decomposição, importância da aeração, benefícios ambientais da compostagem (reduz lixo em aterros, cria adubo natural, reduz metano). Informações aparecem contextualmente relacionadas às ações do jogador, reforçando aprendizado prático.

---

## 🏆 7. SISTEMA DE RANKING {#ranking}

### Descrição do Componente FamilyRanking

#### Visão Geral
Componente que exibe ranking competitivo dos membros da família em tempo real. Interface mostra tabela ordenada por pontuação total, destacando posição de cada integrante, avatar, nome, pontos acumulados, taxa de precisão, e quando jogou pela última vez. Implementa três visualizações diferentes: Ranking Familiar (membros da família atual), Ranking Global (top 100 jogadores do sistema), e Estatísticas Gerais (dashboard com métricas agregadas). Design gamificado com pódio visual para top 3, medalhas, e animações para tornar competição mais engajante.

#### Função: Carregar Ranking Familiar
Executada quando componente monta e quando dados precisam ser atualizados. Chama supabaseClient.obterRankingFamilia(tokenFamiliar) que retorna array ordenado de membros. Para cada membro busca dados completos do perfil incluindo todas as estatísticas. Adiciona campo 'posicao' numerando sequencialmente (1º, 2º, 3º...). Destaca posição do jogador atual adicionando flag isCurrentPlayer para aplicar estilo diferenciado. Implementa refresh automático a cada 30 segundos para mostrar mudanças em tempo real quando múltiplos membros jogam simultaneamente.

#### Função: Carregar Ranking Global
Similar ao familiar mas busca jogadores de todas as famílias. Chama supabaseClient.obterRankingGlobal(limite=100) retornando top 100 pontuadores. Mostra também token familiar de cada jogador permitindo identificar famílias dominantes. Implementa paginação se houver mais de 100 jogadores, permitindo navegar por páginas. Usa virtualização para renderizar apenas registros visíveis otimizando performance com grandes datasets.

#### Componente: Pódio Visual
Para os 3 primeiros colocados, ao invés de linha de tabela normal, renderiza cards especiais maiores em layout de pódio: 2º lugar à esquerda, 1º lugar ao centro (mais alto e destacado), 3º lugar à direita. Cada card mostra avatar grande, nome em destaque, pontos com animação de contagem, medalha correspondente (🥇🥈🥉), e efeitos visuais especiais (brilho dourado no 1º). Restante do ranking aparece em tabela tradicional abaixo.

#### Função: Calcular Estatísticas Pessoais
Para cada jogador na tabela, além de dados básicos, calcula e exibe métricas avançadas: taxa de crescimento (comparação com semana anterior), jogo favorito (qual minigame mais jogou), streak atual (quantos dias consecutivos jogando), best score (maior pontuação em jogada única). Dados são obtidos analisando historico_jogadas no banco. Ícones indicadores ajudam visualizar se jogador está melhorando (seta verde para cima) ou estagnado (seta amarela horizontal).

#### Sistema de Filtros e Ordenação
Dropdown permite alternar critério de ordenação: por Pontos Total (padrão), por Taxa de Precisão (quem erra menos), por Total de Jogadas (mais ativo), por Última Atividade (mais recente). Cada critério reordena tabela mantendo animação suave de transição. Também permite filtrar por período: Hoje, Esta Semana, Este Mês, Todo Tempo. Filtros ajudam identificar diferentes tipos de campeões (mais preciso vs mais ativo vs maior pontuação).

#### Função: Atualização em Tempo Real
Usa Supabase Realtime para receber atualizações push quando qualquer membro da família completa jogada. Subscribe no canal do token_familiar, ao receber evento de nova jogada recarrega ranking automaticamente sem refresh manual. Mostra notificação toast discreta quando ranking muda (ex: "Maria subiu para 2º lugar!"). Animação suave reposiciona cards quando ordem muda.

---

## 👤 8. PERFIL DO USUÁRIO {#perfil}

### Descrição do Componente UserProfile

#### Visão Geral
Tela completa de perfil do jogador mostrando estatísticas detalhadas, histórico de performance, conquistas desbloqueadas, e permitindo editar informações pessoais (nome e avatar). Dividido em seções: header com avatar e resumo geral, cards de estatísticas principais, gráficos de evolução temporal, lista de conquistas, histórico recente de jogadas, e seção de edição. Design inspirado em dashboards de analytics moderno e limpo, usando charts visuais para dados quantitativos e ilustrações para conquistas.

#### Seção: Header e Informações Básicas
Topo do perfil exibe avatar grande e editável (ao clicar abre modal de seleção), nome do jogador também editável inline, emblema indicando tempo de cadastro (novo, veterano, lenda), e estatísticas resumidas em destaque: Total de Pontos (tamanho grande), Taxa de Precisão com barra visual (verde se >=80%, amarelo 60-80%, vermelho <60%), Total de Jogadas, e Tempo Total Jogado calculado somando todos os tempos de resposta. Botão "Editar Perfil" alterna modo de edição.

#### Função: Editar Avatar
Ao clicar no avatar, abre Dialog modal com grid de todos os avatares disponíveis (mesma interface usada em criação de conta). Seleção atualiza estado local imediatamente para preview, botão "Salvar" chama supabaseClient.atualizarPerfil passando novo avatar, atualiza banco de dados, atualiza contexto global para refletir em toda aplicação. Se falhar mostra erro e reverte para avatar anterior.

#### Função: Editar Nome
Clicar no nome transforma em Input field inline permitindo edição. Validação: mínimo 2 caracteres, máximo 30, sem caracteres especiais além de espaços e acentos. Teclar Enter ou clicar fora salva automaticamente, Esc cancela edição. Função de salvar chama supabaseClient.atualizarPerfil com novo nome, atualiza banco e contexto. Mostra loading spinner discreto durante salvamento.

#### Seção: Cards de Estatísticas Principais
Grid responsivo de cards mostrando métricas importantes: **Melhor Streak** (maior sequência de dias jogando consecutivamente), **Tempo Médio de Resposta** (em segundos, menor é melhor com código de cores), **Jogo Favorito** (qual minigame mais jogou com ícone e porcentagem), **Desempenho por Dificuldade** (3 mini cards mostrando taxa de acerto em Fácil/Médio/Difícil). Cada card tem ícone representativo, valor em destaque, e texto explicativo. Usa dados de desempenho_por_dificuldade JSON e historico_jogadas.

#### Seção: Gráficos de Evolução
Usa biblioteca Recharts para visualizações: **Gráfico de Linha** mostrando evolução de pontos ao longo do tempo (últimos 30 dias), eixo X = data, eixo Y = pontos totais, linha suave com gradiente preenchido abaixo. **Gráfico de Barras** comparando desempenho nos 5 minigames, cada barra com cor do respectivo jogo, valor = total de pontos ganhos naquele jogo. **Gráfico de Pizza** mostrando distribuição de tempo entre minigames, útil para identificar quais jogos jogador prefere.

#### Seção: Conquistas e Badges
Grid de cards de conquistas disponíveis no sistema (ex: "Primeira Vitória", "Mestre da Reciclagem", "Velocista", "Perfeccionista"). Conquistas desbloqueadas aparecem coloridas com animação sutil de brilho, bloqueadas em tons de cinza. Ao clicar em conquista mostra tooltip explicando como desbloquear e recompensa (pontos bônus, título especial). Sistema verifica automaticamente condições de desbloqueio após cada jogada, mostra modal celebratório quando nova conquista é obtida.

#### Seção: Histórico Recente de Jogadas
Tabela mostrando últimas 20 jogadas do usuário em ordem cronológica reversa (mais recente primeiro). Colunas: Data/Hora (formato amigável "há 5 minutos", "ontem"), Minigame (nome com ícone), Nível jogado, Resultado (acertou/errou com ícone checkmark ou X), Pontos ganhos, Tempo gasto. Linhas alternadas em cores claras para facilitar leitura. Implementa infinite scroll carregando mais 20 ao chegar no final. Botão "Exportar Histórico" permite baixar CSV completo.

#### Função: Calcular Estatísticas Derivadas
Muitas métricas exibidas não vêm diretamente do banco mas são calculadas em tempo real analisando historico_jogadas: streak é encontrado iterando histórico procurando maior sequência de datas consecutivas, jogo favorito conta ocorrências de cada tipo de jogo, gráficos agregam dados por dia/jogo. Cálculos são pesados então usam useMemo do React para cachear resultados e recalcular apenas quando historico muda.

---

## 📚 9. GUIA DE RECICLAGEM {#guia}

### Descrição do Componente RecyclingGuide

#### Visão Geral do Guia
Seção educativa e informativa do aplicativo fornecendo conhecimento completo sobre reciclagem, compostagem e gestão de resíduos. Organizado em sistema de tabs para fácil navegação entre tópicos: Lixeiras e Categorias, Materiais Recicláveis, Tempo de Decomposição, Como Compostar, Curiosidades Ecológicas. Conteúdo rico com textos explicativos, ilustrações, ícones, exemplos práticos e dicas acionáveis. Serve como material de referência durante jogos e fonte de aprendizado independente.

#### Tab: Lixeiras e Categorias
Exibe visualmente as 5 principais categorias de lixeiras com suas cores oficiais: **Orgânico** (verde - restos de alimentos biodegradáveis), **Reciclável** (azul - papel, plástico, metal, vidro processáveis), **Não Reciclável** (cinza - rejeitos sem reaproveitamento), **Perigoso** (vermelho - baterias, eletrônicos, químicos), **Vidro** (amarelo - garrafas, potes, cacos). Cada categoria tem card grande mostrando: ícone de lixeira colorida, nome, descrição detalhada, lista de exemplos do que vai (com checkmarks verdes), lista do que NÃO vai (com X vermelho), e dicas de preparação (ex: "lave embalagens antes de descartar").

#### Tab: Materiais Recicláveis
Grid de cards explicando reciclabilidade de materiais específicos: **Plásticos** (tipos 1-7, quais são recicláveis, identificação pelo código), **Papéis** (recicláveis vs não recicláveis, papel molhado contamina lote), **Metais** (alumínio infinitamente reciclável, economia de energia), **Vidros** (processo de reciclagem, cuidados com quebrados), **Orgânicos** (compostagem doméstica), **Eletrônicos** (e-waste, pontos de coleta especializados). Cada card tem ícone ilustrativo, porcentagem de reciclabilidade, impacto ambiental se não reciclado, e call-to-action de onde descartar corretamente.

#### Tab: Tempo de Decomposição
Interface interativa mostrando timeline visual de decomposição natural de diversos materiais no meio ambiente. Escala logarítmica de tempo (dias, meses, anos, séculos). Itens ordenados por tempo crescente: casca de banana (2-4 semanas), papel (3-6 meses), pano (6-12 meses), madeira pintada (13 anos), lata de alumínio (200 anos), garrafa plástica (450 anos), vidro (indeterminado - milhares de anos). Cada item tem ilustração, tempo exato, barra visual proporcional, e texto impactante sobre dano ambiental. Objetivo é conscientizar sobre importância da reciclagem.

#### Tab: Como Compostar
Guia passo-a-passo completo para compostagem doméstica: **Passo 1**: Escolher composteira adequada (comprada ou DIY com instruções), **Passo 2**: Identificar materiais verdes vs marrons com exemplos extensos, **Passo 3**: Montar camadas alternadas na proporção 2:1, **Passo 4**: Manter umidade e aeração com dicas práticas, **Passo 5**: Virar composto regularmente, **Passo 6**: Resolver problemas comuns (mau cheiro, moscas, lentidão), **Passo 7**: Colher e usar composto pronto. Inclui diagrama visual da composteira em corte transversal, checklist de manutenção semanal, e galeria de fotos mostrando evolução até composto final.

#### Tab: Curiosidades e Fatos
Lista de fatos interessantes e curiosidades sobre reciclagem e meio ambiente para engajar e educar: estatísticas impactantes (ex: "Reciclar 1 tonelada de papel salva 17 árvores"), inovações tecnológicas (plástico feito de algas, pavimento de garrafas pet), histórias de sucesso (cidades com 90% de taxa de reciclagem), comparações didáticas (energia economizada reciclando 1 lata = ligar TV por 3 horas). Cada curiosidade tem design de card atrativo com ícone, título chamativo, texto explicativo, e fonte/referência para fato checking.

#### Sistema de Busca Interna
Campo de busca no topo do guia permite usuário encontrar rapidamente informação específica. Busca em tempo real filtrando conteúdo de todas as tabs, destacando matches com background amarelo. Sugestões automáticas aparecem enquanto digita (ex: ao digitar "plásti" sugere "Plásticos Tipo 1", "Garrafa Plástica", "Tempo de Decomposição - Plástico"). Resultados são links clicáveis que levam direto para seção/tab correspondente.

#### Função: Marcar Favoritos
Usuário pode marcar conteúdos como favoritos clicando em ícone de estrela. Favoritos são salvos no localStorage associados ao ID do perfil. Nova tab "Meus Favoritos" mostra apenas conteúdos marcados para acesso rápido. Útil para guardar informações consultadas frequentemente durante gameplay ou para referência posterior.

---

## 🎨 10. COMPONENTES DE UI {#componentes-ui}

### Sistema de Design

#### Descrição Geral
A pasta /components/ui contém biblioteca completa de componentes de interface reutilizáveis baseados em Radix UI (headless components com acessibilidade integrada) e estilizados com Tailwind CSS. Todos os componentes seguem design system consistente definido em globals.css com tokens de cor temáticos da reciclagem. Componentes são composable, typesafe (TypeScript), e suportam variantes através de CVA (Class Variance Authority).

### Principais Componentes

#### Button (button.tsx)
Componente de botão altamente configurável usado em toda aplicação. Variantes de estilo: **default** (botão primário com cor do tema), **destructive** (vermelho para ações perigosas), **outline** (apenas borda, fundo transparente), **secondary** (cor secundária menos destacada), **ghost** (sem borda nem fundo, apenas hover), **link** (texto sublinhado como link). Tamanhos: **sm** (pequeno, 32px altura), **default** (médio, 36px), **lg** (grande, 40px), **icon** (quadrado para apenas ícone). Suporta ícones internos com espaçamento automático, estados disabled e loading (com spinner), e prop asChild para usar como wrapper de outro elemento.

#### Card (card.tsx)
Container padrão para agrupar conteúdo relacionado, mais usado em todo o app. Estrutura composable: **Card** (wrapper principal com borda e sombra), **CardHeader** (área superior, geralmente com título), **CardTitle** (h4 com estilo de título), **CardDescription** (p com cor secundária para subtítulo), **CardContent** (corpo principal com padding), **CardFooter** (rodapé com ações/botões), **CardAction** (ações no canto do header). Design responsivo, bordas arredondadas, suporta tema claro/escuro. Usado em: perfil de usuário, cards de minigames, ranking, guia.

#### Input (input.tsx)
Campo de entrada de texto base para todos os formulários. Suporta todos tipos HTML (text, email, password, number, etc), validação automática com estados aria-invalid mostrando borda vermelha, focus ring personalizado seguindo paleta do tema, placeholder com cor adequada, selection com cor do tema. Integra com biblioteca react-hook-form para validação complexa. Acessível via teclado, suporta disabled, readonly, required.

#### Label (label.tsx)
Legenda de campo baseado em Radix Label com associação automática via htmlFor para acessibilidade. Sincroniza estados disabled com input associado, suporta ícones inline, texto em negrito para destacar. Sempre usado em conjunto com Input, Select, Textarea para identificar propósito do campo ao usuário e screen readers.

#### Progress (progress.tsx)
Barra de progresso animada usada extensivamente nos minigames. Aceita value de 0 a 100 representando porcentagem, transição suave CSS entre valores, cor primária do tema para preenchimento, fundo semi-transparente. Usado para: progresso de nível nos minigames, loading de ações assíncronas, indicadores de quantidade (ex: quanto falta para próxima conquista).

#### Badge (badge.tsx)
Pequenos labels coloridos para categorização e status. Variantes: **default** (cor primária), **secondary** (cinza), **destructive** (vermelho para alertas), **outline** (apenas borda). Usado para: exibir nível do jogador, mostrar status (novo, completo, bloqueado), categorias de resíduos, tags em geral. Tamanho compacto, bordas muito arredondadas, suporta ícones inline.

#### Tabs (tabs.tsx)
Sistema de navegação por abas usado no layout principal e no guia de reciclagem. Componentes: **Tabs** (container), **TabsList** (barra de abas), **TabsTrigger** (botão de cada aba), **TabsContent** (conteúdo de cada aba). Apenas um content visível por vez, transição suave ao trocar, aba ativa tem destaque visual, integração com URL para deep linking opcional, acessível via teclado (Tab para focar, Arrows para navegar, Enter para ativar).

#### Dialog (dialog.tsx)
Modal que aparece centralmente sobre overlay escurecido, bloqueia interação com fundo. Componentes: **Dialog** (root), **DialogTrigger** (elemento que abre), **DialogContent** (conteúdo do modal), **DialogHeader/Title/Description** (seções do conteúdo), **DialogFooter** (área de ações). Usado para: trocar de jogador, adicionar membro, confirmações importantes, mostrar detalhes. Fecha ao clicar fora ou no botão X, Esc também fecha, trap focus dentro do modal, animações de zoom in/out.

#### Dropdown Menu (dropdown-menu.tsx)
Menu contextual que abre próximo ao trigger geralmente contendo lista de ações. Usado principalmente no avatar do header para ações do usuário (trocar jogador, logout). Componentes: **DropdownMenu** (root), **DropdownMenuTrigger** (botão que abre), **DropdownMenuContent** (wrapper de itens), **DropdownMenuItem** (cada ação), **DropdownMenuSeparator** (divisor visual). Posicionamento inteligente usando Popper.js evitando cortes de tela, suporta ícones e atalhos de teclado, fecha ao selecionar item ou clicar fora.

#### Alert (alert.tsx)
Caixa de aviso para mensagens importantes ao usuário. Variantes: **default** (informação neutra), **destructive** (erro/problema). Componentes: **Alert** (container), **AlertTitle** (título em negrito), **AlertDescription** (texto explicativo). Usado em: avisos de erro no login, mensagens de banco de dados não configurado, alertas de ações importantes. Suporta ícones que aparecem à esquerda do texto, role="alert" para acessibilidade.

#### Scroll Area (scroll-area.tsx)
Área com scrollbar customizada substituindo scrollbar nativa do browser. Mais bonita visualmente, consistente entre navegadores, suporta touch e scroll com mouse. Usado em: ranking com muitos jogadores, histórico de jogadas, lista de membros. Implementa virtualização quando necessário para performance com listas grandes.

#### Toaster (sonner.tsx)
Sistema de notificações toast (aquelas mensagens que aparecem no canto). Baseado em biblioteca Sonner. Tipos: success (verde), error (vermelho), info (azul), warning (amarelo). Aparece no canto superior direito, desaparece automaticamente após 3-5 segundos, suporta fila (múltiplos toasts sequenciais), pode ter ação (ex: "Desfazer"), animação suave de entrada/saída. Usado para feedback de ações: "Perfil atualizado!", "Erro ao salvar", "Novo nível desbloqueado!".

### Utilitários

#### cn Function (utils.ts)
Função utility mais usada em todo o projeto para merge condicional de classes CSS. Combina clsx (para classes condicionais) com tailwind-merge (resolve conflitos de Tailwind). Exemplo: `cn("bg-red-500", "bg-blue-500")` retorna "bg-blue-500" (último prevalece). Permite passar strings, objetos, arrays, undefined, fazendo merge inteligente. Todo componente UI aceita className prop que é mergeada com classes base usando cn.

---

## 📚 11. BIBLIOTECAS E UTILITÁRIOS {#bibliotecas}

### supabaseClient.ts - Cliente de Banco de Dados

#### Descrição
Camada de abstração completa para comunicação com Supabase (PostgreSQL como backend). Exporta classe SupabaseClient instanciada como singleton com métodos CRUD tipados para todas as operações de banco. Gerencia autenticação, conexão, queries, mutations, realtime subscriptions, tratamento de erros, e retry logic. Toda comunicação com banco passa por este módulo centralizando lógica de persistência.

#### Funções de Conexão
**verificarConexao()**: Testa conectividade com Supabase tentando query simples, retorna objeto com {conectado: boolean, tabelasExistem: boolean, mensagem: string, detalhes?: string}. Detecta diferentes tipos de erro: timeout de rede, tabelas não criadas (erro 42P01), credenciais inválidas, RLS políticas faltando. Usado por DatabaseSetupAlert para mostrar status visual.

#### Funções de Token Familiar
**gerarTokenFamiliar()**: Chama função SQL do banco que gera token único de 6 caracteres (A-Z, 0-9) verificando unicidade. Retorna string do token criado. **tokenFamiliarExiste(token: string)**: Verifica se token existe no banco consultando tabela perfis. Retorna boolean. **validarFormatoToken(token: string)**: Validação client-side de formato usando regex antes de consultar banco, evitando requests desnecessários.

#### Funções de Perfil
**criarPerfil(token, nome, avatar)**: Insere novo registro na tabela perfis com dados fornecidos, retorna objeto Perfil completo criado incluindo ID gerado. **obterPerfil(id)**: Busca perfil específico por UUID retornando objeto completo com todas estatísticas. **obterMembrosFamilia(token)**: Busca todos perfis com mesmo token_familiar, retorna array ordenado por pontuação. **atualizarPerfil(id, dados)**: Atualiza campos específicos do perfil (nome, avatar, etc), faz merge com dados existentes.

#### Funções de Progresso de Minigames
**salvarProgressoMinigame(progresso)**: Upsert em tabela de progressos (insere se não existe, atualiza se existe) salvando níveis desbloqueados, estrelas, melhores tempos de cada minigame. **obterProgressosMinigames(jogadorId)**: Busca progressos de todos os 5 minigames do jogador, retorna array de objetos ProgressoMinigame. **obterProgressoPorJogo(jogadorId, jogo)**: Busca progresso de minigame específico otimizando query.

#### Funções de Jogadas
**registrarJogada(jogada)**: Insere registro em historico_jogadas com todos detalhes da partida (jogo, nível, acerto/erro, tempo, pontos, dificuldade, dados extras). Dispara triggers automáticos no banco que atualizam estatísticas do perfil e ranking. **obterHistoricoJogadas(jogadorId, limite?, offset?)**: Busca histórico paginado ordenado por timestamp DESC, retorna array de HistoricoJogada. Suporta filtros opcionais por jogo, data, nível.

#### Funções de Ranking
**obterRankingFamilia(token)**: Chama função SQL obter_ranking_familia retornando ranking ordenado dos membros com posição, pontos, precisão, última jogada. **obterRankingGlobal(limite)**: Chama função SQL obter_ranking_global retornando top jogadores do sistema inteiro independente de família. **obterEstatisticasGerais()**: Chama função SQL retornando dashboard de stats: total de jogadores, famílias, jogadas, médias, jogo mais popular.

#### Gestão de Erros e Retry
Todas as funções implementam try-catch com logging detalhado de erros, mensagens de erro amigáveis ao usuário (não expõe detalhes técnicos), retry automático para erros de rede temporários (máx 3 tentativas com exponential backoff), fallback para dados cached quando possível. Errors são tipados com códigos específicos para tratamento granular na UI.

---

### gameUtils.ts - Utilitários de Jogo

#### Constante AVATARS
Array de strings contendo todos os emojis disponíveis para escolha de avatar: emojis de pessoas (diferentes idades, gêneros, tons de pele), animais (cachorro, gato, urso, coelho), natureza (árvore, flor, sol), objetos relacionados à reciclagem (lixeira, folha, globo). Total de 30+ opções proporcionando personalização ampla. Usado nos pickers de avatar em AuthScreen, Dialog de adicionar membro, e edição de perfil.

#### Função calculateDifficulty
Determina dificuldade de um nível baseado no número: níveis 1-3 retornam "Fácil", 4-7 "Médio", 8-10 "Difícil". Usado para escolher conjunto de perguntas/desafios apropriado em cada minigame e para estatísticas de desempenho por dificuldade. Retorna string tipada como 'Fácil' | 'Médio' | 'Difícil' para type-safety.

#### Função calculatePoints
Fórmula de pontuação que considera múltiplos fatores: pontos base por nível (nível mais alto = mais pontos base), bônus de velocidade (responder rápido multiplica pontos), bônus de precisão (streak de acertos consecutivos dá combo multiplier), penalidade por erros (cada erro reduz pontuação final). Retorna integer representando pontos ganhos na jogada. Garante mínimo de 10 pontos mesmo em performance ruim para não desmotivar.

#### Função formatTime
Converte número de segundos em string formatada legível: menos de 60s mostra "Xs", 60-3599s mostra "Xmin Ys", 3600+ mostra "Xh Ymin". Usado em displays de tempo em perfil, ranking, e estatísticas. Exemplo: formatTime(125) retorna "2min 5s".

#### Função clearSessionData
Utilitário para logout que remove todos os dados salvos no localStorage relacionados à sessão atual: remove token_familiar, current_player_id, quaisquer caches de progresso. Centralizar esta lógica evita esquecer de limpar algum dado deixando estado inconsistente.

#### Função getRandomItems
Seleciona N items aleatórios de um array sem repetição usando algoritmo de shuffle parcial. Usado por minigames para escolher perguntas, desafios, itens aleatórios. Parâmetros: array fonte, quantidade desejada. Retorna novo array com items selecionados aleatoriamente.

---

### mockData.ts - Dados de Minigames

#### Estrutura
Arquivo contendo todos os dados estáticos usados pelos cinco minigames: perguntas do quiz com respostas e dicas, items recicláveis para separação com categorias, mapas e pontos de coleta para rota, pares de memória com temas variados, items compostáveis com propriedades. Dados são organizados por jogo e por nível de dificuldade. Total de 500+ items garantindo conteúdo extenso sem repetição excessiva.

#### Quiz Questions Data
Array de objetos de perguntas estruturados como:
```typescript
{
  id: string,
  pergunta: string,
  alternativas: string[],
  respostaCorreta: number, // índice da alternativa correta
  dificuldade: 'Fácil' | 'Médio' | 'Difícil',
  categoria: string, // 'reciclagem' | 'compostagem' | 'impacto' etc
  dica?: string,
  explicacao: string // mostrada após responder
}
```
Perguntas cobrem tópicos: símbolos de reciclagem, separação correta, tempo de decomposição, impacto ambiental, legislação, compostagem, economia circular, curiosidades.

#### Sorting Items Data
Array de items para jogo de separação:
```typescript
{
  id: string,
  nome: string,
  categoria: 'orgânico' | 'reciclável' | 'não-reciclável' | 'perigoso' | 'vidro',
  subcategoria?: string, // 'papel' | 'plástico' | 'metal' | 'eletrônico' etc
  dica: string,
  icon: string, // emoji ou nome de ícone Lucide
}
```
Items variados incluem: embalagens, restos de comida, eletrônicos, baterias, vidros, papéis, plásticos diversos, metais. Níveis mais altos incluem items ambíguos que causam confusão comum (ex: papel alumínio, espelho quebrado, cerâmica).

#### Memory Pairs Data
Pares temáticos para jogo da memória agrupados por temas:
```typescript
{
  tema: string, // 'Tempo de Decomposição', 'Material vs Reciclagem', etc
  dificuldade: 'Fácil' | 'Médio' | 'Difícil',
  pares: [
    { id: string, conteudo1: string, conteudo2: string, explicacao: string },
    ...
  ]
}
```
Temas incluem: item e seu tempo de decomposição, material e processo de reciclagem, problema ambiental e solução, símbolo e significado. Níveis fáceis usam pares óbvios (garrafa pet e plástico), difíceis usam pares sutis (tipo de plástico e código numérico).

#### Route Maps Data
Configurações de mapas para jogo de rota:
```typescript
{
  nivel: number,
  dimensoes: { largura: number, altura: number },
  pontosColeta: Coordenada[], // posições [x,y]
  obstaculos: Coordenada[],
  posicaoInicial: Coordenada,
  posicaoFinal: Coordenada,
  distanciaOtima: number, // para calcular eficiência
}
```
Mapas progridem de simples (5x5 grid, 3 pontos) até complexos (10x10, 10 pontos, múltiplos obstáculos). Algumas configurações simulam bairros reais simplificados.

#### Composting Items Data
Items para compostagem com propriedades:
```typescript
{
  id: string,
  nome: string,
  compostavel: boolean,
  tipo: 'verde' | 'marrom' | 'não-compostável',
  nitrogenio: number, // 0-100
  carbono: number, // 0-100
  umidade: number, // 0-100
  tempoDecomposicao: number, // dias
  efeitoTemperatura: number, // quanto aquece (+) ou esfria (-)
  dica: string,
}
```
Items incluem: cascas de frutas/vegetais (verdes, alta umidade), folhas secas/papelão (marrons, alto carbono), items não compostáveis (carne, laticínios, plástico) com explicações de por quê.

---

## 🔄 12. FLUXO DE DADOS {#fluxo-dados}

### Arquitetura de Estado

#### Camadas da Aplicação
A aplicação segue arquitetura em camadas bem definida: **Camada de Apresentação** (componentes React com UI), **Camada de Lógica** (hooks customizados, context providers, utilitários), **Camada de Dados** (supabaseClient com abstração de banco), **Camada de Persistência** (Supabase PostgreSQL com triggers e functions). Comunicação unidirecional: UI → Lógica → Dados → Persistência, com callbacks subindo de volta na hierarquia.

### Fluxo de Autenticação

1. Usuário acessa app → App.tsx renderiza AuthScreenSupabase
2. Usuário preenche token familiar → AuthScreen valida formato localmente
3. Click em "Entrar" → Chama supabaseClient.tokenFamiliarExiste(token)
4. Se token válido → Chama supabaseClient.obterMembrosFamilia(token)
5. AuthScreen mostra lista de membros → Usuário seleciona perfil
6. AuthScreen chama prop onLogin(token, perfil, membros)
7. App.tsx recebe callback → Atualiza estados locais
8. App.tsx salva no localStorage → Persiste sessão
9. App.tsx renderiza conteúdo autenticado com PlayerProvider

### Fluxo de Gameplay

1. Usuário clica em minigame no Hub → Minigames.tsx seta currentGame
2. Minigame específico é renderizado → Busca progresso via usePlayer()
3. Minigame carrega nível atual → Busca dados do mockData.ts
4. Usuário joga e completa nível → onComplete é chamado com resultado
5. Minigames.tsx recebe callback → Prepara objeto de jogada
6. Chama supabaseClient.registrarJogada() → Insere no histórico
7. Trigger no banco atualiza estatísticas → Recalcula pontos e precisão
8. Chama supabaseClient.salvarProgressoMinigame() → Atualiza progresso
9. Chama playerContext.atualizarProgressoLocal() → Sincroniza memória
10. Chama playerContext.carregarProgresso() → Recarrega dados frescos
11. Mostra GameOverScreen com estatísticas → Usuário vê resultado
12. Click em "Continuar" → Volta para Hub atualizado

### Fluxo de Ranking

1. FamilyRanking monta → useEffect dispara carregarRanking()
2. Chama supabaseClient.obterRankingFamilia(token)
3. Supabase executa function SQL → Junta perfis + ranking_familia
4. Retorna array ordenado → FamilyRanking atualiza estado
5. Renderiza lista de membros → Destaca jogador atual
6. Timer de 30s dispara → Recarrega automaticamente
7. Se houver mudança → Mostra toast notificando atualização
8. Realtime subscription ouve eventos → Atualiza instantaneamente

### Fluxo de Persistência

#### LocalStorage
Usado para persistência client-side de dados temporários e sessão:
- `recycle_token_familiar`: Token da família logada
- `recycle_current_player_id`: UUID do jogador ativo
- `recycle_guide_favorites`: Array de IDs de favoritos no guia
- `recycle_last_tab`: Última tab ativa (para restaurar ao voltar)

Dados são sincronizados automaticamente a cada mudança relevante, carregados no mount inicial do App, e limpos completamente no logout.

#### Supabase Database
Persistência server-side permanente em PostgreSQL:
- Perfis com estatísticas agregadas
- Histórico completo de todas as jogadas
- Progresso individual em cada minigame
- Ranking atualizado via triggers
- Realtime subscriptions para mudanças

Todas mutations passam por supabaseClient para centralizar lógica, implementar retry, cachear quando apropriado. Queries são otimizadas com índices, functions SQL executam lógica complexa no servidor.

### Sincronização de Estado

#### Otimistic Updates
Para melhor UX, app aplica mudanças localmente antes de confirmar no servidor: ao completar nível, pontos são incrementados imediatamente na UI, progresso é atualizado em memória, se request falhar mudanças são revertidas e erro é mostrado. Garante interface responsiva mesmo com latência de rede.

#### Realtime Sync
Componentes como Ranking usam Supabase Realtime para receber updates push: subscribe no canal do token_familiar, ao receber evento de insert em historico_jogadas, recarrega ranking automaticamente, mostra notificação de mudança. Permite competição em tempo real entre membros da família jogando simultaneamente.

---

## 🚀 CONCLUSÃO

### Tecnologias e Padrões Utilizados

- **React 18** com hooks funcionais para UI reativa
- **TypeScript** para type-safety e developer experience
- **Tailwind CSS** para estilização utility-first responsiva
- **Radix UI** para componentes acessíveis headless
- **Supabase** para backend-as-a-service com PostgreSQL
- **Context API** para gerenciamento de estado global
- **React DnD** para interações drag-and-drop
- **Recharts** para visualizações de dados
- **Sonner** para notificações toast
- **Lucide React** para ícones consistentes

### Padrões de Código

- Componentes funcionais com TypeScript
- Props interface para cada componente
- Custom hooks para lógica reutilizável
- Composition over inheritance
- Single Responsibility Principle
- DRY (Don't Repeat Yourself)
- Naming conventions claras e consistentes
- Comentários naturais explicando intenção

### Performance e Otimizações

- Lazy loading de componentes pesados
- Memoization com useMemo/useCallback
- Virtualização de listas longas
- Debouncing de inputs de busca
- Caching de queries repetidas
- Optimistic updates para UX responsiva
- Code splitting por rota
- Compressão de assets

### Acessibilidade

- Todos componentes seguem WAI-ARIA
- Navegação completa via teclado
- Screen reader friendly
- Contraste adequado de cores
- Focus indicators visíveis
- Labels semânticos em formulários
- Alerts com role apropriado

### Responsividade

- Mobile-first approach
- Breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Grid systems adaptáveis
- Touch-friendly targets (mínimo 44x44px)
- Orientação portrait e landscape
- Testes em diferentes dispositivos

---

**Desenvolvido para educação ambiental através de gamificação | Recycle Show © 2024**

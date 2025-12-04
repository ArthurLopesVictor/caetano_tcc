# 🎮 Recycle Show

Plataforma de educação ambiental gamificada para ensinar sobre reciclagem e gestão de resíduos de forma divertida.

## 🚀 Como Rodar

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar Supabase

Edite o arquivo `/utils/supabase/info.tsx` com suas credenciais:

```typescript
export const projectId = 'SEU_PROJECT_ID';
export const publicAnonKey = 'SUA_ANON_KEY';
```

### 3. Criar as tabelas no banco

- Acesse o painel do Supabase
- Vá em **SQL Editor**
- Copie e execute o conteúdo de `/supabase/schema.sql`

### 4. Rodar o projeto
```bash
npm run dev
```

Acesse: `http://localhost:5173`

## 🎯 Funcionalidades

### Sistema de Famílias
- Cada família tem um token único de 6 caracteres (ex: ABC123)
- Vários membros podem jogar na mesma família
- Rankings separados por família e global

### 5 Minigames
1. **Quiz de Conhecimento** - Perguntas sobre reciclagem
2. **Separação de Resíduos** - Arraste itens para lixeiras corretas
3. **Rota de Coleta** - Planeje rotas eficientes
4. **Memória Ecológica** - Jogo da memória com tema ambiental
5. **Compostagem Inteligente** - Aprenda sobre compostagem

### Sistema de Progressão
- 10 níveis por minigame
- Precisa de 90% de acertos pra desbloquear o próximo nível
- Estatísticas detalhadas por jogador

## 📁 Estrutura do Projeto

```
/components/         # Componentes React
  /ui/              # Componentes de UI (Shadcn)
  Minigames.tsx     # Hub dos minigames
  QuizGame.tsx      # Jogo de perguntas
  SortingGame.tsx   # Separação de resíduos
  RouteGame.tsx     # Rota de coleta
  MemoryGame.tsx    # Jogo da memória
  CompostingGame.tsx # Compostagem
  
/lib/               # Lógica e utilitários
  supabaseClient.ts # Cliente do banco de dados
  gameUtils.ts      # Funções compartilhadas
  usePendingMoves.ts # Hook de jogadas pendentes
  
/supabase/          # Configuração do banco
  schema.sql        # Schema completo do BD
```

## 🗄️ Banco de Dados

### Tabelas Principais

**perfis** - Dados dos jogadores
- nome, avatar, token_familiar
- pontos, precisão, tempo médio
- desempenho por dificuldade

**historico_jogadas** - Registro de cada jogada
- jogo, nível, acerto/erro
- tempo, pontuação, dificuldade
- dados adicionais específicos do jogo

**ranking_familia** - Rankings por família
- pontuação total, última jogada
- ordenação automática

### Funcionamento
- Ao registrar uma jogada, triggers automáticos atualizam:
  - Estatísticas do perfil
  - Ranking familiar
  - Desempenho por dificuldade

## 🎨 Tecnologias

- **React** + TypeScript
- **Tailwind CSS** para estilização
- **Supabase** (PostgreSQL) para banco de dados
- **Shadcn/UI** para componentes
- **React DnD** para drag-and-drop
- **Lucide React** para ícones

## 📝 Notas de Desenvolvimento

### Sistema de Jogadas Pendentes
As jogadas são armazenadas localmente durante o jogo e salvas todas de uma vez no final.
Isso melhora muito a performance comparado a salvar cada jogada individualmente.

### Sistema de Desbloqueio
O nível 1 sempre está disponível. Os outros níveis só desbloqueiam quando você consegue
90% ou mais de acertos no nível anterior.

### Cálculo de Pontuação
A pontuação leva em conta:
- Se acertou ou errou
- Quanto tempo levou pra responder
- A dificuldade do nível

## 🐛 Troubleshooting

**Erro: "Tabelas não existem"**
- Execute o `schema.sql` no SQL Editor do Supabase

**Erro: "Token inválido"**
- Token deve ter exatamente 6 caracteres
- Apenas letras maiúsculas e números (A-Z, 0-9)

**Progresso não salva**
- Verifique sua conexão com internet
- Confirme que as credenciais do Supabase estão corretas
- Veja o console do navegador pra mais detalhes

## 📄 Licença

Projeto educacional desenvolvido para ensinar sobre reciclagem e sustentabilidade.

---

Desenvolvido com 💚 para o meio ambiente

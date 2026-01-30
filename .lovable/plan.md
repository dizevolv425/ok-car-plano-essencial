

# Barra de Progresso com Etapas Detalhadas para Busca de Veículos

## Objetivo

Criar uma experiência de loading similar ao Lovable que reduz a ansiedade do usuário, mostrando:

1. **Barra de progresso horizontal** com percentual visível
2. **Legendas dinâmicas** informando cada etapa do processo
3. **Lista de plataformas** sendo consultadas em tempo real

---

## Arquivos a Modificar

| Arquivo | Mudança |
|---------|---------|
| `src/components/SearchProgress.tsx` | **NOVO** - Componente de progresso com barra e etapas |
| `src/pages/SearchVehicles.tsx` | Substituir `LoadingState` pelo novo componente de progresso |

---

## Implementação Técnica

### 1. Novo Componente: SearchProgress

Características:
- Barra de progresso horizontal com transição suave
- Percentual numérico (ex: "67%")
- Mensagem principal da etapa atual (ex: "Analisando anúncios encontrados...")
- Lista de plataformas com ícones de status (pendente/buscando/concluído)

```text
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│              🔍 Buscando veículos...                        │
│                                                             │
│  ████████████████████░░░░░░░░░░░░░░  67%                   │
│                                                             │
│  Analisando anúncios do Mercado Livre...                    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ✓ iCarros           Concluído                       │   │
│  │ ✓ Webmotors         Concluído                       │   │
│  │ ⟳ OLX               Buscando...                     │   │
│  │ ⟳ Mercado Livre     Buscando...                     │   │
│  │ ○ Kavak             Aguardando                      │   │
│  │ ○ Seminovos         Aguardando                      │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Dica: Nossa IA analisa cada anúncio para identificar      │
│  riscos e oportunidades.                                    │
└─────────────────────────────────────────────────────────────┘
```

### 2. Etapas do Processo (Simulação no Frontend)

Como a Edge Function processa em paralelo e retorna tudo de uma vez, simularemos o progresso no frontend:

| Etapa | % | Mensagem |
|-------|---|----------|
| Início | 0-5% | "Iniciando busca..." |
| Preparação | 5-10% | "Preparando filtros de pesquisa..." |
| iCarros | 10-25% | "Consultando iCarros..." |
| Webmotors | 25-40% | "Consultando Webmotors..." |
| OLX | 40-55% | "Consultando OLX..." |
| Mercado Livre | 55-70% | "Consultando Mercado Livre..." |
| Kavak | 70-80% | "Consultando Kavak..." |
| Seminovos | 80-90% | "Consultando Seminovos..." |
| Análise | 90-95% | "Analisando anúncios encontrados..." |
| Finalização | 95-100% | "Organizando resultados..." |

### 3. Interface do Componente

```typescript
interface SearchProgressProps {
  isSearching: boolean;
  onComplete?: () => void;
}

interface PlatformStatus {
  name: string;
  displayName: string;
  status: 'pending' | 'searching' | 'completed' | 'error';
}
```

### 4. Lógica de Progresso Simulado

```typescript
// Plataformas a serem "consultadas"
const platforms = [
  { name: 'icarros', displayName: 'iCarros' },
  { name: 'webmotors', displayName: 'Webmotors' },
  { name: 'olx', displayName: 'OLX' },
  { name: 'mercadolivre', displayName: 'Mercado Livre' },
  { name: 'kavak', displayName: 'Kavak' },
  { name: 'seminovos', displayName: 'Seminovos' },
];

// Simular progresso enquanto aguarda resposta
useEffect(() => {
  if (!isSearching) return;
  
  const interval = setInterval(() => {
    setProgress(prev => {
      // Avança gradualmente até 90%, depois espera a resposta real
      if (prev < 90) return prev + Math.random() * 3;
      return prev;
    });
    
    // Atualiza status das plataformas baseado no progresso
    updatePlatformStatuses();
  }, 300);
  
  return () => clearInterval(interval);
}, [isSearching]);
```

### 5. Visual Design

Seguindo a identidade visual do projeto:
- Cor primária da barra: **Verde Esmeralda (#2ECC71)** para progresso
- Background da barra: **Cinza escuro** (bg-muted)
- Texto de percentual: **Branco/Foreground**
- Ícones de status:
  - ○ Pendente: Círculo vazio (text-muted-foreground)
  - ⟳ Buscando: Loader animado (text-accent)
  - ✓ Concluído: Check verde (text-green-500)
  - ✗ Erro: X vermelho (text-red-500)

### 6. Animações

- Barra de progresso: `transition-all duration-300`
- Ícone de loading: `animate-spin`
- Fade-in nas mensagens: `animate-fade-in`
- Pulse no ícone principal: `animate-pulse`

---

## Integração com SearchVehicles.tsx

```typescript
// Antes
{isLoading ? (
  <LoadingState variant="search" message="..." />
) : ...}

// Depois
{isLoading ? (
  <SearchProgress isSearching={isLoading} />
) : ...}
```

---

## Benefícios da Implementação

| Aspecto | Antes | Depois |
|---------|-------|--------|
| Feedback visual | 3 dots pulsando | Barra com % + etapas |
| Transparência | "Buscando..." genérico | Lista de plataformas com status |
| Redução de ansiedade | Baixa | Alta (usuário sabe o que está acontecendo) |
| Percepção de velocidade | Lenta (sem progresso) | Mais rápida (progresso visível) |

---

## Próximos Passos

1. Criar componente `SearchProgress.tsx`
2. Integrar no `SearchVehicles.tsx`
3. Testar a experiência de loading
4. Ajustar tempos de simulação se necessário


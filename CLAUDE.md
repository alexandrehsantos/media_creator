# Sistema Gerador de Vídeos Baseados em Temas

**Stack**: Backend Node.js (TypeScript, NestJS sugerido), Frontend React (Vite ou Next.js), FFmpeg, filas BullMQ (Redis), TTS, LLM, YouTube Data API v3, (futuro) Instagram Graph API & TikTok Publishing API.

**Objetivo**: Dado um **tema**, a aplicação faz **pesquisa na internet**, **sintetiza conteúdo** (roteiro), **gera narração** com TTS, **cria o vídeo** (com assets livres/licenciados), **embute legendas** (SRT/VTT) e **publica** no YouTube. O usuário escolhe **idioma da narração e da legenda** no início da tarefa. Roadmap inclui exportação e publicação para **Instagram** e **TikTok**.

---

## 1) Escopo & Não‑Escopo

**Escopo (MVP)**

* Pesquisa web a partir de tema + palavras‑chave.
* Curadoria/sumarização de fontes (com citação e metadados para compliance).
* Geração de roteiro (PT/EN inicialmente).
* Seleção de **voz TTS** e **idioma** (narração & legendas) ao iniciar tarefa.
* Composição de vídeo: vinheta, título, slides com texto/imagens, B‑roll, trilha sonora livre.
* Geração e incorporação de **legendas (SRT)** sincronizadas.
* Publicação no YouTube (título, descrição, tags, thumbnail).
* Observabilidade (logs, métricas, tracing) e auditoria de fontes.

**Fora do MVP**

* Edição colaborativa em tempo real do roteiro (entrará em v2).
* Narração multilíngue no mesmo vídeo (v2+).
* Efeitos avançados/3D (v2+).

---

## 2) Requisitos Funcionais

1. **Cadastro & Autenticação**: Login (OAuth2/OIDC) e papéis (Admin, Editor, Operador).
2. **Projeto/Job**: Criar tarefa com: tema, idioma narração, idioma legendas, persona/estilo, duração alvo, plataformas de destino.
3. **Pesquisa**: Buscar, coletar, deduplicar e armazenar fontes (URL, título, autor, licença, data, trechos relevantes), com filtros de licença.
4. **Roteirização**: Gerar roteiro estruturado (introdução, seções, call‑to‑action), com referências.
5. **Voz e Áudio**: Selecionar voz (catálogo TTS) no idioma escolhido; gerar áudio WAV/MP3; normalizar loudness.
6. **Vídeo**: Montar storyboard automático; compor cenas com FFmpeg (ou Libmediainfo + ffprobe; scene builder); inserir lower‑thirds, transições, B‑roll; música livre com ducking.
7. **Legendas**: Gerar arquivo **.srt** (e .vtt) totalmente sincronizado; embutir no vídeo e manter arquivo externo para plataformas.
8. **Publicação**: Upload automático YouTube; templates de título/descrição; tags, playlist, thumbnail.
9. **Auditoria**: Registrar pipeline, fontes, hash dos assets, checks de licença, diffs do roteiro.
10. **Relatórios**: Status por etapa, tempo de execução, erros, KPIs (tempo total, taxa de retrabalho, uso de fontes licenciadas).

---

## 3) Requisitos Não‑Funcionais

* **Clean Code & Clean Architecture** (seção 5).
* **Segurança**: OAuth 2.0, escopos mínimos para APIs (YouTube), gestão de segredos (Secrets Manager), WAF/Rate Limit, varredura SCA/SAST.
* **Escalabilidade**: Workers horizontais por etapa (pesquisa, roteiro, TTS, render, publish). Filas (BullMQ) com retry e DLQ.
* **Observabilidade**: Logs estruturados (JSON), métricas (Prometheus), tracing (OpenTelemetry), dashboard.
* **Confiabilidade**: Idempotência de jobs, checkpoints, reprocessamento de etapa, storage S3.
* **Portabilidade**: Dockerfiles multi‑stage, compose/Helm; cloud‑agnostic quando possível.

---

## 4) Jornada do Usuário

1. **Nova Tarefa** → informa tema, persona, duração, idioma narração/legenda, destinos.
2. **Pesquisa** → exibe fontes encontradas; o usuário pode aprovar/remover.
3. **Roteiro** → prévia editável; aprova para produção.
4. **TTS** → escolhe voz, tom e velocidade.
5. **Render** → prévia em baixa; aprova para render final.
6. **Publicar** → define título/descrição/template; publica; recebe URL.

---

## 5) Arquitetura (Clean Architecture)

**Layers**

* **Domain**: entidades (Projeto, Fonte, Roteiro, Cena, Asset, Voz, Job, Publicação), regras de negócio, serviços de domínio.
* **Application (Use Cases)**: orquestração de casos de uso (CriarJob, PesquisarFontes, GerarRoteiro, RenderizarVideo, PublicarVideo).
* **Interface/Presentation**: REST/GraphQL (NestJS), Controllers, DTOs, validação.
* **Infrastructure**: Repositórios (Prisma/TypeORM), adapters (YouTube, TTS, FFmpeg, buscador), filas, cache, storage.

```mermaid
flowchart LR
   UI[React App] --> API[API BFF NestJS]
   API --> UC[Application Use Cases]
   UC -->|Repo Ports| REPO[(DB)]
   UC -->|Queue| Q[(BullMQ/Redis)]
   UC -->|Adapters| ADP[Providers: WebSearch, TTS, FFmpeg, YouTube]
   subgraph Workers
      W1[Worker Pesquisa]
      W2[Worker Roteiro]
      W3[Worker TTS]
      W4[Worker Render]
      W5[Worker Publish]
   end
   Q --> W1 --> REPO
   Q --> W2 --> REPO
   Q --> W3 --> REPO
   Q --> W4 --> REPO
   Q --> W5 --> REPO
   ADP --> EXT[(APIs Externas)]
```

---

## 6) Componentes Principais

* **API Gateway/BFF (NestJS)**: autenticação, autorização (RBAC), endpoints de jobs, assets e publicação.
* **Serviço de Pesquisa**: crawler/scraper (Playwright/Cheerio), filtros de licença (Creative Commons, domínio público), deduplicação (MinHash), armazenamento de trechos com citações.
* **Serviço de Roteiro (LLM)**: gera estrutura narrativa; reforça referências; checagem factual (retrieval + verificação); anti‑plágio (similaridade > limiar exige reescrita).
* **Serviço de TTS**: catálogo de vozes; normalização LUFS; pausa/sincronização via marcas de tempo (SSML).
* **Serviço de Render**: FFmpeg pipeline (intro, capítulos, transições, b‑roll, lower‑thirds, legendas); geração de thumbnail.
* **Serviço de Publicação**: YouTube Data API (upload, metadata, playlists); geração de descrições com timecodes; gerenciamento de rascunho/privado/público.
* **Filas & Orquestração**: BullMQ (Redis) com prioridades; DLQ; reprocessamento.
* **Storage**: S3 (assets, renders, SRTs, thumbs), CDN.
* **Observabilidade**: OpenTelemetry + Prometheus + Grafana; logs estruturados.

---

## 7) Modelo de Dados (resumo)

**Entidades**

* `Project` (id, name, persona, target\_duration, languages)
* `Job` (id, project\_id, status, steps\[], started\_at, finished\_at, platform\_targets\[])
* `Source` (id, job\_id, url, title, author, license, excerpt, vectors, checksum)
* `Script` (id, job\_id, language, body\_md, outline\[], citations\[])
* `VoiceProfile` (id, provider, voice\_id, language, rate, pitch)
* `Asset` (id, job\_id, type\[image|video|audio], license, path, checksum)
* `Subtitle` (id, job\_id, language, format\[srt|vtt], path)
* `Render` (id, job\_id, quality, path, duration, fps, resolution)
* `Publication` (id, job\_id, platform, status, url, response)
* `AuditLog` (id, actor, action, entity, before, after, ts)

```mermaid
erDiagram
  Project ||--o{ Job : has
  Job ||--|{ Source : uses
  Job ||--|{ Script : creates
  Job ||--o{ Asset : composes
  Job ||--o{ Subtitle : includes
  Job ||--o{ Render : outputs
  Job ||--o{ Publication : publishes
```

---

## 8) API (REST, sugestão de rotas)

* `POST /projects` → cria projeto
* `POST /jobs` → cria job (tema, idiomas, destinos, persona)
* `GET /jobs/:id` → status do job e etapas
* `POST /jobs/:id/research/approve` → aprova fontes
* `POST /jobs/:id/script/approve` → aprova roteiro
* `POST /jobs/:id/render/preview` → gera prévia baixa
* `POST /jobs/:id/render/final` → render final
* `POST /jobs/:id/publish/youtube` → publica
* `GET /publications/:id` → status e URL final

**Padrões**: DTOs validados com Zod/Class‑Validator, versionamento (`/v1`), idempotency‑key nos POSTs, rate limit e ETag.

---

## 9) Pipeline de Renderização (alto nível)

1. **Pesquisar**: coleta URLs; extrai texto; classifica relevância; checa licença; grava trechos + citações.
2. **Roterizar**: guia narrativo com seções; gera texto final; injeta referências.
3. **Narrar (TTS)**: gera áudio com SSML; timestamps por sentença.
4. **Legendar**: converte timestamps em `*.srt` e `*.vtt` (multilíngue opcional via tradução controlada).
5. **Compor Vídeo**: monta cenas; embute legendas (soft/hard); trilha com ducking; normaliza áudio.
6. **Publicar**: faz upload; aplica título/descrição; define visibilidade; retorna URL.

---

## 10) Boas Práticas (Clean Code & Clean Architecture)

* **TypeScript estrito**, SOLID, DRY, KISS; nomes semânticos; funções curtas; side‑effects isolados.
* **Port/Adapter**: definir interfaces no domínio; adapters na infra (YouTubeAdapter, TTSAdapter, FFmpegAdapter, SearchAdapter).
* **Validação** em bordas (DTOs) + invariantes no domínio.
* **Tratamento de erros**: erros de domínio x erros técnicos; mapeamento HTTP; retries exponenciais em I/O.
* **Config**: 12‑factor; `.env` tipado (zod); segredos em Secrets Manager; feature flags.
* **Commit**: Conventional Commits; PRs pequenas com descrição clara; revisão obrigatória.
* **Docs**: ADRs para decisões arquiteturais; Swagger/OpenAPI; README por serviço; diagramas atualizados.

---

## 11) Segurança, Ética & Compliance de Conteúdo

* **Licenças**: somente conteúdos com licença compatível; armazenar prova (URL, snapshot, licença, autor). Preferir CC BY/CC0 e bancos de mídia livres.
* **Atribuição**: citar fontes relevantes no vídeo/descrição.
* **Plágio**: detector de similaridade; reescrita quando necessário.
* **Privacidade**: não coletar dados pessoais sem consentimento; respeitar robots.txt e ToS de sites.
* **Factualidade**: cross‑check mínimo de 2+ fontes; registros de evidência na auditoria.

---

## 12) Frontend (React)

* **Páginas**: Dashboard de Jobs, Criar Job, Pesquisa (aprovação de fontes), Roteiro (editor), Narração (voz/idioma), Render (prévia), Publicação (metadados), Relatórios.
* **UI/UX**: design system (shadcn/ui + Tailwind); estado com React Query/Zustand; formulários com React Hook Form + Zod.
* **Acessibilidade**: legendas sempre disponíveis; contrastes AA.

---

## 13) DevOps, CI/CD & Qualidade

* **CI**: lint (ESLint), format (Prettier), type‑check, unidade (Jest), integração (supertest), E2E (Playwright), SCA (OWASP/Dependabot), SAST.
* **CD**: imagens Docker multi‑stage; envs dev/stage/prod; migrações (Prisma/TypeORM migrations) automatizadas com aprovação.
* **Observabilidade**: logs JSON, correlação de request‑id, métricas por etapa, tracing distribuído.
* **Checks de Gate**: a cada etapa concluída (pesquisa/roteiro/tts/render/publish), executar **Agentes** (Code Review e Repository) antes de promover a próxima fase.

---

## 14) Roadmap Multiplataforma (Instagram/TikTok)

* Adaptar formatos: **vertical 9:16**, <= 60–90s (shorts/reels), cortes automáticos por capítulo.
* Templates de caption/hashtags; upload via APIs oficiais.
* Regras de trilha sonora (bibliotecas próprias para evitar bloqueio).

---

## 15) Testes (pirâmide)

* **Unidade**: casos de uso e domínios (roteiro, sincronização SRT, seleção de assets).
* **Integração**: adapters (YouTube/TTS/FFmpeg) com fakes/mocks.
* **Contrato**: Pact entre BFF e Front.
* **E2E**: criação → publicação dummy (sandbox/rascunho).

---

## 16) Riscos & Mitigações

* **Direitos autorais** → filtros de licença + auditoria + fontes livres.
* **Quebra de API externa** → adapters versionados + feature flags + fallback manual.
* **Render pesado** → fila e autoscaling; prévias de baixa qualidade; GPU opcional.
* **TTS indisponível** → provedores múltiplos (failover).

---

## 17) Backlog (MVP → v2)

**MVP**: projetos/jobs, pesquisa, roteiro, TTS, legendas, render simples, publicar no YouTube, auditoria básica, CI/CD com gates de agentes.

**v2**: edição colaborativa, multilíngue avançado, publicação Instagram/TikTok, recomendador de temas, biblioteca de assets internos.

---

## 18) Glossário

* **B‑roll**: imagens/vídeos de apoio durante a narração.
* **DLQ**: Dead‑Letter Queue (fila de mensagens com falhas).
* **SSML**: Speech Synthesis Markup Language, controla pausas, ênfase etc.

---

> **Nota**: Os *prompts dos agentes* (Code Reviewer e Repository) foram entregues separadamente na conversa para fácil copy‑paste.


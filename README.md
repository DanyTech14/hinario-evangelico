# Hinário Evangélico — PWA

Aplicação web progressiva (PWA) e *offline-first* do **Hinário Evangélico** da Igreja Evangélica Congregacional em Angola (IECA) — 6.ª edição: **1 092 hinos em 9 línguas**, liturgia completa em 6 línguas e salmos responsivos, sempre à mão, mesmo sem internet.

Feita em HTML, CSS e JavaScript puro (ES modules), **sem dependências, sem framework e sem passo de build**. Basta servir a pasta.

## Funcionalidades

- **1 092 hinos** com número, título, letra, referência de música e indicação da secção temática do livro.
- **Pesquisa** por número, título ou letra, ignorando acentos e maiúsculas.
- **Temas** — todos os hinos organizados pelos assuntos do livro (adoração, oração, Santa Ceia, consagração, Natal, Páscoa, etc.).
- **Liturgia** — invocatórias, litanias (com as falas do dirigente e da congregação destacadas), salmos responsivos, o Credo e a Oração do Senhor.
- **Favoritos** guardados no dispositivo.
- **4 temas de leitura** — Areia, Sépia, Sálvia e Noite — e tamanho de letra ajustável (de 16 a 76 px).
- **Modo concentração** para ler o hino sem distracções.
- **Partilha** — estúdio de imagem para gerar um cartão do hino com o tema e o formato que escolheres.
- **Teclado numérico** para saltar directamente para um hino pelo número.
- **Offline-first** — o service worker guarda toda a aplicação e os dados em cache; depois de aberta uma vez, funciona sem rede.
- **Instalável** no telemóvel e no computador (Android, iPhone/iPad e desktop), com atalhos para Temas, Liturgia e hino aleatório.
- **Sem backend** — tudo corre no dispositivo; nenhum dado sai do aparelho e não há rastreamento.

## Conteúdo

### Hinos (1 092)

| Língua | Hinos |
| --- | ---: |
| Português | 372 |
| Umbundu | 372 |
| Adicionais (PT/Umbundu) | 17 |
| Cokwe | 60 |
| Fiote | 45 |
| Kikongo | 47 |
| Kimbundu | 49 |
| Kwanyama | 45 |
| Ngangela | 85 |

### Liturgia (173 itens)

| Língua | Invocatórias | Litanias | Salmos responsivos | Outros |
| --- | ---: | ---: | ---: | --- |
| Português | 28 | 10 | 11 | Credo, Oração do Senhor |
| Umbundu | 29 | 10 | 11 | Credo, nota de introdução aos salmos |
| Ngangela | 9 | 6 | 6 | — |
| Cokwe | — | 5 | 6 | — |
| Kimbundu | — | 5 | 6 | — |
| Fiote | 16 | 5 | 6 | — |

O Kikongo e o Kwanyama não incluem liturgia na 6.ª edição (apenas hinos e índice). Dos 1 092 hinos, 1 081 têm referência de música; os restantes 11 também não trazem música no livro impresso.

## Estrutura do projecto

```
.
├── index.html              # ponto de entrada da aplicação
├── manifest.webmanifest    # identidade e atalhos da PWA
├── sw.js                   # service worker (cache offline versionada)
├── css/
│   ├── fonts.css           # @font-face local (Cormorant Garamond + Karla)
│   └── styles.css          # todo o estilo da aplicação
├── js/
│   ├── app.js              # router por hash, tema, instalação, service worker
│   ├── core.js             # estado, armazenamento local, pesquisa, utilitários
│   ├── home.js             # ecrã inicial: pesquisa, idiomas, lista de hinos, teclado
│   ├── hymn.js             # página do hino e estúdio de partilha (imagem)
│   ├── temas.js            # grelha de temas e lista de hinos por tema
│   └── liturgia.js         # liturgia: listagem por língua e leitura
├── data/
│   ├── hinos.json          # 1 092 hinos
│   └── liturgia.json       # 173 itens de liturgia
├── fonts/                  # tipos woff2 alojados localmente
├── icons/                  # ícones da PWA e favicons
├── scripts/                # pipeline de extracção e correcção dos dados
├── extracted/              # fontes intermédias (texto do PDF e dumps) usadas pelos scripts
├── vercel.json             # configuração de deploy na Vercel
└── .vercelignore           # ficheiros que não sobem para a Vercel
```

## Rotas

A navegação é toda por *hash*, por isso funciona em qualquer alojamento estático sem regras de reescrita:

| Rota | Ecrã |
| --- | --- |
| `#/` | Início (pesquisa, idiomas, hinos) |
| `#/hino/:língua/:número` | Leitura do hino (ex.: `#/hino/pt/1`, `#/hino/umb/250`) |
| `#/temas` e `#/temas/:tema` | Temas e lista de hinos do tema |
| `#/liturgia` e `#/liturgia/:id` | Liturgia e leitura de cada texto |
| `#/partilhar/:língua/:número` | Estúdio de partilha (imagem do hino) |
| `#/favoritos` | Favoritos |
| `#/procura?q=…` | Pesquisa directa |
| `#/aleatorio` | Abre um hino ao acaso |

Códigos de língua: `pt`, `umb`, `adicionais`, `cokwe`, `fiote`, `kikongo`, `kimbundu`, `kwanyama`, `ngangela`.

## Correr localmente

Precisas apenas de um servidor estático (o service worker exige `http://` ou `https://`, não abre por `file://`):

```bash
python -m http.server 8123 --bind 127.0.0.1
```

Depois abre <http://127.0.0.1:8123/>. Para testar no telemóvel na mesma rede Wi-Fi, usa `--bind 0.0.0.0` e abre `http://<ip-do-pc>:8123/`.

## Dados

Os ficheiros em `data/` são gerados por [scripts/build_data.py](scripts/build_data.py) a partir de:

- `extracted/block_0_395468.json` e `extracted/liturgia.json` — conteúdo do site de referência;
- `extracted/pdf_parsed.json` e `extracted/pdf_text.txt` — texto extraído do PDF do livro (6.ª edição), que é a **fonte de verdade**;
- `extracted/psalms_other_langs.json` e `extracted/liturgia_other_langs.json` — salmos e liturgias nas outras línguas, extraídos do PDF por `scripts/extract_liturgia_other.py` e `scripts/parse_psalms.py`.

O site de referência tinha erros sistemáticos (categorias deslocadas, títulos de secção colados ao hino anterior, liturgias em falta, gralhas). Todas as correcções estão documentadas e numeradas em `scripts/build_data.py`, para que o build seja reprodutível.

Para regenerar os dados (Python 3.12+, sem bibliotecas externas):

```bash
python scripts/extract_liturgia_other.py   # só se for preciso re-extrair a liturgia do PDF
python scripts/build_data.py               # gera data/hinos.json e data/liturgia.json
```

Os restantes scripts em `scripts/` foram usados para análise, comparação e geração dos ícones/fontes.

## Actualizações e cache

O `sw.js` guarda em cache todos os ficheiros listados em `PRECACHE` (cache-first). **Sempre que alterares qualquer ficheiro da aplicação, sobe a constante `VERSION`** (ex.: `hinario-v7` → `hinario-v8`) para que os dispositivos descarreguem a nova versão. Ao abrir a app, o utilizador vê o aviso "Nova versão disponível" com a opção de recarregar.

## Publicação

- **App na Vercel** — <https://hinario-evangelico-one.vercel.app/>. O projecto está ligado ao repositório GitHub: cada push para `main` faz um novo deploy de produção automaticamente. O `vercel.json` define cabeçalhos de revalidação para `sw.js`, `index.html`, `manifest.webmanifest` e `data/*.json`; o `.vercelignore` mantém fora do deploy os scripts, os ficheiros extraídos e os dumps de referência.
- **Supabase** — base de dados/API de conteúdo (catálogo de hinos e liturgia). Projecto `hinario-evangelico` (região West EU — Irlanda), disponível em <https://mkigaykrqvlbnfmvtzed.supabase.co>. A API REST fica em `/rest/v1/hinos` (1 092 hinos) e `/rest/v1/liturgia` (173 textos), com leitura pública (RLS activo, só `select` para `anon`) e escrita bloqueada. A chave pública (`sb_publishable_7utm6WAXYjHTBBwSDGsnYQ_U3OpnOK4`) pode ir no cliente; a chave `service_role` nunca sai do servidor.

  Exemplos:

  ```bash
  BASE="https://mkigaykrqvlbnfmvtzed.supabase.co/rest/v1"
  KEY="sb_publishable_7utm6WAXYjHTBBwSDGsnYQ_U3OpnOK4"

  # hino 250 em português
  curl "$BASE/hinos?language=eq.Portugu%C3%AAs&number=eq.250" -H "apikey: $KEY"

  # salmos responsivos em cokwe, por ordem de número
  curl "$BASE/liturgia?type=eq.salmo&language=eq.Cokwe&order=number" -H "apikey: $KEY"
  ```

  A app continua *offline-first* e não depende do Supabase para funcionar: os ficheiros em `data/` servem de origem local e o Supabase fica como API online para futuras sincronizações e pesquisa.

## Estatísticas de utilização

A app regista visitas anónimas (sem cookies, sem dados pessoais) através de `js/analytics.js`: cada dispositivo recebe um identificador aleatório guardado em `localStorage` (`hinario-vid`), e os eventos (página aberta, hino, tema, liturgia, instalação) ficam em fila offline até haver internet. Quando há ligação, são enviados em lote para a função `api/track.js` (`POST /api/track`), que acrescenta país/cidade (cabeçalhos geográficos da Vercel) e dispositivo/navegador/sistema (a partir do *user agent*) e grava na tabela `public.analytics_events` do Supabase através da função SQL `registar_eventos` (idempotente por `eid`).

O painel de consulta é uma página estática fora da app — **`/painel/`** —, não ligada em lado nenhum, não pré-cacheada no service worker e protegida por autenticação real do Supabase Auth:

- Existe um único utilizador (email interno `painel@hinario-evangelico.app`), criado em `auth.users` com palavra-passe em bcrypt. O login é feito directamente contra `/auth/v1/token?grant_type=password` com a chave publicável; o Supabase aplica os seus limites de tentativas (rate limit) e devolve um JWT de sessão de curta duração (1 h) com *refresh token*.
- A função SQL `painel_stats(p_days)` já não aceita código: valida `auth.uid()` contra o UUID desse utilizador e só está executável por `authenticated` (revogada a `anon`/`public`). A tabela `public.analytics_events` tem RLS activo sem políticas de leitura, por isso `anon` não consegue ler nada directamente.
- A página guarda a sessão apenas em `sessionStorage` (fecha com o separador), renova o token automaticamente e o botão **Sair** revoga a sessão no Supabase.
- Cabeçalhos no `vercel.json` para `/painel*`: `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` e uma `Content-Security-Policy` restritiva (só inline script/style, fontes e ícones locais, e ligações ao Supabase). Nada disto afecta as rotas da app principal.

O painel mostra: pessoas e visualizações por período (7/14/30/90 dias), hinos mais abertos, países e cidades, dispositivos, sistemas, navegadores, línguas, temas, liturgia, páginas, origem do acesso e últimas visitas. Actualiza sozinho a cada 30 s.

Para mudar a palavra-passe do painel, actualiza `auth.users.encrypted_password` (via SQL: `extensions.crypt('NOVA-PALAVRA-PASSE', extensions.gen_salt('bf', 10))`) ou usa a API de autenticação do Supabase.

## Créditos

- Conteúdo: *Hinário Evangélico*, 6.ª edição — Igreja Evangélica Congregacional em Angola (IECA).
- Tipos: Cormorant Garamond e Karla (SIL Open Font License), alojados localmente em `fonts/`.
- Aplicação: [DanyTech14](https://github.com/DanyTech14).

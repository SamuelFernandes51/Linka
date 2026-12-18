# Linka — Mural de Ideias

> Ideias que conectam.

API REST para um mural onde qualquer pessoa publica ideias de melhoria para sistemas internos e outras pessoas curtem e comentam. Não há login: o autor de uma ideia ou comentário é apenas o nome informado na requisição.

## Tecnologias

- NestJS e TypeScript
- MongoDB 8
- Mongoose (`@nestjs/mongoose`)
- `class-validator` e `class-transformer`
- `@nestjs/config`
- Swagger (`@nestjs/swagger`)
- Docker e Docker Compose

## Como rodar do zero

Pré-requisitos: Git, Docker e Docker Compose.

```bash
git clone https://github.com/SamuelFernandes51/Linka.git
cd Linka
cp .env.example .env
docker compose up --build
```

O Compose sobe o MongoDB e a API. A API só inicia depois que o MongoDB fica `healthy`. Quando os logs mostrarem `Nest application successfully started`, a API está disponível em:

- **API:** `http://localhost:3000` (ou na porta definida em `PORT` no `.env`)
- **Swagger:** `http://localhost:3000/docs`
- **OpenAPI em JSON:** `http://localhost:3000/docs-json`

Em outro terminal, confira os containers:

```bash
docker compose ps
```

Para subir em segundo plano:

```bash
docker compose up -d --build
docker compose logs -f api
```

Para parar sem apagar os dados:

```bash
docker compose down
```

`docker compose down -v` apaga também o volume do banco.

> Se você alterar `PORT` no `.env`, ajuste a porta nas URLs acima. Neste ambiente de desenvolvimento local o `.env` (não versionado) usa `3001`; o `.env.example` entregue no repositório usa `3000`.

### Rodar a API fora do Docker (opcional)

Para desenvolvimento com `npm run start:dev`, suba só o banco com `docker compose up -d mongo` e use `localhost` na `MONGO_URI` do `.env` (o Compose usa `mongo` dentro da rede Docker). Instale as dependências com `npm install` antes.

## Variáveis de ambiente

O `.env.example` é versionado com valores ilustrativos. Copie-o para `.env`; o `.env` real está no `.gitignore` e não deve ser commitado.

| Variável | Uso | Exemplo |
| --- | --- | --- |
| `MONGO_USER` | Usuário administrador criado no MongoDB | `linka` |
| `MONGO_PASSWORD` | Senha do MongoDB (letras, números e `_`) | `linka_dev_2026` |
| `MONGO_DB` | Nome do banco de dados | `linka` |
| `PORT` | Porta em que a API escuta e que o Compose publica | `3000` |
| `MONGO_URI` | String de conexão MongoDB | `mongodb://linka:linka_dev_2026@mongo:27017/linka?authSource=admin` |

Observações:

- No Docker, o Compose monta a `MONGO_URI` da API usando o host interno `mongo` e `authSource=admin`; para rodar a API fora do Docker, use `localhost`.
- O usuário do MongoDB é criado apenas na primeira inicialização, quando o volume está vazio. Se alterar `MONGO_PASSWORD` depois com o volume antigo, a autenticação falhará: recrie o volume (isso apaga os dados) ou altere o usuário no banco manualmente.
- O Compose publica o MongoDB em `127.0.0.1:27017` e a API em `${PORT}:${PORT}`.

## Documentação e endpoints

Com a API no ar, acesse o Swagger em `http://localhost:3000/docs` (ou na porta do `.env`). A especificação OpenAPI em JSON fica em `/docs-json`.

| Método | Rota | Sucesso | Comportamento |
| --- | --- | --- | --- |
| POST | `/ideias` | 201 + ideia criada | Cria uma ideia com `curtidas: 0` e `comentarios: []` |
| GET | `/ideias` | 200 + array de ideias | Lista todas as ideias, da mais nova para a mais antiga |
| GET | `/ideias?tag=front` | 200 + array de ideias | Lista somente as ideias que têm exatamente a tag informada |
| PATCH | `/ideias/:id/curtir` | 200 + ideia atualizada | Incrementa em 1 as curtidas com `$inc` |
| POST | `/ideias/:id/comentarios` | 201 + ideia atualizada | Adiciona um comentário ao array com `$push` |
| DELETE | `/ideias/:id` | 204 sem corpo | Exclui a ideia e todos os seus comentários embutidos |

Erros:

- Dados inválidos no corpo ou na query → `400`, com mensagem descritiva.
- `:id` malformado ou ideia inexistente → `404`.
- Nenhum endpoint retorna `500` por causa de entrada inválida do usuário.
- JSON malformado → `400`; a mensagem é a do parser do Express, em inglês.

O `GET /ideias?tag=front` é a mesma rota de `GET /ideias`, com o parâmetro de query opcional `tag`. Por isso o Swagger lista cinco operações e documenta `tag` como parâmetro de `GET /ideias`.

### Corpos e regras

**Criar ideia — `POST /ideias`** (aceita somente `titulo`, `descricao`, `autor` e `tags`):

```json
{
  "titulo": "Modo escuro no Patrimônio",
  "descricao": "Opção de tema escuro para quem usa o sistema o dia todo",
  "autor": "Gabriel",
  "tags": ["Front", "UX"]
}
```

- `titulo`: obrigatório, texto, até 80 caracteres.
- `descricao`: opcional, texto, até 500 caracteres; se enviada, não pode ser vazia nem `null`.
- `autor`: obrigatório, texto não vazio.
- `tags`: opcional, array de strings não vazias; armazenadas em minúsculas e sem duplicatas (`["Front", "UX"]` vira `["front", "ux"]`).
- Campos internos (`curtidas`, `comentarios`, `criadoEm`, `atualizadoEm`, `_id`) e campos desconhecidos são rejeitados com `400`.

**Comentar — `POST /ideias/:id/comentarios`** (aceita somente `autor` e `texto`):

```json
{
  "autor": "Samuel",
  "texto": "Boa, dá pra usar o tema do Tailwind"
}
```

- `autor` e `texto`: obrigatórios, textos não vazios.
- O `_id` do comentário e o `criadoEm` são gerados pela API; enviá-los na requisição retorna `400`.

**Filtro por tag:**

- `?tag=FRONT` é normalizado para `front` (trim + minúsculas) e comparado exatamente; encontra `front`, mas não `frontend`.
- `?tag=` (vazia) e `?tag=a&tag=b` (parâmetro repetido) retornam `400`.

## Modelagem do banco

Uma única coleção, `ideias`. Tags e comentários ficam dentro do documento da ideia; nenhuma coleção auxiliar é criada.

| Campo | Tipo | Regra |
| --- | --- | --- |
| `_id` | ObjectId | Gerado pelo MongoDB |
| `titulo` | string | Obrigatório, até 80 caracteres |
| `descricao` | string | Opcional, até 500 caracteres |
| `autor` | string | Obrigatório |
| `tags` | array de string | Padrão `[]`; sempre minúsculas e sem repetição |
| `curtidas` | número | Padrão `0`; incrementado com `$inc` |
| `comentarios` | array de subdocumentos | Padrão `[]` |
| `criadoEm` | data | Gerado automaticamente pelo Mongoose |
| `atualizadoEm` | data | Atualizado automaticamente pelo Mongoose |

Cada comentário em `comentarios` tem:

| Campo | Tipo | Regra |
| --- | --- | --- |
| `_id` | ObjectId | Identificador próprio do subdocumento, preservado |
| `autor` | string | Obrigatório |
| `texto` | string | Obrigatório |
| `criadoEm` | data | Gerado pela API no momento do comentário |

O schema usa `timestamps` mapeado para `criadoEm` e `atualizadoEm`, `versionKey: false` (sem `__v` nas respostas) e o índice `IdeiaSchema.index({ tags: 1 })`, criado no MongoDB como `tags_1`.

Exemplo de documento armazenado:

```json
{
  "_id": "676010a1f1c2b3a4d5e6f7a8",
  "titulo": "Modo escuro no Patrimônio",
  "descricao": "Opção de tema escuro para quem usa o sistema o dia todo",
  "autor": "Gabriel",
  "tags": ["front", "ux"],
  "curtidas": 3,
  "comentarios": [
    {
      "autor": "Samuel",
      "texto": "Boa, dá pra usar o tema do Tailwind",
      "criadoEm": "2026-12-16T10:00:00.000Z",
      "_id": "676010a1f1c2b3a4d5e6f7b0"
    }
  ],
  "criadoEm": "2026-12-16T09:00:00.000Z",
  "atualizadoEm": "2026-12-16T10:00:00.000Z"
}
```

## Validação e tratamento de erros

- `ValidationPipe` global no `main.ts` com `whitelist: true`, `forbidNonWhitelisted: true` e `transform: true`.
- DTOs validam tipos, limites e campos permitidos; `descricao` e `tags` usam `@ValidateIf((_object, value) => value !== undefined)` para permitir a ausência e rejeitar `null`.
- O `ParseObjectIdPipe` valida o formato de 24 caracteres hexadecimais antes de consultar o MongoDB e retorna `404` para id malformado. O service lança `404` quando a ideia não existe.
- Textos passam por `trim`; strings vazias ou só com espaços são rejeitadas.
- Mensagens de validação em português; campos desconhecidos geram `O campo "nome" não é permitido.`

## Testes

Os cenários obrigatórios foram verificados manualmente com `curl` na API rodando no Docker:

| # | Cenário | Resultado obtido |
| --- | --- | --- |
| 1 | `POST /ideias` sem `titulo` | `400` |
| 2 | `POST /ideias` com `titulo` de 81 caracteres | `400` (80 caracteres → `201`) |
| 3 | `POST /ideias` enviando `curtidas` | `400` |
| 4 | `POST /ideias` com `tags` como string | `400` |
| 5 | `POST /ideias` com número dentro de `tags` | `400` |
| 6 | `POST /ideias` com `tags: null` | `400` |
| 7 | `POST /ideias` com `descricao: null` | `400` |
| 8 | `POST /ideias` com `tags: ["UX", "ux"]` | `201`, armazenando `["ux"]` |
| 9 | `GET /ideias?tag=a&tag=b` | `400` |
| 10 | `PATCH /ideias/abc/curtir` | `404` |
| 11 | ObjectId válido, mas inexistente (curtir, comentar e excluir) | `404` |
| 12 | Envio de JSON malformado | `400` |

Além disso, foram verificados:

- todos os seis endpoints com sucesso, incluindo `DELETE` com `204` e corpo vazio, `criadoEm` e `_id` próprios do comentário, `atualizadoEm` alterado em curtir/comentar e ordem da listagem da mais nova para a mais antiga;
- filtro por tag exato (`front` não traz `frontend`) e normalização de `?tag=FRONT`;
- entradas inválidas diversas (corpo vazio, `null`, array, tipos errados, campos extras, id malformado em todas as rotas), sem nenhum `500`;
- concorrência em curtidas com chamadas simultâneas, sem perda de incremento;
- `explain("executionStats")` da consulta `{ tags: "front" }`: plano com `IXSCAN` usando o índice `tags_1`;
- apenas a coleção `ideias` no banco, com os índices `_id_` e `tags_1`;
- o roteiro do README em uma cópia limpa da árvore de trabalho (sem `node_modules`, `dist` ou `.env`), copiando `.env.example` para `.env` e subindo com Docker Compose, com Swagger e endpoints respondendo.

Os testes são manuais; testes automatizados com Jest são um diferencial opcional e não foram implementados.

## Decisões

Cada decisão abaixo está no formato **problema → escolha → alternativa descartada → motivo**.

### Exigências do escopo

- **Coleção única com tags e comentários embutidos:** problema — onde armazenar tags e comentários sem criar coleções extras; escolha — uma única coleção `ideias`, com `tags` como array de strings e `comentarios` como array de subdocumentos com `_id` próprio; alternativa descartada — coleções separadas para tags e comentários ou tabelas relacionais; motivo — exigência explícita do escopo e do Brandbook, e a leitura/exclusão da ideia já envolve seus comentários sem junções.
- **Apenas os seis endpoints obrigatórios:** problema — manter a API exatamente dentro do contrato e sem rotas que não deveriam existir; escolha — implementar somente a tabela de endpoints do escopo, com os códigos de sucesso definidos (201, 200, 200, 200, 201, 204) e remover o endpoint de scaffold `GET /` ("Hello World") junto com `AppController`, `AppService` e os testes de exemplo que o referenciavam; alternativa descartada — manter `GET /` ou criar rotas extras; motivo — o escopo pede exatamente esses endpoints e a rota de scaffold apareceria no Swagger como operação indevida.
- **Validação global com DTOs e rejeição de `null`:** problema — impedir dados inválidos, campos internos e entradas nulas de chegarem ao banco ou gerarem `500`; escolha — `ValidationPipe` global com `whitelist: true`, `forbidNonWhitelisted: true` e `transform: true`, DTOs para entrada e `@ValidateIf((_object, value) => value !== undefined)` em `descricao` e `tags`; alternativa descartada — validar manualmente no controller/service, usar `@IsOptional` (que aceita `null`) ou deixar o Mongoose validar; motivo — exigência do escopo/Brandbook e nenhum endpoint pode devolver `500` por entrada do usuário.
- **`ParseObjectIdPipe` e 404 para id inválido ou inexistente:** problema — um `:id` malformado geraria erro de cast do Mongoose e não deve chegar ao banco; escolha — `ParseObjectIdPipe` dedicado valida 24 caracteres hexadecimais e lança `404`; nos services, documento não encontrado também retorna `404`; alternativa descartada — responder `400` para id malformado ou deixar o erro do Mongoose virar `500`; motivo — o contrato define `404` para id inexistente ou inválido.
- **Regras de campos e normalização de tags:** problema — garantir os limites, campos obrigatórios e consistência das tags; escolha — `titulo` obrigatório até 80, `descricao` opcional até 500, `autor` obrigatório, textos não vazios, `tags` opcional como array de strings normalizado para minúsculas e sem duplicatas, e bloqueio de `curtidas`, datas, comentários e `_id` na criação; alternativa descartada — aceitar esses campos do cliente ou deixar a normalização de tags para o consumidor; motivo — regras explícitas da modelagem e da matriz de validação do escopo.
- **Ordenação e filtro exato com índice:** problema — listar da mais recente para a mais antiga e filtrar por tag exata sem varrer a coleção; escolha — `.sort({ criadoEm: -1 })`, filtro `{ tags: tag }`, índice `IdeiaSchema.index({ tags: 1 })` e rejeição de `tag` repetida na query; alternativa descartada — ordenar ou filtrar no cliente, usar regex/parte do texto ou não criar índice; motivo — exigência do escopo/Brandbook; o índice `tags_1` foi confirmado no MongoDB e a consulta usa `IXSCAN`.
- **Atualizações atômicas com `$inc` e `$push`:** problema — incrementar curtidas e adicionar comentários sem perder alterações concorrentes nem regravar o documento inteiro; escolha — `findOneAndUpdate` com `$inc: { curtidas: 1 }` e `$push: { comentarios: comentario }`, usando `new: true` para retornar a ideia atualizada; exclusão com `deleteOne`; alternativa descartada — buscar, alterar em memória e `save()`, ou substituir o documento inteiro; motivo — operadores atômicos exigidos pelo escopo; chamadas simultâneas de curtir foram testadas sem perda de incremento.
- **Timestamps e comentário gerados pela API:** problema — não permitir que o cliente defina datas ou identificadores internos; escolha — `timestamps` do Mongoose mapeado para `criadoEm`/`atualizadoEm`, `_id` automático do subdocumento de comentário e `criadoEm: new Date()` no service; alternativa descartada — aceitar datas/`_id` no DTO ou atualizar `atualizadoEm` manualmente com `$set` em cada operação; motivo — exigência de modelagem e o comportamento nativo do Mongoose foi testado em criar, curtir e comentar.
- **Docker Compose com healthcheck, volume e ambiente:** problema — subir banco e API juntos com um único comando, sem a API iniciar antes do banco e sem credenciais no repositório; escolha — `mongo:8` com healthcheck autenticado via `mongosh` e `db.adminCommand('ping')`, volume nomeado `mongo_data`, `depends_on` com `condition: service_healthy`, `MONGO_URI` montada com host interno `mongo` e `authSource=admin`, `.env.example` versionado e `.env` ignorado; alternativa descartada — subir sem healthcheck, usar dados sem volume persistente ou gravar credenciais/URI no código; motivo — requisitos de Docker e ambiente do escopo/Brandbook.
- **Swagger em `/docs`:** problema — documentar os endpoints e os contratos de entrada de forma interativa; escolha — Swagger UI em `/docs` e especificação OpenAPI em `/docs-json`, com schemas dos DTOs, parâmetros, corpos e códigos de resposta; alternativa descartada — não ter documentação (ou apenas exemplos no README); motivo — exigência do escopo de Swagger acessível em `/docs`.

### Escolhas pessoais

- **Porta configurável e diferença entre `.env` e `.env.example`:** problema — a porta padrão 3000 pode estar ocupada no ambiente local, mas o exemplo precisa funcionar em qualquer clone; escolha — `.env.example` com `PORT=3000`, `.env` local não versionado com `PORT=3001` e Compose publicando `${PORT}:${PORT}`; alternativa descartada — fixar a porta no código/Compose ou trocar o exemplo para 3001; motivo — o exemplo segue o caminho de aceitação padrão e o `.env` local resolve o conflito sem alterar o projeto.
- **Imagem da API com Node 24 Alpine, `npm ci` e usuário `node`:** problema — reduzir tamanho da imagem e privilégios do processo dentro do requisito de Dockerfile multi-stage; escolha — estágios `node:24-alpine` com instalação via `npm ci` e execução como usuário `node`; alternativa descartada — imagem única ou imagem completa com execução como root; motivo — imagem menor e menos privilégio, mantendo o multi-stage exigido.
- **Omitir `__v` com `versionKey: false`:** problema — o Mongoose adiciona um campo interno de versão que não faz parte do contrato; escolha — desativar `versionKey` no schema; alternativa descartada — deixar `__v` nas respostas ou removê-lo na serialização; motivo — respostas mais limpas, sem campo interno desnecessário.
- **Mensagens de erro em português:** problema — as mensagens padrão do `class-validator` vêm em inglês; escolha — mensagens customizadas em PT-BR nos decorators e um `exceptionFactory` que traduz também a mensagem de campo não permitido; alternativa descartada — manter as mensagens padrão em inglês ou adotar uma biblioteca de internacionalização; motivo — consistência com o idioma do projeto e clareza para quem usa a API. A mensagem de JSON malformado continua em inglês porque vem do parser do Express.
- **Swagger com decorators explícitos, sem plugin CLI:** problema — documentar os DTOs e operações sem depender de uma etapa extra no build; escolha — decorators explícitos (`@ApiProperty`, `@ApiTags`, `@ApiOperation`, `@ApiParam`, `@ApiQuery`, `@ApiResponse`) e configuração manual no `main.ts`; alternativa descartada — plugin CLI do `@nestjs/swagger`; motivo — o contrato fica visível no código e o build permanece simples.
- **Normalizar `tag` da query com `trim` e minúsculas:** problema — usuários podem digitar `FRONT` ou espaços, mas o filtro deve continuar exato; escolha — aplicar `trim` e minúsculas antes de comparar com igualdade exata; alternativa descartada — comparação sensível a maiúsculas/espaços ou filtro parcial por regex; motivo — melhora a usabilidade sem transformar o filtro em busca parcial; parâmetro repetido continua sendo rejeitado.
- **`trim` nos textos e rejeição de tag vazia:** problema — espaços nas pontas poderiam driblar obrigatoriedade, limites ou criar tags aparentemente duplicadas; escolha — aplicar `trim` em `titulo`, `descricao`, `autor`, `texto` e nas tags, e retornar `400` para tag vazia ou só com espaços; alternativa descartada — aceitar espaços como conteúdo ou descartar elementos vazios silenciosamente; motivo — validação previsível e sem alteração silenciosa dos dados enviados.
- **`tags: []` aceito e somente `null` rejeitado:** problema — distinguir campo ausente, lista vazia e `null`; escolha — ausência de `tags` ou `tags: []` são aceitos e armazenados como `[]`; `tags: null` retorna `400`; alternativa descartada — exigir pelo menos uma tag ou tratar `null` como lista vazia; motivo — tags são opcionais e uma lista vazia é um valor válido; `null` não é um array.
- **Separação entre validação no DTO e normalização no service:** problema — decidir onde validar formato e onde aplicar a regra de negócio das tags; escolha — o DTO valida formato, limites e faz o `trim`; o service converte tags para minúsculas, remove duplicatas com `Set` e monta explicitamente os dados persistidos; alternativa descartada — fazer toda a normalização em transforms do DTO ou em setters do schema; motivo — cada camada fica com uma responsabilidade clara e o service não repassa campos internos recebidos.
- **Sem filtro de exceção customizado para JSON malformado:** problema — JSON malformado precisa responder `400` e não `500`; escolha — depender do parser do Express, que já responde `400`, e não criar um filtro específico; alternativa descartada — criar um filtro de exceção para reescrever a resposta; motivo — o comportamento já atende ao contrato, então o filtro seria uma camada desnecessária.
- **Testes manuais primeiro; Jest adiado:** problema — validar os requisitos obrigatórios sem aumentar o escopo; escolha — testar manualmente com `curl` no Docker a matriz de 12 cenários, os seis endpoints, concorrência e o índice; alternativa descartada — implementar testes automatizados com Jest imediatamente; motivo — o escopo obrigatório foi verificado e Jest é um diferencial opcional, não solicitado.
- **README e nomes de domínio em português:** problema — manter a documentação e o código de domínio no mesmo idioma do projeto; escolha — README, classes, DTOs, schemas e mensagens em português, mantendo nomes de bibliotecas e tipos como `ValidationPipe`, `ObjectId` e `NestFactory`; alternativa descartada — usar identificadores e documentação em inglês; motivo — consistência com o idioma do projeto e dos documentos de referência.
- **Remoção do `@nestjs/observe`:** problema — o scaffold tinha uma dependência fora da stack obrigatória; escolha — removê-la do projeto; alternativa descartada — manter a dependência sem uso; motivo — reduzir dependências e ruído, mantendo apenas o que a stack pede.
- **Cache de build fora do Git:** problema — o arquivo `tsconfig.build.tsbuildinfo` era versionado e mudava a cada build; escolha — adicionar `*.tsbuildinfo` ao `.gitignore` e remover o arquivo do versionamento; alternativa descartada — continuar versionando o cache; motivo — evita ruído nos diffs e arquivos gerados no repositório.

## Fora do escopo

Não foram implementados login/autenticação (não existe por definição do projeto), frontend, ranking de tags, busca textual, paginação, ordenação por curtidas, remoção individual de comentários e testes automatizados com Jest. Todos são diferenciais opcionais do teste e não foram solicitados.

## Guia adicional

O [GUIA.md](./GUIA.md) reúne exemplos de requisição, o passo a passo para testar pelo Insomnia, um roteiro de demonstração e perguntas prováveis para a apresentação.

## Perguntas

1. Se este mural fosse feito em MySQL, quantas tabelas existiriam e quais joins a listagem precisaria?
    No mínimo umas 4 tabelas, ideia comentario tags e ideia_tag. a listagem tem que usar left join com comentarios, ideias_tags, e tags, pra não perder comentários ou tags ao puxar ideia

2. O que ficou mais simples por usar MongoDB?
    Uma leitura já traz toda a ideia, com comentário e tudo, comentar é um push e excluir a ideia leva os comentários junto

3. Como você listaria todos os comentários de um mesmo autor, em todas as ideias? Isso seria mais fácil no MySQL?
    No mongoDB, match nas ideias em que ele comentou, unwind para separar os comentarios e outro match pelo autor. em mysql seria um select em comentarios com WHERE = autor

4. Por que os comentários ficaram dentro da ideia e não numa coleção separada? Em que situação você separaria?
    Porque os comentários só fazem sentido se eles tiverem uma ideia vinculada. se eles crescessem demais, aí dária pra paginar ou separar em um documento diferente.

5. O Sistema de Patrimônio deveria usar MongoDB? Justifique.
    Não. são muitas tabelas que possuem muitas relações entre si. Mongo só fária sentido se os ativos tivessem atributos muito diferentes.
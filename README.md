# Linka — Mural de Ideias

> Ideias que conectam.

API REST para um mural onde qualquer pessoa publica ideias de melhoria para sistemas internos, e outras curtem e comentam. Não há login: o autor é um nome digitado.

## Tecnologias

- NestJS e TypeScript
- MongoDB 8 com Mongoose (`@nestjs/mongoose`)
- `@nestjs/config`
- Docker e Docker Compose

## Situação atual

- [x] Projeto NestJS criado
- [x] MongoDB e API no Docker Compose, com healthcheck e volume
- [x] Conexão da API com o MongoDB via `MONGO_URI`
- [x] Remoção do `@nestjs/observe`
- [x] `.gitattributes` e `.dockerignore`
- [x] Schemas de ideia e comentário
- [x] Módulo de ideias e registro do model
- [x] Remoção do endpoint de scaffold `GET /` ("Hello World") e dos arquivos que o referenciavam
- [x] DTOs, `ValidationPipe` global, `POST /ideias` e `GET /ideias` (com filtro por tag)
- [x] `PATCH /ideias/:id/curtir`, `POST /ideias/:id/comentarios` e `DELETE /ideias/:id`
- [x] Swagger em `/docs`
- [ ] Testes dos casos de erro

## Como rodar

Requisitos: Docker e Docker Compose.

```bash
git clone URL_DO_REPOSITORIO
cd NOME_DA_PASTA
cp .env.example .env
docker compose up --build
```

A API responde em `http://localhost:3000` (ou na porta definida em `PORT`). Os seis endpoints de ideias estão disponíveis e documentados em `http://localhost:3000/docs` (ajuste a porta conforme o `.env`). Há também um [guia de endpoints, Insomnia e apresentação](./GUIA.md).

Para parar sem apagar os dados:

```bash
docker compose down
```

`docker compose down -v` apaga também o volume do banco.

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `MONGO_USER` | Usuário do MongoDB |
| `MONGO_PASSWORD` | Senha do MongoDB (letras, números e `_`) |
| `MONGO_DB` | Nome do banco |
| `PORT` | Porta da API |
| `MONGO_URI` | String de conexão |

No Docker, o Compose monta a `MONGO_URI` com o host `mongo`. Para rodar fora do Docker (`npm run start:dev`), use `localhost` na `MONGO_URI` do `.env` e suba só o banco com `docker compose up -d mongo`.

O usuário do MongoDB é criado apenas quando o volume está vazio. Se mudar as credenciais depois, será preciso recriar o volume ou alterar o usuário no banco.

## Endpoints

Todos os endpoints do escopo estão implementados.

| Método | Rota | Sucesso |
| --- | --- | --- |
| POST | `/ideias` | 201 + ideia criada |
| GET | `/ideias` | 200 + ideias, da mais nova para a mais antiga |
| GET | `/ideias?tag=front` | 200 + ideias com a tag |
| PATCH | `/ideias/:id/curtir` | 200 + ideia atualizada |
| POST | `/ideias/:id/comentarios` | 201 + ideia atualizada |
| DELETE | `/ideias/:id` | 204 sem corpo |

Erros: dados inválidos retornam 400; id inexistente ou malformado retorna 404.

O `GET /ideias?tag=front` é a mesma rota de `GET /ideias`, com o parâmetro de query opcional `tag`; por isso o Swagger lista cinco operações e documenta `tag` como parâmetro de `GET /ideias`. A especificação OpenAPI em JSON fica em `/docs-json`.

## Modelagem

Uma única coleção, `ideias`. Tags e comentários ficam dentro do documento da ideia.

| Campo | Regra |
| --- | --- |
| `titulo` | obrigatório, até 80 caracteres |
| `descricao` | opcional, até 500 caracteres |
| `autor` | obrigatório |
| `tags` | minúsculas e sem repetição |
| `curtidas` | começa em 0 |
| `comentarios` | cada um com `_id`, `autor`, `texto` e `criadoEm` |
| `criadoEm`, `atualizadoEm` | gerados pela API |

## Decisões

Regras já definidas; várias ainda serão implementadas.

- A porta é configurável; o exemplo usa 3000.
- A data do comentário será gerada no service, com `new Date()`.
- A tag do filtro será convertida para minúsculas.
- Os textos passarão por `trim`, e tag vazia retornará 400.
- `tags: []` é aceito.
- Curtidas não são limitadas por usuário, pois não há login.
- Os testes serão manuais primeiro; Jest é um diferencial.
- Remoção do endpoint de scaffold `GET /` ("Hello World"): problema — a rota não está na tabela do escopo e apareceria no Swagger como um endpoint extra; escolha — remover `AppController`, `AppService`, o spec do controller e o teste e2e de exemplo que os referenciavam; alternativa descartada — manter a rota; motivo — o escopo pede exatamente os seis endpoints obrigatórios e não criar arquivos desnecessários.
- `:id` inválido ou inexistente retorna 404 também em curtir, comentar e excluir: problema — o escopo exige 404 para ideia não encontrada, e um id malformado geraria erro de cast; escolha — `ParseObjectIdPipe` valida 24 caracteres hexadecimais antes do controller e o service confere se o documento existe; alternativa descartada — deixar o erro do Mongoose virar 500; motivo — entrada inválida não pode derrubar a requisição com 500.
- Curtir e comentar usam atualização atômica no MongoDB: problema — duas curtidas simultâneas poderiam se perder se o documento fosse lido e salvo em memória; escolha — `findOneAndUpdate` com `$inc` em `curtidas` e `$push` em `comentarios`, com `new: true` para retornar a ideia já atualizada; alternativa descartada — `findById`, alterar e `save()`; motivo — mantém os contadores corretos sob concorrência e devolve a resposta da operação.
- O `_id` e o `criadoEm` do comentário são gerados pela API: problema — o cliente não deve controlar identificador nem data; escolha — o subdocumento recebe `_id` automático do Mongoose no `$push` e `criadoEm: new Date()` no service; alternativa descartada — aceitar esses campos no DTO; motivo — evita dados forjados e duplicidade de responsabilidade.
- Swagger com decorators explícitos: problema — documentar os endpoints e os DTOs sem depender de plugin no build; escolha — `@ApiProperty`, `@ApiTags`, `@ApiOperation`, `@ApiParam`, `@ApiQuery` e `@ApiResponse` no controller e nos DTOs, com Swagger UI em `/docs` e OpenAPI JSON em `/docs-json`; alternativa descartada — plugin CLI do `@nestjs/swagger`; motivo — deixa o contrato explícito no código e evita etapa extra no build.

## Perguntas

1. Se este mural fosse feito em MySQL, quantas tabelas existiriam e quais joins a listagem precisaria?

2. O que ficou mais simples por usar MongoDB?

3. Como você listaria todos os comentários de um mesmo autor, em todas as ideias? Isso seria mais fácil no MySQL?

4. Por que os comentários ficaram dentro da ideia e não numa coleção separada? Em que situação você separaria?

5. O Sistema de Patrimônio deveria usar MongoDB? Justifique.
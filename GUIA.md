# Guia do Linka — endpoints, Insomnia e apresentação

Este guia reúne o que já está implementado na API, um roteiro para testar tudo pelo Insomnia e os pontos importantes para apresentar o projeto.

## Visão geral

O Linka é uma API REST de um mural de ideias. Qualquer pessoa publica uma ideia informando apenas um nome de autor, e outras pessoas podem curtir e comentar. Não há login, cadastro nem autenticação.

- **Stack:** NestJS + TypeScript, MongoDB 8, Mongoose (`@nestjs/mongoose`), `@nestjs/config`, Swagger (`@nestjs/swagger`), Docker e Docker Compose.
- **Banco:** uma única coleção, `ideias`. Tags e comentários ficam dentro do documento da ideia.
- **Validação:** `ValidationPipe` global com DTOs (`class-validator` e `class-transformer`).
- **Endpoints implementados:** os seis do escopo (criar, listar, listar por tag, curtir, comentar e excluir), documentados em `/docs`.

## Como subir a API

Na pasta do projeto:

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
```

O `docker compose ps` deve mostrar `linka-mongo-1` como `healthy` e `linka-api-1` como `Up`.

> **Atenção à porta:** neste ambiente local o `.env` usa `PORT=3001`, então a base é `http://localhost:3001`. O `.env.example` usa `PORT=3000`. Confira a porta em `docker compose ps` ou no `.env` antes de testar.

Para ver os logs da API:

```bash
docker compose logs api -f
```

Para parar sem apagar os dados:

```bash
docker compose down
```

**Nunca use `docker compose down -v`** durante a apresentação: a opção `-v` apaga o volume `mongo_data` e todos os dados.

---

## Endpoints

Todas as requisições com corpo usam `Content-Type: application/json`. Os exemplos usam a porta `3001`; troque para `3000` se o seu `.env` estiver com o valor do `.env.example`.

### 1. Criar ideia — `POST /ideias`

Aceita somente `titulo`, `descricao`, `autor` e `tags`. Campos internos como `curtidas`, `comentarios`, `criadoEm`, `atualizadoEm` e `_id` são rejeitados com `400`.

**Corpo de exemplo:**

```json
{
  "titulo": "Melhorar o login",
  "descricao": "Adicionar login com Google",
  "autor": "Samuel",
  "tags": ["Front", "UX"]
}
```

**Resposta `201`:**

```json
{
  "titulo": "Melhorar o login",
  "descricao": "Adicionar login com Google",
  "autor": "Samuel",
  "tags": ["front", "ux"],
  "curtidas": 0,
  "_id": "6b2486837ae5d654ea322e44",
  "comentarios": [],
  "criadoEm": "2026-12-18T01:04:03.508Z",
  "atualizadoEm": "2026-12-18T01:04:03.508Z"
}
```

**Regras:**

- `titulo`: obrigatório, texto, até 80 caracteres.
- `descricao`: opcional, texto, até 500 caracteres. Se enviada, não pode ser vazia; `null` é rejeitado.
- `autor`: obrigatório, texto não vazio.
- `tags`: opcional, lista de textos não vazios. Cada tag passa por `trim`, vira minúscula e duplicatas são removidas (`["UX", "ux"]` vira `["ux"]`). `tags: []` é aceito; `tags: null`, string ou número dentro da lista retornam `400`.
- Textos passam por `trim`, então `"   "` falha na validação.
- `curtidas` começa em `0`, `comentarios` em `[]` e as datas são geradas pela API.

### 2. Listar ideias — `GET /ideias`

**Resposta `200`:** lista de ideias, da mais nova para a mais antiga (`criadoEm` decrescente).

```json
[
  {
    "_id": "6b2486837ae5d654ea322e44",
    "titulo": "Melhorar o login",
    "descricao": "Adicionar login com Google",
    "autor": "Samuel",
    "tags": ["front", "ux"],
    "curtidas": 0,
    "comentarios": [],
    "criadoEm": "2026-12-18T01:04:03.508Z",
    "atualizadoEm": "2026-12-18T01:04:03.508Z"
  }
]
```

### 3. Listar por tag — `GET /ideias?tag=front`

**Resposta `200`:** apenas ideias que têm exatamente a tag informada. A comparação não diferencia maiúsculas de minúsculas (a API aplica `trim` e minúsculas no parâmetro), então `?tag=FRONT` encontra `front`, mas `?tag=frontend` não encontra `front`. O filtro usa o índice `tags_1`.

- `?tag=` (vazia) → `400`.
- `?tag=a&tag=b` (parâmetro repetido) → `400`.

### 4. Curtir ideia — `PATCH /ideias/:id/curtir`

Não recebe corpo. Usa `$inc` no MongoDB, então curtidas simultâneas não se perdem.

**Resposta `200`:** a ideia atualizada, com `curtidas` incrementado e `atualizadoEm` novo.

**Erros:** `404` se o id não tiver 24 caracteres hexadecimais ou se a ideia não existir.

### 5. Comentar — `POST /ideias/:id/comentarios`

**Corpo de exemplo:**

```json
{
  "autor": "Ana",
  "texto": "Gostei da ideia!"
}
```

**Resposta `201`:** a ideia atualizada com o novo comentário:

```json
{
  "_id": "6b2486837ae5d654ea322e44",
  "titulo": "Melhorar o login",
  "descricao": "Adicionar login com Google",
  "autor": "Samuel",
  "tags": ["front", "ux"],
  "curtidas": 0,
  "comentarios": [
    {
      "autor": "Ana",
      "texto": "Gostei da ideia!",
      "criadoEm": "2026-12-18T01:04:03.740Z",
      "_id": "6b2486837ae5d654ea322e45"
    }
  ],
  "criadoEm": "2026-12-18T01:04:03.508Z",
  "atualizadoEm": "2026-12-18T01:04:03.740Z"
}
```

**Regras:**

- `autor` e `texto` são obrigatórios, textos não vazios, com `trim`.
- `criadoEm` e `_id` do comentário são gerados pela API; enviá-los na requisição retorna `400`.
- `404` para id malformado ou ideia inexistente.

### 6. Excluir ideia — `DELETE /ideias/:id`

**Resposta `204`:** sem corpo. A ideia e os comentários embutidos são apagados juntos.

**Erros:** `404` para id malformado ou ideia inexistente (inclusive se excluir duas vezes).

### Formato dos erros

**`400` — validação:**

```json
{
  "statusCode": 400,
  "message": ["titulo é obrigatório", "titulo deve ser um texto"],
  "error": "Bad Request"
}
```

**`400` — campo desconhecido:**

```json
{
  "statusCode": 400,
  "message": ["O campo \"curtidas\" não é permitido."],
  "error": "Bad Request"
}
```

**`404` — id malformado:**

```json
{
  "message": "Identificador inválido",
  "error": "Not Found",
  "statusCode": 404
}
```

**`404` — ideia inexistente:**

```json
{
  "message": "Ideia não encontrada",
  "error": "Not Found",
  "statusCode": 404
}
```

JSON malformado também retorna `400`; a mensagem vem do parser do Express e fica em inglês. Nenhuma entrada inválida testada até aqui gerou `500`.

## Documentação interativa (Swagger)

- **`http://localhost:3001/docs`** (ajuste a porta conforme o `.env`): Swagger UI com todos os endpoints, parâmetros, corpos de exemplo e respostas documentadas. Também dá para usar o botão **Try it out** para testar sem sair do navegador.
- **`http://localhost:3001/docs-json`**: especificação OpenAPI 3.0 em JSON.

O Swagger lista cinco operações, porque `GET /ideias` e `GET /ideias?tag=front` são a mesma rota; o filtro aparece como o parâmetro de query opcional `tag` em `GET /ideias`. Os schemas de entrada documentados são `CriarIdeiaDto` (`titulo`, `descricao`, `autor`, `tags`) e `CriarComentarioDto` (`autor`, `texto`).

---

## Como testar no Insomnia

1. **Suba a API** com `docker compose up -d --build` e confirme a porta em `docker compose ps`.
2. **Crie um ambiente** chamado `Local` com as variáveis:
   - `base_url` = `http://localhost:3001` (ou `http://localhost:3000` se for a sua porta);
   - `ideia_id` = deixe vazio por enquanto.
3. **Use as variáveis nas URLs.** No Insomnia, o formato costuma ser `{{ _.base_url }}` (em versões mais antigas, `{{ base_url }}`). Exemplo: `{{ _.base_url }}/ideias`.
4. **Monte as requisições** abaixo em uma coleção `Linka`:

| Nome no Insomnia | Método | URL | Corpo (Body → JSON) |
| --- | --- | --- | --- |
| Criar ideia | POST | `{{ _.base_url }}/ideias` | `{"titulo":"Minha ideia","descricao":"Descrição opcional","autor":"Samuel","tags":["Front","UX"]}` |
| Listar ideias | GET | `{{ _.base_url }}/ideias` | — |
| Filtrar por tag | GET | `{{ _.base_url }}/ideias` + Query `tag=FRONT` | — |
| Curtir | PATCH | `{{ _.base_url }}/ideias/{{ _.ideia_id }}/curtir` | — |
| Comentar | POST | `{{ _.base_url }}/ideias/{{ _.ideia_id }}/comentarios` | `{"autor":"Ana","texto":"Gostei da ideia!"}` |
| Excluir | DELETE | `{{ _.base_url }}/ideias/{{ _.ideia_id }}` | — |

5. **Copie o `_id`** de uma ideia criada (no corpo da resposta do POST ou do GET), edite o ambiente `Local` e cole o valor em `ideia_id`. Sempre que excluir essa ideia, crie outra e atualize o `ideia_id`.
6. **Roteiro sugerido de teste:**
   - Crie uma ideia com `tags: ["Front", "UX"]` → `201` e tags `["front","ux"]`.
   - Liste as ideias → a criada aparece; crie uma segunda e veja que a mais nova vem primeiro.
   - Filtre com `tag=FRONT` → encontra apenas a ideia com `front`; teste `tag=frontend` em outra ideia com `frontend`.
   - Curtir duas vezes → `200`, `curtidas` vai para `1` e depois `2`.
   - Comentar → `201`, comentário com `_id` e `criadoEm` próprios, e `atualizadoEm` da ideia alterado.
   - Excluir → `204` sem corpo; repetir o DELETE → `404`; listar → a ideia não aparece mais.

### Testando os erros no Insomnia

| Teste | Como montar | Esperado |
| --- | --- | --- |
| Título ausente | POST `/ideias` com `{"autor":"Samuel"}` | `400` |
| Título com 81 caracteres | POST `/ideias` com título longo | `400` |
| Campo proibido | POST `/ideias` com `"curtidas":5` | `400` com mensagem de campo não permitido |
| `tags` como string | POST `/ideias` com `"tags":"front"` | `400` |
| `tags` com número | POST `/ideias` com `"tags":["front",123]` | `400` |
| `tags: null` ou `descricao: null` | POST `/ideias` com o campo `null` | `400` |
| Tag repetida na query | GET com Query `tag=a` e `tag=b` (dois parâmetros `tag`) | `400` |
| Id malformado | PATCH `/ideias/abc/curtir` | `404` `"Identificador inválido"` |
| Id válido inexistente | `000000000000000000000000` em curtir, comentar ou excluir | `404` `"Ideia não encontrada"` |
| Comentário com campo extra | POST comentários com `"criadoEm"` ou `"_id"` | `400` |
| JSON malformado | POST com JSON inválido (se o Insomnia bloquear, teste com `curl`) | `400` |

### Atalho: importar por cURL

O Insomnia permite importar requisições a partir de comandos `curl` (menu de importação). Troque `COLE_O_ID_AQUI` pelo `_id` de uma ideia:

```bash
curl -i -X POST http://localhost:3001/ideias -H 'Content-Type: application/json' -d '{"titulo":"Minha ideia","descricao":"Descrição opcional","autor":"Samuel","tags":["Front","UX"]}'
curl -i http://localhost:3001/ideias
curl -i 'http://localhost:3001/ideias?tag=front'
curl -i -X PATCH http://localhost:3001/ideias/COLE_O_ID_AQUI/curtir
curl -i -X POST http://localhost:3001/ideias/COLE_O_ID_AQUI/comentarios -H 'Content-Type: application/json' -d '{"autor":"Ana","texto":"Gostei da ideia!"}'
curl -i -X DELETE http://localhost:3001/ideias/COLE_O_ID_AQUI
```

---

## O que saber para apresentar o projeto

### Explicação em 30 segundos

> O Linka é uma API REST para um mural de ideias de melhorias. Sem login, uma pessoa publica uma ideia com título, descrição opcional, autor e tags; outras pessoas curtem e comentam. A API foi construída com NestJS, MongoDB e Docker, tem validação de entrada com DTOs, tratamento de erros 400 e 404 e atualizações atômicas no banco. O escopo tem exatamente seis endpoints, sem frontend.

### Arquitetura

Fluxo de uma requisição:

```text
Cliente (Insomnia / curl)
        ↓ HTTP + JSON
ValidationPipe global + DTOs (validação, trim, campos permitidos)
        ↓
ParseObjectIdPipe no :id (formato de ObjectId)
        ↓
IdeiasController (define rotas e códigos HTTP)
        ↓
IdeiasService (regras de negócio e acesso ao banco)
        ↓
Model Mongoose "Ideia"
        ↓
MongoDB 8 — coleção "ideias"
```

- **Controller:** só recebe a requisição e delega ao service.
- **Service:** normaliza tags, monta os dados que vão para o banco e faz as consultas.
- **DTOs:** definem o que entra; campos não declarados são proibidos.
- **Schemas Mongoose:** definem o formato do documento, defaults, timestamps e índice.

### Modelo de dados

Uma única coleção, `ideias`. Exemplo de documento:

```json
{
  "_id": "6b2486837ae5d654ea322e44",
  "titulo": "Melhorar o login",
  "descricao": "Adicionar login com Google",
  "autor": "Samuel",
  "tags": ["front", "ux"],
  "curtidas": 0,
  "comentarios": [
    {
      "autor": "Ana",
      "texto": "Gostei da ideia!",
      "criadoEm": "2026-12-18T01:04:03.740Z",
      "_id": "6b2486837ae5d654ea322e45"
    }
  ],
  "criadoEm": "2026-12-18T01:04:03.508Z",
  "atualizadoEm": "2026-12-18T01:04:03.508Z"
}
```

Pontos do schema:

- `tags` é uma lista de strings com `default: []` e índice `{ tags: 1 }` (aparece no MongoDB como `tags_1`), usado no filtro por tag.
- `curtidas` começa em `0`.
- `comentarios` é uma lista de subdocumentos com `_id` próprio, `autor`, `texto` e `criadoEm`.
- `versionKey: false` remove o campo `__v` das respostas.
- `timestamps` do Mongoose cria `criadoEm` e `atualizadoEm`; ambos foram conferidos também em curtir e comentar.

### Decisões técnicas que valem mencionar

1. **Escopo enxuto:** somente os seis endpoints pedidos; nenhum endpoint extra.
2. **Validação na entrada:** `ValidationPipe` com `whitelist: true`, `forbidNonWhitelisted: true` e `transform: true`. Campos desconhecidos ou internos retornam `400` em vez de serem ignorados. `descricao` e `tags` aceitam ausência, mas rejeitam `null`.
3. **Normalização:** textos passam por `trim`; tags são convertidas para minúsculas e deduplicadas no service. O filtro por tag também é normalizado antes da comparação exata.
4. **Atualizações atômicas:** curtir usa `findOneAndUpdate` com `$inc`; comentar usa `findOneAndUpdate` com `$push`. As duas operações usam `new: true` para devolver a ideia já atualizada. Isso evita perder curtidas quando duas requisições chegam ao mesmo tempo.
5. **Concorrência testada:** 20 chamadas simultâneas de curtir foram feitas após 2 curtidas normais; todas retornaram `200` e o total ficou em `22`, sem perda.
6. **Comentários embutidos:** ler uma ideia já traz todos os comentários; excluir a ideia apaga os comentários junto, sem coleção extra. O ponto de atenção é que documentos crescem se uma ideia tiver muitos comentários; nesse cenário faria sentido separar comentários em outra coleção.
7. **Erros previsíveis:** entrada inválida retorna `400`; id malformado ou ideia inexistente retorna `404`; não houve `500` nos testes manuais. O `ParseObjectIdPipe` valida o formato do id antes de consultar o banco.
8. **Docker:** MongoDB com healthcheck autenticado; a API só sobe depois que o banco está `healthy`. O volume nomeado `mongo_data` mantém os dados entre reinícios. A `MONGO_URI` dentro do Docker usa o host `mongo`; rodando a API fora do Docker, usa `localhost`.
9. **Sem autenticação:** não há login, então o autor é texto livre e curtidas não são limitadas por usuário. Isso está de acordo com o escopo.
10. **Testes e documentação:** os testes foram manuais via `curl` no Docker, cobrindo os 12 cenários da matriz de erros, os seis endpoints, concorrência de curtidas, índice `tags_1` e coleção única. A documentação usa Swagger com decorators explícitos em `/docs` e `/docs-json`, sem plugin de build. Jest/automação ficou de fora como diferencial opcional.

### Roteiro de demonstração

1. Mostrar `docker compose ps`: Mongo `healthy` e API `Up`.
2. Abrir a documentação interativa em `http://localhost:3001/docs` e mostrar os seis endpoints.
3. Criar uma ideia pelo Insomnia com `tags: ["Front", "UX"]` e destacar `["front","ux"]`, `curtidas: 0`, `comentarios: []`, datas e ausência de `__v`.
4. Criar uma segunda ideia e listar para mostrar a ordem da mais nova para a mais antiga.
5. Filtrar `?tag=FRONT` e mostrar que só retorna a ideia com a tag `front`; explicar que `front` não casa com `frontend`.
6. Curtir duas vezes e mostrar `curtidas: 1` e `2`.
7. Comentar e mostrar o comentário com `_id` e `criadoEm` gerados pela API, além do `atualizadoEm` da ideia alterado.
8. Testar um erro de validação (por exemplo, POST com `curtidas`) e um `404` (`PATCH /ideias/abc/curtir`).
9. Excluir a ideia e mostrar `204` sem corpo; repetir para mostrar `404`.
10. Se quiser mostrar o banco, exibir as coleções e os índices:

```bash
docker compose exec mongo sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "printjson(db.getSiblingDB(\"$MONGO_INITDB_DATABASE\").ideias.getIndexes())"'
```

O resultado esperado inclui `_id_` e `tags_1`.

### Perguntas prováveis

- **Por que MongoDB?** O escopo tem documentos com listas embutidas (tags e comentários), sem necessidade de juntar tabelas; uma única coleção atende ao modelo, e operadores atômicos como `$inc` e `$push` facilitam curtir e comentar.
- **Por que uma coleção só?** O enunciado pede tags e comentários dentro da ideia; assim a leitura e a exclusão da ideia já trazem ou removem os comentários.
- **Quando valeria separar os comentários?** Se cada ideia passasse a ter muitos comentários, ou se fosse necessário consultar, editar ou excluir comentários isoladamente com frequência.
- **Como o filtro por tag funciona?** A API normaliza o parâmetro e faz uma igualdade exata no array `tags`; o índice `tags_1` está criado para essa consulta.
- **O que acontece se o id for inválido?** O `ParseObjectIdPipe` devolve `404` com `"Identificador inválido"` antes de chegar ao service.
- **O que acontece se a ideia não existir?** `404` com `"Ideia não encontrada"` em curtir, comentar e excluir.
- **Curtidas simultâneas podem se perder?** Não nas condições testadas: o incremento é atômico no banco (`$inc`); 20 chamadas simultâneas foram somadas corretamente.
- **O que não foi implementado?** Frontend, login, paginação, busca, ranking de curtidas, exclusão individual de comentários e automação de testes com Jest — todos fora do escopo obrigatório.
- **Por que não existe `GET /ideias/:id`?** O escopo define exatamente seis endpoints; a leitura das ideias é feita pela listagem.
- **Onde estão as variáveis de ambiente?** No `.env` (não versionado); `.env.example` serve de modelo. Dentro do Docker, a `MONGO_URI` usa o host `mongo`; fora, `localhost`.
- **Por que `PORT=3001` no meu ambiente?** É o valor do `.env` local; o `.env.example` usa `3000` e o Compose publica `${PORT}:${PORT}`. Basta ajustar a URL no Insomnia.

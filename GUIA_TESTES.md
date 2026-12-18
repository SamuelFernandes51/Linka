# Guia de testes manuais no Insomnia

Roteiro operacional para amanhã: subir a API, testar os seis endpoints, rodar os 12 cenários obrigatórios, conferir o MongoDB e registrar o resultado. Tempo estimado: 30 a 45 minutos.

> **Porta usada neste guia:** `3001`, que é a porta do `.env` local atual. Se você estiver usando um clone limpo com o `.env.example`, a porta será `3000`; nesse caso troque `http://localhost:3001` por `http://localhost:3000` no ambiente do Insomnia. Confira a porta real em `docker compose ps`.
>
> Todos os títulos de ideias criadas para teste começam com `TESTE_MANUAL`. Isso permite limpar somente os dados de teste no final sem apagar outras ideias.

## 1. Antes de começar

No terminal, dentro da pasta do projeto:

```bash
cd /home/samuel/Documentos/programação/Linka
docker compose ps
```

O esperado é ver os dois containers `Up`, com o Mongo `healthy` e a API publicada na porta `3001`:

```text
NAME            STATUS                   PORTS
linka-api-1     Up ...                   0.0.0.0:3001->3001/tcp
linka-mongo-1   Up ... (healthy)         127.0.0.1:27017->27017/tcp
```

- Se os containers estiverem parados, suba com `docker compose up -d`.
- Se você alterou código desde o último build, recrie com `docker compose up -d --build`.
- Confirme o Swagger:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3001/docs
```

Deve imprimir `200`. Abra `http://localhost:3001/docs` no navegador: a página do Swagger deve listar **5 operações** (`POST /ideias`, `GET /ideias`, `PATCH /ideias/{id}/curtir`, `POST /ideias/{id}/comentarios`, `DELETE /ideias/{id}`), com `tag` como parâmetro de query opcional em `GET /ideias`. O filtro `GET /ideias?tag=front` é a sexta linha do escopo, mas usa a mesma rota de `GET /ideias`.

Se o Swagger não abrir ou o container não estiver saudável:

```bash
docker compose logs api --tail 60
docker compose logs mongo --tail 60
```

## 2. Configurando o Insomnia

1. Crie uma coleção chamada `Linka — Testes Manuais`.
2. Crie um ambiente chamado `Local` e defina as variáveis:
   - `base_url` = `http://localhost:3001`
   - `ideia_id` = vazio (será preenchido depois do primeiro `POST`)
   - Opcional: `ideia_b_id` = vazio (para guardar o id da segunda ideia)
3. Selecione o ambiente `Local` no topo do Insomnia.
4. Para usar as variáveis nas URLs, o formato atual é `{{ _.base_url }}`. Em versões mais antigas pode ser `{{ base_url }}`; ao digitar `{{`, o Insomnia mostra a lista de variáveis do ambiente.
5. Em toda requisição com corpo, escolha **Body → JSON**. O Insomnia envia `Content-Type: application/json` automaticamente.
6. Para copiar um id: envie o `POST`, copie o valor de `"_id"` da resposta, abra o ambiente `Local`, cole em `ideia_id`, salve e feche o editor de ambiente.
7. Para requisições sem corpo (`GET`, `PATCH .../curtir`, `DELETE`), use **Body → No Body**.
8. Para query params, use a aba **Query** e adicione o nome e o valor (por exemplo, `tag` / `FRONT`). Para `tag` repetida, adicione duas linhas com o mesmo nome `tag`; se a sua versão do Insomnia não permitir, digite `?tag=a&tag=b` diretamente na URL.

Sugestão de organização: crie duas pastas, `01 Fluxo principal` e `02 Erros`, e nomeie as requisições com os prefixos `01 Criar ideia`, `02 Listar`, etc.

Atalho: o Insomnia também importa requisições a partir de comandos `curl` (opção de importação). Os comandos estão no [GUIA.md](./GUIA.md).

## 3. Fluxo principal (caminho feliz)

### 3.1 Criar a ideia A

- **Nome:** `01 Criar ideia A`
- **Método:** `POST`
- **URL:** `{{ _.base_url }}/ideias`
- **Body (JSON):**

```json
{
  "titulo": "TESTE_MANUAL ideia A",
  "descricao": "  Descricao da ideia A  ",
  "autor": "  Samuel  ",
  "tags": ["Front", "front", "UX"]
}
```

**Esperado:**

- [ ] Status `201`.
- [ ] `_id` presente, com 24 caracteres hexadecimais.
- [ ] `titulo` = `"TESTE_MANUAL ideia A"`.
- [ ] `descricao` = `"Descricao da ideia A"` (sem os espaços das pontas).
- [ ] `autor` = `"Samuel"` (sem os espaços das pontas).
- [ ] `tags` = `["front", "ux"]` — minúsculas e sem repetição (`Front`, `front` viraram uma só `front`).
- [ ] `curtidas` = `0`.
- [ ] `comentarios` = `[]`.
- [ ] `criadoEm` e `atualizadoEm` presentes e iguais neste primeiro momento.
- [ ] Não existe o campo `__v`.

Copie o `_id` da resposta para a variável `ideia_id` do ambiente.

### 3.2 Criar a ideia B

- **Nome:** `02 Criar ideia B`
- **Método:** `POST`
- **URL:** `{{ _.base_url }}/ideias`
- **Body (JSON):**

```json
{
  "titulo": "TESTE_MANUAL ideia B",
  "autor": "Ana",
  "tags": ["frontend"]
}
```

**Esperado:**

- [ ] Status `201`.
- [ ] O campo `descricao` não aparece na resposta (não foi enviado).
- [ ] `tags` = `["frontend"]`.
- [ ] `curtidas` = `0` e `comentarios` = `[]`.
- [ ] `criadoEm` da ideia B é posterior ao da ideia A.

Copie o `_id` para `ideia_b_id` se quiser conferir/excluir depois.

### 3.3 Listar ideias

- **Nome:** `03 Listar ideias`
- **Método:** `GET`
- **URL:** `{{ _.base_url }}/ideias`
- **Body:** No Body

**Esperado:**

- [ ] Status `200`.
- [ ] Resposta é um array JSON.
- [ ] A ideia B aparece **antes** da ideia A (mais nova primeiro). Se existirem outras ideias, confira apenas a ordem relativa entre A e B.
- [ ] Nenhuma ideia da resposta tem `__v`.

### 3.4 Filtrar por tag

Crie a requisição `04 Filtrar por tag` com `GET` em `{{ _.base_url }}/ideias` e use a aba **Query**:

- [ ] **Caso 1:** Query `tag` = `FRONT` (maiúsculas). Status `200`; a ideia A aparece (tem tag `front`), a ideia B **não** aparece. Confirme que todas as ideias retornadas têm a tag `front`.
- [ ] **Caso 2:** Query `tag` = `frontend`. Status `200`; a ideia B aparece e a ideia A **não** aparece. Isso confirma que o filtro é exato (`front` não encontra `frontend`).
- [ ] **Caso 3:** Query `tag` = `ux`. Status `200`; a ideia A aparece.
- [ ] **Caso 4:** Query `tag` = `inexistente`. Status `200`; resposta `[]`.

Se a query ficar na URL em vez da aba Query, os equivalentes são `{{ _.base_url }}/ideias?tag=FRONT`, `?tag=frontend`, `?tag=ux` e `?tag=inexistente`.

### 3.5 Curtir a ideia A

- **Nome:** `05 Curtir`
- **Método:** `PATCH`
- **URL:** `{{ _.base_url }}/ideias/{{ _.ideia_id }}/curtir`
- **Body:** No Body

**Esperado na primeira chamada:**

- [ ] Status `200`.
- [ ] `curtidas` = `1` (começou em `0`).
- [ ] `atualizadoEm` é posterior ao valor da criação.
- [ ] `criadoEm` continua igual ao da criação.
- [ ] Os demais campos (`titulo`, `tags`, `comentarios`) não mudaram.

Envie a mesma requisição uma segunda vez:

- [ ] Status `200`.
- [ ] `curtidas` = `2`.
- [ ] `atualizadoEm` avançou em relação à primeira chamada (se ficar igual por coincidência de milissegundo, aguarde 1 segundo e envie de novo).

### 3.6 Comentar na ideia A

- **Nome:** `06 Comentar`
- **Método:** `POST`
- **URL:** `{{ _.base_url }}/ideias/{{ _.ideia_id }}/comentarios`
- **Body (JSON):**

```json
{
  "autor": "  Ana  ",
  "texto": "  Primeiro comentario  "
}
```

**Esperado no primeiro comentário:**

- [ ] Status `201`.
- [ ] `curtidas` continua `2`.
- [ ] `comentarios` tem 1 item.
- [ ] `autor` = `"Ana"` e `texto` = `"Primeiro comentario"` (sem espaços das pontas).
- [ ] O comentário tem `_id` próprio, com 24 caracteres hexadecimais.
- [ ] O comentário tem `criadoEm` gerado pela API (uma data válida).
- [ ] `atualizadoEm` da ideia avançou em relação ao valor após a segunda curtida.
- [ ] O `_id` da ideia A continua o mesmo.

Envie um segundo comentário com outro body:

```json
{
  "autor": "Bruno",
  "texto": "Segundo comentario"
}
```

**Esperado no segundo comentário:**

- [ ] Status `201`.
- [ ] `comentarios` tem 2 itens, na ordem: primeiro o da Ana, depois o do Bruno.
- [ ] O `_id` do primeiro comentário continua igual ao da resposta anterior.
- [ ] O segundo comentário tem um `_id` diferente e um `criadoEm` válido.

Faça `GET {{ _.base_url }}/ideias` e confira que os dois comentários continuam lá (persistiram no banco).

### 3.7 Excluir a ideia A

- **Nome:** `07 Excluir`
- **Método:** `DELETE`
- **URL:** `{{ _.base_url }}/ideias/{{ _.ideia_id }}`
- **Body:** No Body

**Esperado:**

- [ ] Status `204`.
- [ ] Corpo vazio (o Insomnia não deve mostrar JSON de resposta).
- [ ] Repita o mesmo `DELETE`: agora status `404`, com `"message": "Ideia não encontrada"`.
- [ ] `GET /ideias`: a ideia A não aparece mais; a ideia B continua aparecendo.
- [ ] `PATCH {{ _.base_url }}/ideias/{{ _.ideia_id }}/curtir`: status `404`.
- [ ] `POST {{ _.base_url }}/ideias/{{ _.ideia_id }}/comentarios` com body válido: status `404`.
- [ ] Os comentários foram junto com a ideia A (não há rota de comentário separada; a ideia e seus comentários são o mesmo documento).

## 4. Matriz de erros obrigatória (12 cenários)

Você pode criar uma pasta `02 Erros` no Insomnia para estas requisições. Todas as ideias criadas nestes testes devem ter títulos que começam com `TESTE_MANUAL` para facilitar a limpeza. Nenhum cenário pode retornar `500`.

| # | Requisição | Como montar | Resultado esperado |
| --- | --- | --- | --- |
| 1 | `POST /ideias` sem `titulo` | Body `{"autor":"Samuel"}` | `400`; mensagens incluem `titulo é obrigatório` |
| 2 | `POST /ideias` com `titulo` de 81 caracteres | Use a linha de 81 caracteres da seção 4.1 | `400`; `titulo deve ter no máximo 80 caracteres` |
| 3 | `POST /ideias` enviando `curtidas` | `{"titulo":"TESTE_MANUAL curtidas","autor":"Samuel","curtidas":5}` | `400`; `O campo "curtidas" não é permitido.` |
| 4 | `POST /ideias` com `tags` como string | `{"titulo":"TESTE_MANUAL tags string","autor":"Samuel","tags":"front"}` | `400`; `tags deve ser uma lista de textos` |
| 5 | `POST /ideias` com número em `tags` | `{"titulo":"TESTE_MANUAL tags numero","autor":"Samuel","tags":["front",123]}` | `400`; `cada tag deve ser um texto` |
| 6 | `POST /ideias` com `tags: null` | `{"titulo":"TESTE_MANUAL tags null","autor":"Samuel","tags":null}` | `400`; mensagens de validação de `tags` |
| 7 | `POST /ideias` com `descricao: null` | `{"titulo":"TESTE_MANUAL desc null","autor":"Samuel","descricao":null}` | `400`; mensagens de validação de `descricao` |
| 8 | `POST /ideias` com `tags: ["UX","ux"]` | `{"titulo":"TESTE_MANUAL tags duplicadas","autor":"Samuel","tags":["UX","ux"]}` | `201`; resposta com `"tags":["ux"]` |
| 9 | `GET /ideias?tag=a&tag=b` | `GET {{ _.base_url }}/ideias` com duas linhas `tag` na aba Query (`a` e `b`), ou URL com `?tag=a&tag=b` | `400`; `tag deve ser um texto único` |
| 10 | `PATCH /ideias/abc/curtir` | URL `{{ _.base_url }}/ideias/abc/curtir`, sem body | `404`; `Identificador inválido` |
| 11 | ObjectId válido, mas inexistente | Use `000000000000000000000000` no lugar do id em: `PATCH .../curtir`, `POST .../comentarios` (body válido) e `DELETE ...` | `404` nos três; `Ideia não encontrada` |
| 12 | Envio de JSON malformado | Ver seção 4.2 | `400` |

### 4.1 Strings prontas para o cenário 2

Cenário 2a — **81 caracteres** (deve retornar `400`):

```text
TESTE_MANUAL xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Cenário 2b — **80 caracteres** (deve retornar `201`):

```text
TESTE_MANUAL yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy
```

Para o cenário 2b, monte o body `{"titulo":"<cole a linha de 80 caracteres>","autor":"Samuel"}`. Confira que a resposta `201` tem `tags: []` e `curtidas: 0`.

### 4.2 Cenário 12 — JSON malformado

Se o Insomnia permitir enviar o Body JSON com erro de sintaxe, use:

```json
{"titulo": "quebrado"
```

O esperado é `400` (a mensagem vem do parser do Express, em inglês; isso é normal).

Se o Insomnia bloquear o envio, use o terminal:

```bash
curl -i -X POST http://localhost:3001/ideias -H 'Content-Type: application/json' -d '{"titulo": "quebrado"'
```

Substitua `3001` por `3000` se a sua porta for outra. O esperado é `HTTP/1.1 400 Bad Request`.

## 5. Testes extras recomendados

Não são obrigatórios pela matriz de 12, mas ajudam a confiar na API antes de apresentar. Todos devem retornar `400`, `404` ou `201` conforme indicado, nunca `500`:

- [ ] `POST /ideias` com `titulo: "   "` (só espaços) → `400`.
- [ ] `POST /ideias` com `autor: "   "` → `400`.
- [ ] `POST /ideias` com `descricao: "   "` → `400`.
- [ ] `POST /ideias` com corpo vazio, `null`, `[]` ou `"texto"` → `400`.
- [ ] `POST /ideias` com campo desconhecido `"foo":"bar"` → `400` com `O campo "foo" não é permitido.`.
- [ ] `POST /ideias` com `criadoEm`, `atualizadoEm`, `comentarios` ou `_id` → `400`.
- [ ] `POST /ideias` com `tags` objeto (`{}`), número ou `["front", null]` → `400`.
- [ ] `POST /ideias` com `tags: []` → `201` (lista vazia é aceita).
- [ ] `POST /ideias` com `titulo: 123` ou `true` é `400`; `descricao` numérica é `400`.
- [ ] `GET /ideias?tag=` (vazia) → `400`.
- [ ] `GET /ideias?tag=%20%20` (só espaços) → `400`.
- [ ] `GET /ideias?foo=bar` → `400`.
- [ ] `POST /ideias/:id/comentarios` sem `autor`, sem `texto`, com `autor: "   "`, `texto: "   "`, `autor: null` ou `texto: 123` → `400`.
- [ ] `POST /ideias/:id/comentarios` com `criadoEm`, `_id` ou `foo` no body → `400`.
- [ ] `POST /ideias/abc/comentarios` e `DELETE /ideias/abc` → `404` com `Identificador inválido`.
- [ ] `PATCH /ideias/0000000000000000000000/curtir` (23 caracteres) → `404`.
- [ ] `PUT /ideias` → `404` (método não implementado).

## 6. Conferindo o MongoDB e os logs

### 6.1 Coleções e índices

```bash
docker compose exec mongo sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "const d = db.getSiblingDB(\"$MONGO_INITDB_DATABASE\"); print(\"colecoes: \" + JSON.stringify(d.getCollectionNames())); print(\"indices: \" + JSON.stringify(d.ideias.getIndexes().map(i => ({ name: i.name, key: i.key }))));"'
```

**Esperado:**

- `colecoes: ["ideias"]` — sem coleção auxiliar para tags ou comentários.
- `indices` contendo `_id_` (`{ "_id": 1 }`) e `tags_1` (`{ "tags": 1 }`).

### 6.2 Plano da consulta por tag

```bash
docker compose exec mongo sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "const e = db.getSiblingDB(\"$MONGO_INITDB_DATABASE\").ideias.find({ tags: \"front\" }).explain(\"executionStats\"); print(JSON.stringify(e.queryPlanner.winningPlan)); print(JSON.stringify(e.executionStats));"'
```

**Esperado no `winningPlan`:**

- `"stage":"IXSCAN"` (uso de índice) e `"indexName":"tags_1"`.
- O `executionStats` mostra `totalKeysExamined` e `totalDocsExamined` compatíveis com as ideias que têm a tag (por exemplo, `nReturned: 1`, `totalKeysExamined: 1`, `totalDocsExamined: 1` para uma ideia).

Se o `winningPlan` vier com `COLLSCAN`, pare e avise: o índice não está sendo usado como esperado.

### 6.3 Logs da API

```bash
docker compose logs api --tail 100
```

- [ ] Nenhuma linha de erro/exception e nenhum `500` durante os testes.
- [ ] Se quiser filtrar no terminal: `docker compose logs api | grep -iE 'error|exception| 500 '` — não deve retornar nada.

## 7. Limpeza dos dados de teste

Ao terminar, remova somente os documentos cujo título começa com `TESTE_MANUAL`:

```bash
docker compose exec mongo sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "const c = db.getSiblingDB(\"$MONGO_INITDB_DATABASE\").ideias; const r = c.deleteMany({ titulo: /^TESTE_MANUAL/ }); print(\"removidos: \" + r.deletedCount); print(\"restantes: \" + c.countDocuments());"'
```

- `removidos` deve mostrar quantas ideias de teste você criou.
- `restantes` deve ser `0` se você não tinha outras ideias no banco; se tiver, confira que as suas ideias não começam com `TESTE_MANUAL`.
- A ideia B e qualquer ideia criada no cenário 8 ou 2b também serão removidas por esse comando.

Para parar os containers sem apagar dados:

```bash
docker compose down
```

**Não use `docker compose down -v`** a menos que queira apagar também o volume e todos os dados do banco.

## 8. Checklist para preencher durante os testes

Marque o status obtido em cada linha:

| Item | Status obtido | OK? |
| --- | --- | --- |
| `GET /docs` e `/docs-json` respondem 200 | | |
| `POST /ideias` (ideia A) | | |
| `POST /ideias` (ideia B, sem descrição) | | |
| `GET /ideias` ordenado (B antes de A) | | |
| `GET /ideias?tag=FRONT` (traz A, não B) | | |
| `GET /ideias?tag=frontend` (traz B, não A) | | |
| `PATCH /ideias/:id/curtir` (1, depois 2) | | |
| `POST /ideias/:id/comentarios` (dois comentários) | | |
| `DELETE /ideias/:id` (204 sem corpo) | | |
| DELETE repetido / curtir após excluir (404) | | |
| Cenário 1 — POST sem título (400) | | |
| Cenário 2 — título 81 (400) e 80 (201) | | |
| Cenário 3 — POST com curtidas (400) | | |
| Cenário 4 — tags string (400) | | |
| Cenário 5 — tags com número (400) | | |
| Cenário 6 — tags null (400) | | |
| Cenário 7 — descrição null (400) | | |
| Cenário 8 — tags `["UX","ux"]` → `["ux"]` (201) | | |
| Cenário 9 — `?tag=a&tag=b` (400) | | |
| Cenário 10 — id `abc` (404) | | |
| Cenário 11 — ObjectId inexistente em curtir/comentar/excluir (404) | | |
| Cenário 12 — JSON malformado (400) | | |
| Sem `500` nos logs da API | | |
| Coleção única e índices `_id_` e `tags_1` | | |
| `explain` com `IXSCAN` em `tags_1` | | |

## 9. Se algo der errado

| Sintoma | O que conferir |
| --- | --- |
| Insomnia mostra `connection refused` / `Failed to fetch` | Containers estão `Up`? A `base_url` usa a porta publicada (`3001` local ou `3000` com `.env.example`)? Veja `docker compose ps` e `docker compose logs api --tail 60`. |
| API reiniciando ou log com `Authentication failed` | As credenciais do `.env` não batem com o volume já criado. Não troque o `.env` local pelo `.env.example` se o volume foi criado com outra senha. Para um clone novo, `.env.example` → `.env` funciona com volume novo. Recriar volume apaga dados. |
| `GET /docs` retorna 404 | A API ainda está iniciando ou o endereço está sem `/docs`; aguarde o log `Nest application successfully started`. |
| `400` inesperado em um POST | Confira se o Body está em JSON (não em form-urlencoded), se não há vírgula sobrando, se o campo não é extra e se não há `null` em `descricao`/`tags`. Leia a lista de mensagens no corpo da resposta. |
| `404 Identificador inválido` em uma URL com id | O `ideia_id` precisa ter 24 caracteres hexadecimais; copie o `_id` da resposta do POST. Depois de excluir a ideia, aquele id passa a retornar 404; crie outra ideia e atualize `ideia_id`. |
| `404 Ideia não encontrada` em id válido | A ideia foi excluída ou o id é de outro teste; confira o id ou crie outra ideia. |
| `400` no cenário 9 mesmo com query estranha | Verifique se a aba Query está enviando duas linhas `tag`, ou digite `?tag=a&tag=b` direto na URL. |
| Mensagem em inglês no cenário 12 | Esperado: o JSON malformado é rejeitado pelo parser do Express, antes da validação dos DTOs. |
| Ideia não aparece na lista/ordem diferente | Podem existir outras ideias no banco; valide a presença e a ordem relativa das ideias A e B. Use títulos com prefixo `TESTE_MANUAL`. |
| Mudança de código não aparece | Rebuild: `docker compose up -d --build`. |

## 10. Ligação com a apresentação

Depois dos testes, use o [GUIA.md](./GUIA.md) para o roteiro de demonstração e as perguntas prováveis. O [README.md](./README.md) tem as instruções de execução do zero, a lista de endpoints e as decisões do projeto.

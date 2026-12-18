# FORJA — Biblioteca de exercícios

Documento técnico **para o dono** (você). Explica onde os exercícios moram, como adicionar novos, e como colocar imagens e vídeos próprios sem depender de bibliotecas externas.

---

## 1. Onde ficam os exercícios

Existem três fontes que o app combina automaticamente, nessa ordem:

| Fonte | Arquivo | O que é |
|---|---|---|
| 1. Catálogo FORJA | `src/domain/workout-engine.js` (array `baseExercises`) | ~20 exercícios curados manualmente, com instruções em PT-BR. Sempre disponíveis no plano. |
| 2. Catálogo wger | `src/data/wger-catalog.js` | ~160 exercícios da base pública wger (CC-BY-SA), em inglês, com imagens. **Apenas referência** — não é injetado em planos automaticamente. |
| 3. Mídia local | `src/data/exercise-media-map.json` + `public/exercises/` | Mapeia nome do exercício → arquivo de imagem/vídeo **seu**. Tem precedência sobre wger. |

> **V1.1.1 P3:** o `exercise-media-map.json` foi esvaziado por padrão. Antes, ele apontava para arquivos `webp` que ainda não existiam, o que deixava as cards mudas. Agora ele só tem dois exemplos comentados. **Coloque seus próprios arquivos** seguindo o passo 3 abaixo.

---

## 2. Como adicionar um exercício novo

Edite `src/domain/workout-engine.js`, vetor `baseExercises`. Cada item é:

```js
{
  name: "Stiff",
  aliases: ["Romanian Deadlift", "RDL"], // opcional, ajuda matching com wger e mídia
  group: "Pernas",                       // aparece no chip de filtro da Biblioteca
  equipment: "Barra",                    // texto livre
  level: "Intermediário",                // "Iniciante" | "Intermediário" | "Avançado"
  instructions: "Quadril vai para trás, coluna neutra...",
}
```

Regras:

- **name** precisa ser único.
- **group** define o chip de filtro. Use um dos já existentes (Peito, Costas, Ombros, Pernas, Braços, Core, Panturrilhas, Cardio) ou crie um novo — ele aparecerá automaticamente como chip.
- **level** define o **plano necessário** para o usuário ver o exercício na Biblioteca:
  - `Iniciante` → FREE
  - `Intermediário` ou `Base` → PRO
  - `Avançado` → PRO+
- **instructions** é o que aparece na descrição curta do card e na seção “Execução” do modal.

Não precisa mexer em mais nenhum arquivo. O exercício passa a aparecer na Biblioteca imediatamente e o IA-planner pode usá-lo nos planos.

---

## 3. Como adicionar imagem ou vídeo do exercício

1. Coloque o arquivo em `public/exercises/` (cria a pasta se não existir).
   - Imagens: `.webp` (recomendado, leve), `.jpg` ou `.png`.
   - Vídeos: `.mp4` (H.264, com loop curto de 4–8s já basta).
2. Abra `src/data/exercise-media-map.json` e adicione uma entrada com o **nome exato** do exercício (sem acentos é tolerado — o normalizador remove):

```json
{
  "Agachamento livre": {
    "imageUrl": "./public/exercises/agachamento.webp"
  },
  "Supino reto": {
    "videoUrl": "./public/exercises/supino.mp4",
    "imageUrl": "./public/exercises/supino-poster.webp"
  }
}
```

3. Pronto. Na próxima carga do app, o card do exercício na Biblioteca e na Tela de Treino mostra sua mídia. Se faltar arquivo, o app cai silenciosamente para o card só com texto — não quebra.

---

## 4. Como editar o catálogo wger (avançado)

`src/data/wger-catalog.js` é um snapshot da base wger. Se quiser **remover** exercícios que você considera ruins, basta apagar o objeto correspondente no array. Se quiser **traduzir** nome ou instruções, edite no próprio array — o app não baixa nada em runtime.

Recomendação: trate este arquivo como **catálogo de referência somente leitura**. Para exercícios que você quer no plano gerado por IA, prefira o caminho do passo 2 (catálogo FORJA), que tem instruções já em PT-BR e cobertura mídia local.

---

## 5. Erros comuns / dicas

- **A imagem não aparece**: confira o caminho. O app serve estaticamente — o arquivo precisa existir fisicamente em `public/exercises/`.
- **Nome não bate**: o matching ignora acentos e caixa, mas espaços contam. `"Supino reto "` (com espaço no fim) não bate com `"Supino reto"`.
- **Vídeo muito pesado**: comprima para H.264, 720p, 2-5MB. O app já usa `preload="none"` para economizar dados móveis.
- **Quero traduzir nomes da wger**: o catálogo é estático. Edite direto em `src/data/wger-catalog.js` — não há serviço de tradução em runtime.

---

## 6. Roadmap

- Migrar `exercise-media-map.json` para o Supabase Storage, permitindo upload via painel admin.
- Permitir que personal trainers anexem mídia própria para seus alunos.
- Tradução dos 160 exercícios wger para PT-BR.

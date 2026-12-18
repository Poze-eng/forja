# 🎬 FORJA — Mídia de Exercícios (guia operacional)

> **Status: estrutura pronta e VAZIA de propósito.** O app já procura mídias locais automaticamente e, enquanto não existirem, usa o catálogo público wger como fallback. Nada quebra sem mídia.
> **Próxima etapa:** o dono enviará um ZIP com as mídias separadas por treino. Este documento é o contrato desse processo.

---

## 1. Como o app consome mídia (já implementado)

1. Na abertura, o app lê **`src/data/exercise-media-map.json`** (chave = nome do exercício em PT-BR, igual ao que aparece na Biblioteca)
2. Se o exercício está no mapa → usa a mídia local de **`public/exercises/`**
3. Se não está → fallback automático para o catálogo wger (CC-BY-SA)

O arquivo `exercise-media-map.json` já contém instruções embutidas nas chaves `_LEIA_ME`, `_STATUS` e `_FORMATO_EXEMPLO` (chaves com `_` são ignoradas pelo app).

## 2. Formatos aceitos

| Tipo | Formato | Especificação |
|---|---|---|
| Imagem | `.webp` (preferido), `.png`, `.jpg` | 800×450 (16:9), ≤ 80 KB |
| Vídeo | `.mp4` (H.264) ou `.webm` | 720p, 5–10s, loop, sem áudio, ≤ 6 MB |

Nomes de arquivo: minúsculas, sem acento, com hífens — `agachamento-livre.webp`.
Otimizar imagens antes: `cwebp -q 80 input.png -o output.webp`.

## 3. Processo quando o ZIP de mídias chegar

1. Soltar os arquivos em **`public/exercises/`** (podem vir organizados por pasta de treino no ZIP — serão achatados para esta pasta)
2. Preencher o mapa `src/data/exercise-media-map.json`:
   ```json
   "Agachamento livre": { "imageUrl": "./public/exercises/agachamento-livre.webp", "videoUrl": "./public/exercises/agachamento-livre.mp4" }
   ```
3. Recarregar o app — as mídias aparecem na Biblioteca e no treino automaticamente via `mediaForExercise()`. **Zero mudança de código.**

## 4. Como adicionar um exercício NOVO (além das mídias)

Ver `docs/TECNICO/EXERCISES.md` — o exercício precisa existir no catálogo antes de receber mídia.

## 5. Checklist de qualidade para o lote de mídias

- [ ] Todos os arquivos nos formatos/pesos da tabela acima
- [ ] Nome do arquivo corresponde à chave do mapa (mesma grafia do exercício, normalizada)
- [ ] Imagem mostra a posição inicial correta do movimento
- [ ] Vídeo em loop limpo (sem corte seco entre fim e início)
- [ ] Sem logos/marcas de terceiros visíveis (direitos de uso)

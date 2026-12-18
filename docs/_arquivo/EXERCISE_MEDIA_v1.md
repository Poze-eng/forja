# FORJA — Mídia Própria de Exercícios (P6)

## Onde adicionar
- Pasta: `public/exercises/`
- Mapeamento: `src/data/exercise-media-map.json` (chave = nome do exercício em PT-BR, valor = `{ imageUrl, videoUrl? }`)

## Formatos aceitos
- **Imagem**: `.webp` (preferido), `.png`, `.jpg`
- **Vídeo**: `.mp4` (H.264, ≤ 6 MB), `.webm`

## Resolução recomendada
- Imagem: **800×450** (16:9), peso ≤ 80 KB cada
- Vídeo: **720p**, 5–10 segundos, em loop, sem áudio

## Como adicionar um exercício novo
1. Salve o arquivo em `public/exercises/nome.webp`
2. Adicione no `exercise-media-map.json`:
   ```json
   "Nome do exercício": { "imageUrl": "./public/exercises/nome.webp" }
   ```
3. Recarregue o app — o engine encontra automaticamente via `mediaForExercise()`.

## Fallback
Se o nome não estiver no map local, o engine usa o catálogo público wger (CC-BY-SA) como fallback. Sem mídia externa quebrar nada.

## Boas práticas
- Use `webp` para fotos (~30% menor que PNG/JPG).
- Nome do arquivo em minúsculas, sem acento, com hífens: `agachamento-livre.webp`.
- Otimize com `cwebp -q 80 input.png -o output.webp` antes de commitar.

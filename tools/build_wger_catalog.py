import json, re, html, requests
from pathlib import Path

BASE = 'https://wger.de/api/v2/exerciseinfo/?format=json&limit=200'
OUT = Path('src/data/wger-catalog.js')
PT_CATEGORY = {
    'Chest': 'Peito', 'Back': 'Costas', 'Legs': 'Pernas', 'Arms': 'Braços', 'Abs': 'Core',
    'Shoulders': 'Ombros', 'Calves': 'Panturrilhas', 'Cardio': 'Cardio'
}
KEYWORDS = [
    'press', 'bench', 'push', 'row', 'pull', 'curl', 'tricep', 'bicep', 'squat', 'deadlift',
    'lunge', 'hip thrust', 'leg', 'calf', 'plank', 'crunch', 'raise', 'fly', 'pulldown',
    'extension', 'dip', 'split squat', 'romanian', 'face pull', 'shoulder'
]
PT_ALIASES = {
    'Chest Press': ['Supino reto', 'Supino máquina'],
    'Incline Bench Press - MP': ['Supino inclinado'],
    'Overhead Press': ['Desenvolvimento', 'Desenvolvimento militar'],
    'Single-arm dumbbell shoulder press': ['Desenvolvimento unilateral'],
    'Bent Over Rowing Reverse': ['Remada curvada', 'Remada com barra'],
    'Long-Pulley (low Row)': ['Remada baixa'],
    'TRX Rows': ['Remada invertida'],
    'Tricep Pushdown on Cable': ['Tríceps na polia', 'Triceps na polia', 'Tríceps corda'],
    'Triceps Pushdown': ['Tríceps pulley'],
    'Straight Bar Cable Curls': ['Rosca direta na polia'],
    'Alternating bicep curls': ['Rosca alternada'],
    'Reverse Curl': ['Rosca inversa'],
    'Dumbbell Front Squat': ['Agachamento frontal com halteres'],
    'Slow Squat': ['Agachamento livre', 'Agachamento'],
    'Bodyweight lunge HD': ['Avanço', 'Lunge'],
    'Barbell Hip Thrust': ['Hip thrust'],
    'Dumbbell Romanian Deadlift': ['Stiff com halteres', 'Levantamento romeno'],
    'Front Plank': ['Prancha'],
    'Plank Shoulder Taps': ['Prancha com toques no ombro'],
    'Crunches HD': ['Abdominal crunch'],
    'Weighted Crunch': ['Abdominal com carga'],
    'Face Pulls': ['Face pull'],
    'Machine chest fly': ['Crucifixo máquina'],
    'Cable Fly': ['Crucifixo no cabo'],
    'Landmine press': ['Landmine press'],
    'Dumbbell Deadlift': ['Levantamento terra com halteres'],
    'Dumbbell Rear Lunge': ['Afundo com halteres'],
    'Double Leg Calf Raise': ['Elevação de panturrilha'],
}

def strip_html(text):
    text = html.unescape(text or '')
    text = re.sub(r'<[^>]+>', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def pick_translation(item):
    translations = item.get('translations', [])
    english = next((t for t in translations if t.get('language') == 2 and t.get('name')), None)
    chosen = english or next((t for t in translations if t.get('name')), {})
    name = chosen.get('name') or f"Exercício {item['id']}"
    description = strip_html(chosen.get('description_source') or chosen.get('description') or '')
    return name, description

items = []
url = BASE
seen = set()
while url:
    data = requests.get(url, timeout=60).json()
    for item in data.get('results', []):
        if item['id'] in seen:
            continue
        seen.add(item['id'])
        name, description = pick_translation(item)
        hay = f"{name} {description}".lower()
        if not any(k in hay for k in KEYWORDS):
            continue
        media_image = None
        media_video = None
        if item.get('images'):
            main = next((img for img in item['images'] if img.get('is_main')), item['images'][0])
            media_image = main.get('image')
        if item.get('videos'):
            mainv = next((vid for vid in item['videos'] if vid.get('is_main')), item['videos'][0])
            media_video = mainv.get('video')
        if not media_image and not media_video:
            continue
        category = item.get('category', {}).get('name', 'Outros')
        muscles = [m.get('name_en') or m.get('name') for m in item.get('muscles', []) if m.get('name_en') or m.get('name')]
        secondary_muscles = [m.get('name_en') or m.get('name') for m in item.get('muscles_secondary', []) if m.get('name_en') or m.get('name')]
        equipment = [e.get('name') for e in item.get('equipment', []) if e.get('name')]
        items.append({
            'id': item['id'],
            'name': name,
            'aliases': PT_ALIASES.get(name, []),
            'group': PT_CATEGORY.get(category, category),
            'equipment': ', '.join(equipment) or 'Sem equipamento',
            'level': 'Base',
            'instructions': description[:240] or 'Veja a mídia de apoio para execução.',
            'muscles': muscles[:4],
            'secondaryMuscles': secondary_muscles[:4],
            'imageUrl': media_image,
            'videoUrl': media_video,
            'source': 'wger',
            'license': 'CC-BY-SA / wger',
        })
    url = data.get('next')

# ordenar por presença de vídeo e nome, limitar tamanho
items.sort(key=lambda x: (0 if x['videoUrl'] else 1, x['group'], x['name']))
# dedupe names
final=[]
used=set()
for item in items:
    if item['name'] in used: continue
    used.add(item['name'])
    final.append(item)
    if len(final) >= 160:
        break

js = '(function attachWgerCatalog(global) {\n'
js += '  const Forja = global.Forja || (global.Forja = {});\n'
js += '  Forja.wgerCatalog = ' + json.dumps(final, ensure_ascii=False, indent=2) + ';\n'
js += '})(window);\n'
OUT.write_text(js, encoding='utf-8')
print(f'catalog entries: {len(final)} -> {OUT}')

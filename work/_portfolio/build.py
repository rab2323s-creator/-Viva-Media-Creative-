"""Refresh the static directory in work/index.html. Uses only Python's standard library."""
import json
import re
from html import escape
from pathlib import Path

WORK = Path(__file__).resolve().parents[1]
BASE = 'https://vivamediacreative.com'
URL = BASE + '/work/'
projects = json.loads((WORK / '_portfolio/projects.json').read_text(encoding='utf-8'))
page = WORK / 'index.html'
source = page.read_text(encoding='utf-8')
services = {
    # Stable schema fragment: (label, service slug, consultation prompt)
    'influencer-marketing': ('حملات المؤثرين', 'influencer-marketing', 'هل تخطط لحملة لعلامتك التجارية؟'),
    'celebrity-management': ('إدارة المشاهير والعلامة الشخصية', 'personal-brand-management', 'ما الذي تريد أن يعرفه الجمهور عنك؟'),
    'seo': ('SEO والنمو الرقمي', 'seo-growth', 'أين فرص نمو موقعك في Google؟'),
    'viral-strategy': ('صناعة الترند واستراتيجيات الانتشار', 'viral-strategy', 'ما الفكرة التي تريد أن يتداولها جمهورك؟'),
    'copywriting': ('كتابة المحتوى والنصوص الإعلانية', 'copywriting', 'ما القرار الذي تريد من القارئ اتخاذه؟'),
}
facets = {
    'market': ('السوق', 'جميع الأسواق', {
        'sa': 'السعودية', 'ae': 'الإمارات ودبي', 'eg': 'مصر', 'gulf': 'دول الخليج', 'me': 'الشرق الأوسط'}),
    'industry': ('القطاع', 'جميع القطاعات', {
        'hospitality': 'المطاعم والضيافة', 'beauty': 'الجمال والعطور', 'commerce': 'التجارة الإلكترونية',
        'industry': 'المقاولات والقطاع الصناعي', 'apps': 'التطبيقات والتكنولوجيا', 'public': 'الشخصيات العامة',
        'local': 'الخدمات المحلية', 'drinks': 'المشروبات', 'content': 'النشر والمحتوى'}),
    'goal': ('الهدف التجاري', 'جميع الأهداف', {
        'sales': 'زيادة المبيعات', 'bookings': 'زيادة الحجوزات', 'leads': 'جذب العملاء المحتملين',
        'brand': 'بناء العلامة الشخصية', 'launch': 'إطلاق منتج', 'search': 'تحسين الظهور في Google',
        'acquisition': 'اكتساب مستخدمي التطبيقات', 'awareness': 'بناء الوعي والثقة'}),
}


def tags(project):
    markets = set(project['markets'])
    if markets & {'sa', 'ae', 'kw', 'qa', 'bh', 'om'}:
        markets.add('gulf')
    if markets & {'gulf', 'eg'}:
        markets.add('me')
    return {'service': project['services'], 'market': sorted(markets),
            'industry': [project['industry']], 'goal': project['goals']}


def controls():
    options = ['<button type="button" data-service="" aria-pressed="true">جميع الأعمال <small></small></button>']
    for key in published:
        name, slug, prompt = services[key]
        options.append(f'<button type="button" data-service="{key}" aria-pressed="false" '
                       f'data-link="/services/{slug}/" data-prompt="{escape(prompt)}">{name} <small></small></button>')
    selects = []
    for key, (title, placeholder, labels) in facets.items():
        used = {value for p in projects for value in tags(p)[key]}
        if used - labels.keys():
            raise ValueError(f'Unknown {key}: {used - labels.keys()}')
        values = ''.join(f'<option value="{k}">{v}</option>' for k, v in labels.items() if k in used)
        selects.append(f'<label>{title}<select name="{key}"><option value="">{placeholder}</option>{values}</select></label>')
    return '\n'.join(options), '\n'.join(selects)


def photo(p):
    image = p['image']
    sizes = [768, 1152, 1536] if image == 'marina' else [450, 624 if image == 'archive' else 756]
    sources = []
    for w in sizes:
        suffix = f'-{w}' if image == 'marina' else ('-sm' if w == 450 else '')
        file = f'media/{image}{suffix}.webp'
        if not (WORK / file).is_file():
            raise FileNotFoundError(file)
        sources.append(f'{file} {w}w')
    width = sizes[-1]
    layout = '52vw' if p['featured'] else '(max-width: 1000px) 46vw, 30vw'
    return f'''<img src="{file}" srcset="{', '.join(sources)}" sizes="(max-width: 680px) 94vw, {layout}"
        width="{width}" height="{width*2//3}" alt="{escape(p['alt'])}" loading="lazy" decoding="async">'''


def comparison(rows):
    maximum = max(row[1] for row in rows)
    bars = ''.join(f'<div><span>{escape(key)}</span><i style="width:{n/maximum:.2%}"></i><b>{n}</b></div>'
                   for key, n in rows)
    return f'<figure><figcaption>متوسط النقرات اليومية من البحث العضوي</figcaption>{bars}</figure>'


def article(p, position):
    attrs = ' '.join(f'data-{k}="{" ".join(v)}"' for k, v in tags(p).items())
    names = ' · '.join(services[s][0] for s in p['services'])
    meta = ' · '.join(filter(None, [p['location'], facets['industry'][2][p['industry']], p['duration']]))
    proof = p['evidence']
    num = f'<b dir="ltr">{escape(proof["value"])}</b>' if proof['value'] else ''
    chart = '\n    ' + comparison(p['clicks']) if 'clicks' in p else ''
    layout = 'project feature' if p['featured'] else 'project'
    return f'''<article class="{layout}" id="{p['id']}" {attrs}>
  <div class="art">
    {photo(p)}
    <span>{escape(names)}</span><b aria-hidden="true">{position:02}</b>
  </div>
  <div class="story">
    <p class="meta">{escape(meta)}</p>
    <h3><a href="/work/{p['id']}/">{escape(p['title'])}</a></h3>
    <p>{escape(p['summary'])}</p>{chart}
    <div class="evidence">{num}<p><small>{escape(proof['type'])}</small>{escape(proof['label'])}</p></div>
    <span class="read" aria-hidden="true">اقرأ دراسة الحالة <svg><use href="#arrow"/></svg></span>
  </div>
</article>'''


def item(p, position):
    url = URL + p['id'] + '/'
    return {
        '@type': 'ListItem', 'position': position, 'url': url,
        'item': {'@type': 'WebPage', '@id': url + '#webpage', 'url': url, 'inLanguage': 'ar',
                 'name': p['title'], 'description': p['summary'],
                 'about': [{'@id': URL + '#' + s} for s in p['services']]},
    }


def replace_block(html, key, content):
    start, end = f'<!-- {key} -->', f'<!-- /{key} -->'
    before, rest = html.split(start)
    _, after = rest.split(end)
    return before + start + '\n' + content + '\n' + end + after


ids = set()
for p in projects:
    slug = p['id']
    if (slug in ids or not re.fullmatch('[a-z0-9-]+', slug) or not (WORK / slug / 'index.html').is_file()
            or not p['services'] or not p['goals'] or not p['markets']):
        raise ValueError(f'Invalid project: {slug}')
    ids.add(slug)
published = [key for key in services if any(key in p['services'] for p in projects)]
buttons, selects = controls()
source = replace_block(source, 'services', buttons)
source = replace_block(source, 'facets', selects)
source = replace_block(source, 'projects', '\n'.join(article(p, i) for i, p in enumerate(projects, 1)))

# Keep editorial metadata and the original graph IDs in the page itself.
script = re.search(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', source, re.S)
schema = json.loads(script[1])
graph = schema['@graph']
nodes = {node['@type']: node for node in graph}
graph[:] = [node for node in graph if node['@type'] != 'Service']
for key in published:
    name, slug, _ = services[key]
    graph.append({'@type': 'Service', '@id': URL + '#' + key, 'name': name,
                  'url': BASE + '/services/' + slug + '/', 'provider': {'@id': BASE + '/#organization'}})
nodes['CollectionPage']['about'] = [{'@id': URL + '#' + s} for s in published]
nodes['ItemList'].update(numberOfItems=len(projects),
                         itemListElement=[item(p, i) for i, p in enumerate(projects, 1)])
data = json.dumps(schema, ensure_ascii=False, indent=2).replace('<', r'\u003c')
page.write_text(source[:script.start(1)] + data + source[script.end(1):], encoding='utf-8')

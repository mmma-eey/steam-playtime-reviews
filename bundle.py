from pathlib import Path
import re
html=Path('index.html').read_text(encoding='utf8')
css=Path('web/style.css').read_text(encoding='utf8')
html=html.replace('<link rel="stylesheet" href="web/style.css">','<style>'+css+'</style>')
def inline(match):
    code=Path(match[1]).read_text(encoding='utf8')
    return '<script>'+re.sub('</script',lambda m:r'<\/script',code,flags=re.I)+'</script>'
html=re.sub(r'<script src="(web/[^"]+)"></script>',inline,html)
Path('Steam-Demo.html').write_text(html,encoding='utf8')

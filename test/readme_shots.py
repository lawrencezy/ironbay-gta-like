# The four pictures at the top of README.md: runs views.py and saves its title, day, dusk and rainy-night shots as docs/shot_*.jpg.
# Usage: python3 readme_shots.py   (look at the result before committing: the scenes have random traffic)
import subprocess, sys, pathlib
from PIL import Image
T = pathlib.Path(__file__).resolve().parent; D = T.parent / 'docs'; D.mkdir(exist_ok=True)
subprocess.run([sys.executable, str(T / 'views.py'), 'title', 'day', 'beach', 'night'], cwd=T, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for src, dst in [('v_title', 'shot_title'), ('v_day_drive', 'shot_day'), ('v_beach_dusk', 'shot_dusk'), ('v_night_rain_chase', 'shot_night')]:
    Image.open(T / 'out' / (src + '.png')).convert('RGB').save(D / (dst + '.jpg'), quality=87, optimize=False); print('docs/' + dst + '.jpg')

# The pictures at the top of README.md, which are also the benchmark of how the game should look (HANDOFF.md section 1):
# runs smoke.py and views.py and saves the opening scene, title, day, dusk and rainy-night shots as docs/shot_*.jpg.
# Usage: python3 readme_shots.py   - then look at them next to the old ones before committing (the traffic is random; only keep better ones)
import subprocess, sys, pathlib
from PIL import Image
T = pathlib.Path(__file__).resolve().parent; D = T.parent / 'docs'; D.mkdir(exist_ok=True)
for cmd in (['smoke.py'], ['views.py', 'title', 'day', 'beach', 'night']):
    subprocess.run([sys.executable, str(T / cmd[0])] + cmd[1:], cwd=T, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for src, dst in [('s_start', 'shot_start'), ('v_title', 'shot_title'), ('v_day_drive', 'shot_day'), ('v_beach_dusk', 'shot_dusk'), ('v_night_rain_chase', 'shot_night')]:
    Image.open(T / 'out' / (src + '.png')).convert('RGB').save(D / (dst + '.jpg'), quality=87); print('docs/' + dst + '.jpg')

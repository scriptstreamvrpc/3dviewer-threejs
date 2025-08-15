# Digital Twin (Flask + Three.js)

Fitur:
1. Upload file `.glb`
2. View 3D di web dengan Three.js
3. Tambah layer/shape/object ke model (sphere/box/cylinder) dan toggle per-layer
4. Interaksi klik pada object untuk menampilkan popup info + link detail
5. API sederhana (CRUD) untuk menyimpan object per-model dalam file JSON

## Cara menjalankan

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Buka: http://127.0.0.1:5000/

## Struktur
```
digital-twin-threejs-flask/
  app.py
  requirements.txt
  templates/
    index.html
    viewer.html
  static/
    css/styles.css
    js/app.js
  uploads/            # tempat file .glb tersimpan
  data/               # metadata object per model disimpan dalam .json
```
# 3dviewer-threejs

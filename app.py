from flask import Flask, render_template, request, redirect, url_for, send_from_directory, jsonify
from werkzeug.utils import secure_filename
import os, json, uuid

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = os.path.join(app.root_path, 'uploads')
app.config['DATA_FOLDER'] = os.path.join(app.root_path, 'data')
app.config['MAX_CONTENT_LENGTH'] = 200 * 1024 * 1024  # 200MB
ALLOWED_EXTENSIONS = {'.glb'}

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['DATA_FOLDER'], exist_ok=True)

def allowed_file(filename):
    return os.path.splitext(filename)[1].lower() in ALLOWED_EXTENSIONS

def model_json_path(model_name:str):
    safe = os.path.basename(model_name)
    return os.path.join(app.config['DATA_FOLDER'], f"{safe}.json")

def read_model_objects(model_name):
    path = model_json_path(model_name)
    if not os.path.exists(path):
        return []
    with open(path, 'r', encoding='utf-8') as f:
        try:
            return json.load(f)
        except Exception:
            return []

def write_model_objects(model_name, objects):
    path = model_json_path(model_name)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(objects, f, ensure_ascii=False, indent=2)

@app.route('/')
def index():
    files = [f for f in os.listdir(app.config['UPLOAD_FOLDER']) if f.lower().endswith('.glb')]
    return render_template('index.html', files=files)

@app.route('/upload', methods=['POST'])
def upload():
    file = request.files.get('file')
    if not file or file.filename == '':
        return "No file", 400
    if not allowed_file(file.filename):
        return "Only .glb allowed", 400
    filename = secure_filename(file.filename)
    save_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(save_path)
    # init empty annotations if not exist
    if not os.path.exists(model_json_path(filename)):
        write_model_objects(filename, [])
    return redirect(url_for('viewer', model=filename))

@app.route('/viewer/<path:model>')
def viewer(model):
    # Ensure file exists
    path = os.path.join(app.config['UPLOAD_FOLDER'], os.path.basename(model))
    if not os.path.exists(path):
        return "Model not found", 404
    return render_template('viewer.html', model=model)

@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# ---- Simple CRUD for objects/shapes ----
@app.route('/api/objects/<path:model>', methods=['GET'])
def api_get_objects(model):
    return jsonify(read_model_objects(model))

@app.route('/api/objects/<path:model>', methods=['POST'])
def api_add_object(model):
    data = request.get_json(force=True)
    objects = read_model_objects(model)
    obj_id = str(uuid.uuid4())
    data['id'] = obj_id
    objects.append(data)
    write_model_objects(model, objects)
    return jsonify({'id': obj_id}), 201

@app.route('/api/objects/<path:model>/<obj_id>', methods=['PUT'])
def api_update_object(model, obj_id):
    data = request.get_json(force=True)
    objects = read_model_objects(model)
    for i, obj in enumerate(objects):
        if obj.get('id') == obj_id:
            objects[i].update(data)
            write_model_objects(model, objects)
            return jsonify({'ok': True})
    return jsonify({'error': 'not found'}), 404

@app.route('/api/objects/<path:model>/<obj_id>', methods=['DELETE'])
def api_delete_object(model, obj_id):
    objects = read_model_objects(model)
    new_objects = [o for o in objects if o.get('id') != obj_id]
    write_model_objects(model, new_objects)
    return jsonify({'deleted': obj_id})

if __name__ == '__main__':
    app.run(debug=True)

import os
from flask import Blueprint, request, jsonify, current_app
from models import db, AutofillField, User
from routes.auth import token_required
import google.generativeai as genai
from dotenv import load_dotenv

bp = Blueprint('autofill', __name__)
load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel("gemini-2.5-flash")

@bp.route('/api/fields', methods=['GET'])
@token_required
def list_fields():
    user = getattr(request, '_auth_user', None)
    if not user:
        return jsonify({'error': 'unauthorized'}), 401
    items = AutofillField.query.filter_by(user_id=user.id).order_by(AutofillField.id.asc()).all()
    return jsonify({'fields': [i.to_dict() for i in items]})


@bp.route('/api/fields', methods=['POST'])
@token_required
def create_field():
    user = getattr(request, '_auth_user', None)
    if not user:
        return jsonify({'error': 'unauthorized'}), 401

    data = request.get_json() or {}
    label = (data.get('label') or '').strip()
    value = data.get('value') or ''
    category = data.get('category') or None

    if not label:
        return jsonify({'error': 'label required'}), 400

    field = AutofillField(user_id=user.id, label=label, value=value, category=category)
    db.session.add(field)
    db.session.commit()
    return jsonify({'field': field.to_dict()}), 201


@bp.route('/api/fields/<int:fid>', methods=['PUT'])
@token_required
def update_field(fid):
    user = getattr(request, '_auth_user', None)
    if not user:
        return jsonify({'error': 'unauthorized'}), 401

    field = AutofillField.query.filter_by(id=fid, user_id=user.id).first()
    if not field:
        return jsonify({'error': 'not found'}), 404

    data = request.get_json() or {}
    if 'label' in data:
        field.label = (data.get('label') or '').strip()
    if 'value' in data:
        field.value = data.get('value')
    if 'category' in data:
        field.category = data.get('category')

    db.session.commit()
    return jsonify({'field': field.to_dict()})


@bp.route('/api/fields/<int:fid>', methods=['DELETE'])
@token_required
def delete_field(fid):
    user = getattr(request, '_auth_user', None)
    if not user:
        return jsonify({'error': 'unauthorized'}), 401

    field = AutofillField.query.filter_by(id=fid, user_id=user.id).first()
    if not field:
        return jsonify({'error': 'not found'}), 404

    db.session.delete(field)
    db.session.commit()
    return jsonify({'ok': True})

@bp.route('/api/process_inputs', methods=['POST'])
def process_inputs():
    data = request.get_json() or {}
    inputs = data.get('inputs') or []
    user_id = data.get('user_id')

    if not user_id:
        return jsonify({"error": "user_id missing"}), 400

    # ✅ Fetch user's saved auto-fill fields
    fields = AutofillField.query.filter_by(user_id=user_id).all()
    if not fields:
        return jsonify({"matched_fields": []})  # no saved fields yet

    db_labels = [f.label for f in fields]
    print(f"fields: {db_labels}, inputs: {inputs}")

    # ✅ Gemini prompt to map
    prompt = f"""
Your task is to match website input field names to user database field labels.

### Web Inputs:
{inputs}

### DB Labels:
{db_labels}

### Rules:
- Match semantically (e.g., "FullName" ≈ "Full Name" ≈ "Name")
- Consider case-insensitive similarity
- Consider word splits (e.g., "FullName" → "Full Name")
- Only output matches that make sense; do NOT invent matches.
- If multiple DB labels could match, choose the most specific one.
- If no match, skip it.
- Return JSON only.

### Output format:
{{
  "matches": [
    {{"input": "...", "matched_label": "..."}}
  ]
}}
"""

    ai_res = model.generate_content(prompt)
    print(f"AI matched: {ai_res}")
    import json
    import re

    raw = ai_res.text.strip()

    # Remove ```json ... ``` or ``` ... ```
    clean = re.sub(r"```.*?\n|```", "", raw, flags=re.DOTALL).strip()

    try:
        ai_output = json.loads(clean)
    except Exception as e:
        print("❌ JSON parse failed:", e)
        print("AI Raw Output:", raw)
        ai_output = {"matches": []}

    matches = ai_output.get("matches", [])

    # ✅ Attach DB value for each match
    final_matches = []
    for m in matches:
        label = m["matched_label"]
        
        field = next((f for f in fields if f.label == label), None)
        if field:
            final_matches.append({
                "input": m["input"],
                "label": label,
                "value": field.value
            })

    return jsonify({"matched_fields": final_matches}) 

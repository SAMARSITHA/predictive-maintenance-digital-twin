import json
import os
import shutil

# ============================================================
# PROJECT PATH
# ============================================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ORIGINAL_FILE = os.path.join(BASE_DIR, "public", "digital_twin_export.json")

QWEN_FILE = os.path.join(BASE_DIR, "public", "qwen_explanations_100.json")

OUTPUT_FILE = os.path.join(BASE_DIR, "public", "digital_twin_export_qwen.json")

BACKUP_FILE = os.path.join(BASE_DIR, "public", "digital_twin_export_backup_before_qwen.json")


# ============================================================
# LOAD JSON
# ============================================================


def load_json(path):

    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


# ============================================================
# SAVE JSON
# ============================================================


def save_json(data, path):

    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


# ============================================================
# MAIN
# ============================================================


def main():

    print("=" * 75)
    print("MERGING QWEN EXPLANATIONS INTO DIGITAL TWIN DATA")
    print("=" * 75)

    # --------------------------------------------------------
    # Check files
    # --------------------------------------------------------

    if not os.path.exists(ORIGINAL_FILE):
        raise FileNotFoundError(f"Original dashboard JSON not found:\n{ORIGINAL_FILE}")

    if not os.path.exists(QWEN_FILE):
        raise FileNotFoundError(f"Qwen explanation JSON not found:\n{QWEN_FILE}")

    # --------------------------------------------------------
    # Load
    # --------------------------------------------------------

    dashboard_data = load_json(ORIGINAL_FILE)
    qwen_data = load_json(QWEN_FILE)

    # --------------------------------------------------------
    # Verify dashboard structure
    # --------------------------------------------------------

    engines = dashboard_data.get("engines")

    if not isinstance(engines, list):
        raise ValueError("digital_twin_export.json does not contain " "an 'engines' list.")

    if not isinstance(qwen_data, list):
        raise ValueError("qwen_explanations_100.json must be a list.")

    print("\nDashboard engines :", len(engines))
    print("Qwen explanations :", len(qwen_data))

    # --------------------------------------------------------
    # Create lookup table
    # --------------------------------------------------------

    qwen_lookup = {}

    for item in qwen_data:

        engine_id = item.get("engine_id")

        if engine_id is None:
            continue

        qwen_lookup[engine_id] = item

    # --------------------------------------------------------
    # Backup original
    # --------------------------------------------------------

    shutil.copy2(ORIGINAL_FILE, BACKUP_FILE)

    print("\nBackup created:")
    print(BACKUP_FILE)

    # --------------------------------------------------------
    # Merge
    # --------------------------------------------------------

    merged = 0
    missing = 0

    for engine in engines:

        engine_id = engine.get("engine_id")

        if engine_id not in qwen_lookup:

            print(f"WARNING: No Qwen explanation " f"for Engine {engine_id}")

            missing += 1
            continue

        qwen_item = qwen_lookup[engine_id]

        explanation = qwen_item.get("explanation", "")

        qwen_input = qwen_item.get("qwen_input", {})

        # ----------------------------------------------------
        # Preserve existing AI explanation information
        # ----------------------------------------------------

        if "ai_explanation" not in engine:
            engine["ai_explanation"] = {}

        # ----------------------------------------------------
        # Add genuine Qwen output
        # ----------------------------------------------------

        engine["ai_explanation"]["qwen"] = explanation

        engine["ai_explanation"]["qwen_input"] = qwen_input

        engine["ai_explanation"]["qwen_model"] = "Qwen3-0.6B"

        engine["ai_explanation"]["source"] = "local_ollama"

        engine["ai_explanation"]["generated"] = True

        merged += 1

    # --------------------------------------------------------
    # Update project metadata
    # --------------------------------------------------------

    project = dashboard_data.get("project")

    if isinstance(project, dict):

        project["explanation_layer"] = "Qwen3-0.6B via local Ollama"

    # --------------------------------------------------------
    # Save
    # --------------------------------------------------------

    save_json(dashboard_data, OUTPUT_FILE)

    # --------------------------------------------------------
    # Final report
    # --------------------------------------------------------

    print("\n" + "=" * 75)
    print("MERGE COMPLETE")
    print("=" * 75)

    print("Dashboard engines :", len(engines))
    print("Qwen matched      :", merged)
    print("Missing           :", missing)

    print("\nCreated:")
    print(OUTPUT_FILE)

    print("\nOriginal preserved:")
    print(ORIGINAL_FILE)

    print("=" * 75)


if __name__ == "__main__":
    main()

import json
import os
import shutil

from qwen_explainer import generate_explanation

# ============================================================
# PROJECT PATH
# ============================================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# ============================================================
# IMPORTANT:
# THIS IS THE FILE YOUR DASHBOARD CURRENTLY USES
# ============================================================

INPUT_FILE = os.path.join(BASE_DIR, "public", "digital_twin_export.json")


# New Qwen-enriched file
OUTPUT_FILE = os.path.join(BASE_DIR, "public", "digital_twin_export_qwen.json")


# Safety backup
BACKUP_FILE = os.path.join(BASE_DIR, "public", "digital_twin_export_backup.json")


# ============================================================
# LOAD
# ============================================================


def load_json(path):

    with open(path, "r", encoding="utf-8") as file:

        return json.load(file)


# ============================================================
# SAVE
# ============================================================


def save_json(data, path):

    with open(path, "w", encoding="utf-8") as file:

        json.dump(data, file, indent=2, ensure_ascii=False)


# ============================================================
# MAIN
# ============================================================


def main():

    print("=" * 75)
    print("QWEN 3 0.6B - DASHBOARD EXPLANATION GENERATOR")
    print("=" * 75)

    print("\nInput:")
    print(INPUT_FILE)

    # --------------------------------------------------------
    # Check input
    # --------------------------------------------------------

    if not os.path.exists(INPUT_FILE):

        raise FileNotFoundError(f"Could not find:\n{INPUT_FILE}")

    # --------------------------------------------------------
    # Load dashboard data
    # --------------------------------------------------------

    data = load_json(INPUT_FILE)

    if not isinstance(data, dict):

        raise ValueError("digital_twin_export.json must contain a JSON object.")

    engines = data.get("engines")

    if not isinstance(engines, list):

        raise ValueError("Could not find the 'engines' list.")

    print("\nTotal engines:", len(engines))

    # --------------------------------------------------------
    # Backup
    # --------------------------------------------------------

    shutil.copy2(INPUT_FILE, BACKUP_FILE)

    print("\nBackup created:")
    print(BACKUP_FILE)

    # --------------------------------------------------------
    # Qwen generation
    # --------------------------------------------------------

    successful = 0
    failed = 0

    for index, engine in enumerate(engines):

        engine_id = engine.get("engine_id", index + 1)

        print(f"\n[{index + 1}/{len(engines)}] " f"Engine {engine_id}")

        try:

            explanation = generate_explanation(engine)

            # ------------------------------------------------
            # Preserve the existing structure
            # ------------------------------------------------

            if "ai_explanation" not in engine:

                engine["ai_explanation"] = {}

            engine["ai_explanation"]["qwen"] = explanation

            engine["ai_explanation"]["qwen_model"] = "Qwen3-0.6B"

            engine["ai_explanation"]["source"] = "local_ollama"

            engine["ai_explanation"]["generated"] = True

            successful += 1

            print("   ✓ Qwen explanation generated")

        except Exception as error:

            failed += 1

            if "ai_explanation" not in engine:

                engine["ai_explanation"] = {}

            engine["ai_explanation"]["qwen"] = "Qwen explanation could not be generated."

            engine["ai_explanation"]["qwen_model"] = "Qwen3-0.6B"

            engine["ai_explanation"]["source"] = "local_ollama"

            engine["ai_explanation"]["generated"] = False

            engine["ai_explanation"]["error"] = str(error)

            print("   ✗ Qwen failed:", error)

    # --------------------------------------------------------
    # Update project metadata
    # --------------------------------------------------------

    project = data.get("project")

    if isinstance(project, dict):

        project["explanation_layer"] = "Qwen3-0.6B via local Ollama"

    # --------------------------------------------------------
    # Save
    # --------------------------------------------------------

    save_json(data, OUTPUT_FILE)

    # --------------------------------------------------------
    # Summary
    # --------------------------------------------------------

    print("\n" + "=" * 75)
    print("COMPLETE")
    print("=" * 75)

    print("Total engines :", len(engines))
    print("Successful    :", successful)
    print("Failed        :", failed)

    print("\nOriginal:")
    print(INPUT_FILE)

    print("\nBackup:")
    print(BACKUP_FILE)

    print("\nQwen output:")
    print(OUTPUT_FILE)

    print("=" * 75)


if __name__ == "__main__":
    main()

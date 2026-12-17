import ollama

MODEL_NAME = "qwen3:0.6b"


def generate_explanation(engine):
    """
    Generate a grounded explanation from the SAME data
    already used by the React dashboard.
    """

    engine_id = engine.get("engine_id")

    # --------------------------------------------------------
    # RUL
    # --------------------------------------------------------

    rul = engine.get("rul", {})

    predicted_rul = rul.get("predicted")
    actual_rul = rul.get("actual")
    error = rul.get("error")
    absolute_error = rul.get("absolute_error")

    # --------------------------------------------------------
    # UNCERTAINTY
    # --------------------------------------------------------

    uncertainty = engine.get("uncertainty", {})

    uncertainty_std = uncertainty.get("std")
    lower_95 = uncertainty.get("lower_95")
    upper_95 = uncertainty.get("upper_95")
    actual_inside = uncertainty.get("actual_inside_interval")

    # --------------------------------------------------------
    # HEALTH
    # --------------------------------------------------------

    health = engine.get("health", {})

    life_stage = health.get("life_stage")
    rul_status = health.get("rul_status")

    # --------------------------------------------------------
    # SENSORS
    # --------------------------------------------------------

    sensors = engine.get("sensors", {})

    # --------------------------------------------------------
    # SHAP
    # --------------------------------------------------------

    shap_data = engine.get("shap", {})

    # Convert SHAP information to readable text
    shap_text = str(shap_data)

    # --------------------------------------------------------
    # SENSITIVITY
    # --------------------------------------------------------

    sensitivity_data = engine.get("sensitivity", {})

    sensitivity_text = str(sensitivity_data)

    # --------------------------------------------------------
    # FAULT
    # --------------------------------------------------------

    fault = engine.get("fault", {})

    fault_text = str(fault)

    # --------------------------------------------------------
    # GROUNDED PROMPT
    # --------------------------------------------------------

    prompt = f"""
You are an AI explanation assistant for an
industrial turbofan predictive-maintenance
digital twin.

Explain ONLY the supplied machine-learning
results.

IMPORTANT RULES:

- Do not invent data.
- Do not change any numerical values.
- Do not calculate a new RUL.
- Do not invent a fault.
- Do not claim a sensor is failing unless the
  supplied evidence explicitly says so.
- Do not invent maintenance actions.
- Use the exact supplied numerical values.
- Clearly distinguish predicted RUL from actual RUL.
- Be concise and factual.

ENGINE
Engine ID: {engine_id}

RUL
Predicted RUL: {predicted_rul} cycles
Actual RUL: {actual_rul} cycles
Prediction error: {error} cycles
Absolute error: {absolute_error} cycles

UNCERTAINTY
MC Dropout standard deviation: {uncertainty_std} cycles
Calibrated 95% lower bound: {lower_95} cycles
Calibrated 95% upper bound: {upper_95} cycles
Actual RUL inside interval: {actual_inside}

HEALTH
Life stage: {life_stage}
RUL status: {rul_status}

FAULT INFORMATION
{fault_text}

SHAP INFORMATION
{shap_text}

SENSITIVITY INFORMATION
{sensitivity_text}

SENSOR TELEMETRY
{sensors}

Write one dashboard-ready paragraph of approximately
60 to 90 words.

Include:
1. Predicted RUL.
2. Prediction uncertainty.
3. Calibrated 95% interval.
4. Actual RUL and whether it is inside the interval.
5. Current life stage and RUL status.
6. Relevant sensor evidence only if supplied.

Return ONLY the explanation.
"""

    response = ollama.chat(
        model=MODEL_NAME,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a factual predictive-maintenance "
                    "explanation assistant. Ground every statement "
                    "in the supplied data."
                ),
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        options={
            "temperature": 0.2,
            "num_predict": 180,
        },
    )

    return response["message"]["content"].strip()

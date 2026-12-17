# 🚀 Explainable and Uncertainty-Aware LSTM-Based Digital Twin for Predictive Maintenance

An AI-powered predictive maintenance system that combines Deep Learning, Explainable AI, Uncertainty Quantification, and 3D Digital Twin visualization to monitor turbofan engine health and predict Remaining Useful Life (RUL).

## 📌 Project Overview

This project develops an intelligent digital twin framework for predictive maintenance of turbofan engines using the NASA C-MAPSS FD001 dataset.

The system uses an LSTM-based deep learning model to estimate engine Remaining Useful Life (RUL), Monte Carlo Dropout to quantify prediction uncertainty, and SHAP to explain sensor contributions.

An interactive dashboard visualizes engine health, predictions, uncertainty, and maintenance insights.

## ✨ Key Features

- **RUL Prediction:** LSTM-based Remaining Useful Life estimation.
- **Uncertainty Quantification:** Monte Carlo Dropout for prediction uncertainty.
- **Explainable AI:** SHAP-based sensor contribution analysis.
- **Concept Drift Detection:** Detects changes in sensor behaviour.
- **Drift Localization:** Identifies sensors contributing to drift.
- **AI Maintenance Assistant:** Qwen-powered maintenance explanations.
- **3D Digital Twin:** Interactive turbofan engine visualization.
- **Maintenance Reports:** PDF report generation.

## 🧠 Model Architecture

- LSTM Layer 1: 64 units
- Dropout: 0.20
- LSTM Layer 2: 32 units
- Dropout: 0.20
- Dense Layer: 32 units with ReLU
- Output Layer: 1 unit for RUL prediction

Optimizer: Adam  
Learning Rate: 0.001  
Loss Function: Mean Squared Error

## 📊 Model Performance

| Evaluation Metric | Result |
|---|---:|
| MAE | 10.17 |
| RMSE | 13.77 |
| R² Score | 0.8902 |
| Prediction Interval Coverage | 85% |
| Mean Prediction Interval Width | 42.35 |

## 🛠️ Technology Stack

- Python
- React.js
- Vite
- JavaScript
- LSTM Deep Learning
- SHAP
- Ollama / Qwen
- NASA C-MAPSS Dataset

## 📂 Dataset

NASA C-MAPSS Turbofan Engine Degradation Dataset – FD001.

The dataset contains engine operational data and sensor measurements used for Remaining Useful Life prediction.

## 🖥️ Project Structure

```text
predictive-maintenance-digital-twin/
│
├── backend/
├── public/
├── src/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## ⚙️ Installation

### Frontend

```bash
npm install
npm run dev
```

### Backend

Refer to the backend directory for Python dependencies and execution instructions.

## 🎯 Project Objective

To develop an explainable and uncertainty-aware predictive maintenance framework that improves engine health monitoring, supports early failure prediction, and assists maintenance decision-making through an interactive digital twin.

## 👩‍💻 Author

**Bala Samarsitha M**

Integrated M.Tech – Software Engineering  
VIT Chennai

## 📌 Repository

[GitHub – Predictive Maintenance Digital Twin](https://github.com/SAMARSITHA/predictive-maintenance-digital-twin)

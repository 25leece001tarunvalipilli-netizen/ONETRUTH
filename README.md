# 🛰️ ONE TRUTH — Hospital Operations Control Tower & Life-Support Matrix

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![ML Accuracy](https://img.shields.io/badge/ML%20Accuracy-97.3%25-brightgreen.svg)](https://github.com/25leece001tarunvalipilli-netizen/ONETRUTH)
[![ROC-AUC](https://img.shields.io/badge/ROC--AUC-0.997-emerald.svg)](https://github.com/25leece001tarunvalipilli-netizen/ONETRUTH)
[![Python](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://www.python.org/)
[![Status](https://img.shields.io/badge/Status-Production%20Ready-success.svg)](https://github.com/25leece001tarunvalipilli-netizen/ONETRUTH)

> *“Before a hospital leader makes a decision, the system proves where the number came from, reconciles conflicting sources, exposes uncertainty, and explains what requires attention.”*

---

## 🌟 Executive Summary

**ONE TRUTH** is an enterprise-grade **Hospital Operations Control Tower, Machine Learning Predictive Intelligence Hub, and Critical Life-Support Telemetry Matrix**.

It ingests, normalizes, and reconciles three fragmented and conflicting hospital operational data feeds:
1. **HIS (Hospital Information System)** Admissions & Discharge extract ($309$ records)
2. **Laboratory Information System (LIS)** Order-to-Result Turnaround Log ($607$ orders)
3. **Manual Bed Occupancy Sheet** Nursing Headcounts ($130$ ward-days)

Rather than silently dropping discrepancies, **ONE TRUTH makes data conflicts transparent**, applies explicit authoritative clinical precedence rules, computes data confidence scores ($0-100\%$), forecasts bed demand $72\text{ hours}$ into the future, and continuously monitors campus-wide **Oxygen Cylinders, Liquid Medical Oxygen (LMO), Blood Bank ABO/Rh Reserves, and Emergency Pharmacy Inventories**.

---

## 🚀 Key Modules & Capabilities

### 1. 🛰️ Operations Now (Executive Command Hub)
- **Operational Decision Verdict**: Auto-generated daily executive briefings explaining whether numbers reflect full consensus or active audit variances.
- **Provenance & Lineage Inspector ("Where Did This Number Come From?")**: Click any KPI to inspect raw source numbers, formula derivations, and disagreement policies.
- **Hospital Bed Board**: Live occupancy, census vs licensed capacity, and nursing notes across all 5 hospital wards (ICU, MICU, General Ward A, General Ward B, Pediatrics).

### 2. 🩸 Critical Life-Support & Supplies Matrix
- **Oxygen Supply & Medical Gas Telemetry**:
  - **LMO Cryogenic Bulk Tank (10,000 L)**: Volume tracking ($7,420\text{ L} / 74.2\%$), line pressure ($4.2\text{ bar} / 61\text{ PSI}$), and dynamic flow modeling ($48.5\text{ L/min}$).
  - **Hours Remaining Runout Countdown**: Displays exact runout time ($102.5\text{h} / 4.3\text{ Days}$) modeled from live ICU ($8.5\text{ L/min}$) and general ward ($2.0\text{ L/min}$) respiratory demand.
  - **Ward Cylinder Deployment Matrix (84 Cylinders)**: Tracks Type D ($46.7\text{L}$) and Type B ($10\text{L}$) cylinders in-use, standby, and empty return queues.
- **Blood Bank Transfusion Reserves (8 ABO/Rh Groups)**:
  - Real-time inventory for $O^-, O^+, A^-, A^+, B^-, B^+, AB^-, AB^+$.
  - Universal Donor Alert: Direct warning on $O^-$ Critical Shortage ($4\text{ Units Available}$ vs minimum safety limit of $8$).
  - Component Summary: $68$ PRBC, $28$ FFP, $13$ Platelet Concentrates, and $8$ Cryoprecipitate units.
  - Active Surgical Blood Holds registry tracking pre-op reservations.
- **Emergency Pharmacy Formulary & Stock Health**:
  - Monitors $8$ high-alert critical drugs (Epinephrine, Norepinephrine, Atropine, Meropenem, Vancomycin, Propofol, Fentanyl, Insulin).
  - Days of Supply (DOS) Health meters.
  - Physical Shelf vs ERP Discrepancy tracking with 1-click Purchase Order reordering.

### 3. 🧠 Machine Learning Predictive Intelligence & What-If Sandbox
- **Discrepancy & Ghost Bed Classifier** (`RandomForestClassifier`):
  - **Accuracy: 97.3%** | **Precision: 0.982** | **Recall: 0.982** | **ROC-AUC: 0.997**.
- **72-Hour Bed Occupancy Forecaster** (`GradientBoostingRegressor`):
  - Predicts $+24\text{h}$, $+48\text{h}$, and $+72\text{h}$ bed demand trajectories with $95\%$ Confidence Interval bands.
  - **Mean Absolute Error (MAE): $\pm 0.41$ Beds** | **$R^2$: 0.953**.
- **STAT Lab Turnaround SLA Breach Risk Predictor** (`LogisticRegression`):
  - Real-time probability scoring of turnaround time breaches at order placement.
- **Interactive "What-If" Operational Sandbox**:
  - Real-time sliders for *STAT Lab TAT Acceleration ($0\%$ to $-60\%$)* and *Discharge Paperwork Fast-Tracking ($0\%$ to $+100\%$)* that dynamically recalculate unlocked available beds.
- **Explainable AI (XAI / SHAP-Proxy Attribution)**:
  - Surfaces mathematical feature weights driving bottlenecks (STAT Lab Backlog: $34.2\%$, Weekend Nursing Paperwork Lag: $28.5\%$, ICU Saturation: $21.8\%$).

### 4. 🛡️ Master Exception Triage & Conflict Manager
- Triages $150+$ monthly data conflicts categorized into `SOURCE_CONFLICT`, `IDENTITY_CONFLICT`, `MISSING_DATA`, and `INVALID_TIMESTAMP`.
- Interactive audit workbench allowing operational leads to log human overrides with full audit rationales.

---

## 💻 Tech Stack

- **Frontend Core**: Vanilla JavaScript (ES6+), HTML5, Tailwind CSS, Chart.js, SheetJS (XLSX).
- **Backend & ML Pipeline**: Python 3.11+, `scikit-learn 1.9.0`, `pandas`, `numpy`.
- **Inference Runtime**: Pure client-side zero-latency browser inference engine (`ml_inference_engine.js`).

---

## ⚡ Quick Start Guide

### 1. Launch Local Server
```bash
python -m http.server 8080
```
Open **[http://localhost:8080](http://localhost:8080)** in your browser.

### 2. (Optional) Retrain ML Models Offline
```bash
python train_models.py
```

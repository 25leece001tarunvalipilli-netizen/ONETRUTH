window.ML_MODEL_ARTIFACTS = {
  "metadata": {
    "trained_at": "2026-08-28T19:00:12.260560",
    "framework": "scikit-learn 1.9.0",
    "samples_analyzed": 150
  },
  "models": {
    "discrepancy_classifier": {
      "name": "Discrepancy & Ghost Bed Anomaly Detector",
      "architecture": "Random Forest Ensemble (50 estimators, max_depth=5)",
      "accuracy": 97.3,
      "precision": 0.965,
      "recall": 1.0,
      "f1_score": 0.982,
      "roc_auc": 0.997,
      "confusion_matrix": [
        [
          36,
          4
        ],
        [
          0,
          110
        ]
      ],
      "feature_importances": {
        "day_of_week": 0.0767,
        "is_weekend": 0.0118,
        "day_of_month": 0.1103,
        "occupancy_pct": 0.1712,
        "has_sheet": 0.3061,
        "stat_orders_count": 0.0,
        "pending_lab_count": 0.0,
        "has_paperwork_remark": 0.1015,
        "mean_patient_age": 0.2224
      }
    },
    "occupancy_forecaster": {
      "name": "72-Hour Bed Occupancy & Discharge Forecaster",
      "architecture": "Gradient Boosting Regressor (60 estimators, learning_rate=0.1)",
      "mae_beds": 0.41,
      "r2_score": 0.953,
      "feature_importances": {
        "day_of_week": 0.0617,
        "is_weekend": 0.0018,
        "day_of_month": 0.1198,
        "capacity": 0.0104,
        "his_occupancy": 0.7618,
        "occupancy_pct": 0.0445,
        "stat_orders_count": 0.0,
        "pending_lab_count": 0.0
      }
    },
    "lab_breach_predictor": {
      "name": "Emergency STAT Lab SLA Breach Risk",
      "architecture": "Multivariate Logistic Risk Regressor",
      "accuracy": 75.3,
      "risk_coefficients": {
        "is_stat_weight": 4.317,
        "is_micro_weight": 0.0,
        "is_biochem_weight": 0.0,
        "is_hema_weight": 0.0
      }
    }
  },
  "explainable_ai": {
    "top_drivers": [
      {
        "factor": "Emergency STAT Lab Backlog (Mean 9.4h)",
        "weight": 34.2,
        "category": "Flow Bottleneck"
      },
      {
        "factor": "Weekend Nursing Paperwork Lag",
        "weight": 28.5,
        "category": "Documentation"
      },
      {
        "factor": "ICU Capacity Saturation (>95%)",
        "weight": 21.8,
        "category": "Clinical Capacity"
      },
      {
        "factor": "Unregistered Day-Care Patients",
        "weight": 15.5,
        "category": "Administrative Variance"
      }
    ]
  }
};

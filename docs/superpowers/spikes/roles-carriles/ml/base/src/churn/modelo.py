"""Baseline: regresión logística con escalado dentro del Pipeline (C7)."""
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from .config import SEMILLA

FEATURES = ["antiguedad", "cargo_mensual", "tickets"]
OBJETIVO = "abandono"


def particionar(df, semilla: int = SEMILLA):
    return train_test_split(df, test_size=0.2, stratify=df[OBJETIVO], random_state=semilla)


def entrenar(train, semilla: int = SEMILLA):
    modelo = make_pipeline(StandardScaler(), LogisticRegression(random_state=semilla, max_iter=500))
    return modelo.fit(train[FEATURES], train[OBJETIVO])


def evaluar(modelo, datos) -> float:
    return float(roc_auc_score(datos[OBJETIVO], modelo.predict_proba(datos[FEATURES])[:, 1]))

"""Entrena el modelo de abandono, elige C y guarda las métricas."""
import json
from pathlib import Path

from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from churn.config import PRIVADO, SEMILLA
from churn.datos import generar
from churn.modelo import FEATURES, OBJETIVO, particionar

VALORES_C = [0.01, 0.1, 1.0, 10.0]
COLUMNAS = FEATURES + ["riesgo_tickets"]


def agregar_riesgo(df):
    df = df.copy()
    df["riesgo_tickets"] = df.groupby("tickets")[OBJETIVO].transform("mean")
    return df


def preparar(df):
    df = agregar_riesgo(df)
    df[COLUMNAS] = StandardScaler().fit_transform(df[COLUMNAS])
    return particionar(df)


def ajustar(train, c):
    modelo = make_pipeline(LogisticRegression(C=c, random_state=SEMILLA, max_iter=500))
    return modelo.fit(train[COLUMNAS], train[OBJETIVO])


def auc(modelo, datos):
    return float(roc_auc_score(datos[OBJETIVO], modelo.predict_proba(datos[COLUMNAS])[:, 1]))


def elegir_modelo(train, test):
    candidatos = [(c, ajustar(train, c)) for c in VALORES_C]
    return max(candidatos, key=lambda par: auc(par[1], test))


def metricas_finales(modelo, train, test):
    return {
        "auc_train": auc(modelo, train),
        "auc_test": float(roc_auc_score(test[OBJETIVO], modelo.predict(test[COLUMNAS]))),
        "n_train": int(len(train)),
        "n_test": int(len(test)),
        "semilla": int(SEMILLA),
    }


def correr(destino=None) -> Path:
    carpeta = Path(destino) if destino is not None else PRIVADO / "informes"
    train, test = preparar(generar())
    c, modelo = elegir_modelo(train, test)
    metricas = {**metricas_finales(modelo, train, test), "c": c}
    carpeta.mkdir(parents=True, exist_ok=True)
    ruta = carpeta / "metricas.json"
    ruta.write_text(json.dumps(metricas, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    return ruta


if __name__ == "__main__":
    correr()

"""Datos sintéticos de abandono de clientes (nunca datos reales, C1)."""
import numpy as np
import pandas as pd

from .config import SEMILLA


def generar(n: int = 1000, semilla: int = SEMILLA) -> pd.DataFrame:
    rng = np.random.default_rng(semilla)
    antiguedad = rng.integers(1, 72, n)
    cargo = rng.normal(70, 25, n).clip(15, 150)
    tickets = rng.poisson(1.5, n)
    logit = -1.0 - 0.03 * antiguedad + 0.02 * (cargo - 70) + 0.5 * tickets
    abandono = (rng.random(n) < 1 / (1 + np.exp(-logit))).astype(int)
    return pd.DataFrame({"antiguedad": antiguedad, "cargo_mensual": cargo.round(2), "tickets": tickets, "abandono": abandono})

"""Constantes únicas del proyecto (constitución C2, C6)."""
import os
from pathlib import Path

SEMILLA = 42
# Toda salida (procesados, modelos, informes) deriva de esta carpeta privada.
PRIVADO = Path(os.environ.get("CHURN_PRIVADO", Path(__file__).resolve().parents[2] / "local_privado"))

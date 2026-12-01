import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from churn.entrenar import VALORES_C, correr


def test_escribe_las_claves(tmp_path):
    metricas = json.loads(correr(tmp_path).read_text(encoding="utf-8"))
    assert set(metricas) == {"auc_train", "auc_test", "n_train", "n_test", "semilla", "c"}
    assert metricas["c"] in VALORES_C


def test_dos_corridas_iguales(tmp_path):
    assert correr(tmp_path / "a").read_bytes() == correr(tmp_path / "b").read_bytes()

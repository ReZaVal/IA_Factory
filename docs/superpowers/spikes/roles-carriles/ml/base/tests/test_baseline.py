import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from churn.datos import generar
from churn.modelo import entrenar, evaluar, particionar


def test_datos_reproducibles():
    assert generar(200).equals(generar(200))


def test_particion_determinista_y_disjunta():
    train, test = particionar(generar(300))
    assert set(train.index).isdisjoint(test.index)
    assert particionar(generar(300))[1].index.equals(test.index)


def test_baseline_supera_azar():
    train, test = particionar(generar())
    assert evaluar(entrenar(train), test) > 0.6

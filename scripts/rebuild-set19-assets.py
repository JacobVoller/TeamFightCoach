"""Refresh Set 19 emblem + shop-tile sprites from League Wiki data.

Usage (from repo root):
  python scripts/rebuild-set19-assets.py

Writes assets/items.png (sprites 60–81) and assets/units.png (sprites 20–53).
Icon mapping is derived from Module:TFTItemData/data and Module:TFTUnitData/data.
"""
from pathlib import Path
import runpy

_IMPL = Path(__file__).resolve().parent.parent / ".tmp" / "rebuild_set19_assets.py"

if __name__ == "__main__":
    runpy.run_path(str(_IMPL), run_name="__main__")
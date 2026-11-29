#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Pack browser language-model checkpoints as base64 little-endian float32."""

from __future__ import annotations

import argparse
import base64
import json
import sys
from array import array
from pathlib import Path

TOKENIZATIONS = ("char", "word")


def float32_record(record: dict) -> dict:
    """One weight tensor as base64 little-endian float32."""
    values = array("f", record["data"])
    if sys.byteorder != "little":
        values.byteswap()
    return {
        "name": record["name"],
        "shape": record["shape"],
        "dtype": "float32",
        "data_b64": base64.b64encode(values.tobytes()).decode("ascii"),
    }


def pack_model(source: Path) -> dict:
    """The packed export for one tokenization."""
    export = json.loads(source.read_text(encoding="utf-8"))
    checkpoints = [
        {**snapshot, "weights": [float32_record(record) for record in snapshot["weights"]]}
        for snapshot in export["checkpoints"]
    ]
    return {**export, "checkpoints": checkpoints}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True,
                        help="directory holding char.json and word.json")
    parser.add_argument("--output", type=Path, required=True,
                        help="directory for the packed browser models")
    args = parser.parse_args()

    args.output.mkdir(parents=True, exist_ok=True)
    total = 0
    for name in TOKENIZATIONS:
        source = args.source / f"{name}.json"
        packed = pack_model(source)
        path = args.output / source.name
        path.write_text(json.dumps(packed, separators=(",", ":")), encoding="utf-8")
        size = path.stat().st_size
        total += size
        epochs = [snapshot["epoch"] for snapshot in packed["checkpoints"]]
        print(
            f"{name}: {size:,} bytes, "
            f"{len(packed['tokenizer']['tokens']):,} tokens, epochs {epochs}"
        )
    print(f"models: {total:,} bytes across {len(TOKENIZATIONS)} files")


if __name__ == "__main__":
    main()

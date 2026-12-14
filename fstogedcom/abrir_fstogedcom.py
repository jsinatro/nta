"""Optional external-program launcher. No credential handling or network code."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from importlib.metadata import version

EXPECTED_VERSION = "1.2.0"

def main():
    if version("getmyancestors") != EXPECTED_VERSION:
        raise SystemExit("Versao externa diferente da versao indicada no guia.")
    # Keep actual GEDCOM exports outside the temporary cache, even after exit.
    output = Path.home() / "FStoGEDCOM"
    output.mkdir(mode=0o700, exist_ok=True)
    # Upstream has an optional password-saving cache under tempfile.gettempdir().
    # A fresh private temp directory prevents reuse of that cache across sessions.
    # An abnormal shutdown may leave the cache; never enable Save Password.
    with tempfile.TemporaryDirectory(prefix="nta-fstogedcom-") as tmp:
        env = dict(os.environ, TMPDIR=tmp, TEMP=tmp, TMP=tmp)
        return subprocess.call(
            [sys.executable, "-m", "getmyancestors.fstogedcom"],
            cwd=output, env=env,
        )

if __name__ == "__main__":
    raise SystemExit(main())

"""Architecture rules, enforced: modules never reach into each other's tables or internals."""
import re
from pathlib import Path

MODULES = Path(__file__).resolve().parents[1] / "app" / "modules"
IMPORT = re.compile(r"^\s*(?:from|import)\s+app\.modules\.(\w+)(?:\.(\w+))?", re.M)
PUBLIC_PARTS = {"service", "ports", "types", "templates", "validation", "prompts"}


def imports(path: Path):
    return IMPORT.findall(path.read_text())


def test_no_module_imports_another_modules_models_or_adapters():
    offenders = []
    for file in MODULES.rglob("*.py"):
        owner = file.relative_to(MODULES).parts[0]
        for target, part in imports(file):
            if target != owner and part not in PUBLIC_PARTS:
                offenders.append(f"{file.relative_to(MODULES)} -> {target}.{part}")
    assert not offenders, offenders


def test_modules_do_not_call_each_other_sideways():
    """Only workflows (and the container that wires it) may combine modules."""
    sideways = []
    for file in MODULES.rglob("*.py"):
        owner = file.relative_to(MODULES).parts[0]
        for target, part in imports(file):
            if target != owner:
                sideways.append(f"{owner} -> {target}")
    assert not sideways, sideways

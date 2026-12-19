from pathlib import Path


class LocalStorage:
    """Private folder on disk. Swap for an S3 or Drive adapter without touching the module."""

    def __init__(self, root: str):
        self.root = Path(root).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, relative_path: str) -> Path:
        path = (self.root / relative_path).resolve()
        if self.root not in path.parents:
            raise ValueError("path escapes storage root")
        return path

    def save(self, relative_path: str, content: bytes) -> None:
        path = self._path(relative_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)

    def read(self, relative_path: str) -> bytes:
        return self._path(relative_path).read_bytes()

    def delete(self, relative_path: str) -> None:
        self._path(relative_path).unlink(missing_ok=True)

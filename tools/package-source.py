"""Package the portable Expo source, database, test fixtures and delivery notes."""
import hashlib
import os
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent.parent
release = root / "releases"
release.mkdir(exist_ok=True)
destination = release / "GYMFLOW-3D-source.zip"
trees = (
    ".github", "tools", "docs", "mobile/src", "mobile/assets", "mobile/plugins",
    "mobile/modules", "mobile/tests", "backend/migrations", "backend/tests",
    "backend/integration", "backend/supabase",
)
excluded = {"build", ".gradle", ".kotlin", ".cxx", "node_modules", "__pycache__"}
files = [root / name for name in (
    "README.md", ".gitignore", "backend/README.md", "mobile/App.tsx",
    "mobile/.env.example", "mobile/app.config.js",
)]
for directory in ("mobile", "backend"):
    files.extend((root / directory).glob("*.json"))
files.extend((root / "mobile").glob("*.config.js"))
files += [p for p in [root / ".gitattributes", release / "gymflow-release.json", release / "GYMFLOW-3D.apk.sha256"] if p.exists()]
for tree in trees:
    for directory, folders, names in os.walk(root / tree):
        folders[:] = sorted(f for f in folders if f not in excluded)
        for name in names:
            path = Path(directory, name)
            if name.startswith(".") or name == "local.properties":
                continue
            if path.suffix.lower() not in {".jks", ".p12", ".keystore", ".apk", ".aab", ".o", ".class"}:
                files.append(path)
with ZipFile(destination, "w", ZIP_DEFLATED, compresslevel=7) as archive:
    for path in sorted(set(files)):
        archive.write(path, path.relative_to(root).as_posix())
with ZipFile(destination) as archive:
    assert archive.testzip() is None
    for path in files:
        assert archive.read(path.relative_to(root).as_posix()) == path.read_bytes()
    print(f"Verified {len(archive.namelist())} source and documentation files.")
apk = release / "GYMFLOW-3D.apk"
if apk.exists():
    with apk.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    assert digest == (release / "GYMFLOW-3D.apk.sha256").read_text().split()[0]
    print("Verified signed APK checksum.")




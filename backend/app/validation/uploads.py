"""Small demo attachments stay in SQLite and commit with their response."""

import base64
import binascii
import hashlib
from pathlib import PurePath

MAX_FILE_BYTES = 2 * 1024 * 1024


def validate_file(value: object) -> dict:
    if (
        not isinstance(value, dict)
        or not {"name", "content_type", "data"} <= set(value)
        or set(value) - {"name", "content_type", "data", "size", "sha256"}
    ):
        raise ValueError("Choose a PDF, PNG or JPEG file up to 2 MB.")
    name, content_type, data = value["name"], value["content_type"], value["data"]
    if (
        not isinstance(name, str)
        or not name
        or len(name) > 150
        or any(c in name for c in "\r\n/\\")
        or any(ord(c) < 32 for c in name)
    ):
        raise ValueError("Use a simple file name under 150 characters.")
    if not isinstance(data, str) or len(data) > ((MAX_FILE_BYTES + 2) // 3) * 4:
        raise ValueError("Files must be no larger than 2 MB.")
    try:
        raw = base64.b64decode(data, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise ValueError("The file could not be read. Select it again.") from exc
    signatures = {
        "application/pdf": (raw.startswith(b"%PDF-"), {".pdf"}),
        "image/png": (raw.startswith(b"\x89PNG\r\n\x1a\n"), {".png"}),
        "image/jpeg": (raw.startswith(b"\xff\xd8\xff"), {".jpg", ".jpeg"}),
    }
    matches, extensions = (
        signatures.get(content_type, (False, set()))
        if isinstance(content_type, str)
        else (False, set())
    )
    if (
        not raw
        or len(raw) > MAX_FILE_BYTES
        or not matches
        or PurePath(name).suffix.lower() not in extensions
    ):
        raise ValueError("Choose a PDF, PNG or JPEG file up to 2 MB.")
    return {
        "name": name,
        "content_type": content_type,
        "size": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
        "data": data,
    }


def file_metadata(value: dict) -> dict:
    return {key: value[key] for key in ("name", "content_type", "size", "sha256")}

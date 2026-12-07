import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
IMAGES_DIR = BASE_DIR / "images"
VIDEOS_DIR = BASE_DIR / "videos"
SOUNDS_DIR = BASE_DIR / "sounds"
MESSAGES_DIR = BASE_DIR / "messages"
ICONS_DIR = BASE_DIR / "icons"
OUTPUT_FILE = BASE_DIR / "data.js"

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".svg", ".avif", ".ico", ".jfif"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".m4v", ".ogv"}
SOUND_EXTENSIONS = {".mp3", ".wav", ".ogg", ".m4a", ".aac", ".flac"}


def extract_author_name(filename_stem: str) -> str:
    if "_" in filename_stem:
        author = filename_stem.split("_", 1)[0].strip()
        return author if author else filename_stem.strip()
    return filename_stem.strip()


def scan_folders():
    for folder in (IMAGES_DIR, VIDEOS_DIR, SOUNDS_DIR, MESSAGES_DIR, ICONS_DIR):
        folder.mkdir(exist_ok=True)

    submissions = []
    icons = []
    item_id = 1

    # 1. Quét thư mục icons/
    for file_path in sorted(ICONS_DIR.iterdir()):
        if file_path.is_file() and file_path.suffix.lower() in IMAGE_EXTENSIONS and not file_path.name.startswith("."):
            icons.append(f"icons/{file_path.name}")

    # 2. Quét thư mục images/
    for file_path in sorted(IMAGES_DIR.iterdir()):
        if file_path.is_file() and file_path.suffix.lower() in IMAGE_EXTENSIONS and not file_path.name.startswith("."):
            submissions.append({
                "id": item_id,
                "type": "image",
                "name": extract_author_name(file_path.stem),
                "file": f"images/{file_path.name}",
                "image": f"images/{file_path.name}",
                "video": None,
                "sound": None,
                "message": ""
            })
            item_id += 1

    # 3. Quét thư mục videos/
    for file_path in sorted(VIDEOS_DIR.iterdir()):
        if file_path.is_file() and file_path.suffix.lower() in VIDEO_EXTENSIONS and not file_path.name.startswith("."):
            submissions.append({
                "id": item_id,
                "type": "video",
                "name": extract_author_name(file_path.stem),
                "file": f"videos/{file_path.name}",
                "image": None,
                "video": f"videos/{file_path.name}",
                "sound": None,
                "message": ""
            })
            item_id += 1

    # 4. Quét thư mục sounds/
    for file_path in sorted(SOUNDS_DIR.iterdir()):
        if file_path.is_file() and file_path.suffix.lower() in SOUND_EXTENSIONS and not file_path.name.startswith("."):
            submissions.append({
                "id": item_id,
                "type": "sound",
                "name": extract_author_name(file_path.stem),
                "file": f"sounds/{file_path.name}",
                "image": None,
                "video": None,
                "sound": f"sounds/{file_path.name}",
                "message": ""
            })
            item_id += 1

    # 5. Quét thư mục messages/
    for file_path in sorted(MESSAGES_DIR.iterdir()):
        if file_path.is_file() and file_path.suffix.lower() == ".txt" and not file_path.name.startswith("."):
            try:
                content = file_path.read_text(encoding="utf-8").strip()
            except UnicodeDecodeError:
                content = file_path.read_text(encoding="utf-8", errors="replace").strip()

            if not content:
                continue

            submissions.append({
                "id": item_id,
                "type": "message",
                "name": extract_author_name(file_path.stem),
                "file": f"messages/{file_path.name}",
                "image": None,
                "video": None,
                "sound": None,
                "message": content
            })
            item_id += 1

    js_content = (
        "// File tự động sinh bởi build_data.py\n"
        f"window.SUBMISSIONS = {json.dumps(submissions, ensure_ascii=False, indent=2)};\n"
        f"window.ICONS = {json.dumps(icons, ensure_ascii=False, indent=2)};\n"
    )
    OUTPUT_FILE.write_text(js_content, encoding="utf-8")
    print(f"✅ Đã quét xong: {len(submissions)} bài gửi & {len(icons)} icon -> {OUTPUT_FILE}")


if __name__ == "__main__":
    scan_folders()
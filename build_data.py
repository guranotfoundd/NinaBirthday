import json
import os
from pathlib import Path

# Thư mục gốc chứa index.html, images/ và messages/
BASE_DIR = Path(__file__).resolve().parent
IMAGES_DIR = BASE_DIR / "images"
MESSAGES_DIR = BASE_DIR / "messages"
ICONS_DIR = BASE_DIR / "icons"
OUTPUT_FILE = BASE_DIR / "data.js"

# Hỗ trợ toàn bộ định dạng ảnh phổ biến trên trình duyệt
IMAGE_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".webp", ".gif",
    ".bmp", ".svg", ".avif", ".ico", ".jfif"
}


def extract_author_name(filename_stem: str) -> str:
    """
    Tách tên tác giả từ tên file dạng: <tên người đăng>_xxxxx.<định dạng>
    Ví dụ:
      - 'Lyudmilia_01' -> 'Lyudmilia'
      - 'SharkyDoko_birthday_wish' -> 'SharkyDoko'
      - 'Deracts' (không có dấu '_') -> 'Deracts'
    """
    if "_" in filename_stem:
        author = filename_stem.split("_", 1)[0].strip()
        return author if author else filename_stem.strip()
    return filename_stem.strip()


def scan_folders():
    # Tự tạo sẵn 3 thư mục nếu chưa tồn tại
    IMAGES_DIR.mkdir(exist_ok=True)
    MESSAGES_DIR.mkdir(exist_ok=True)
    ICONS_DIR.mkdir(exist_ok=True)

    submissions = []
    icons = []
    item_id = 1

    # 1. Quét toàn bộ icon chuẩn bị sẵn trong thư mục icons/
    for file_path in sorted(ICONS_DIR.iterdir()):
        if not file_path.is_file():
            continue
        if file_path.suffix.lower() not in IMAGE_EXTENSIONS:
            continue
        icons.append(f"icons/{file_path.name}")

    # 2. Quét toàn bộ ảnh trong thư mục images/
    for file_path in sorted(IMAGES_DIR.iterdir()):
        if not file_path.is_file():
            continue
        if file_path.suffix.lower() not in IMAGE_EXTENSIONS:
            continue

        author_name = extract_author_name(file_path.stem)
        rel_image_path = f"images/{file_path.name}"

        submissions.append({
            "id": item_id,
            "name": author_name,
            "image": rel_image_path,
            "message": ""
        })
        item_id += 1

    # 3. Quét toàn bộ file .txt trong thư mục messages/
    for file_path in sorted(MESSAGES_DIR.iterdir()):
        if not file_path.is_file():
            continue
        if file_path.suffix.lower() != ".txt":
            continue

        author_name = extract_author_name(file_path.stem)
        try:
            content = file_path.read_text(encoding="utf-8").strip()
        except UnicodeDecodeError:
            content = file_path.read_text(encoding="utf-8", errors="replace").strip()

        if not content:
            continue

        submissions.append({
            "id": item_id,
            "name": author_name,
            "image": None,
            "message": content
        })
        item_id += 1

    # Xuất ra file data.js để index.html đọc trực tiếp
    js_content = (
        "// File tự động sinh bởi build_data.py - Không cần sửa tay nếu dùng script\n"
        f"window.SUBMISSIONS = {json.dumps(submissions, ensure_ascii=False, indent=2)};\n"
        f"window.ICONS = {json.dumps(icons, ensure_ascii=False, indent=2)};\n"
    )
    OUTPUT_FILE.write_text(js_content, encoding="utf-8")

    print(f"✅ Đã quét xong! Tổng cộng: {len(submissions)} bài gửi & {len(icons)} icon.")
    print(f"   - Thư mục ảnh: {IMAGES_DIR}")
    print(f"   - Thư mục lời chúc: {MESSAGES_DIR}")
    print(f"   - Thư mục icon: {ICONS_DIR}")
    print(f"   - Đã xuất dữ liệu ra: {OUTPUT_FILE}")


if __name__ == "__main__":
    scan_folders()
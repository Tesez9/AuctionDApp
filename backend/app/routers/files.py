import os
from pathlib import Path

import requests
from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(prefix="/files", tags=["Files"])

ALLOWED_IMAGE_TYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/svg+xml",
}
ALLOWED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}
MAX_FILE_SIZE = 10 * 1024 * 1024


@router.post("/upload")
async def upload_file_to_pinata(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Можно загрузить только изображения: PNG, JPG, WEBP, GIF или SVG.",
        )

    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTS:
        raise HTTPException(status_code=400, detail="Недопустимое расширение файла.")

    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Файл пустой.")
    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="Файл слишком большой. Максимум — 10 МБ.")

    url = "https://api.pinata.cloud/pinning/pinFileToIPFS"
    headers = {
        "pinata_api_key": os.getenv("PINATA_API_KEY", ""),
        "pinata_secret_api_key": os.getenv("PINATA_SECRET_API_KEY", ""),
    }

    try:
        files = {"file": (file.filename, data, file.content_type)}
        res = requests.post(url, files=files, headers=headers, timeout=30)
        res.raise_for_status()
        return {"cid": res.json()["IpfsHash"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка загрузки в Pinata: {str(e)}")

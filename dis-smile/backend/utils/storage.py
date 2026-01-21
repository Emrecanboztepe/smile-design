"""
Storage utility for handling file uploads (Local/S3 abstraction)
"""
import os
import shutil
from pathlib import Path
from fastapi import UploadFile
from config import settings
import logging

logger = logging.getLogger(__name__)

class StorageService:
    def __init__(self):
        self.mode = "local"  # 'local' or 's3'
        self.upload_dir = os.path.join(os.getcwd(), "uploads")
        
        # Check if S3 is configured
        if settings.aws_access_key and settings.aws_secret_key:
            self.mode = "s3"
            try:
                import boto3
                self.s3 = boto3.client(
                    's3',
                    aws_access_key_id=settings.aws_access_key,
                    aws_secret_access_key=settings.aws_secret_key
                )
                self.bucket = "dentalux-uploads"  # Should be in settings
            except ImportError:
                logger.warning("boto3 not installed, falling back to local storage")
                self.mode = "local"
        
        # Ensure upload directory exists for local mode
        if self.mode == "local":
            os.makedirs(self.upload_dir, exist_ok=True)

    async def save_file(self, file: UploadFile, filename: str) -> str:
        """Save file to storage and return the path/url"""
        if self.mode == "local":
            file_path = os.path.join(self.upload_dir, filename)
            with open(file_path, "wb") as buffer:
                content = await file.read()
                buffer.write(content)
            return filename  # Return relative path for DB
            
        elif self.mode == "s3":
            # S3 upload logic placeholder
            try:
                self.s3.upload_fileobj(file.file, self.bucket, filename)
                return f"s3://{self.bucket}/{filename}"
            except Exception as e:
                logger.error(f"S3 upload failed: {e}")
                # Fallback to local
                return await self._save_local_fallback(file, filename)
    
    async def _save_local_fallback(self, file: UploadFile, filename: str) -> str:
        """Fallback to local storage if S3 fails"""
        file_path = os.path.join(self.upload_dir, filename)
        file.file.seek(0)
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        return filename

    def get_file_url(self, path: str) -> str:
        """Get full URL for a file path"""
        if path.startswith("http") or path.startswith("s3://"):
            return path
            
        # Local file
        base_url = settings.backend_url or "http://localhost:8001"
        return f"{base_url}/uploads/{path}"

    def delete_file(self, path: str):
        """Delete file from storage"""
        if self.mode == "local":
            file_path = os.path.join(self.upload_dir, path)
            if os.path.exists(file_path):
                os.remove(file_path)
        elif self.mode == "s3":
            # S3 delete logic
            pass

# Singleton instance
storage = StorageService()

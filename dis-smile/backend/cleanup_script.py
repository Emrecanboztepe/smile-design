"""
Automated data cleanup script for non-premium user data
Implements 15-day retention policy for regular users with premium user data preservation
"""
import os
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Tuple
from sqlalchemy import create_engine, and_
from sqlalchemy.orm import sessionmaker
from models import User, ProcessedImage, Base

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('cleanup.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class DataCleanupService:
    """Service for automated data cleanup and retention management"""
    
    def __init__(self, database_url: str = None):
        """Initialize cleanup service with database connection"""
        self.database_url = database_url or os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost:5432/dentalux")
        
        # For testing, use SQLite if PostgreSQL is not available
        try:
            self.engine = create_engine(self.database_url)
            # Test the connection
            self.engine.connect().close()
        except Exception:
            # Fallback to SQLite for testing
            self.database_url = "sqlite:///./dentalux.db"
            self.engine = create_engine(self.database_url, connect_args={"check_same_thread": False})
        
        self.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        
    def run_cleanup(self, retention_days: int = 15) -> Dict[str, int]:
        """
        Run the complete cleanup process
        
        Args:
            retention_days: Number of days to retain data for non-premium users
            
        Returns:
            Dictionary with cleanup statistics
        """
        logger.info(f"Starting data cleanup with {retention_days}-day retention policy")
        
        db = self.SessionLocal()
        try:
            # Calculate cutoff date
            cutoff_date = datetime.utcnow() - timedelta(days=retention_days)
            logger.info(f"Cutoff date: {cutoff_date}")
            
            # Find eligible images for cleanup
            eligible_images = self._find_eligible_images(db, cutoff_date)
            logger.info(f"Found {len(eligible_images)} images eligible for cleanup")
            
            # Perform cleanup
            stats = self._cleanup_images(db, eligible_images)
            
            # Log final statistics
            self._log_cleanup_stats(stats)
            
            return stats
            
        except Exception as e:
            logger.error(f"Cleanup failed: {str(e)}")
            db.rollback()
            raise
        finally:
            db.close()
    
    def _find_eligible_images(self, db, cutoff_date: datetime) -> List[ProcessedImage]:
        """
        Find images eligible for cleanup (non-premium users, older than cutoff)
        
        Requirements 8.1, 8.4: Identify images older than 15 days for non-premium users,
        preserve all images for premium users regardless of age
        """
        eligible_images = db.query(ProcessedImage).join(User).filter(
            and_(
                ProcessedImage.created_at <= cutoff_date,  # Older than or equal to retention period
                User.is_premium == False  # Only non-premium users
            )
        ).all()
        
        return eligible_images
    
    def _cleanup_images(self, db, images: List[ProcessedImage]) -> Dict[str, int]:
        """
        Clean up eligible images from database and disk
        
        Requirements 8.2, 8.3: Remove image records from database and delete 
        corresponding image files from disk storage
        """
        stats = {
            'images_processed': 0,
            'database_records_removed': 0,
            'files_deleted': 0,
            'files_not_found': 0,
            'errors': 0
        }
        
        for image in images:
            try:
                stats['images_processed'] += 1
                
                # Delete image files from disk
                files_deleted = self._delete_image_files(image)
                stats['files_deleted'] += files_deleted
                
                if files_deleted == 0:
                    stats['files_not_found'] += 1
                
                # Remove database record
                db.delete(image)
                stats['database_records_removed'] += 1
                
                logger.debug(f"Cleaned up image {image.id} for user {image.user_id}")
                
            except Exception as e:
                logger.error(f"Error cleaning up image {image.id}: {str(e)}")
                stats['errors'] += 1
        
        # Commit all database changes
        if stats['database_records_removed'] > 0:
            db.commit()
            logger.info(f"Committed {stats['database_records_removed']} database record deletions")
        
        return stats
    
    def _delete_image_files(self, image: ProcessedImage) -> int:
        """
        Delete image files from disk storage
        
        Requirement 8.3: Delete corresponding image files from disk storage
        """
        files_deleted = 0
        
        # Delete original image file
        if image.original_path and os.path.exists(image.original_path):
            try:
                os.remove(image.original_path)
                files_deleted += 1
                logger.debug(f"Deleted original file: {image.original_path}")
            except OSError as e:
                logger.warning(f"Could not delete original file {image.original_path}: {str(e)}")
        
        # Delete processed image file
        if image.processed_path and os.path.exists(image.processed_path):
            try:
                os.remove(image.processed_path)
                files_deleted += 1
                logger.debug(f"Deleted processed file: {image.processed_path}")
            except OSError as e:
                logger.warning(f"Could not delete processed file {image.processed_path}: {str(e)}")
        
        return files_deleted
    
    def _log_cleanup_stats(self, stats: Dict[str, int]) -> None:
        """
        Log cleanup statistics
        
        Requirement 8.5: Log cleanup statistics including files and records removed
        """
        logger.info("=== Cleanup Statistics ===")
        logger.info(f"Images processed: {stats['images_processed']}")
        logger.info(f"Database records removed: {stats['database_records_removed']}")
        logger.info(f"Files deleted: {stats['files_deleted']}")
        logger.info(f"Files not found: {stats['files_not_found']}")
        logger.info(f"Errors encountered: {stats['errors']}")
        logger.info("=== Cleanup Complete ===")
    
    def get_retention_info(self, user_id: int) -> Dict[str, any]:
        """
        Get retention information for a specific user
        Used by frontend to show countdown/retention status
        """
        db = self.SessionLocal()
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                return {"error": "User not found"}
            
            images = db.query(ProcessedImage).filter(ProcessedImage.user_id == user_id).all()
            
            if user.is_premium:
                return {
                    "is_premium": True,
                    "retention_policy": "15-day retention guarantee",
                    "images_count": len(images),
                    "message": "Your images are preserved with premium subscription"
                }
            else:
                # Calculate days until deletion for each image
                retention_info = []
                cutoff_date = datetime.utcnow() - timedelta(days=15)
                
                for image in images:
                    days_remaining = 15 - (datetime.utcnow() - image.created_at).days
                    retention_info.append({
                        "image_id": image.id,
                        "created_at": image.created_at,
                        "days_remaining": max(0, days_remaining),
                        "will_be_deleted": days_remaining <= 0
                    })
                
                return {
                    "is_premium": False,
                    "retention_policy": "15-day automatic deletion",
                    "images_count": len(images),
                    "retention_info": retention_info
                }
                
        finally:
            db.close()


def main():
    """Main entry point for cleanup script"""
    import argparse
    
    parser = argparse.ArgumentParser(description="Dentalux Data Cleanup Script")
    parser.add_argument(
        "--retention-days", 
        type=int, 
        default=15,
        help="Number of days to retain data for non-premium users (default: 15)"
    )
    parser.add_argument(
        "--database-url",
        type=str,
        help="Database URL (defaults to environment variable DATABASE_URL)"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be deleted without actually deleting"
    )
    
    args = parser.parse_args()
    
    cleanup_service = DataCleanupService(args.database_url)
    
    if args.dry_run:
        logger.info("DRY RUN MODE - No actual deletions will occur")
        # For dry run, we'll just find eligible images
        db = cleanup_service.SessionLocal()
        try:
            from datetime import datetime, timedelta
            cutoff_date = datetime.utcnow() - timedelta(days=args.retention_days)
            eligible_images = cleanup_service._find_eligible_images(db, cutoff_date)
            
            logger.info(f"Would delete {len(eligible_images)} images older than {args.retention_days} days")
            for image in eligible_images:
                logger.info(f"  - Image {image.id} (user {image.user_id}, created {image.created_at})")
            
            return {"dry_run": True, "eligible_images": len(eligible_images)}
        finally:
            db.close()
    else:
        try:
            stats = cleanup_service.run_cleanup(retention_days=args.retention_days)
            logger.info("Cleanup completed successfully")
            return stats
        except Exception as e:
            logger.error(f"Cleanup failed: {str(e)}")
            raise


if __name__ == "__main__":
    main()
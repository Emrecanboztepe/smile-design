"""
Scheduler for automated data cleanup
Can be used with cron or as a standalone scheduler
"""
import schedule
import time
import logging
from cleanup_script import main as run_cleanup

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('scheduled_cleanup.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

def scheduled_cleanup():
    """Run the cleanup process"""
    try:
        logger.info("Starting scheduled cleanup")
        stats = run_cleanup()
        logger.info(f"Scheduled cleanup completed: {stats}")
    except Exception as e:
        logger.error(f"Scheduled cleanup failed: {str(e)}")

def main():
    """Main scheduler entry point"""
    import argparse
    
    parser = argparse.ArgumentParser(description="Dentalux Cleanup Scheduler")
    parser.add_argument(
        "--schedule",
        type=str,
        default="daily",
        choices=["daily", "weekly", "hourly"],
        help="Cleanup schedule (default: daily)"
    )
    parser.add_argument(
        "--time",
        type=str,
        default="02:00",
        help="Time to run cleanup (HH:MM format, default: 02:00)"
    )
    parser.add_argument(
        "--run-once",
        action="store_true",
        help="Run cleanup once and exit"
    )
    
    args = parser.parse_args()
    
    if args.run_once:
        scheduled_cleanup()
        return
    
    # Schedule the cleanup
    if args.schedule == "daily":
        schedule.every().day.at(args.time).do(scheduled_cleanup)
        logger.info(f"Scheduled daily cleanup at {args.time}")
    elif args.schedule == "weekly":
        schedule.every().week.at(args.time).do(scheduled_cleanup)
        logger.info(f"Scheduled weekly cleanup at {args.time}")
    elif args.schedule == "hourly":
        schedule.every().hour.do(scheduled_cleanup)
        logger.info("Scheduled hourly cleanup")
    
    logger.info("Cleanup scheduler started. Press Ctrl+C to stop.")
    
    try:
        while True:
            schedule.run_pending()
            time.sleep(60)  # Check every minute
    except KeyboardInterrupt:
        logger.info("Cleanup scheduler stopped")

if __name__ == "__main__":
    main()
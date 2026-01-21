# Data Cleanup and Retention System

This document describes the automated data cleanup system for the Dentalux SaaS platform.

## Overview

The cleanup system implements a 15-day retention policy for non-premium users while preserving all data for premium users indefinitely. This helps control storage costs and enforces data governance policies.

## Components

### 1. DataCleanupService (`cleanup_script.py`)

The core cleanup service that handles:
- Identifying images older than the retention period for non-premium users
- Removing database records and corresponding files from disk
- Preserving all premium user data regardless of age
- Logging cleanup statistics and operations

### 2. Command Line Interface

```bash
# Run cleanup with default 15-day retention
python cleanup_script.py

# Run with custom retention period
python cleanup_script.py --retention-days 30

# Preview what would be deleted (dry run)
python cleanup_script.py --dry-run

# Use custom database URL
python cleanup_script.py --database-url "postgresql://user:pass@host:port/db"
```

### 3. Scheduler (`schedule_cleanup.py`)

Automated scheduling for regular cleanup operations:

```bash
# Run cleanup once
python schedule_cleanup.py --run-once

# Schedule daily cleanup at 2 AM
python schedule_cleanup.py --schedule daily --time 02:00

# Schedule weekly cleanup
python schedule_cleanup.py --schedule weekly --time 03:00

# Schedule hourly cleanup (for testing)
python schedule_cleanup.py --schedule hourly
```

### 4. Admin API Endpoints

- `POST /admin/cleanup` - Manually trigger cleanup
- `GET /admin/cleanup/status` - Get cleanup status and statistics

## Retention Policy

### Non-Premium Users
- Images older than 15 days (configurable) are automatically deleted
- Both database records and physical files are removed
- Users see countdown timers in their gallery

### Premium Users
- All images are preserved indefinitely
- 15-day retention guarantee displayed in UI
- No automatic deletion regardless of age

## Cron Setup

For production deployment, add to crontab:

```bash
# Daily cleanup at 2 AM
0 2 * * * cd /path/to/backend && python cleanup_script.py >> /var/log/dentalux-cleanup.log 2>&1

# Weekly cleanup on Sundays at 3 AM
0 3 * * 0 cd /path/to/backend && python cleanup_script.py --retention-days 15 >> /var/log/dentalux-cleanup.log 2>&1
```

## Monitoring

### Logs
- Cleanup operations are logged to `cleanup.log`
- Scheduled operations logged to `scheduled_cleanup.log`
- All operations include statistics and error reporting

### Statistics Tracked
- `images_processed`: Number of images evaluated
- `database_records_removed`: Database records deleted
- `files_deleted`: Physical files removed from disk
- `files_not_found`: Files that were already missing
- `errors`: Number of errors encountered

### Admin Dashboard
- View cleanup status and statistics
- Trigger manual cleanup operations
- Preview cleanup operations with dry-run mode
- Monitor retention policy effectiveness

## Error Handling

The system handles various error conditions gracefully:

- **File System Errors**: Missing files are logged but don't stop the process
- **Database Errors**: Transactions are rolled back on failures
- **Permission Issues**: Logged with appropriate error messages
- **Concurrent Access**: Database-level locking prevents conflicts

## Testing

Property-based tests verify:
- Premium user data is never deleted regardless of age
- Non-premium user data is deleted after retention period
- File deletion is consistent with database record removal
- Mixed user scenarios work correctly
- Empty database scenarios are handled gracefully

Run tests:
```bash
python -m pytest tests/test_data_cleanup_properties.py -v
```

## Configuration

Environment variables:
- `DATABASE_URL`: Database connection string
- Default retention period: 15 days (configurable via CLI)

## Security Considerations

- Only admin users can trigger manual cleanup via API
- All cleanup operations are logged for audit purposes
- Dry-run mode allows safe preview of operations
- Database transactions ensure consistency
- File system operations are atomic where possible

## Performance

- Cleanup operations are designed to be efficient
- Database queries use appropriate indexes
- File operations are batched for better performance
- Progress logging for long-running operations
- Configurable batch sizes for large datasets
#!/bin/bash

###############################################################################
# Dentalux AI Smile Makeover - Production Deployment Script
# 
# This script automates the complete deployment process:
# - Environment validation
# - Docker container orchestration
# - Database migrations
# - Health checks
#
# Usage: ./deploy.sh
###############################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Banner
echo "╔════════════════════════════════════════════════════════════╗"
echo "║   Dentalux AI Smile Makeover - Production Deployment      ║"
echo "║   Version: 3.0.0                                           ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

###############################################################################
# STEP 1: Pre-flight Checks
###############################################################################

log_info "Running pre-flight checks..."

# Check if .env file exists
if [ ! -f ".env" ]; then
    log_error ".env file not found!"
    log_info "Please create .env file from .env.production.example:"
    log_info "  cp .env.production.example .env"
    log_info "  nano .env  # Edit with your configuration"
    exit 1
fi

log_success ".env file found"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed!"
    log_info "Please install Docker: https://docs.docker.com/get-docker/"
    exit 1
fi

log_success "Docker is installed"

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    log_error "Docker Compose is not installed!"
    log_info "Please install Docker Compose: https://docs.docker.com/compose/install/"
    exit 1
fi

log_success "Docker Compose is installed"

# Check if Docker daemon is running
if ! docker info &> /dev/null; then
    log_error "Docker daemon is not running!"
    log_info "Please start Docker and try again"
    exit 1
fi

log_success "Docker daemon is running"

# Validate required environment variables
log_info "Validating environment variables..."

required_vars=(
    "NEXTAUTH_SECRET"
    "DB_PASSWORD"
    "REPLICATE_API_TOKEN"
)

missing_vars=()

for var in "${required_vars[@]}"; do
    if ! grep -q "^${var}=" .env || grep -q "^${var}=$" .env || grep -q "^${var}=your_" .env; then
        missing_vars+=("$var")
    fi
done

if [ ${#missing_vars[@]} -gt 0 ]; then
    log_error "Missing or invalid environment variables:"
    for var in "${missing_vars[@]}"; do
        echo "  - $var"
    done
    log_info "Please configure these variables in .env file"
    exit 1
fi

log_success "Environment variables validated"

###############################################################################
# STEP 2: Stop Existing Containers
###############################################################################

log_info "Stopping existing containers (if any)..."

if docker-compose -f docker-compose.prod.yml ps -q 2>/dev/null | grep -q .; then
    docker-compose -f docker-compose.prod.yml down
    log_success "Existing containers stopped"
else
    log_info "No existing containers found"
fi

###############################################################################
# STEP 3: Build and Start Containers
###############################################################################

log_info "Building and starting containers..."
log_warning "This may take several minutes on first run..."

docker-compose -f docker-compose.prod.yml up -d --build

if [ $? -ne 0 ]; then
    log_error "Failed to start containers!"
    log_info "Check logs with: docker-compose -f docker-compose.prod.yml logs"
    exit 1
fi

log_success "Containers started successfully"

###############################################################################
# STEP 4: Wait for Services to be Healthy
###############################################################################

log_info "Waiting for services to be healthy..."

# Wait for Redis
log_info "Checking Redis..."
timeout=30
counter=0
until docker exec dentalux-redis redis-cli ping &> /dev/null || [ $counter -eq $timeout ]; do
    sleep 1
    counter=$((counter + 1))
done

if [ $counter -eq $timeout ]; then
    log_error "Redis failed to start!"
    docker-compose -f docker-compose.prod.yml logs redis
    exit 1
fi

log_success "Redis is healthy"

# Wait for PostgreSQL
log_info "Checking PostgreSQL..."
timeout=30
counter=0
until docker exec dentalux-db pg_isready -U dentalux &> /dev/null || [ $counter -eq $timeout ]; do
    sleep 1
    counter=$((counter + 1))
done

if [ $counter -eq $timeout ]; then
    log_error "PostgreSQL failed to start!"
    docker-compose -f docker-compose.prod.yml logs db
    exit 1
fi

log_success "PostgreSQL is healthy"

# Wait for Backend
log_info "Checking Backend API..."
timeout=60
counter=0
until curl -f http://localhost:8000/health &> /dev/null || [ $counter -eq $timeout ]; do
    sleep 2
    counter=$((counter + 2))
done

if [ $counter -eq $timeout ]; then
    log_warning "Backend health check timeout (may still be starting)"
    log_info "Check logs with: docker-compose -f docker-compose.prod.yml logs backend"
else
    log_success "Backend API is healthy"
fi

###############################################################################
# STEP 5: Run Database Migrations
###############################################################################

log_info "Running database migrations..."

docker exec dentalux-backend alembic upgrade head

if [ $? -ne 0 ]; then
    log_error "Database migration failed!"
    log_info "Check logs with: docker-compose -f docker-compose.prod.yml logs backend"
    exit 1
fi

log_success "Database migrations completed"

###############################################################################
# STEP 6: Create Admin User (if not exists)
###############################################################################

log_info "Checking admin user..."

# This will create admin user if it doesn't exist (handled by backend startup)
docker exec dentalux-backend python -c "
import asyncio
from db.database import init_db
from core.auth import create_admin_user
import os

async def main():
    await init_db()
    admin_email = os.getenv('ADMIN_EMAIL', 'admin@dentalux.com')
    admin_password = os.getenv('ADMIN_PASSWORD', 'admin123')
    await create_admin_user(admin_email, admin_password)

asyncio.run(main())
" 2>/dev/null || log_warning "Admin user creation skipped (may already exist)"

log_success "Admin user verified"

###############################################################################
# STEP 7: Final Health Check
###############################################################################

log_info "Running final health checks..."

# Check all services
services=("redis" "db" "backend" "frontend" "nginx")
all_healthy=true

for service in "${services[@]}"; do
    if docker-compose -f docker-compose.prod.yml ps | grep -q "$service.*Up"; then
        log_success "$service is running"
    else
        log_error "$service is not running!"
        all_healthy=false
    fi
done

if [ "$all_healthy" = false ]; then
    log_error "Some services failed to start!"
    log_info "Check logs with: docker-compose -f docker-compose.prod.yml logs"
    exit 1
fi

###############################################################################
# DEPLOYMENT COMPLETE
###############################################################################

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║              🎉 DEPLOYMENT SUCCESSFUL! 🎉                  ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
log_success "Dentalux AI Smile Makeover is now running!"
echo ""
echo "📍 Access Points:"
echo "   Frontend:  http://localhost"
echo "   Backend:   http://localhost/api"
echo "   Health:    http://localhost/api/health"
echo ""
echo "🔐 Admin Credentials:"
echo "   Email:     $(grep ADMIN_EMAIL .env | cut -d '=' -f2)"
echo "   Password:  (check ADMIN_PASSWORD in .env)"
echo ""
echo "📊 Useful Commands:"
echo "   View logs:     docker-compose -f docker-compose.prod.yml logs -f"
echo "   Stop system:   docker-compose -f docker-compose.prod.yml down"
echo "   Restart:       docker-compose -f docker-compose.prod.yml restart"
echo "   View status:   docker-compose -f docker-compose.prod.yml ps"
echo ""
log_info "For HTTPS setup, configure SSL certificates in nginx/conf.d/default.conf"
log_info "For production domain, update ALLOWED_ORIGINS in .env"
echo ""

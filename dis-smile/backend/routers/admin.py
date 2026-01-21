"""
Async admin endpoints for Dentalux SaaS platform
"""
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, desc
from pydantic import BaseModel

from database import get_db
from models import User, ProcessedImage, AdminTransaction
from auth import require_admin

router = APIRouter(tags=["admin"])


# Pydantic models
class UserStatsResponse(BaseModel):
    total_users: int
    new_users_today: int
    new_users_this_week: int
    new_users_this_month: int


class ProcessingStatsResponse(BaseModel):
    total_processed: int
    processed_today: int
    processed_this_week: int
    processed_this_month: int


class DashboardStatsResponse(BaseModel):
    users: UserStatsResponse
    processing: ProcessingStatsResponse


class UserListItem(BaseModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str]
    account_type: str
    credits: int
    is_premium: bool
    created_at: datetime
    last_login: Optional[datetime]
    
    class Config:
        from_attributes = True


class UserListResponse(BaseModel):
    users: List[UserListItem]
    total: int
    page: int
    per_page: int


@router.get("/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    db = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Get comprehensive dashboard statistics (async)"""
    try:
        now = datetime.utcnow()
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        week_start = today_start - timedelta(days=today_start.weekday())
        month_start = today_start.replace(day=1)
        
        # User stats
        total_users_result = await db.execute(select(func.count(User.id)))
        total_users = total_users_result.scalar()
        
        new_today_result = await db.execute(
            select(func.count(User.id)).filter(User.created_at >= today_start)
        )
        new_users_today = new_today_result.scalar()
        
        new_week_result = await db.execute(
            select(func.count(User.id)).filter(User.created_at >= week_start)
        )
        new_users_this_week = new_week_result.scalar()
        
        new_month_result = await db.execute(
            select(func.count(User.id)).filter(User.created_at >= month_start)
        )
        new_users_this_month = new_month_result.scalar()
        
        # Processing stats
        total_processed_result = await db.execute(select(func.count(ProcessedImage.id)))
        total_processed = total_processed_result.scalar()
        
        processed_today_result = await db.execute(
            select(func.count(ProcessedImage.id)).filter(ProcessedImage.created_at >= today_start)
        )
        processed_today = processed_today_result.scalar()
        
        processed_week_result = await db.execute(
            select(func.count(ProcessedImage.id)).filter(ProcessedImage.created_at >= week_start)
        )
        processed_this_week = processed_week_result.scalar()
        
        processed_month_result = await db.execute(
            select(func.count(ProcessedImage.id)).filter(ProcessedImage.created_at >= month_start)
        )
        processed_this_month = processed_month_result.scalar()
        
        return DashboardStatsResponse(
            users=UserStatsResponse(
                total_users=total_users or 0,
                new_users_today=new_users_today or 0,
                new_users_this_week=new_users_this_week or 0,
                new_users_this_month=new_users_this_month or 0
            ),
            processing=ProcessingStatsResponse(
                total_processed=total_processed or 0,
                processed_today=processed_today or 0,
                processed_this_week=processed_this_week or 0,
                processed_this_month=processed_this_month or 0
            )
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get stats: {str(e)}")


@router.get("/users", response_model=UserListResponse)
async def get_users_list(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    db = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Get paginated users list with search (async)"""
    try:
        offset = (page - 1) * per_page
        
        # Build query
        query = select(User)
        if search:
            query = query.filter(
                (User.email.contains(search)) | 
                (User.full_name.contains(search))
            )
        
        # Get total count
        count_query = select(func.count()).select_from(query.subquery())
        total_result = await db.execute(count_query)
        total = total_result.scalar()
        
        # Get users
        query = query.order_by(desc(User.created_at)).offset(offset).limit(per_page)
        result = await db.execute(query)
        users = result.scalars().all()
        
        return UserListResponse(
            users=[UserListItem.model_validate(user) for user in users],
            total=total or 0,
            page=page,
            per_page=per_page
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get users: {str(e)}")


@router.post("/users/{user_id}/credits")
async def give_credits(
    user_id: int,
    credits: int,
    reason: Optional[str] = None,
    db = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Give credits to a user (async)"""
    try:
        # Get user
        result = await db.execute(select(User).filter(User.id == user_id))
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Update credits
        user.credits += credits
        
        # Create admin transaction
        transaction = AdminTransaction(
            admin_id=current_user.id,
            target_user_id=user_id,
            action="give_credits",
            credits_given=credits,
            reason=reason or "Admin credit assignment"
        )
        db.add(transaction)
        
        await db.commit()
        
        return {
            "message": f"Successfully gave {credits} credits to {user.email}",
            "new_balance": user.credits
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to give credits: {str(e)}")
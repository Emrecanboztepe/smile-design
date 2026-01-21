"""
Async credits router for purchase attempt logging and credit management
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from database import get_db
from models import User, PurchaseAttempt
from schemas import PurchaseAttemptRequest, PurchaseAttemptResponse
from auth import get_current_user

router = APIRouter(tags=["credits"])


@router.post("/purchase-attempt", response_model=PurchaseAttemptResponse)
async def log_purchase_attempt(
    purchase_data: PurchaseAttemptRequest,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """
    Log a purchase attempt for future payment integration (async)
    """
    try:
        # Create purchase attempt record
        purchase_attempt = PurchaseAttempt(
            user_id=current_user.id,
            package_name=purchase_data.package_name,
            credits=purchase_data.credits,
            price=purchase_data.price,
            status='attempted'
        )
        
        db.add(purchase_attempt)
        await db.commit()
        await db.refresh(purchase_attempt)
        
        return PurchaseAttemptResponse(
            success=True,
            message=f"Purchase attempt logged for {purchase_data.package_name} package. Payment integration coming soon!",
            attempt_id=purchase_attempt.id,
            package_name=purchase_data.package_name,
            credits=purchase_data.credits,
            price=purchase_data.price
        )
        
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to log purchase attempt: {str(e)}"
        )


@router.get("/balance")
async def get_credit_balance(current_user: User = Depends(get_current_user)):
    """
    Get current user's credit balance
    """
    return {
        "user_id": current_user.id,
        "credits": current_user.credits,
        "is_premium": current_user.is_premium
    }


@router.get("/packages")
async def get_credit_packages():
    """
    Get available credit packages with pricing
    """
    packages = [
        {
            "name": "Starter",
            "credits": 10,
            "price": "$9.99",
            "price_per_credit": "$1.00",
            "description": "Perfect for trying out our service",
            "features": [
                "10 smile makeovers",
                "Basic AI processing",
                "Standard support"
            ],
            "popular": False,
            "savings": None
        },
        {
            "name": "Pro",
            "credits": 25,
            "price": "$19.99",
            "price_per_credit": "$0.80",
            "description": "Great value for regular users",
            "features": [
                "25 smile makeovers",
                "Advanced AI processing",
                "Priority support",
                "20% savings vs Starter"
            ],
            "popular": True,
            "savings": "20%"
        },
        {
            "name": "Elite",
            "credits": 50,
            "price": "$34.99",
            "price_per_credit": "$0.70",
            "description": "Best value for power users",
            "features": [
                "50 smile makeovers",
                "Premium AI processing",
                "VIP support",
                "30% savings vs Starter"
            ],
            "popular": False,
            "savings": "30%"
        }
    ]
    
    return {"packages": packages}
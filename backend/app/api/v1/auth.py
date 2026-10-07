from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.users import User
from backend.app.schemas.authentication_schema import UserCreate, UserResponse,UserLogin
from backend.app.core.security import hash_password , verify_password
from backend.app.core.jwt_handler import create_access_token



router=APIRouter(prefix="/auth",tags=["Authentication"])

@router.post("/register", response_model=UserResponse)
def register(
    user: UserCreate,
    db: Session = Depends(get_db)
):
    # Check if the user already exists
    existing_user = db.query(User).filter(User.email == user.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Hash the password
    hashed_password = hash_password(user.password)

    # Create a new user instance
    new_user = User(
        name=user.name,
        email=user.email,
        age=user.age,
        hashed_password=hashed_password
    )

    # Add the new user to the database
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

@router.post("/login")
def login(
    user: UserLogin,
    db: Session = Depends(get_db)
):
    # Check if the user exists
    existing_user = db.query(User).filter(User.email == user.email).first()
    if not existing_user:
        raise HTTPException(status_code=400, detail="Invalid email or password")

    # Verify the password
    if not verify_password(user.password, existing_user.hashed_password):
        raise HTTPException(status_code=400, detail="Invalid email or password")

    access_token=create_access_token(data={"sub": str(existing_user.id)})

    return {"access_token":access_token,
            "token_type":"bearer"}

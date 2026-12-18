from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserProfileOut,
    UserProfileUpdate,
)
from ..security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.lower().strip()
    existing_user = db.query(User).filter(User.email == clean_email).first()

    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    new_user = User(
        name=payload.name.strip(),
        email=clean_email,
        hashed_password=hash_password(payload.password),
        gender=payload.gender,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(new_user.id)
    return TokenResponse(access_token=token, user=new_user)


@router.post("/login", response_model=TokenResponse)
def login_user(payload: LoginRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == clean_email).first()

    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=user)


@router.get("/me", response_model=UserProfileOut)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserProfileOut)
def update_my_profile(
    updates: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if updates.name is not None:
        current_user.name = updates.name.strip()
    if updates.gender is not None:
        current_user.gender = updates.gender
    if updates.season is not None:
        current_user.season = updates.season
    if updates.sub_season is not None:
        current_user.sub_season = updates.sub_season
    if updates.undertone is not None:
        current_user.undertone = updates.undertone
    if updates.avatar_url is not None:
        clean_avatar = updates.avatar_url.strip()
        if clean_avatar == "":
            current_user.avatar_url = None
        else:
            if len(clean_avatar) > 2_000_000:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Profile image is too large. Please upload a smaller photo.",
                )
            if clean_avatar.startswith("blob:"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Temporary blob URLs cannot be saved. Please re-upload the image.",
                )
            current_user.avatar_url = clean_avatar

    db.commit()
    db.refresh(current_user)
    return current_user
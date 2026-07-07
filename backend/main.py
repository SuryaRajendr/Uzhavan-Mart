from datetime import datetime, timedelta

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from . import models, utils
from .database import SessionLocal, engine, get_db
from .schemas import (
    CustomerCreate,
    CustomerLogin,
    CustomerProfile,
    Token,
    OTPRequestPayload,
    OTPVerifyPayload,
)
from .auth import get_current_admin, get_current_customer, get_current_delivery, get_current_user
from .utils import generate_otp, hash_password, verify_password, create_access_token

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Uzhavan-Mart Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:4173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def create_default_admin():
    with SessionLocal() as db:
        admin = db.query(models.Customer).filter(models.Customer.role == "admin").first()
        if not admin:
            default_admin = models.Customer(
                customer_id="ADM001",
                full_name="Uzhavan Admin",
                mobile_number="9999999999",
                email="admin@uzhavanmart.local",
                village="Head Office",
                password=hash_password("Admin@123"),
                role="admin",
            )
            db.add(default_admin)
            db.commit()


create_default_admin()


@app.post("/auth/register", response_model=CustomerProfile, status_code=status.HTTP_201_CREATED)
def register_customer(payload: CustomerCreate, db: Session = Depends(get_db)):
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password and confirm password do not match")

    existing_mobile = db.query(models.Customer).filter(models.Customer.mobile_number == payload.mobile_number).first()
    if existing_mobile:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Mobile number already registered")

    existing_email = db.query(models.Customer).filter(models.Customer.email == payload.email).first()
    if existing_email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    customer_count = db.query(models.Customer).count()
    next_id = customer_count + 1
    customer_id = f"CUS{next_id:03d}"

    customer = models.Customer(
        customer_id=customer_id,
        full_name=payload.full_name,
        mobile_number=payload.mobile_number,
        email=payload.email,
        village=payload.village,
        password=hash_password(payload.password),
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)

    return customer


@app.post("/auth/login", response_model=Token)
def login_customer(payload: CustomerLogin, db: Session = Depends(get_db)):
    customer = db.query(models.Customer).filter(models.Customer.mobile_number == payload.mobile_number).first()
    if not customer or not verify_password(payload.password, customer.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid mobile number or password")

    access_token = create_access_token(subject=customer.mobile_number, role=customer.role)
    return {"access_token": access_token, "token_type": "bearer"}


@app.post("/auth/request-otp")
def request_otp(payload: OTPRequestPayload, db: Session = Depends(get_db)):
    customer = db.query(models.Customer).filter(models.Customer.mobile_number == payload.mobile_number).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Mobile number not registered")

    code = generate_otp()
    expires_at = datetime.utcnow() + timedelta(minutes=10)

    otp_request = models.OTPRequest(
        mobile_number=payload.mobile_number,
        code=code,
        expires_at=expires_at,
    )
    db.add(otp_request)
    db.commit()
    db.refresh(otp_request)

    return {"message": "OTP generated successfully", "otp_code": code}


@app.post("/auth/verify-otp", response_model=Token)
def verify_otp(payload: OTPVerifyPayload, db: Session = Depends(get_db)):
    otp_request = (
        db.query(models.OTPRequest)
        .filter(models.OTPRequest.mobile_number == payload.mobile_number)
        .filter(models.OTPRequest.code == payload.otp_code)
        .filter(models.OTPRequest.used == False)
        .filter(models.OTPRequest.expires_at >= datetime.utcnow())
        .order_by(models.OTPRequest.created_at.desc())
        .first()
    )

    if not otp_request:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired OTP")

    otp_request.used = True
    db.add(otp_request)
    db.commit()

    customer = db.query(models.Customer).filter(models.Customer.mobile_number == payload.mobile_number).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")

    access_token = create_access_token(subject=customer.mobile_number, role=customer.role)
    return {"access_token": access_token, "token_type": "bearer"}


@app.get("/customer/profile", response_model=CustomerProfile)
def get_customer_profile(current_customer: models.Customer = Depends(get_current_user)):
    return current_customer


@app.get("/customer/dashboard")
def customer_dashboard(current_customer: models.Customer = Depends(get_current_customer)):
    return {"message": f"Welcome {current_customer.full_name}", "customer_id": current_customer.customer_id}


@app.get("/admin/dashboard")
def admin_dashboard(current_admin: models.Customer = Depends(get_current_admin), db: Session = Depends(get_db)):
    customer_count = db.query(models.Customer).filter(models.Customer.role == "customer").count()
    delivery_count = db.query(models.Customer).filter(models.Customer.role == "delivery").count()
    return {
        "message": f"Welcome admin {current_admin.full_name}",
        "customers": customer_count,
        "delivery_men": delivery_count,
    }


@app.get("/admin/customers")
def admin_list_customers(current_admin: models.Customer = Depends(get_current_admin), db: Session = Depends(get_db)):
    customers = db.query(models.Customer).filter(models.Customer.role == "customer").all()
    return [
        {
            "customer_id": customer.customer_id,
            "full_name": customer.full_name,
            "mobile_number": customer.mobile_number,
            "email": customer.email,
            "village": customer.village,
        }
        for customer in customers
    ]


@app.get("/admin/delivery-men")
def admin_list_delivery(current_admin: models.Customer = Depends(get_current_admin), db: Session = Depends(get_db)):
    delivery_men = db.query(models.Customer).filter(models.Customer.role == "delivery").all()
    return [
        {
            "customer_id": delivery.customer_id,
            "full_name": delivery.full_name,
            "mobile_number": delivery.mobile_number,
            "email": delivery.email,
            "village": delivery.village,
        }
        for delivery in delivery_men
    ]


@app.post("/admin/delivery-men")
def admin_create_delivery_man(payload: CustomerCreate, current_admin: models.Customer = Depends(get_current_admin), db: Session = Depends(get_db)):
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password and confirm password do not match")

    existing_mobile = db.query(models.Customer).filter(models.Customer.mobile_number == payload.mobile_number).first()
    if existing_mobile:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Mobile number already registered")

    existing_email = db.query(models.Customer).filter(models.Customer.email == payload.email).first()
    if existing_email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    delivery_count = db.query(models.Customer).filter(models.Customer.role == "delivery").count()
    next_id = delivery_count + 1
    customer_id = f"DEL{next_id:03d}"

    delivery_man = models.Customer(
        customer_id=customer_id,
        full_name=payload.full_name,
        mobile_number=payload.mobile_number,
        email=payload.email,
        village=payload.village,
        password=hash_password(payload.password),
        role="delivery",
    )
    db.add(delivery_man)
    db.commit()
    db.refresh(delivery_man)

    return {
        "customer_id": delivery_man.customer_id,
        "full_name": delivery_man.full_name,
        "mobile_number": delivery_man.mobile_number,
        "email": delivery_man.email,
        "village": delivery_man.village,
    }


@app.get("/delivery/dashboard")
def delivery_dashboard(current_delivery: models.Customer = Depends(get_current_delivery)):
    return {"message": f"Welcome delivery partner {current_delivery.full_name}", "delivery_id": current_delivery.customer_id}

from sqlalchemy import Boolean, Column, Integer, String, DateTime
from sqlalchemy.sql import func
from .database import Base


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(16), unique=True, index=True, nullable=False)
    full_name = Column(String(128), nullable=False)
    mobile_number = Column(String(32), unique=True, index=True, nullable=False)
    email = Column(String(128), unique=True, index=True, nullable=False)
    village = Column(String(128), nullable=False)
    password = Column(String(256), nullable=False)
    role = Column(String(32), default="customer", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class OTPRequest(Base):
    __tablename__ = "otp_requests"

    id = Column(Integer, primary_key=True, index=True)
    mobile_number = Column(String(32), index=True, nullable=False)
    code = Column(String(8), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

from sqlalchemy import Boolean, Column, Integer, String, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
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


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    category_name = Column(String(128), unique=True, nullable=False)
    category_image = Column(String(512), nullable=False)
    status = Column(String(32), default="active", nullable=False)
    products = relationship("Product", back_populates="category", cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False, index=True)
    product_name = Column(String(256), nullable=False)
    description = Column(String(1024), nullable=False)
    product_image = Column(String(512), nullable=False)
    images = Column(Text, nullable=False, default="[]")
    price = Column(Float, nullable=False)
    stock = Column(Integer, default=0, nullable=False)
    unit = Column(String(64), nullable=False)
    freshness_info = Column(String(512), nullable=True)
    delivery_availability = Column(String(256), nullable=True)
    is_featured = Column(Boolean, default=False, nullable=False)
    status = Column(String(32), default="active", nullable=False)
    category = relationship("Category", back_populates="products")


class CartItem(Base):
    __tablename__ = "cart"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(128), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    product = relationship("Product")


class Order(Base):
    __tablename__ = "orders"

    id = Column("order_id", Integer, primary_key=True, index=True)
    customer_id = Column(String(128), nullable=False, index=True)
    customer_name = Column(String(128), nullable=False)
    mobile_number = Column(String(32), nullable=False)
    address = Column(String(512), nullable=False)
    notes = Column(String(1024), nullable=True)
    total_amount = Column(Float, nullable=False, default=0.0)
    delivery_charge = Column(Float, nullable=False, default=30.0)
    payment_method = Column(String(64), nullable=False, default="Cash on Delivery")
    status = Column("order_status", String(32), nullable=False, default="pending")
    payment_status = Column(String(32), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    status_history = relationship("OrderStatusHistory", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.order_id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    product_name = Column(String(256), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    subtotal = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    order = relationship("Order", back_populates="items")
    product = relationship("Product")


class OrderStatusHistory(Base):
    __tablename__ = "order_status_history"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.order_id"), nullable=False, index=True)
    status = Column(String(32), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    order = relationship("Order", back_populates="status_history")

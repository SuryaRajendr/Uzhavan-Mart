from datetime import datetime
from pydantic import BaseModel, EmailStr, constr
from typing import Optional


class CustomerCreate(BaseModel):
    full_name: constr(strip_whitespace=True, min_length=2)
    mobile_number: constr(strip_whitespace=True, min_length=10, max_length=15)
    email: EmailStr
    village: constr(strip_whitespace=True, min_length=2)
    password: constr(min_length=8)
    confirm_password: str


class CustomerLogin(BaseModel):
    mobile_number: constr(strip_whitespace=True, min_length=10, max_length=15)
    password: str


class OTPRequestPayload(BaseModel):
    mobile_number: constr(strip_whitespace=True, min_length=10, max_length=15)


class OTPVerifyPayload(BaseModel):
    mobile_number: constr(strip_whitespace=True, min_length=10, max_length=15)
    otp_code: constr(strip_whitespace=True, min_length=4, max_length=6)


class CustomerProfile(BaseModel):
    customer_id: str
    full_name: str
    mobile_number: str
    email: EmailStr
    village: str
    role: str

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class CategoryOut(BaseModel):
    id: int
    category_name: str
    category_image: str
    status: str
    product_count: int

    model_config = {"from_attributes": True}


class ProductOut(BaseModel):
    id: int
    category_id: int
    product_name: str
    description: str
    product_image: str
    images: list[str]
    price: float
    stock: int
    unit: str
    freshness_info: Optional[str] = None
    delivery_availability: Optional[str] = None
    is_featured: bool
    status: str

    model_config = {"from_attributes": True}


class ProductDetailOut(ProductOut):
    category_name: str


class CartItemCreate(BaseModel):
    customer_id: str
    product_id: int
    quantity: int = 1


class CartItemUpdate(BaseModel):
    quantity: int


class CartItemOut(BaseModel):
    id: int
    customer_id: str
    product_id: int
    quantity: int
    product: ProductOut

    model_config = {"from_attributes": True}


class CheckoutPayload(BaseModel):
    customer_id: str
    customer_name: str
    mobile_number: str
    address: str
    notes: Optional[str] = None
    payment_method: str = "Cash on Delivery"


class CheckoutResponse(BaseModel):
    order_id: int
    total_amount: float
    status: str


class PaymentResponse(BaseModel):
    order_id: int
    status: str
    payment_status: str
    message: str


class OrderItemOut(BaseModel):
    id: int
    product_id: int
    product_name: str
    product_image: Optional[str] = None
    quantity: int
    unit_price: float
    subtotal: float


class OrderStatusHistoryOut(BaseModel):
    status: str
    updated_at: datetime


class OrderSummaryOut(BaseModel):
    order_id: int
    order_date: datetime
    total_amount: float
    delivery_charge: float
    grand_total: float
    payment_method: str
    order_status: str
    items: list[OrderItemOut]


class OrderDetailOut(OrderSummaryOut):
    customer_name: str
    mobile_number: str
    delivery_address: str
    notes: Optional[str] = None
    status_history: list[OrderStatusHistoryOut]

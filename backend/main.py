from datetime import datetime, timedelta

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_
import json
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
    CategoryOut,
    ProductOut,
    ProductDetailOut,
    CartItemCreate,
    CartItemUpdate,
    CartItemOut,
    CheckoutPayload,
    CheckoutResponse,
    PaymentResponse,
    OrderSummaryOut,
    OrderDetailOut,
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


def parse_product_images(product) -> list[str]:
    raw_images = getattr(product, "images", None)
    if raw_images:
        try:
            parsed_images = json.loads(raw_images)
            if isinstance(parsed_images, list):
                return parsed_images
        except Exception:
            pass
        return [image.strip() for image in raw_images.split(",") if image.strip()]
    return [product.product_image]


def to_product_out(product) -> ProductOut:
    return ProductOut(
        id=product.id,
        category_id=product.category_id,
        product_name=product.product_name,
        description=product.description,
        product_image=product.product_image,
        images=parse_product_images(product),
        price=product.price,
        stock=product.stock,
        unit=product.unit,
        freshness_info=getattr(product, "freshness_info", None),
        delivery_availability=getattr(product, "delivery_availability", None),
        is_featured=product.is_featured,
        status=product.status,
    )


def to_order_item_out(item):
    return {
        "id": item.id,
        "product_id": item.product_id,
        "product_name": item.product_name,
        "product_image": item.product.product_image if item.product else None,
        "quantity": item.quantity,
        "unit_price": item.unit_price,
        "subtotal": item.subtotal,
    }


def to_order_summary(order):
    return {
        "order_id": order.id,
        "order_date": order.created_at,
        "total_amount": order.total_amount,
        "delivery_charge": order.delivery_charge,
        "grand_total": round(order.total_amount + order.delivery_charge, 2),
        "payment_method": order.payment_method,
        "order_status": order.status,
        "items": [to_order_item_out(item) for item in order.items],
    }


def get_customer_order_or_404(order_id: int, customer: models.Customer, db: Session):
    order = db.query(models.Order).filter(models.Order.id == order_id, models.Order.customer_id == customer.mobile_number).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order


def seed_catalog_data():
    with SessionLocal() as db:
        if db.query(models.Category).count():
            return

        categories = [
            ("Milk & Dairy", "https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=900&q=80"),
            ("Goat Farm", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80"),
            ("Chicken Farm", "https://images.unsplash.com/photo-1518492104633-130d0cc84637?auto=format&fit=crop&w=900&q=80"),
            ("Eggs", "https://images.unsplash.com/photo-1518569656558-1f25e2d36d0d?auto=format&fit=crop&w=900&q=80"),
            ("Fresh Water Fish", "https://images.unsplash.com/photo-1574781330855-d0d0b9f7f5b2?auto=format&fit=crop&w=900&q=80"),
            ("Sea Fish", "https://images.unsplash.com/photo-1559737328-2b5d3f7d1baf?auto=format&fit=crop&w=900&q=80"),
            ("Fresh Water Prawn", "https://images.unsplash.com/photo-1547592166-23c6f5d0b4d5?auto=format&fit=crop&w=900&q=80"),
            ("Sea Prawn", "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80"),
            ("Crab", "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=80"),
            ("Meat", "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=900&q=80"),
        ]

        for category_name, category_image in categories:
            db.add(models.Category(category_name=category_name, category_image=category_image, status="active"))

        db.commit()

        created_categories = db.query(models.Category).all()
        category_lookup = {category.category_name: category for category in created_categories}

        products = [
            ("Fresh Cow Milk", "Creamy and rich milk from local villages.", "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=900&q=80"], 90.0, 120, "Litre", "Collected within 24 hours of milking.", "Same-day delivery in nearby villages.", True, category_lookup["Milk & Dairy"]),
            ("Farm Yogurt", "Naturally fermented yogurt with a mild tang.", "https://images.unsplash.com/photo-1571212515414-2f4dc8a0c9a0?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1571212515414-2f4dc8a0c9a0?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=80"], 70.0, 80, "Piece", "Prepared fresh every morning.", "Available for scheduled delivery.", True, category_lookup["Milk & Dairy"]),
            ("Goat Milk", "Fresh goat milk packed with nutrients.", "https://images.unsplash.com/photo-1559598467-f8b76c8155d9?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1559598467-f8b76c8155d9?auto=format&fit=crop&w=900&q=80"], 110.0, 60, "Litre", "Farmed from healthy goats with clean grazing.", "Next-day delivery available.", False, category_lookup["Goat Farm"]),
            ("Goat Cheese", "Soft cheese sourced from free-range goats.", "https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=900&q=80"], 140.0, 40, "Piece", "Handcrafted in small batches.", "Express delivery available.", True, category_lookup["Goat Farm"]),
            ("Country Chicken", "Tender chicken from village farms.", "https://images.unsplash.com/photo-1606728032168-4f3f3f2b3990?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1606728032168-4f3f3f2b3990?auto=format&fit=crop&w=900&q=80"], 220.0, 75, "Kg", "Freshly dressed and chilled.", "Available for morning deliveries.", True, category_lookup["Chicken Farm"]),
            ("Free Range Eggs", "Farm-fresh eggs delivered daily.", "https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=900&q=80"], 15.0, 200, "Piece", "Collected within the same day.", "Daily delivery in town limits.", True, category_lookup["Eggs"]),
            ("Tilapia", "Freshwater fish with a mild and delicate flavor.", "https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=900&q=80"], 180.0, 45, "Kg", "Packed with ice for freshness.", "Delivered within 2 hours of pickup.", False, category_lookup["Fresh Water Fish"]),
            ("Sea Bass", "Premium sea fish with firm and tender meat.", "https://images.unsplash.com/photo-1547592166-23c6f5d0b4d5?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1547592166-23c6f5d0b4d5?auto=format&fit=crop&w=900&q=80"], 260.0, 30, "Kg", "Handpicked for premium quality.", "Available for express delivery.", True, category_lookup["Sea Fish"]),
            ("Freshwater Prawn", "Sweet and juicy prawns from local ponds.", "https://images.unsplash.com/photo-1564859227552-6d0e5b9c0ed4?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1564859227552-6d0e5b9c0ed4?auto=format&fit=crop&w=900&q=80"], 240.0, 35, "Kg", "Freshly sourced and chilled.", "Same-day delivery available.", False, category_lookup["Fresh Water Prawn"]),
            ("Sea Prawn", "Large sea prawns ideal for special meals.", "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80"], 320.0, 25, "Kg", "Ideal for festive cooking.", "Available on larger orders.", True, category_lookup["Sea Prawn"]),
            ("Mud Crab", "Fresh crab prepared for steaming and curries.", "https://images.unsplash.com/photo-1526318896980-cf78c088247c?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1526318896980-cf78c088247c?auto=format&fit=crop&w=900&q=80"], 360.0, 18, "Kg", "Selected for size and freshness.", "Pre-book for home delivery.", False, category_lookup["Crab"]),
            ("Village Beef", "Lean meat from certified local farms.", "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80", ["https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80"], 280.0, 50, "Kg", "Cut and packed fresh each day.", "Delivery available during evenings.", True, category_lookup["Meat"]),
        ]

        for product_name, description, product_image, images, price, stock, unit, freshness_info, delivery_availability, is_featured, category in products:
            db.add(
                models.Product(
                    category_id=category.id,
                    product_name=product_name,
                    description=description,
                    product_image=product_image,
                    images=",".join(images),
                    price=price,
                    stock=stock,
                    unit=unit,
                    freshness_info=freshness_info,
                    delivery_availability=delivery_availability,
                    is_featured=is_featured,
                    status="active",
                )
            )

        db.commit()


create_default_admin()
seed_catalog_data()


@app.get("/catalog/categories", response_model=list[CategoryOut])
def get_categories(db: Session = Depends(get_db)):
    categories = db.query(models.Category).filter(models.Category.status == "active").all()
    result = []
    for category in categories:
        product_count = db.query(models.Product).filter(models.Product.category_id == category.id, models.Product.status == "active").count()
        result.append(
            CategoryOut(
                id=category.id,
                category_name=category.category_name,
                category_image=category.category_image,
                status=category.status,
                product_count=product_count,
            )
        )
    return result


@app.get("/catalog/categories/{category_id}/products", response_model=list[ProductOut])
def get_products_by_category(category_id: int, db: Session = Depends(get_db)):
    category = db.query(models.Category).filter(models.Category.id == category_id, models.Category.status == "active").first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    products = (
        db.query(models.Product)
        .filter(models.Product.category_id == category_id, models.Product.status == "active")
        .order_by(models.Product.is_featured.desc(), models.Product.stock.desc())
        .all()
    )
    return [to_product_out(product) for product in products]


@app.get("/products/{product_id}", response_model=ProductDetailOut)
def get_product_details(product_id: int, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id, models.Product.status == "active").first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    category = db.query(models.Category).filter(models.Category.id == product.category_id).first()
    return ProductDetailOut(
        id=product.id,
        category_id=product.category_id,
        product_name=product.product_name,
        description=product.description,
        product_image=product.product_image,
        images=parse_product_images(product),
        price=product.price,
        stock=product.stock,
        unit=product.unit,
        freshness_info=product.freshness_info,
        delivery_availability=product.delivery_availability,
        is_featured=product.is_featured,
        status=product.status,
        category_name=category.category_name if category else "",
    )


@app.get("/products/{product_id}/related-products", response_model=list[ProductOut])
def get_related_products(product_id: int, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id, models.Product.status == "active").first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    related = (
        db.query(models.Product)
        .filter(models.Product.category_id == product.category_id, models.Product.id != product_id, models.Product.status == "active")
        .order_by(models.Product.is_featured.desc(), models.Product.stock.desc())
        .limit(4)
        .all()
    )
    return [to_product_out(item) for item in related]


@app.post("/cart", response_model=CartItemOut)
def add_to_cart(payload: CartItemCreate, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == payload.product_id, models.Product.status == "active").first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    if payload.quantity < 1:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quantity must be at least 1")

    existing = db.query(models.CartItem).filter(models.CartItem.customer_id == payload.customer_id, models.CartItem.product_id == payload.product_id).first()
    if existing:
        existing.quantity += payload.quantity
        db.commit()
        db.refresh(existing)
        return CartItemOut(id=existing.id, customer_id=existing.customer_id, product_id=existing.product_id, quantity=existing.quantity, product=to_product_out(product))

    cart_item = models.CartItem(customer_id=payload.customer_id, product_id=payload.product_id, quantity=payload.quantity)
    db.add(cart_item)
    db.commit()
    db.refresh(cart_item)
    return CartItemOut(id=cart_item.id, customer_id=cart_item.customer_id, product_id=cart_item.product_id, quantity=cart_item.quantity, product=to_product_out(product))


@app.get("/cart/{customer_id}", response_model=list[CartItemOut])
def get_cart_items(customer_id: str, db: Session = Depends(get_db)):
    cart_items = db.query(models.CartItem).filter(models.CartItem.customer_id == customer_id).all()
    response = []
    for item in cart_items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if product:
            response.append(CartItemOut(id=item.id, customer_id=item.customer_id, product_id=item.product_id, quantity=item.quantity, product=to_product_out(product)))
    return response


@app.put("/cart/{cart_id}", response_model=CartItemOut)
def update_cart_item(cart_id: int, payload: CartItemUpdate, db: Session = Depends(get_db)):
    item = db.query(models.CartItem).filter(models.CartItem.id == cart_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")
    if payload.quantity < 1:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quantity must be at least 1")

    item.quantity = payload.quantity
    db.commit()
    db.refresh(item)

    product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
    return CartItemOut(id=item.id, customer_id=item.customer_id, product_id=item.product_id, quantity=item.quantity, product=to_product_out(product))


@app.delete("/cart/{cart_id}")
def remove_cart_item(cart_id: int, db: Session = Depends(get_db)):
    item = db.query(models.CartItem).filter(models.CartItem.id == cart_id).first()
    if not item:
        return {"message": "Cart item removed"}

    db.delete(item)
    db.commit()
    return {"message": "Cart item removed"}


@app.post("/orders/checkout", response_model=CheckoutResponse)
def checkout(payload: CheckoutPayload, db: Session = Depends(get_db)):
    cart_items = db.query(models.CartItem).filter(models.CartItem.customer_id == payload.customer_id).all()
    if not cart_items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")

    total_amount = 0.0
    order_items = []
    for cart_item in cart_items:
        product = db.query(models.Product).filter(models.Product.id == cart_item.product_id, models.Product.status == "active").first()
        if not product:
            continue
        subtotal = product.price * cart_item.quantity
        total_amount += subtotal
        order_items.append(
            models.OrderItem(
                product_id=product.id,
                product_name=product.product_name,
                quantity=cart_item.quantity,
                unit_price=product.price,
                subtotal=subtotal,
            )
        )

    if not order_items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No valid products found in cart")

    order = models.Order(
        customer_id=payload.customer_id,
        customer_name=payload.customer_name,
        mobile_number=payload.mobile_number,
        address=payload.address,
        notes=payload.notes,
        total_amount=round(total_amount, 2),
        delivery_charge=30.0,
        payment_method=payload.payment_method,
        status="pending",
    )
    order.items = order_items
    db.add(order)
    db.flush()
    db.add(models.OrderStatusHistory(order_id=order.id, status="pending"))

    db.query(models.CartItem).filter(models.CartItem.customer_id == payload.customer_id).delete()
    db.commit()
    db.refresh(order)

    return CheckoutResponse(order_id=order.id, total_amount=order.total_amount, status=order.status)


@app.post("/orders/{order_id}/pay", response_model=PaymentResponse)
def pay_for_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    order.payment_status = "paid"
    order.status = "confirmed"
    db.add(models.OrderStatusHistory(order_id=order.id, status="confirmed"))
    db.commit()
    db.refresh(order)

    return PaymentResponse(
        order_id=order.id,
        status="paid",
        payment_status=order.payment_status,
        message="Dummy payment completed successfully.",
    )


@app.get("/orders/{order_id}/invoice")
def download_invoice(order_id: int, db: Session = Depends(get_db)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    item_rows = "".join(
        f"<tr><td style='padding:10px 8px; border-bottom:1px solid #e2e8f0;'>{item.product_name}</td><td style='padding:10px 8px; border-bottom:1px solid #e2e8f0;'>{item.quantity}</td><td style='padding:10px 8px; border-bottom:1px solid #e2e8f0;'>₹{item.unit_price:.2f}</td><td style='padding:10px 8px; border-bottom:1px solid #e2e8f0;'>₹{item.subtotal:.2f}</td></tr>"
        for item in order.items
    )

    invoice_html = f"""
    <!DOCTYPE html>
    <html lang=\"en\">
    <head>
      <meta charset=\"utf-8\" />
      <title>Invoice #{order.id}</title>
      <style>
        body {{ font-family: Arial, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 24px; }}
        .card {{ max-width: 780px; margin: 0 auto; background: #ffffff; border-radius: 18px; box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08); overflow: hidden; }}
        .header {{ background: linear-gradient(135deg, #16a34a, #15803d); color: white; padding: 28px 32px; }}
        .body {{ padding: 32px; }}
        .muted {{ color: #64748b; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 18px; }}
        th {{ text-align: left; padding: 10px 8px; background: #f1f5f9; color: #334155; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; }}
        td {{ padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }}
        .summary {{ margin-top: 24px; display: flex; justify-content: flex-end; }}
        .summary-box {{ width: 280px; background: #f8fafc; border-radius: 12px; padding: 16px; }}
        .pill {{ display: inline-block; padding: 6px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 12px; font-weight: 700; }}
      </style>
    </head>
    <body>
      <div class=\"card\">
        <div class=\"header\">
          <div style=\"display:flex; justify-content:space-between; align-items:flex-start; gap:16px;\">
            <div>
              <div style=\"font-size: 11px; letter-spacing: 0.35em; text-transform: uppercase; opacity: 0.9;\">Village Fresh Farm</div>
              <h1 style=\"margin: 8px 0 4px; font-size: 28px;\">Invoice</h1>
              <div style=\"font-size: 14px; opacity: 0.9;\">Delivery receipt for your fresh farm order</div>
            </div>
            <div style=\"text-align: right;\">
              <div class=\"pill\">#{order.id}</div>
              <div style=\"margin-top: 8px; font-size: 14px;\">{datetime.utcnow().strftime('%d %b %Y')}</div>
            </div>
          </div>
        </div>
        <div class=\"body\">
          <div style=\"display:flex; justify-content:space-between; gap:20px; flex-wrap:wrap;\">
            <div>
              <div style=\"font-size: 12px; text-transform: uppercase; letter-spacing: 0.2em; color: #94a3b8;\">Bill to</div>
              <div style=\"font-weight: 700; margin-top: 6px;\">{order.customer_name}</div>
              <div class=\"muted\">{order.mobile_number}</div>
              <div class=\"muted\">{order.address}</div>
            </div>
            <div>
              <div style=\"font-size: 12px; text-transform: uppercase; letter-spacing: 0.2em; color: #94a3b8;\">Order status</div>
              <div style=\"margin-top: 6px; font-weight: 700;\">{order.status.title()}</div>
              <div class=\"muted\">Payment: {order.payment_status.title()}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit price</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {item_rows}
            </tbody>
          </table>

          <div class=\"summary\">
            <div class=\"summary-box\">
              <div style=\"display:flex; justify-content:space-between; margin-bottom:8px;\"><span class=\"muted\">Subtotal</span><strong>₹{order.total_amount:.2f}</strong></div>
              <div style=\"display:flex; justify-content:space-between; margin-bottom:8px;\"><span class=\"muted\">Delivery</span><strong>₹30.00</strong></div>
              <div style=\"display:flex; justify-content:space-between; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 16px;\"><span>Total</span><strong>₹{order.total_amount + 30:.2f}</strong></div>
            </div>
          </div>

          <div style=\"margin-top: 24px; padding: 14px 16px; background: #f8fafc; border-radius: 12px; color: #475569; font-size: 14px;\">
            Thank you for choosing Village Fresh Farm. This is a dummy payment simulation for the demo checkout experience.
          </div>
        </div>
      </div>
    </body>
    </html>
    """

    return HTMLResponse(content=invoice_html, media_type="text/html; charset=utf-8")


@app.get("/customer/orders", response_model=list[OrderSummaryOut])
def get_customer_orders(current_customer: models.Customer = Depends(get_current_customer), db: Session = Depends(get_db)):
    orders = db.query(models.Order).filter(models.Order.customer_id == current_customer.mobile_number).order_by(models.Order.created_at.desc()).all()
    return [to_order_summary(order) for order in orders]


@app.get("/customer/orders/{order_id}", response_model=OrderDetailOut)
def get_order_details(order_id: int, current_customer: models.Customer = Depends(get_current_customer), db: Session = Depends(get_db)):
    order = get_customer_order_or_404(order_id, current_customer, db)
    result = to_order_summary(order)
    result.update({
        "customer_name": order.customer_name,
        "mobile_number": order.mobile_number,
        "delivery_address": order.address,
        "notes": order.notes,
        "status_history": [{"status": entry.status, "updated_at": entry.updated_at} for entry in sorted(order.status_history, key=lambda entry: entry.updated_at)],
    })
    return result


@app.get("/customer/orders/{order_id}/tracking")
def track_order(order_id: int, current_customer: models.Customer = Depends(get_current_customer), db: Session = Depends(get_db)):
    order = get_customer_order_or_404(order_id, current_customer, db)
    return {"order_id": order.id, "current_status": order.status, "history": [{"status": entry.status, "updated_at": entry.updated_at} for entry in sorted(order.status_history, key=lambda entry: entry.updated_at)]}


@app.post("/customer/orders/{order_id}/cancel")
def cancel_order(order_id: int, current_customer: models.Customer = Depends(get_current_customer), db: Session = Depends(get_db)):
    order = get_customer_order_or_404(order_id, current_customer, db)
    if order.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only pending orders can be cancelled")
    order.status = "cancelled"
    db.add(models.OrderStatusHistory(order_id=order.id, status="cancelled"))
    db.commit()
    return {"message": "Order cancelled successfully", "order_id": order.id, "order_status": order.status}


@app.post("/customer/orders/{order_id}/reorder", response_model=list[CartItemOut])
def reorder_previous_order(order_id: int, current_customer: models.Customer = Depends(get_current_customer), db: Session = Depends(get_db)):
    order = get_customer_order_or_404(order_id, current_customer, db)
    if order.status != "delivered":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only delivered orders can be reordered")
    cart_items = []
    for order_item in order.items:
        product = db.query(models.Product).filter(models.Product.id == order_item.product_id, models.Product.status == "active").first()
        if not product:
            continue
        cart_item = db.query(models.CartItem).filter(models.CartItem.customer_id == current_customer.mobile_number, models.CartItem.product_id == product.id).first()
        if cart_item:
            cart_item.quantity += order_item.quantity
        else:
            cart_item = models.CartItem(customer_id=current_customer.mobile_number, product_id=product.id, quantity=order_item.quantity)
            db.add(cart_item)
        cart_items.append(cart_item)
    if not cart_items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No available products to reorder")
    db.commit()
    for item in cart_items:
        db.refresh(item)
    return cart_items


@app.get("/catalog/featured-products", response_model=list[ProductOut])
def get_featured_products(db: Session = Depends(get_db)):
    products = (
        db.query(models.Product)
        .filter(models.Product.is_featured == True, models.Product.status == "active")
        .order_by(models.Product.stock.desc())
        .all()
    )
    return [to_product_out(product) for product in products]


@app.get("/catalog/popular-products", response_model=list[ProductOut])
def get_popular_products(db: Session = Depends(get_db)):
    products = (
        db.query(models.Product)
        .filter(models.Product.status == "active")
        .order_by(models.Product.stock.desc(), models.Product.price.asc())
        .limit(6)
        .all()
    )
    return [to_product_out(product) for product in products]


@app.get("/catalog/search")
def search_catalog(query: str, db: Session = Depends(get_db)):
    search_term = query.strip().lower()
    if not search_term:
        return {"categories": [], "products": []}

    categories = (
        db.query(models.Category)
        .filter(models.Category.status == "active")
        .filter(func.lower(models.Category.category_name).contains(search_term))
        .all()
    )
    products = (
        db.query(models.Product)
        .join(models.Category)
        .filter(models.Product.status == "active")
        .filter(
            or_(
                func.lower(models.Product.product_name).contains(search_term),
                func.lower(models.Category.category_name).contains(search_term),
            )
        )
        .all()
    )

    return {
        "categories": [
            {
                "id": category.id,
                "category_name": category.category_name,
                "category_image": category.category_image,
                "product_count": db.query(models.Product).filter(models.Product.category_id == category.id, models.Product.status == "active").count(),
            }
            for category in categories
        ],
        "products": [
            {
                "id": product.id,
                "category_id": product.category_id,
                "product_name": product.product_name,
                "description": product.description,
                "product_image": product.product_image,
                "price": product.price,
                "stock": product.stock,
                "unit": product.unit,
                "is_featured": product.is_featured,
                "status": product.status,
            }
            for product in products
        ],
    }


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

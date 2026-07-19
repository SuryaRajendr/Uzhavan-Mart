import os

os.environ.setdefault("DATABASE_URL", "sqlite:///./test_product_cart.db")

from fastapi.testclient import TestClient

from backend.main import app


client = TestClient(app)


def test_product_details_and_cart_endpoints():
    product_response = client.get("/products/1")
    assert product_response.status_code == 200
    product = product_response.json()
    assert product["product_name"]
    assert product["images"]

    related_response = client.get("/products/1/related-products")
    assert related_response.status_code == 200
    related = related_response.json()
    assert isinstance(related, list)

    add_to_cart_response = client.post(
        "/cart",
        json={"customer_id": "guest-1", "product_id": 1, "quantity": 2},
    )
    assert add_to_cart_response.status_code == 200
    cart_item = add_to_cart_response.json()
    assert cart_item["quantity"] == 2

    cart_items_response = client.get("/cart/guest-1")
    assert cart_items_response.status_code == 200
    cart_items = cart_items_response.json()
    assert len(cart_items) >= 1

    cart_id = cart_items[0]["id"]
    update_response = client.put(f"/cart/{cart_id}", json={"quantity": 3})
    assert update_response.status_code == 200

    checkout_response = client.post(
        "/orders/checkout",
        json={
            "customer_id": "guest-1",
            "customer_name": "Guest User",
            "mobile_number": "9999999999",
            "address": "123 Village Street",
            "notes": "Please deliver in the morning.",
        },
    )
    assert checkout_response.status_code == 200
    checkout_payload = checkout_response.json()
    assert checkout_payload["order_id"]
    assert checkout_payload["total_amount"] >= 1

    payment_response = client.post(f"/orders/{checkout_payload['order_id']}/pay")
    assert payment_response.status_code == 200
    payment_payload = payment_response.json()
    assert payment_payload["status"] == "paid"

    invoice_response = client.get(f"/orders/{checkout_payload['order_id']}/invoice")
    assert invoice_response.status_code == 200
    assert "Invoice" in invoice_response.text

    remaining_cart = client.get("/cart/guest-1")
    assert remaining_cart.status_code == 200
    assert remaining_cart.json() == []

    remove_response = client.delete(f"/cart/{cart_id}")
    assert remove_response.status_code == 200

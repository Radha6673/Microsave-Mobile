import {
  buildRazorpayCheckoutHtml,
  isExternalPaymentScheme,
} from "@/lib/razorpay";

describe("Razorpay Checkout helpers", () => {
  test("detects external UPI and intent payment schemes", () => {
    expect(isExternalPaymentScheme("upi://pay?pa=test@okaxis")).toBe(true);
    expect(isExternalPaymentScheme("tez://upi/pay?pa=test@okaxis")).toBe(true);
    expect(isExternalPaymentScheme("phonepe://pay?pa=test@okaxis")).toBe(true);
    expect(isExternalPaymentScheme("paytmmp://pay?pa=test@okaxis")).toBe(true);
    expect(isExternalPaymentScheme("intent://pay#Intent")).toBe(true);
    expect(isExternalPaymentScheme("https://checkout.razorpay.com")).toBe(false);
  });

  test("builds Razorpay Checkout HTML with paise amount and safe JSON escaping", () => {
    const html = buildRazorpayCheckoutHtml({
      keyId: "rzp_test_123",
      orderId: "order_abc",
      amount: 50,
      description: "</script><script>alert(1)</script>",
      prefill: { name: "Demo Saver", contact: "+919999999999" },
    });

    expect(html).toContain("https://checkout.razorpay.com/v1/checkout.js");
    expect(html).toContain('"amount":5000');
    expect(html).toContain('"order_id":"order_abc"');
    expect(html).toContain('"color":"#0B3C5D"');
    expect(html).not.toContain("</script><script>alert(1)");
    expect(html).toContain("\\u003c/script>");
  });
});

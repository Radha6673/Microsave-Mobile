import { UPI_APP_OPTIONS, buildUpiUrl } from "@/lib/upi";

describe("UPI deep-link URL builder", () => {
  test("builds standard NPCI upi://pay intent by default", () => {
    const url = buildUpiUrl({
      vpa: "microsave@okaxis",
      amount: 50,
      orderId: "ORD-123",
      note: "Daily Save",
    });

    expect(url.startsWith("upi://pay?")).toBe(true);
    expect(url).toContain("pa=microsave%40okaxis");
    expect(url).toContain("am=50.00");
    expect(url).toContain("cu=INR");
    expect(url).toContain("tr=ORD-123");
  });

  test("targets app-specific prefixes for GPay, PhonePe, Paytm, and BHIM", () => {
    const expectations: Record<string, string> = {
      gpay: "tez://upi/pay?",
      phonepe: "phonepe://pay?",
      paytm: "paytmmp://pay?",
      bhim: "bhim://upi/pay?",
    };

    for (const opt of UPI_APP_OPTIONS) {
      if (opt.id === "any") continue;
      const url = buildUpiUrl({
        vpa: "saver@upi",
        amount: 10,
        appId: opt.id,
      });
      expect(url.startsWith(expectations[opt.id])).toBe(true);
    }
  });
});

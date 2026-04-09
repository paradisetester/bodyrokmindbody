import { useState, useEffect } from "react";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import axios from "axios";

// BodyRok Chicago — Two Weeks Unlimited Checkout
// Brand: Dark/black backgrounds, white uppercase typography, premium minimal aesthetic
// This is the frontend component. Backend API integration notes at bottom.

const BRAND = {
  black: "#0A0A0A",
  darkGray: "#1A1A1A",
  medGray: "#2A2A2A",
  lightGray: "#E8E8E8", // grey
  white: "#FFFFFF",
  offWhite: "#F5F5F5",
  accent: "#B600BC", // pink
  error: "#E54D4D",
  success: "#4CAF50",
};

// Real Stripe card element wrapper
const StripeCardElement = ({ onFocus, onBlur }) => {
  const cardElementOptions = {
    style: {
      base: {
        color: BRAND.white,
        fontFamily: "'DM Sans', sans-serif",
        fontSize: "15px",
        letterSpacing: "0.5px",
        "::placeholder": {
          color: "rgba(255,255,255,0.25)",
        },
      },
      invalid: {
        color: BRAND.error,
      },
    },
    hidePostalCode: false, // Essential for AVS check and card security verification
  };

  return (
    <div
      style={{
        background: BRAND.medGray,
        border: `1px solid rgba(255,255,255,0.1)`,
        borderRadius: 4,
        padding: "14px 16px",
        transition: "border-color 0.3s ease",
      }}
    >
      <CardElement 
        options={cardElementOptions} 
        onFocus={onFocus} 
        onBlur={onBlur}
      />
      <p
        style={{
          margin: "12px 0 0 0",
          fontSize: 11,
          color: BRAND.lightGray,
          fontFamily: "'DM Sans', sans-serif",
          letterSpacing: "0.3px",
        }}
      >
        Card stored securely for future bookings. You will not be charged today.
      </p>
    </div>
  );
};

const InputField = ({ label, type = "text", placeholder, value, onChange, required = true }) => {
  const [focused, setFocused] = useState(false);
  const inputId = `input-${label.replace(/[^a-zA-Z]/g, "").toLowerCase()}`;
  
  return (
    <div style={{ marginBottom: 20 }}>
      <label
        htmlFor={inputId}
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 500,
          color: BRAND.lightGray,
          textTransform: "uppercase",
          letterSpacing: "1.5px",
          marginBottom: 8,
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        {label}
      </label>
      <input
        id={inputId}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: "100%",
          padding: "14px 16px",
          background: BRAND.medGray,
          border: `1px solid ${focused ? BRAND.accent : "rgba(255,255,255,0.1)"}`,
          borderRadius: 4,
          color: BRAND.white,
          fontSize: 15,
          fontFamily: "'DM Sans', sans-serif",
          outline: "none",
          transition: "border-color 0.3s ease",
          boxSizing: "border-box",
          letterSpacing: "0.3px",
        }}
      />
    </div>
  );
};

// Lock icon SVG
const LockIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={BRAND.lightGray} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

// Check icon SVG
const CheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={BRAND.success} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

// Animated loading dots
const LoadingDots = () => {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "" : d + "."));
    }, 400);
    return () => clearInterval(interval);
  }, []);
  return <span>{dots}</span>;
};

export default function BodyRokCheckout() {
  const stripe = useStripe();
  const elements = useElements();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Promo code state
  const [promoCode, setPromoCode] = useState("");
  const [isPromoValid, setIsPromoValid] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [checkingPromo, setCheckingPromo] = useState(false);

  const handlePromoSubmit = (e) => {
    e.preventDefault();
    if (!promoCode) return;
    setCheckingPromo(true);
    setPromoError("");
    
    setTimeout(() => {
      // Hardcoded test code, later integrate with backend if needed
      if (promoCode.toUpperCase().trim() === "BODYROK") {
        setIsPromoValid(true);
      } else {
        setPromoError("Invalid promo code. Try BODYROK.");
      }
      setCheckingPromo(false);
    }, 600);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!firstName || !lastName || !email || !agreedToTerms) return;
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(null);

    try {
      let stripeToken = 'tok_mock_123';

      if (import.meta.env.VITE_MOCK_MODE !== 'true') {
        if (!stripe || !elements) {
          setError("Stripe has not loaded yet. Please try again.");
          setSubmitting(false);
          return;
        }

        const cardElement = elements.getElement(CardElement);
        const { error: stripeError, token } = await stripe.createToken(cardElement, {
          name: `${firstName} ${lastName}`,
        });

        if (stripeError) {
          setError(stripeError.message);
          setSubmitting(false);
          return;
        }
        stripeToken = token.id;
      } else {
        console.log('FRONTEND MOCK MODE: Simulating success...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        setSubmitted(true);
        setSubmitting(false);
        return;
      }

      // Call our backend API
      const response = await axios.post("/api/checkout", {
        firstName,
        lastName,
        email,
        phone,
        stripeToken,
        promoCode: isPromoValid ? promoCode.toUpperCase().trim() : null,
      });

      if (response.data.success) {
        setSubmitted(true);
      } else {
        setError(response.data.error || "An unexpected error occurred.");
      }
    } catch (err) {
      console.error("Checkout error:", err);
      setError(
        err.response?.data?.error || "Transaction failed. Please try again or contact support."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Success state
  if (submitted) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: BRAND.black,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap"
          rel="stylesheet"
        />
        <div
          style={{
            textAlign: "center",
            maxWidth: 440,
            padding: "0 24px",
            animation: "fadeUp 0.6s ease both",
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "rgba(76, 175, 80, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 28px",
            }}
          >
            <CheckIcon />
          </div>
          <h1
            style={{
              color: BRAND.white,
              fontSize: 28,
              fontWeight: 600,
              letterSpacing: "-0.5px",
              margin: "0 0 12px",
            }}
          >
            You're in.
          </h1>
          <p
            style={{
              color: BRAND.lightGray,
              fontSize: 15,
              lineHeight: 1.6,
              margin: "0 0 32px",
            }}
          >
            Your Two Weeks Unlimited pass is active. Check your email for booking instructions and get ready to ROK.
          </p>
          <a
            href="https://clients.mindbodyonline.com/classic/mainclass?fl=true&tabID=7"
            style={{
              display: "inline-block",
              padding: "14px 36px",
              background: BRAND.white,
              color: BRAND.black,
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: "1.5px",
              textTransform: "uppercase",
              textDecoration: "none",
              borderRadius: 4,
            }}
          >
            Book Your First Class
          </a>
        </div>
        <style>{`
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: BRAND.black,
        fontFamily: "'DM Sans', sans-serif",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap"
        rel="stylesheet"
      />

      {/* Header */}
      <header
        style={{
          padding: "20px 24px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(-10px)",
          transition: "all 0.5s ease",
        }}
      >
        <div
          style={{
            fontSize: 22,
            fontWeight: 700,
            color: BRAND.white,
            letterSpacing: "6px",
            textTransform: "uppercase",
          }}
        >
          BODYROK
        </div>
      </header>

      {/* Main content */}
      <main
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "40px 24px 60px",
          maxWidth: 480,
          margin: "0 auto",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* Location badge */}
        <div
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(15px)",
            transition: "all 0.5s ease 0.1s",
          }}
        >
          <div
            style={{
              display: "inline-block",
              padding: "6px 16px",
              background: "rgba(182, 0, 188, 0.1)",
              border: `1px solid rgba(182, 0, 188, 0.3)`,
              borderRadius: 100,
              fontSize: 11,
              fontWeight: 600,
              color: BRAND.accent,
              letterSpacing: "2px",
              textTransform: "uppercase",
              marginBottom: 28,
            }}
          >
            Chicago
          </div>
        </div>

        {/* Offer card */}
        <div
          style={{
            width: "100%",
            marginBottom: 36,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(15px)",
            transition: "all 0.5s ease 0.2s",
          }}
        >
          <div
            style={{
              background: BRAND.darkGray,
              borderRadius: 8,
              padding: "32px 28px",
              border: "1px solid rgba(255,255,255,0.06)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Subtle diagonal accent line */}
            <div
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: 120,
                height: 3,
                background: `linear-gradient(90deg, transparent, ${BRAND.accent})`,
              }}
            />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <h1
                  style={{
                    fontSize: 24,
                    fontWeight: 600,
                    color: BRAND.white,
                    margin: "0 0 6px",
                    letterSpacing: "-0.3px",
                    lineHeight: 1.2,
                  }}
                >
                  Two Weeks Unlimited
                </h1>
                <p
                  style={{
                    fontSize: 14,
                    color: BRAND.lightGray,
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  Unlimited classes for 14 days at BODYROK Chicago
                </p>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0, marginLeft: 20 }}>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 700,
                    color: BRAND.white,
                    letterSpacing: "-1px",
                    lineHeight: 1,
                  }}
                >
                  {isPromoValid ? "$0" : "$79"}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: BRAND.lightGray,
                    textDecoration: isPromoValid ? "line-through" : "none",
                    marginTop: 4,
                  }}
                >
                  {isPromoValid ? "$79 value" : "per 14 days"}
                </div>
              </div>
            </div>

            {/* Promo Area */}
            {isPromoValid ? (
              <div
                style={{
                  marginTop: 20,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  background: "rgba(76, 175, 80, 0.08)",
                  borderRadius: 4,
                  border: "1px solid rgba(76, 175, 80, 0.15)",
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={BRAND.success} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: BRAND.success,
                    letterSpacing: "0.3px",
                  }}
                >
                  Promo applied — no charge today
                </span>
              </div>
            ) : (
              <div style={{ marginTop: 20 }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 500, color: BRAND.lightGray, textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: 8 }}>
                  Promo Code (Optional)
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    placeholder="ENTER CODE"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handlePromoSubmit(e);
                      }
                    }}
                    style={{
                      flex: 1,
                      background: BRAND.black,
                      border: `1px solid rgba(255,255,255,0.15)`,
                      color: BRAND.white,
                      padding: "10px 14px",
                      borderRadius: 4,
                      fontSize: 13,
                      fontFamily: "'DM Sans', sans-serif",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      outline: "none"
                    }}
                  />
                  <button
                    type="button"
                    onClick={handlePromoSubmit}
                    disabled={!promoCode || checkingPromo}
                    style={{
                      padding: "0 20px",
                      background: !promoCode ? BRAND.medGray : BRAND.white,
                      color: !promoCode ? BRAND.lightGray : BRAND.black,
                      border: "none",
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      cursor: !promoCode ? "not-allowed" : "pointer",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    {checkingPromo ? <LoadingDots /> : "Apply"}
                  </button>
                </div>
                {promoError && (
                  <div style={{ color: BRAND.error, fontSize: 12, marginTop: 8, letterSpacing: "0.5px" }}>
                    {promoError}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* FormWrapper */}
        <div style={{
          width: "100%",
          opacity: 1,
          pointerEvents: "auto",
          transition: "all 0.5s ease"
        }}>
          {/* Form */}
          <form
          onSubmit={handleSubmit}
          style={{
            width: "100%",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(15px)",
            transition: "all 0.5s ease 0.35s",
          }}
        >
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <InputField
                label="First name"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div style={{ flex: 1 }}>
              <InputField
                label="Last name"
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          <InputField
            label="Email"
            type="email"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <InputField
            label="Phone (optional)"
            type="tel"
            placeholder="(555) 555-5555"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required={false}
          />

          {/* Card section */}
          <div style={{ marginBottom: 24 }}>
            <label
              style={{
                display: "block",
                fontSize: 11,
                fontWeight: 500,
                color: BRAND.lightGray,
                textTransform: "uppercase",
                letterSpacing: "1.5px",
                marginBottom: 8,
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              Card on file
            </label>
            <StripeCardElement />
          </div>

          {/* Error Message */}
          {error && (
            <div
              style={{
                background: "rgba(229, 77, 77, 0.1)",
                border: `1px solid ${BRAND.error}`,
                borderRadius: 4,
                padding: "12px 16px",
                marginBottom: 24,
                color: BRAND.error,
                fontSize: 14,
                lineHeight: 1.4,
              }}
            >
              {error}
            </div>
          )}

          {/* Terms checkbox */}
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              cursor: "pointer",
              marginBottom: 28,
            }}
            onClick={() => setAgreedToTerms(!agreedToTerms)}
          >
            <div
              style={{
                width: 20,
                height: 20,
                minWidth: 20,
                borderRadius: 4,
                border: `1px solid ${agreedToTerms ? BRAND.accent : "rgba(255,255,255,0.15)"}`,
                background: agreedToTerms ? BRAND.accent : "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s ease",
                marginTop: 1,
              }}
            >
              {agreedToTerms && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={BRAND.black} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>
            <span
              style={{
                fontSize: 13,
                color: BRAND.lightGray,
                lineHeight: 1.5,
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              I agree to BODYROK's{" "}
              <span style={{ color: BRAND.white, textDecoration: "underline", textUnderlineOffset: 2 }}>Terms of Service</span>{" "}
              and{" "}
              <span style={{ color: BRAND.white, textDecoration: "underline", textUnderlineOffset: 2 }}>Cancellation Policy</span>.
              My card will be stored securely for future purchases.
            </span>
          </label>

          {/* Submit button */}
          <button
            type="submit"
            disabled={!firstName || !lastName || !email || !agreedToTerms || submitting}
            style={{
              width: "100%",
              padding: "16px 24px",
              background:
                !firstName || !lastName || !email || !agreedToTerms
                  ? BRAND.medGray
                  : BRAND.white,
              color:
                !firstName || !lastName || !email || !agreedToTerms
                  ? BRAND.lightGray
                  : BRAND.black,
              border: "none",
              borderRadius: 4,
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: "1.5px",
              textTransform: "uppercase",
              cursor:
                !firstName || !lastName || !email || !agreedToTerms
                  ? "not-allowed"
                  : "pointer",
              fontFamily: "'DM Sans', sans-serif",
              transition: "all 0.3s ease",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {submitting ? (
              <span>
                Processing<LoadingDots />
              </span>
            ) : (
              isPromoValid ? "Claim Your Free Two Weeks" : "Complete Purchase — $79"
            )}
          </button>

          {/* Security note */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              marginTop: 16,
            }}
          >
            <LockIcon />
            <span
              style={{
                fontSize: 12,
                color: BRAND.lightGray,
                letterSpacing: "0.3px",
              }}
            >
              Secured with 256-bit encryption
            </span>
          </div>
        </form>
        </div>
      </main>

      {/* Footer */}
      <footer
        style={{
          padding: "20px 24px",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          textAlign: "center",
        }}
      >
        <p
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.25)",
            margin: 0,
            letterSpacing: "0.3px",
          }}
        >
          BODYROK Chicago · Limit one offer per customer
        </p>
      </footer>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        * { box-sizing: border-box; }
        input::placeholder { color: rgba(255,255,255,0.25); }
        button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 20px rgba(255,255,255,0.1);
        }
        button:active:not(:disabled) { transform: translateY(0); }
        @media (max-width: 480px) {
          main { padding: 28px 16px 40px !important; }
        }
      `}</style>
    </div>
  );
}

/*
 * ═══════════════════════════════════════════════════════
 * BACKEND INTEGRATION NOTES FOR REZA
 * ═══════════════════════════════════════════════════════
 *
 * This frontend is ready to connect to the Mindbody API.
 * Replace the simulated handleSubmit with real API calls:
 *
 * STEP 1: Replace StripeCardPlaceholder with real Stripe Elements
 *   - npm install @stripe/react-stripe-js @stripe/stripe-js
 *   - Wrap app in <Elements> provider with BodyRok's Stripe publishable key
 *   - Use <CardElement> instead of the placeholder inputs
 *
 * STEP 2: Server-side API flow (Node.js/Python backend):
 *
 *   POST /usertoken/issue
 *     → Get staff auth token for API calls
 *
 *   GET /client/clients?SearchText={email}
 *     → Check if client already exists
 *
 *   POST /client/addclient (if new)
 *     → { FirstName, LastName, Email, MobilePhone }
 *     → Returns Client.Id
 *
 *   POST /sale/checkoutshoppingcart
 *     → {
 *         ClientId: "{client_id}",
 *         InStore: false,
 *         PromotionCode: "BODYROK",  // your promo code
 *         CartItems: [{
 *           Item: { Type: "Service", Metadata: { Id: SERVICE_ID } },
 *           Quantity: 1
 *         }],
 *         Payments: [{
 *           Type: "CreditCard",
 *           Metadata: {
 *             Amount: 0.00,
 *             CreditCardNumber: "...",  // or Stripe token
 *             ExpMonth: "...",
 *             ExpYear: "...",
 *             CVV: "...",
 *             BillingPostalCode: "...",
 *             SaveInfo: true
 *           }
 *         }]
 *       }
 *
 * STEP 3: Environment variables needed:
 *   - MINDBODY_API_KEY (from developer portal)
 *   - MINDBODY_SITE_ID (962235 for Chicago)
 *   - MINDBODY_STAFF_USERNAME
 *   - MINDBODY_STAFF_PASSWORD
 *   - STRIPE_PUBLISHABLE_KEY
 *   - STRIPE_SECRET_KEY
 *   - SERVICE_ID (the Two Weeks Unlimited pricing option ID)
 *   - PROMO_CODE (the configured promo code string)
 *
 * STEP 4: Hosting
 *   - Frontend: Vercel or Netlify (free tier works)
 *   - Backend: Vercel serverless functions or Railway
 *   - Domain: offer.bodyrok.com or similar subdomain
 *
 * ═══════════════════════════════════════════════════════
 */

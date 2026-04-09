import axios from 'axios';
import fs from 'fs';
import path from 'path';
import Stripe from 'stripe';

const MINDBODY_BASE_URL = 'https://api.mindbodyonline.com/public/v6';

const logToFile = (message) => {
  try {
    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] ${message}\n`;
    const logDir = path.join(process.cwd(), 'logs');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    const logFilePath = path.join(logDir, 'api_calls.log');
    fs.appendFileSync(logFilePath, logLine);
    console.log(message);
  } catch (err) {
    console.error('Failed to write to log file:', err);
  }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 0. check if we are in mock mode
  if (process.env.MOCK_MODE === 'true') {
    logToFile('MOCK MODE ACTIVE: Simulating success...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    return res.status(200).json({ success: true, orderId: 'MOCK-ORDER-123' });
  }

  const { firstName, lastName, email, phone, birthDate, stripeToken, promoCode } = req.body;

  if (!firstName || !lastName || !email || !stripeToken) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Retrieve card details from Stripe using the token
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const stripeTokenData = await stripe.tokens.retrieve(stripeToken);
    const card = stripeTokenData.card;
    const cardNumber = card.id; // Stripe token id used as card reference
    const expMonth = String(card.exp_month).padStart(2, '0');
    const expYear = String(card.exp_year);
    const last4 = card.last4;
    logToFile(`Retrieved card details: last4=${last4}, expMonth=${expMonth}, expYear=${expYear}`);

    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Api-Key': process.env.MINDBODY_API_KEY,
        'SiteId': String(process.env.MINDBODY_SITE_ID),
      },
    };

    // 1. Authenticate with staff credentials to get bearer token
    logToFile('STEP 1: Authenticating staff with Mindbody API...');
    logToFile(`CALLING API: POST ${MINDBODY_BASE_URL}/usertoken/issue`);
    const authResponse = await axios.post(
      `${MINDBODY_BASE_URL}/usertoken/issue`,
      {
        Username: process.env.MINDBODY_STAFF_USERNAME,
        Password: process.env.MINDBODY_STAFF_PASSWORD,
      },
      config
    );

    logToFile('SUCCESS: Step 1 Authenticated successfully. Bearer token received.');
    const bearerToken = authResponse.data.AccessToken;
    const authConfig = {
      headers: {
        ...config.headers,
        Authorization: `Bearer ${bearerToken}`,
      },
    };

    // 2. Check if client already exists
    logToFile(`STEP 2: Checking if client exists for email: ${email}`);
    logToFile(`CALLING API: GET ${MINDBODY_BASE_URL}/client/clients?SearchText=[FILTERED_EMAIL]`);
    const clientLookup = await axios.get(
      `${MINDBODY_BASE_URL}/client/clients?SearchText=${encodeURIComponent(email)}`,
      authConfig
    );

    let clientId;
    const existingClient = clientLookup.data.Clients?.find(
      (c) => c.Email.toLowerCase() === email.toLowerCase()
    );

    if (existingClient) {
      clientId = existingClient.Id;
      logToFile(`SUCCESS: Step 2 Found existing client ID: ${clientId}`);
    } else {
      // 3. Create new client
      logToFile('STEP 3: Client not found. Creating new client...');
      logToFile(`CALLING API: POST ${MINDBODY_BASE_URL}/client/addclient`);
      const addClientResponse = await axios.post(
        `${MINDBODY_BASE_URL}/client/addclient`,
        {
          FirstName: firstName,
          LastName: lastName,
          Email: email,
          MobilePhone: phone || undefined,
          BirthDate: birthDate || '1990-01-01T00:00:00',
        },
        authConfig
      );
      clientId = addClientResponse.data.Client.Id;
      logToFile(`SUCCESS: Step 3 Created new client. ID: ${clientId}`);
    }

    // 4. Process the $0 purchase with promo code
    logToFile(`STEP 4: Processing checkout for client ${clientId} with promo code ${process.env.PROMO_CODE}`);
    logToFile(`CALLING API: POST ${MINDBODY_BASE_URL}/sale/checkoutshoppingcart`);
    
    // Mindbody Payments (Stripe Connect) integration
    // We pass the Stripe token as CreditCardNumber per Mindbody docs for integrated payments
    const checkoutResponse = await axios.post(
      `${MINDBODY_BASE_URL}/sale/checkoutshoppingcart`,
      {
        ClientId: clientId,
        InStore: false,
        PromotionCode: promoCode && promoCode.toUpperCase() !== process.env.PROMO_CODE?.toUpperCase() ? promoCode : undefined,
        Items: [
          {
            Item: {
              Type: 'Service',
              Metadata: { Id: process.env.MINDBODY_SITE_ID === '-99' ? 1249 : parseInt(process.env.SERVICE_ID) },
            },
            Quantity: 1,
          },
        ],
        Payments: [
          {
            Type: 'CreditCard',
            Metadata: {
              Amount: process.env.MINDBODY_SITE_ID === '-99' ? 10.0 : (promoCode?.toUpperCase() === process.env.PROMO_CODE?.toUpperCase() ? 0.0 : 79.0),
              CreditCardNumber: process.env.MINDBODY_SITE_ID === '-99' ? '4242424242424242' : stripeToken,
              ExpMonth: process.env.MINDBODY_SITE_ID === '-99' ? '12' : expMonth,
              ExpYear: process.env.MINDBODY_SITE_ID === '-99' ? '2030' : expYear,
              CVV: process.env.MINDBODY_SITE_ID === '-99' ? '123' : undefined,
              BillingPostalCode: process.env.MINDBODY_SITE_ID === '-99' ? '60601' : undefined,
              SaveInfo: true,
            },
          },
        ],
      },
      authConfig
    );

    if (checkoutResponse.data.ShoppingCart?.OrderId || checkoutResponse.data.ShoppingCart?.SaleId) {
      const orderId = checkoutResponse.data.ShoppingCart.OrderId || checkoutResponse.data.ShoppingCart.SaleId;
      logToFile(`SUCCESS: Step 4 Checkout successful! OrderId: ${orderId}`);
      return res.status(200).json({ success: true, orderId });
    } else {
      logToFile(`ERROR: Checkout failed with data - ${JSON.stringify(checkoutResponse.data)}`);
      console.error('Checkout failed:', checkoutResponse.data);
      return res.status(500).json({ error: 'Checkout process failed', details: checkoutResponse.data });
    }
  } catch (error) {
    logToFile(`API ERROR EXCEPTION: ${JSON.stringify(error.response?.data || error.message)}`);
    console.error('API Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.Message || 'Internal server error';
    return res.status(error.response?.status || 500).json({ error: errorMessage });
  }
}

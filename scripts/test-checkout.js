import axios from 'axios';

const BASE_URL = 'https://api.mindbodyonline.com/public/v6';
const headers = {
  'Content-Type': 'application/json',
  'Api-Key': '9e65e3de3420482481556e7152a56ecb',
  'SiteId': '-99',
};

const testClient = {
  firstName: 'Test',
  lastName: 'User',
  email: `testuser+${Date.now()}@bodyrok.com`,
  phone: '5555555555',
};

console.log('🧪 Starting full checkout test...\n');

// Step 1: Authenticate
console.log('STEP 1: Authenticating...');
const { data: authData } = await axios.post(`${BASE_URL}/usertoken/issue`, {
  Username: 'mindbodysandboxsite@gmail.com',
  Password: 'Apitest1234',
}, { headers });

const token = authData.AccessToken;
const authHeaders = { ...headers, Authorization: `Bearer ${token}` };
console.log('✅ Authenticated\n');

// Step 2: Check if client exists
console.log(`STEP 2: Looking up client: ${testClient.email}`);
const { data: lookupData } = await axios.get(
  `${BASE_URL}/client/clients?SearchText=${encodeURIComponent(testClient.email)}`,
  { headers: authHeaders }
);

let clientId;
const existing = lookupData.Clients?.find(c => c.Email.toLowerCase() === testClient.email.toLowerCase());

if (existing) {
  clientId = existing.Id;
  console.log(`✅ Found existing client ID: ${clientId}\n`);
} else {
  // Step 3: Create client
  console.log('STEP 3: Creating new client...');
  const { data: newClient } = await axios.post(`${BASE_URL}/client/addclient`, {
    FirstName: testClient.firstName,
    LastName: testClient.lastName,
    Email: testClient.email,
    MobilePhone: testClient.phone,
    BirthDate: '1990-01-01T00:00:00',
  }, { headers: authHeaders });

  clientId = newClient.Client.Id;
  console.log(`✅ Created client ID: ${clientId}\n`);
}

// Step 4: Checkout
console.log(`STEP 4: Checking out service ID 1249 for client ${clientId}...`);
const { data: checkoutData } = await axios.post(`${BASE_URL}/sale/checkoutshoppingcart`, {
  ClientId: clientId,
  InStore: false,
  Items: [{
    Item: { Type: 'Service', Metadata: { Id: 1249 } },
    Quantity: 1,
  }],
  Payments: [{
    Type: 'CreditCard',
    Metadata: {
      Amount: 10.00,
      CreditCardNumber: '4242424242424242',
      ExpMonth: '12',
      ExpYear: '2030',
      CVV: '123',
      BillingPostalCode: '60601',
      SaveInfo: true,
    },
  }],
}, { headers: authHeaders });

if (checkoutData.ShoppingCart?.OrderId) {
  console.log(`✅ Checkout successful! Order ID: ${checkoutData.ShoppingCart.OrderId}`);
} else {
  console.log('❌ Checkout response:', JSON.stringify(checkoutData, null, 2));
}
